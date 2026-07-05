import axios from 'axios';

// aca poner tu puerto del servidor donde ejcutas el backend, el mio por defecto es 8080
const puerto = 8080;
const api = axios.create({
    baseURL: `http://localhost:${puerto}`,
})

api.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('uber_jwt_token');

        if(token){
            config.headers['Authorization'] = `Bearer ${token}`;
        }
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
)
export default api;

