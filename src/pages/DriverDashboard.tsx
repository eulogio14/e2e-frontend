import {useState, useEffect} from 'react';
import api from '../api/index';
import {useAuth} from '../context/AuthContext';
import type {User, Trip} from '../types/index';

export default function DriverDashboard(){
    const {logout} = useAuth();

    //estado de datos
    const [profile, setProfile] = useState<User | null>(null)
    const [pendingTrips, setPendingTrips] = useState<Trip[]>([])
    const [myTrips, setMyTrips] = useState<Trip[]>([])
    
    const [error, setError] = useState<string | null>(null);
    const [processingId, setProcessingId] = useState<number | null>(null);

    const activeTrip = myTrips.find( t => t.status === 'IN_PROGRESS');
    const completedTrips = myTrips.filter( t => t.status === 'COMPLETED').reverse();


    const fetchDashboardData = async () => {
        try {
            const [profileRes, pendingRes, myTripsRes] = await Promise.all([
                api.get<User>('/users/me'),
                api.get<Trip[]>('/trips/pending'),
                api.get<Trip[]>('/trips/my')
            ]);
            setProfile(profileRes.data);
            setPendingTrips(pendingRes.data);
            setMyTrips(myTripsRes.data);
        } catch (err) {
            setError("Fallo crítico de sincronización con el servidor.");
            console.error(err);
        }
    };

    useEffect(() => {
        fetchDashboardData();
    }, []);

    useEffect(() => {
        if(activeTrip) return;
        
        const interval = setInterval(async () => {
            try{
                const pendingRes = await api.get<Trip[]>('/trips/pending');
                setPendingTrips(pendingRes.data);
            }catch(err){
                console.error("Error en el render de viajes", err);
            }
        }, 5000);
        return () => clearInterval(interval);
    }, [activeTrip]);

    const handleAcceptTrip = async (tripId: number) => {
        setProcessingId(tripId);
        setError(null);
        try {
            const res = await api.patch<Trip>(`/trips/${tripId}/accept`);
            const acceptedTrip = res.data;

            setPendingTrips(prev => prev.filter(t => t.id !== tripId));
            setMyTrips(prev => [acceptedTrip, ...prev]);
        } catch(err: any){
            setError(err.response?.data?.error || "No se pudo aceptar el viaje.Otro conductor te gano")
        } finally{
            setProcessingId(null);
        }
    };

    // 4. Mutación: Completar el Viaje Activo
    const handleCompleteTrip = async (tripId: number) => {
        setProcessingId(tripId);
        setError(null);
        try {
            const res = await api.patch<Trip>(`/trips/${tripId}/complete`);
            const finishedTrip = res.data;
            
            // Reemplazamos el viaje en la lista para que pase a estado COMPLETED
            setMyTrips(prev => prev.map(t => t.id === tripId ? finishedTrip : t));
            
            // Refrescamos el perfil para que el conductor vuelva a verse "disponible" (available: true)
            const profileRes = await api.get<User>('/users/me');
            setProfile(profileRes.data);
            
        } catch (err: any) {
            setError(err.response?.data?.error || "Error al finalizar la carrera.");
        } finally {
            setProcessingId(null);
        }
    };

    return (
        <div className="min-h-screen bg-gray-900 text-gray-100 font-sans">
            {/* Header del Conductor */}
            <div className="bg-black shadow-md border-b border-gray-800 p-6 flex justify-between items-center mb-6">
                <div>
                    <h1 className="text-2xl font-black text-white">Central de Conducción</h1>
                    <p className="text-sm text-gray-400 mt-1">
                        Piloto: <span className="text-white font-bold">{profile?.firstName} {profile?.lastName}</span> | 
                        Rating: <span className="text-yellow-400 font-bold ml-1">⭐ {profile?.rating.toFixed(1)}</span>
                    </p>
                </div>
                <button 
                    onClick={logout}
                    className="border border-red-500 text-red-500 hover:bg-red-500 hover:text-white px-4 py-2 rounded-lg font-bold transition text-sm"
                >
                    Desconectar
                </button>
            </div>

            {error && (
                <div className="max-w-5xl mx-auto bg-red-900/50 border border-red-500 text-red-200 px-4 py-3 rounded-lg mb-6">
                    {error}
                </div>
            )}

            <div className="max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-6 px-6 pb-12">
                
                {/* COLUMNA PRINCIPAL (Radar o Viaje Activo) */}
                <div className="md:col-span-2 flex flex-col gap-6">
                    
                    {/* ESTADO 1: VIAJE EN CURSO (Bloquea todo lo demás) */}
                    {activeTrip ? (
                        <div className="bg-blue-900/20 border-2 border-blue-500 p-8 rounded-2xl relative overflow-hidden">
                            <div className="absolute top-0 right-0 bg-blue-500 text-white px-4 py-1 rounded-bl-xl font-bold text-xs uppercase tracking-wider">
                                Carrera en Progreso
                            </div>
                            <h2 className="text-2xl font-black text-white mb-6 mt-2">Navegación Activa</h2>
                            
                            <div className="bg-black/40 p-4 rounded-xl mb-6">
                                <div className="flex items-center gap-3 mb-4 border-b border-gray-700 pb-4">
                                    <div className="bg-gray-800 p-2 rounded-full">👤</div>
                                    <div>
                                        <p className="text-xs text-gray-400">Pasajero a bordo</p>
                                        <p className="font-bold text-lg text-white">
                                            {activeTrip.passenger.firstName} {activeTrip.passenger.lastName}
                                        </p>
                                    </div>
                                </div>
                                <p className="text-sm text-gray-300 mb-2"><strong>Recogida:</strong> {activeTrip.pickupAddress}</p>
                                <p className="text-sm text-gray-300"><strong>Destino:</strong> {activeTrip.dropoffAddress}</p>
                            </div>

                            <button 
                                onClick={() => handleCompleteTrip(activeTrip.id)}
                                disabled={processingId === activeTrip.id}
                                className="w-full bg-blue-600 text-white p-4 rounded-xl font-black text-lg hover:bg-blue-500 transition disabled:opacity-50"
                            >
                                {processingId === activeTrip.id ? 'Sincronizando...' : 'FINALIZAR CARRERA'}
                            </button>
                        </div>
                    ) : (
                        /* ESTADO 2: MODO RADAR (Esperando solicitudes) */
                        <div className="bg-gray-800 border border-gray-700 p-6 rounded-2xl h-full">
                            <div className="flex items-center gap-3 mb-6">
                                <div className="h-3 w-3 bg-green-500 rounded-full animate-pulse"></div>
                                <h2 className="text-xl font-bold text-white">Radar de Solicitudes (PENDING)</h2>
                            </div>
                            
                            <div className="flex flex-col gap-4">
                                {pendingTrips.length === 0 ? (
                                    <div className="text-center py-12 border border-dashed border-gray-700 rounded-xl">
                                        <p className="text-gray-500 font-medium">No hay pasajeros buscando viaje en la zona.</p>
                                    </div>
                                ) : (
                                    pendingTrips.map(trip => (
                                        <div key={trip.id} className="bg-gray-900 border border-gray-700 p-4 rounded-xl flex justify-between items-center hover:border-gray-500 transition">
                                            <div>
                                                <p className="text-xs text-gray-500 mb-1">Viaje #{trip.id} • {trip.passenger.firstName}</p>
                                                <p className="text-sm font-bold text-gray-200 mb-0.5">🟢 Origen: {trip.pickupAddress}</p>
                                                <p className="text-sm font-bold text-gray-200">🏁 Destino: {trip.dropoffAddress}</p>
                                            </div>
                                            <button 
                                                onClick={() => handleAcceptTrip(trip.id)}
                                                disabled={processingId === trip.id}
                                                className="bg-green-600 hover:bg-green-500 text-white px-6 py-3 rounded-lg font-bold transition whitespace-nowrap disabled:opacity-50"
                                            >
                                                Aceptar
                                            </button>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                    )}
                </div>

                {/* COLUMNA LATERAL (Historial de Completados) */}
                <div className="bg-gray-800 border border-gray-700 p-6 rounded-2xl max-h-150 flex flex-col">
                    <h2 className="text-xl font-bold text-white mb-4">Tus Carreras (COMPLETED)</h2>
                    <div className="overflow-y-auto pr-2 flex flex-col gap-3">
                        {completedTrips.length === 0 ? (
                            <p className="text-gray-500 text-sm text-center py-4">Historial vacío.</p>
                        ) : (
                            completedTrips.map(trip => (
                                <div key={trip.id} className="bg-gray-900 p-3 rounded-lg border border-gray-700">
                                    <div className="flex justify-between items-start mb-1">
                                        <span className="text-xs font-bold text-gray-400">#{trip.id} - {trip.passenger.firstName}</span>
                                        <span className="text-xs font-bold text-green-500 bg-green-500/10 px-2 py-0.5 rounded">Completado</span>
                                    </div>
                                    <p className="text-xs text-gray-300 truncate">A: {trip.dropoffAddress}</p>
                                    {trip.passengerRating && (
                                        <p className="text-xs text-yellow-500 mt-2">
                                            Recibiste: ⭐ {trip.passengerRating}
                                            {trip.ratingComment && <span className="block text-gray-500 italic mt-0.5">"{trip.ratingComment}"</span>}
                                        </p>
                                    )}
                                </div>
                            ))
                        )}
                    </div>
                </div>

            </div>
        </div>
    );
}