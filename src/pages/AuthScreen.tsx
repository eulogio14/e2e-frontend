import React, {useState} from "react";
import api from "../api/index";
import type {Role} from "../types/index";
import { useAuth } from "../context/AuthContext";

export default function AuthScreen() {
    const { login } = useAuth(); // Extraemos la función de login del contexto
    
    
    const [isLogin, setIsLogin] = useState(true); // Controla si es Login o Registro
    
    // Estados del formulario
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [firstName, setFirstName] = useState('');
    const [lastName, setLastName] = useState('');
    const [role, setRole] = useState<Role>('PASSENGER');
    
    const [error, setError] = useState<string | null>(null);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);

        try {
            let response;

            // 1. Disparar petición según el modo
            if (isLogin) {
                response = await api.post('/auth/login', { email, password });
            } else {
                response = await api.post('/auth/register', {
                    firstName,
                    lastName,
                    email,
                    password,
                    role
                });
            }

            // 2. EXTRAER Y GUARDAR EL TOKEN EN LOCALSTORAGE
            const token = response.data.token;
            await login(token); 


        } catch (err: unknown) {
            // Manejo estricto de errores para que no explote la pantalla
            setError("Error de credenciales o el servidor está caído.");
            console.error(err);
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-gray-100">
            <div className="bg-white p-8 rounded-lg shadow-md w-96">
                <h2 className="text-2xl  font-bold mb-6 text-center ">
                    {isLogin ? 'Iniciar Sesión' : 'Registrate!'}
                </h2>

                {error && <p className="text-red-500 text-sm mb-4">{error}</p>}

                <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                    {!isLogin && (
                        <>
                            <input 
                                type="text" placeholder="Nombres" required
                                className="border p-2 rounded"
                                value={firstName} onChange={(e) => setFirstName(e.target.value)} 
                            />
                            <input 
                                type="text" placeholder="Apellidos" required
                                className="border p-2 rounded"
                                value={lastName} onChange={(e) => setLastName(e.target.value)} 
                            />
                        </>
                    )}

                    <input 
                        type="email" placeholder="Correo electrónico" required
                        className="border p-2 rounded"
                        value={email} onChange={(e) => setEmail(e.target.value)} 
                    />
                    
                    <input 
                        type="password" placeholder="Contraseña (Mín. 6 char)" required
                        className="border p-2 rounded"
                        value={password} onChange={(e) => setPassword(e.target.value)} 
                    />

                    {!isLogin && (
                        <select 
                            className="border p-2 rounded bg-white"
                            value={role} onChange={(e) => setRole(e.target.value as Role)}
                        >
                            <option value="PASSENGER">Pasajero</option>
                            <option value="DRIVER">Conductor</option>
                        </select>
                    )}

                    <button type="submit" className="bg-black text-white p-2 rounded font-bold hover:bg-gray-800 transition">
                        {isLogin ? 'Entrar' : 'Crear Cuenta'}
                    </button>
                </form>

                <p className="mt-4 text-center text-sm text-gray-600">
                    {isLogin ? '¿No tienes cuenta? ' : '¿Ya tienes cuenta? '}
                    <button 
                        type="button" 
                        className="text-blue-500 font-bold"
                        onClick={() => setIsLogin(!isLogin) }
                    >
                        {isLogin ? 'Regístrate aquí' : 'Inicia Sesión'}
                    </button>
                </p>
            </div>
        </div>
    );
}