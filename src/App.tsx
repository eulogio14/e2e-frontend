import DriverDashboard from "./pages/DriverDashboard";
import {AuthProvider, useAuth} from "./context/AuthContext";
import AuthScreen from "./pages/AuthScreen"
import PassengerDashboard from "./pages/PassengerDashboard";
function AppRouter() {
    // Mordemos los datos del contexto global
    const { token, role, loading } = useAuth();

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-100">
                <div className="animate-spin rounded-full h-10 w-8 border-b-4 border-black mb-4"></div>
            </div>
        );
    }

    // Si no hay token o no sabemos el rol, no pasa del Login
    if (!token || !role) {
        return <AuthScreen />;
    }

    // El Enrutamiento Limpio
    if (role === 'PASSENGER') return <PassengerDashboard />;
    
    if (role === 'DRIVER') return <DriverDashboard />;

    return null;
}

// Envolvemos toda la aplicación con el escudo del AuthProvider
export default function App() {
    return (
        <AuthProvider>
            <AppRouter />
        </AuthProvider>
    );
}