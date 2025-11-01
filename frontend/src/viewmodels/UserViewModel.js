import { userAPI } from '../services/api';
import { User } from '../models/User';

export class UserViewModel {
  constructor() {
    this.users = [];
    this.loading = false;
    this.error = null;
  }

  // Obtener todos los usuarios con Promise.all
  async fetchUsers() {
    this.loading = true;
    this.error = null;

    try {
      const data = await userAPI.getUsersWithImages();
      this.users = User.listFromJSON(data);
      this.loading = false;
      return { success: true, users: this.users };
    } catch (error) {
      this.loading = false;
      this.error = error.message;
      return { success: false, error: this.error };
    }
  }

  // Crear usuario
  async createUser(userData) {
    this.loading = true;
    try {
      const newUser = await userAPI.create(userData);
      this.users.push(User.fromJSON(newUser));
      this.loading = false;
      return { success: true, user: newUser };
    } catch (error) {
      this.loading = false;
      console.error('❌ Error al crear usuario:', error.response?.data);
      
      // Extraer mensaje de error específico
      let errorMessage = 'Error al crear usuario';
      
      if (error.response?.data) {
        const data = error.response.data;
        // Si hay errores de validación específicos
        if (typeof data === 'object' && !data.message && !data.error) {
          const errors = Object.entries(data).map(([field, msg]) => `${field}: ${msg}`);
          errorMessage = errors.join('\n');
        } else {
          errorMessage = data.error || data.message || errorMessage;
        }
      }
      
      this.error = errorMessage;
      return { success: false, error: errorMessage };
    }
  }

  // Actualizar usuario
  async updateUser(id, userData) {
    this.loading = true;
    try {
      const updatedUser = await userAPI.update(id, userData);
      const index = this.users.findIndex(u => u.id === id);
      if (index !== -1) {
        this.users[index] = User.fromJSON(updatedUser);
      }
      this.loading = false;
      return { success: true, user: updatedUser };
    } catch (error) {
      this.loading = false;
      console.error('❌ Error al actualizar usuario:', error.response?.data);
      
      let errorMessage = 'Error al actualizar usuario';
      
      if (error.response?.data) {
        const data = error.response.data;
        if (typeof data === 'object' && !data.message && !data.error) {
          const errors = Object.entries(data).map(([field, msg]) => `${field}: ${msg}`);
          errorMessage = errors.join('\n');
        } else {
          errorMessage = data.error || data.message || errorMessage;
        }
      }
      
      this.error = errorMessage;
      return { success: false, error: errorMessage };
    }
  }

  // Eliminar usuario
  async deleteUser(id) {
    this.loading = true;
    try {
      await userAPI.delete(id);
      this.users = this.users.filter(u => u.id !== id);
      this.loading = false;
      return { success: true };
    } catch (error) {
      this.loading = false;
      this.error = error.response?.data?.message || 'Error al eliminar usuario';
      return { success: false, error: this.error };
    }
  }

  // Obtener usuario por ID
  async getUserById(id) {
    this.loading = true;
    this.error = null;

    try {
      const data = await userAPI.getById(id);
      this.loading = false;
      return { success: true, user: User.fromJSON(data) };
    } catch (error) {
      this.loading = false;
      this.error = error.message;
      return { success: false, error: this.error };
    }
  }
}