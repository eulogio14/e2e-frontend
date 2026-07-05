import  { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import api from '../api'; // Tu interceptor mágico
import type {Role} from '../types/index';

// 1. Definimos qué va a exportar nuestro contexto al resto de la app
interface AuthContextType {
    token: string | null;
    role: Role | null;
    loading: boolean;
    login: (token: string) => Promise<void>;
    logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// 2. Creamos el Proveedor que envolverá la aplicación
export function AuthProvider({ children }: { children: ReactNode }) {
    const [token, setToken] = useState<string | null>(localStorage.getItem('uber_jwt_token'));
    const [role, setRole] = useState<Role | null>(null);
    const [loading, setLoading] = useState<boolean>(true);

    // Función interna para validar quién es el dueño del token
    const validateSession = async (currentToken: string) => {
        try {
            const response = await api.get('/users/me'); // El interceptor pega el token aquí
            setRole(response.data.role);
            setToken(currentToken);
        } catch (error) {
            console.error("Token inválido o expirado. Limpiando bóveda...", error);
            logout(); // Si el backend lo rechaza, lo destruimos
        } finally {
            setLoading(false);
        }
    };

    // Se ejecuta apenas el usuario entra a la página web
    useEffect(() => {
        const storedToken = localStorage.getItem('uber_jwt_token');
        if (storedToken) {
            validateSession(storedToken);
        } else {
            setLoading(false);
        }
    }, []);

    // Acción pública: La llamará tu pantalla de Login
    const login = async (newToken: string) => {
        setLoading(true);
        localStorage.setItem('uber_jwt_token', newToken);
        await validateSession(newToken); // Validamos y actualizamos el estado global
    };

    // Acción pública: La llamará cualquier botón de "Cerrar Sesión"
    const logout = () => {
        localStorage.removeItem('uber_jwt_token');
        setToken(null);
        setRole(null);
    };

    return (
        <AuthContext.Provider value={{ token, role, loading, login, logout }}>
            {children}
        </AuthContext.Provider>
    );
}

// 3. Un Hook personalizado de nivel profesional para que consumir el contexto sea fácil
export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error("useAuth debe usarse obligatoriamente dentro de un AuthProvider");
    }
    return context;
};

