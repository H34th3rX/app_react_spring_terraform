// Configuración global centralizada
const GLOBAL_CONFIG = {
  // API Gateway BFF
  BFF_BASE_URL: 'https://2jza0o4ei6.execute-api.us-east-1.amazonaws.com/dev',
  
  // Backend local
  BASE_IP: '192.168.101.76',
  
  // URLs automáticas
  get BACKEND_URL() {
    return `http://${this.BASE_IP}:8080`;
  },
  
  get BFF_URL() {
    return this.BFF_BASE_URL;
  },
  
  get BACKEND_API_URL() {
    return `${this.BACKEND_URL}/api`;
  }
};

export default GLOBAL_CONFIG;