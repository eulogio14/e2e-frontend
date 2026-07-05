import React, {useState, useEffect} from "react";
import api from "../api/index";
import type {TripStatus, User, Trip} from "../types/index";

export default function PassengerDashboard() {
    const [profile, setProfile] = useState<User | null>(null);
    const [trips, setTrips] = useState<Trip[]>([]);
    const [selectedTrip, setSelectedTrip] = useState<Trip | null>(null);
    
    const [pickupAddress, setPickupAddress] = useState('');
    const [dropoffAddress, setDropoffAddress] = useState('');

    const [ratingValue, setRatingValue] = useState<number>(5);
    const [ratingComment, setRatingComment] = useState<string>('');

    const [error, setError] = useState<string | null>(null);
    const [loadingTripCreation, setLoadingTripCreation] = useState(false);

    useEffect(() => {
    const fetchInitialData = async () => {
      try {
        const [profileRes, tripsRes] = await Promise.all([
          api.get<User>('/users/me'),
          api.get<Trip[]>('/trips')
        ]);
        setProfile(profileRes.data);
        setTrips(tripsRes.data);
      } catch (err: unknown) {
        setError('Error al sincronizar con el servidor de Uber Clone.');
        console.error(err);
      }
    };
    fetchInitialData();
  }, []);

  // 2. SISTEMA DE POLLING CRÍTICO: Escucha cambios en el viaje activo cada 4 segundos
  useEffect(() => {
    // Cláusula de guarda: Si no hay viaje seleccionado, o ya terminó, abortamos el bucle
    if (!selectedTrip || selectedTrip.status === 'COMPLETED') return;

    const intervalId = setInterval(async () => {
      try {
        const response = await api.get<Trip>(`/trips/${selectedTrip.id}`);
        const updatedTrip = response.data;

        // Actualizamos el foco del detalle actual
        setSelectedTrip(updatedTrip);

        // Actualizamos de forma atómica el elemento dentro de la lista general
        setTrips((prevTrips) =>
          prevTrips.map((t) => (t.id === updatedTrip.id ? updatedTrip : t))
        );
      } catch (err: unknown) {
        console.error('Error en ciclo de Polling:', err);
      }
    }, 4000); // Frecuencia de refresco dentro del estándar DBP

    // Cleanup: Limpieza obligatoria del intervalo para evitar pérdidas de memoria (Memory Leaks)
    return () => clearInterval(intervalId);
  }, [selectedTrip]);

 

  // 3. Mutación: Solicitar un nuevo viaje
  const handleRequestTrip = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pickupAddress.trim() || !dropoffAddress.trim()) return;

    setLoadingTripCreation(true);
    setError(null);

    try {
      const response = await api.post<Trip>('/trips', {
        pickupAddress,
        dropoffAddress
      });
      const newTrip = response.data;

      // Agregamos el viaje al inicio de la lista y lo seleccionamos para activar el Polling
      setTrips((prev) => [newTrip, ...prev]);
      setSelectedTrip(newTrip);

      // Limpiamos formulario
      setPickupAddress('');
      setDropoffAddress('');
    } catch (err: unknown) {
      setError('No se pudo procesar la solicitud del viaje.');
      console.error(err);
    } finally {
      setLoadingTripCreation(false);
    }
  };

  // 4. Mutación: Enviar calificación al conductor asignado
  const handleSendRating = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTrip) return;

    try {
      const response = await api.post<Trip>(`/trips/${selectedTrip.id}/rate`, {
        rating: ratingValue,
        comment: ratingComment
      });
      const ratedTrip = response.data;

      // Actualizamos UI locales inmediatamente
      setSelectedTrip(ratedTrip);
      setTrips((prev) => prev.map((t) => (t.id === ratedTrip.id ? ratedTrip : t)));
      
      // Limpiamos campos de la reseña
      setRatingComment('');
    } catch (err: unknown) {
      setError('Error al registrar la calificación.');
      console.error(err);
    }
  };

  // Renderizador dinámico de estilos de badges según el estado del backend
  const renderStatusBadge = (status: TripStatus) => {
    const config = {
      PENDING: 'bg-yellow-100 text-yellow-800',
      IN_PROGRESS: 'bg-blue-100 text-blue-800',
      COMPLETED: 'bg-green-100 text-green-800'
    };
    return (
      <span className={`px-2 py-1 rounded text-xs font-bold ${config[status]}`}>
        {status}
      </span>
    );
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6 font-sans">
      {/* Header Perfil */}
      <div className="max-w-6xl mx-auto flex justify-between items-center mb-8 border-b pb-4">
        <div>
          <h1 className="text-3xl font-black tracking-tight">Uber Dashboard</h1>
          <p className="text-gray-500 text-sm">Pasajero: {profile?.firstName} {profile?.lastName} ({profile?.email})</p>
        </div>
        <button 
          onClick={() => { localStorage.clear(); window.location.href = '/'; }}
          className="text-red-500 font-bold hover:underline text-sm"
        >
          Cerrar Sesión
        </button>
      </div>

      {error && (
        <div className="max-w-6xl mx-auto bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-6">
          {error}
        </div>
      )}

      {/* Grid Principal */}
      <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* COLUMNA 1: Formulario de Solicitud */}
        <div className="bg-white p-6 rounded-xl shadow-sm border h-fit">
          <h2 className="text-xl font-bold mb-4">¿A dónde vamos?</h2>
          <form onSubmit={handleRequestTrip} className="flex flex-col gap-4">
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-gray-400 block mb-1">Punto de Origen</label>
              <input 
                type="text" placeholder="Ej. Av. Javier Prado 100" required
                className="w-full border p-2.5 rounded-lg focus:ring-2 focus:ring-black"
                value={pickupAddress} onChange={(e) => setPickupAddress(e.target.value)}
              />
            </div>
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-gray-400 block mb-1">Destino Final</label>
              <input 
                type="text" placeholder="Ej. Miraflores, Lima" required
                className="w-full border p-2.5 rounded-lg focus:ring-2 focus:ring-black"
                value={dropoffAddress} onChange={(e) => setDropoffAddress(e.target.value)}
              />
            </div>
            <button 
              type="submit" disabled={loadingTripCreation}
              className="bg-black text-white p-3 rounded-lg font-bold hover:bg-gray-900 transition disabled:opacity-50"
            >
              {loadingTripCreation ? 'Solicitando...' : 'Pedir Uber Ahora'}
            </button>
          </form>
        </div>

        {/* COLUMNA 2: Lista Historial de Viajes */}
        <div className="bg-white p-6 rounded-xl shadow-sm border">
          <h2 className="text-xl font-bold mb-4">Historial de Viajes</h2>
          <div className="flex flex-col gap-3 max-h-125 overflow-y-auto pr-1">
            {trips.length === 0 ? (
              <p className="text-gray-400 text-sm text-center py-8">No has realizado viajes aún.</p>
            ) : (
              trips.map((trip) => (
                <div 
                  key={trip.id}
                  onClick={() => setSelectedTrip(trip)}
                  className={`p-4 border rounded-xl cursor-pointer transition hover:border-black ${selectedTrip?.id === trip.id ? 'border-black bg-gray-50' : 'border-gray-200'}`}
                >
                  <div className="flex justify-between items-start mb-2">
                    <span className="font-bold text-sm text-gray-700">Viaje #{trip.id}</span>
                    {renderStatusBadge(trip.status)}
                  </div>
                  <p className="text-xs text-gray-600 truncate"><strong>A:</strong> {trip.dropoffAddress}</p>
                </div>
              ))
            )}
          </div>
        </div>

        {/* COLUMNA 3: Detalle de Viaje Seleccionado */}
        <div className="bg-white p-6 rounded-xl shadow-sm border">
          <h2 className="text-xl font-bold mb-4">Detalle de Solicitud</h2>
          {selectedTrip ? (
            <div className="flex flex-col gap-4">
              <div className="border-b pb-3">
                <p className="text-sm text-gray-600 mb-1"><strong>Origen:</strong> {selectedTrip.pickupAddress}</p>
                <p className="text-sm text-gray-600 mb-1"><strong>Destino:</strong> {selectedTrip.dropoffAddress}</p>
                <div className="mt-2 flex items-center gap-2">
                  <span className="text-xs text-gray-400">Estado actual:</span>
                  {renderStatusBadge(selectedTrip.status)}
                </div>
              </div>

              {/* Lógica de Conductor Asignado */}
              <div className="bg-gray-50 p-4 rounded-xl border">
                <h3 className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-2">Conductor asignado</h3>
                {selectedTrip.driver ? (
                  <div>
                    <p className="font-bold text-base text-gray-800">
                      {selectedTrip.driver.firstName} {selectedTrip.driver.lastName}
                    </p>
                    <p className="text-xs text-yellow-600 font-semibold mt-0.5">
                      ⭐ {selectedTrip.driver.rating.toFixed(1)} / 5.0
                    </p>
                  </div>
                ) : (
                  <div className="flex items-center gap-2 py-1">
                    <span className="animate-ping h-2 w-2 rounded-full bg-yellow-400"></span>
                    <p className="text-sm text-yellow-700 font-medium">Buscando conductor en la zona...</p>
                  </div>
                )}
              </div>

              {/* PANEL DE CALIFICACIÓN (Solo si está COMPLETED y no ha sido calificado) */}
              {selectedTrip.status === 'COMPLETED' && selectedTrip.passengerRating === null && (
                <form onSubmit={handleSendRating} className="bg-yellow-50/50 p-4 rounded-xl border border-yellow-100 flex flex-col gap-3 mt-2">
                  <h3 className="text-sm font-bold text-yellow-900">Califica tu experiencia</h3>
                  <div>
                    <label className="text-xs text-gray-500 block mb-1">Estrellas</label>
                    <select 
                      className="w-full border p-2 rounded-md bg-white text-sm"
                      value={ratingValue} onChange={(e) => setRatingValue(Number(e.target.value))}
                    >
                      <option value={5}>⭐⭐⭐⭐⭐ (5 - Excelente)</option>
                      <option value={4}>⭐⭐⭐⭐ (4 - Bueno)</option>
                      <option value={3}>⭐⭐⭐ (3 - Regular)</option>
                      <option value={2}>⭐⭐ (2 - Malo)</option>
                      <option value={1}>⭐ (1 - Pésimo)</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-xs text-gray-500 block mb-1">Comentario (Opcional)</label>
                    <textarea 
                      placeholder="Cuéntanos más sobre el servicio..."
                      className="w-full border p-2 rounded-md text-sm bg-white" rows={2}
                      value={ratingComment} onChange={(e) => setRatingComment(e.target.value)}
                    />
                  </div>
                  <button type="submit" className="bg-yellow-600 text-white p-2 rounded-md text-xs font-bold hover:bg-yellow-700 transition">
                    Enviar Reseña Oficial
                  </button>
                </form>
              )}

              {/* Si ya fue calificado anteriormente */}
              {selectedTrip.passengerRating !== null && (
                <div className="bg-green-50 p-4 rounded-xl border border-green-100 text-sm">
                  <p className="text-green-800 font-bold mb-1">Tu calificación registrada:</p>
                  <p className="text-gray-700">⭐ {selectedTrip.passengerRating} / 5</p>
                  {selectedTrip.ratingComment && (
                    <p className="text-gray-500 text-xs italic mt-1">"{selectedTrip.ratingComment}"</p>
                  )}
                </div>
              )}
            </div>
          ) : (
            <p className="text-gray-400 text-sm text-center py-12 border border-dashed rounded-xl">
              Selecciona un viaje del historial para ver el estado de su ciclo de vida en tiempo real.
            </p>
          )}
        </div>

      </div>
    </div>
  );
}