import { authAPI } from '../services/api';

export class AuthViewModel {
  constructor() {
    this.token = null;
    this.currentUser = null;
    this.loading = false;
    this.error = null;
  }

  // Login con async/await y validación concurrente
  async login(email, password) {
    this.loading = true;
    this.error = null;

    try {
      console.log('🔐 AuthViewModel: Iniciando login...');
      
      // Login directo sin validaciones previas
      const response = await authAPI.login(email, password);
      
      console.log('✅ AuthViewModel: Login exitoso', response);
      
      this.token = response.token;
      this.currentUser = response;
      global.authToken = response.token;
      
      this.loading = false;
      return { success: true, user: response };
    } catch (error) {
      console.error('❌ AuthViewModel: Error en login', error);
      this.loading = false;
      
      let errorMessage = 'Error al iniciar sesión';
      
      if (error.response) {
        // El servidor respondió con un error
        console.error('Error response:', error.response.data);
        errorMessage = error.response.data?.message || 
                      error.response.data?.error ||
                      'Credenciales inválidas';
      } else if (error.request) {
        // La petición se hizo pero no hubo respuesta
        errorMessage = 'No se pudo conectar al servidor';
      } else {
        errorMessage = error.message;
      }
      
      this.error = errorMessage;
      return { success: false, error: errorMessage };
    }
  }

  // Validaciones asíncronas
  async validateEmail(email) {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
          reject(new Error('Email inválido'));
        }
        resolve(true);
      }, 100);
    });
  }

  async validatePassword(password) {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        if (password.length < 6) {
          reject(new Error('Password debe tener al menos 6 caracteres'));
        }
        resolve(true);
      }, 100);
    });
  }

  logout() {
    this.token = null;
    this.currentUser = null;
    global.authToken = null;
  }
}
