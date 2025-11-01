import axios from 'axios';
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
import GLOBAL_CONFIG from '../config/global';

const API_URL = GLOBAL_CONFIG.BACKEND_API_URL;

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = global.authToken;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const authAPI = {
  login: async (email, password) => {
    const response = await api.post('/auth/login', { email, password });
    return response.data;
  },
  
  register: async (userData) => {
    const response = await api.post('/auth/register', userData);
    return response.data;
  },
};

export const userAPI = {
  getAll: async () => {
    const response = await api.get('/users');
    return response.data;
  },
  
  getById: async (id) => {
    const response = await api.get(`/users/${id}`);
    return response.data;
  },
  
  create: async (userData) => {
    const response = await api.post('/users', userData);
    return response.data;
  },
  
  update: async (id, userData) => {
    const response = await api.put(`/users/${id}`, userData);
    return response.data;
  },
  
  delete: async (id) => {
    const response = await api.delete(`/users/${id}`);
    return response.data;
  },
  
  // 🔥 Convertir imagen a Base64 - VERSIÓN SIMPLIFICADA
  uploadImage: async (imageUri) => {
    try {
      console.log('📤 Procesando imagen...');
      console.log('📁 URI:', imageUri);
      
      // Redimensionar y obtener base64 en un solo paso
      const result = await manipulateAsync(
        imageUri,
        [{ resize: { width: 400 } }],
        { 
          compress: 0.7, 
          format: SaveFormat.JPEG,
          base64: true 
        }
      );
      
      if (!result.base64) {
        throw new Error('No se pudo obtener base64 de la imagen');
      }
      
      const dataUrl = `data:image/jpeg;base64,${result.base64}`;
      const sizeKB = (result.base64.length * 0.75 / 1024).toFixed(2);
      
      console.log('✅ Imagen procesada correctamente');
      console.log('📊 Tamaño:', sizeKB, 'KB');
      console.log('📏 Dimensiones:', result.width, 'x', result.height);
      
      return dataUrl;
      
    } catch (error) {
      console.error('❌ Error al procesar imagen:', error.message);
      throw error;
    }
  },
  
  // PROMISE.ALL - Carga usuarios y valida imágenes en paralelo
  getUsersWithImages: async () => {
    console.log('');
    console.log('🚀 ========================================');
    console.log('🚀 INICIANDO CARGA PARALELA (Promise.all)');
    console.log('🚀 ========================================');
    const startTime = Date.now();
    
    // Obtener usuarios del backend
    const users = await api.get('/users');
    const fetchTime = Date.now() - startTime;
    console.log(`✅ ${users.data.length} usuarios obtenidos en ${fetchTime}ms`);
    
    //  Validar TODAS las URLs en paralelo con Promise.all
    console.log('🔄 Validando imágenes en PARALELO...');
    const validationStart = Date.now();
    
    const usersWithImages = await Promise.all(
      users.data.map(async (user, index) => {
        const imageStart = Date.now();
        
        try {
          const imageUrl = user.imageUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name)}&size=150&background=667eea&color=fff`;
          
          // Validar URL con HEAD request
          const imageValid = await validateImageUrl(imageUrl);
          const imageTime = Date.now() - imageStart;
          
          console.log(`  ✅ Usuario ${index + 1}/${users.data.length}: ${user.name} - ${imageTime}ms`);
          
          return { 
            ...user, 
            imageValid,
            imageLoadTime: imageTime,
            imageUrl 
          };
        } catch (error) {
          const imageTime = Date.now() - imageStart;
          console.log(`  ⚠️ Usuario ${index + 1}/${users.data.length}: ${user.name} - ${imageTime}ms (fallback)`);
          
          return { 
            ...user, 
            imageValid: false,
            imageUrl: `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name)}&size=150&background=667eea&color=fff`,
            imageLoadTime: imageTime 
          };
        }
      })
    );
    
    const validationTime = Date.now() - validationStart;
    const totalTime = Date.now() - startTime;
    const avgTime = validationTime / usersWithImages.length;
    const sequentialTime = avgTime * usersWithImages.length;
    const improvement = ((sequentialTime - validationTime) / sequentialTime * 100).toFixed(1);
    
    console.log('');
    console.log('🎉 ========================================');
    console.log('🎉 RESULTADOS DE PROMISE.ALL');
    console.log('🎉 ========================================');
    console.log(`⏱️  Tiempo de validación: ${validationTime}ms`);
    console.log(`⏱️  Tiempo total: ${totalTime}ms`);
    console.log(`📊 Promedio por imagen: ${avgTime.toFixed(2)}ms`);
    console.log(`👥 Usuarios procesados: ${usersWithImages.length}`);
    console.log(`✅ Imágenes válidas: ${usersWithImages.filter(u => u.imageValid).length}`);
    console.log(`❌ Fallbacks usados: ${usersWithImages.filter(u => !u.imageValid).length}`);
    console.log('');
    console.log('⚡ ========================================');
    console.log('⚡ COMPARACIÓN DE PERFORMANCE');
    console.log('⚡ ========================================');
    console.log(`🐌 Tiempo secuencial estimado: ${sequentialTime.toFixed(0)}ms`);
    console.log(`🚀 Tiempo con Promise.all: ${validationTime}ms`);
    console.log(`💪 Mejora de performance: ${improvement}%`);
    console.log('⚡ ========================================');
    console.log('');
    
    return usersWithImages;
  },

  // 🔥 Cargar múltiples usuarios por ID en paralelo
  getUsersByIds: async (ids) => {
    console.log('');
    console.log(`🔄 [CONCURRENCIA] Cargando ${ids.length} usuarios en paralelo...`);
    const startTime = Date.now();
    
    const userPromises = ids.map((id, index) => {
      console.log(`  📥 Petición ${index + 1}: GET /users/${id}`);
      return api.get(`/users/${id}`);
    });
    
    const responses = await Promise.all(userPromises);
    const totalTime = Date.now() - startTime;
    
    console.log(`✅ [CONCURRENCIA] ${ids.length} usuarios cargados en ${totalTime}ms`);
    console.log(`📊 Promedio: ${(totalTime / ids.length).toFixed(2)}ms por usuario`);
    console.log('');
    
    return responses.map(response => response.data);
  },

  //  Operaciones batch en paralelo
  batchOperations: async (operations) => {
    console.log('');
    console.log(`🔄 [BATCH] Ejecutando ${operations.length} operaciones en paralelo...`);
    const startTime = Date.now();
    
    const promises = operations.map((op, index) => {
      console.log(`  🔧 Operación ${index + 1}: ${op.type.toUpperCase()}`);
      
      switch(op.type) {
        case 'create':
          return userAPI.create(op.data);
        case 'update':
          return userAPI.update(op.id, op.data);
        case 'delete':
          return userAPI.delete(op.id);
        default:
          return Promise.resolve(null);
      }
    });
    
    const results = await Promise.all(promises);
    const totalTime = Date.now() - startTime;
    
    console.log(`✅ [BATCH] ${results.length} operaciones completadas en ${totalTime}ms`);
    console.log('');
    
    return results;
  },
};

// 🔥 Validar URL de imagen con HEAD request
const validateImageUrl = async (url) => {
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      reject(new Error('Timeout'));
    }, 2000);

    fetch(url, { method: 'HEAD' })
      .then(response => {
        clearTimeout(timeout);
        if (response.ok) {
          resolve(true);
        } else {
          reject(new Error(`HTTP ${response.status}`));
        }
      })
      .catch(error => {
        clearTimeout(timeout);
        reject(error);
      });
  });
};

export default api;