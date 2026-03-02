
import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { supabase } from '../utils/supabase';
import { Artisan, Service, Review } from '../types';

const ArtisanProfile: React.FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [artisan, setArtisan] = useState<Artisan | null>(null);
  const [services, setServices] = useState<Service[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [bookingLoading, setBookingLoading] = useState<string | null>(null);
  const [userLocation, setUserLocation] = useState<{lat: number, lng: number} | null>(null);

  useEffect(() => {
    // Get user location for distance calculation
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition((pos) => {
        setUserLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude });
      });
    }

    const fetchProfile = async () => {
      if (!id) return;
      
      const { data: artData, error: artError } = await supabase
        .from('artisans')
        .select(`*, profile:user_id (*)`)
        .eq('id', id)
        .single();

      if (!artError && artData) {
        setArtisan(artData as any);
        const { data: servData } = await supabase
          .from('services')
          .select('*')
          .eq('artisan_id', id);
        if (servData) setServices(servData);

        // Fetch reviews
        const { data: revData } = await supabase
          .from('reviews')
          .select('*, client:client_id (*)')
          .eq('artisan_id', id)
          .order('created_at', { ascending: false });
        if (revData) setReviews(revData as any);
      }
      setLoading(false);
    };
    fetchProfile();
  }, [id]);

  const handleBooking = async (serviceId?: string, price?: number) => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      navigate('/connexion');
      return;
    }

    setBookingLoading(serviceId || 'general');
    try {
      // ÉTAPE DE SÉCURITÉ : Vérifier si le profil existe dans la table 'profiles'
      const { data: existingProfile } = await supabase
        .from('profiles')
        .select('id')
        .eq('id', session.user.id)
        .single();

      if (!existingProfile) {
        // Création "à la volée" si le profil est manquant (auto-réparation)
        const { error: profileError } = await supabase
          .from('profiles')
          .insert([{
            id: session.user.id,
            email: session.user.email,
            full_name: session.user.user_metadata?.full_name || 'Client SamaTech',
            user_type: session.user.user_metadata?.user_type || 'client'
          }]);
        
        if (profileError) throw new Error("Impossible de synchroniser votre profil : " + profileError.message);
      }

      // Insertion de la réservation
      const { error } = await supabase.from('reservations').insert([{
        client_id: session.user.id,
        artisan_id: artisan?.id,
        service_id: serviceId,
        total_price: price || artisan?.hourly_rate,
        status: 'pending',
        reservation_date: new Date().toISOString(),
        payment_status: 'unpaid',
        address: 'À préciser par le client'
      }]);

      if (error) throw error;
      
      // Notify the artisan
      if (artisan?.user_id) {
        await supabase.from('notifications').insert([{
          user_id: artisan.user_id,
          title: 'Nouvelle Demande',
          content: `Un client a demandé une intervention pour ${artisan.speciality}.`,
          type: 'reservation'
        }]);
      }
      
      alert("Demande d'intervention envoyée avec succès !");
      navigate('/dashboard');
    } catch (err: any) {
      console.error("Erreur détaillée:", err);
      alert("Erreur lors de la réservation : " + (err.message || "Problème de connexion à la base de données."));
    } finally {
      setBookingLoading(null);
    }
  };

  if (loading) return <div className="p-32 text-center text-stone-500 animate-pulse uppercase tracking-widest font-bold">Synchronisation Node Expert...</div>;
  if (!artisan) return <div className="p-32 text-center text-stone-500 font-display text-2xl">Expert introuvable sur le réseau.</div>;

  const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
    const R = 6371;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
              Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  };

  const distance = userLocation && artisan.latitude && artisan.longitude 
    ? calculateDistance(userLocation.lat, userLocation.lng, artisan.latitude, artisan.longitude)
    : null;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
        <div className="lg:col-span-2 space-y-12">
          <div className="glass p-10 rounded-[40px] relative overflow-hidden">
            <div className="absolute top-0 right-0 w-64 h-64 bg-blue-600/5 rounded-full blur-3xl -z-10"></div>
            
            <div className="flex flex-col sm:flex-row gap-10 items-start">
              <div className="relative">
                <img 
                    src={artisan.profile?.avatar_url || `https://api.dicebear.com/7.x/initials/svg?seed=${artisan.profile?.full_name}&backgroundColor=3b82f6`} 
                    className="w-40 h-40 rounded-[32px] object-cover shadow-2xl border-4 border-white/5" 
                    alt={artisan.profile?.full_name} 
                />
                <div className={`absolute -top-2 -right-2 w-6 h-6 rounded-full border-4 border-black ${artisan.is_available ? 'bg-emerald-500' : 'bg-stone-600'}`}></div>
              </div>

              <div className="flex-grow space-y-6">
                <div>
                  <div className="flex flex-wrap items-center gap-4 mb-2">
                    <h1 className="text-5xl font-bold font-display text-white tracking-tight">{artisan.profile?.full_name}</h1>
                    {artisan.is_verified && (
                      <span className="material-symbols-outlined text-blue-500 text-3xl">verified</span>
                    )}
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="px-3 py-1 bg-blue-500/10 text-blue-400 rounded-lg text-[10px] font-black uppercase tracking-widest border border-blue-500/20">
                      {artisan.speciality}
                    </span>
                    <span className="text-stone-500 text-xs font-bold uppercase tracking-widest">• {artisan.city}</span>
                    {distance !== null && (
                      <span className="text-blue-500 text-xs font-bold uppercase tracking-widest">• À {distance.toFixed(1)} km</span>
                    )}
                  </div>
                </div>
                
                <div className="flex gap-10">
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-amber-500 fill-1">star</span>
                    <span className="text-xl font-black text-white">{Number(artisan.rating).toFixed(1)}</span>
                    <span className="text-stone-600 text-[10px] font-bold uppercase">({artisan.total_reviews} avis)</span>
                  </div>
                </div>

                <div className="flex gap-4 pt-6">
                  <button 
                    onClick={() => handleBooking()}
                    disabled={!!bookingLoading}
                    className="flex-grow sm:flex-grow-0 px-10 py-5 bg-blue-600 text-white rounded-2xl font-bold hover:bg-blue-500 transition-all flex items-center justify-center gap-3 shadow-xl shadow-blue-900/30 active:scale-95 disabled:opacity-50"
                  >
                    {bookingLoading === 'general' ? <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></span> : <span className="material-symbols-outlined">bolt</span>}
                    {bookingLoading === 'general' ? 'Traitement...' : 'Intervention Rapide'}
                  </button>
                  <Link 
                    to={`/chat/${artisan.user_id}`}
                    className="px-6 py-5 glass text-white rounded-2xl font-bold hover:bg-white/10 transition-all border border-white/10 flex items-center justify-center gap-2"
                  >
                    <span className="material-symbols-outlined">chat</span>
                    Message
                  </Link>
                </div>
              </div>
            </div>

            <div className="mt-16 pt-16 border-t border-white/5">
              <h2 className="text-[10px] font-black text-stone-500 uppercase tracking-[0.3em] mb-8">Expertise & Parcours</h2>
              <p className="text-stone-300 leading-relaxed text-lg font-light italic">
                "{artisan.description || `Technicien spécialisé en ${artisan.speciality} opérant sur la zone de ${artisan.city}. Engagement total sur la qualité des finitions et le respect des normes de sécurité.`}"
              </p>
            </div>
          </div>

          <div className="space-y-8">
            <h2 className="text-2xl font-bold text-white font-display flex items-center gap-3">
               <span className="material-symbols-outlined text-blue-500">inventory_2</span>
               Services Tarifés
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {services.length > 0 ? services.map(service => (
                <div key={service.id} className="p-8 glass rounded-[32px] hover:border-blue-500/30 transition-all group flex flex-col justify-between">
                  <div>
                    <div className="flex justify-between items-start mb-4">
                        <h3 className="font-bold text-xl text-white group-hover:text-blue-400 transition-colors">{service.name}</h3>
                        <div className="text-blue-400 font-black text-xl">{service.price?.toLocaleString()} CFA</div>
                    </div>
                    <p className="text-stone-500 text-sm mb-8 leading-relaxed">{service.description}</p>
                  </div>
                  <div className="flex items-center justify-between pt-6 border-t border-white/5">
                    <div className="flex items-center gap-2 text-stone-600 text-[10px] font-black uppercase tracking-widest">
                        <span className="material-symbols-outlined text-base">timer</span>
                        {service.duration_minutes || 60} MIN
                    </div>
                    <button 
                      onClick={() => handleBooking(service.id, service.price)}
                      disabled={!!bookingLoading}
                      className="text-blue-400 text-xs font-bold hover:text-white transition-colors uppercase tracking-widest flex items-center gap-2"
                    >
                      {bookingLoading === service.id ? '...' : 'Réserver'} 
                      <span className="material-symbols-outlined text-sm">chevron_right</span>
                    </button>
                  </div>
                </div>
              )) : (
                <div className="col-span-full p-12 glass rounded-3xl border-dashed border-white/10 text-center">
                    <p className="text-stone-600 font-bold uppercase tracking-widest text-xs">Tarifs personnalisés sur devis uniquement pour ce profil.</p>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="space-y-8">
          <div className="bg-white/5 border border-white/10 p-10 rounded-[40px] sticky top-28 overflow-hidden">
            <div className="absolute -top-10 -right-10 w-40 h-40 bg-blue-600/10 rounded-full blur-3xl"></div>
            <h3 className="text-xl font-bold mb-10 text-white tracking-tight flex items-center gap-3">
                <span className="material-symbols-outlined text-blue-500">analytics</span>
                Métriques Node
            </h3>
            <div className="space-y-8">
              <div className="flex items-center gap-5">
                <div className="w-12 h-12 bg-blue-500/10 rounded-2xl flex items-center justify-center text-blue-400 border border-blue-500/20">
                    <span className="material-symbols-outlined">history_edu</span>
                </div>
                <div>
                  <div className="font-bold text-white">{artisan.experience_years || 3}+ Ans d'Exp.</div>
                  <div className="text-stone-600 text-[10px] uppercase font-bold tracking-widest tracking-tighter">Secteur opérationnel</div>
                </div>
              </div>
              <div className="flex items-center gap-5">
                <div className="w-12 h-12 bg-emerald-500/10 rounded-2xl flex items-center justify-center text-emerald-400 border border-emerald-500/20">
                    <span className="material-symbols-outlined">verified</span>
                </div>
                <div>
                  <div className="font-bold text-white">Full Security</div>
                  <div className="text-stone-600 text-[10px] uppercase font-bold tracking-widest tracking-tighter">Identité confirmée</div>
                </div>
              </div>
              <div className="flex items-center gap-5">
                <div className="w-12 h-12 bg-amber-500/10 rounded-2xl flex items-center justify-center text-amber-400 border border-amber-500/20">
                    <span className="material-symbols-outlined">payments</span>
                </div>
                <div>
                  <div className="font-bold text-white">{artisan.hourly_rate?.toLocaleString() || '--'} CFA / h</div>
                  <div className="text-stone-600 text-[10px] uppercase font-bold tracking-widest tracking-tighter">Tarif de base estimé</div>
                </div>
              </div>
            </div>
            
            <div className="mt-12 pt-10 border-t border-white/5">
                <p className="text-[10px] font-black text-stone-600 uppercase tracking-widest mb-6">Retours Clients ({reviews.length})</p>
                <div className="space-y-6">
                  {reviews.length > 0 ? reviews.slice(0, 3).map(review => (
                    <div key={review.id} className="space-y-4">
                      <div className="bg-white/5 p-6 rounded-2xl border border-white/5 italic text-sm text-stone-400 leading-relaxed">
                        "{review.comment || "Aucun commentaire laissé."}"
                      </div>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-blue-600/20 border border-blue-600/40 flex items-center justify-center text-[10px] text-blue-400 font-bold overflow-hidden">
                            {review.client?.avatar_url ? (
                              <img src={review.client.avatar_url} alt="" className="w-full h-full object-cover" />
                            ) : (
                              review.client?.full_name?.substring(0, 2).toUpperCase() || 'CL'
                            )}
                          </div>
                          <span className="text-[10px] font-black text-white uppercase tracking-widest">{review.client?.full_name}</span>
                        </div>
                        <div className="flex items-center gap-1 text-amber-500">
                          <span className="material-symbols-outlined text-xs fill-1">star</span>
                          <span className="text-[10px] font-bold">{review.rating}</span>
                        </div>
                      </div>
                    </div>
                  )) : (
                    <div className="text-stone-600 text-[10px] font-black uppercase tracking-widest text-center py-4 italic">
                      Aucun avis pour le moment.
                    </div>
                  )}
                </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ArtisanProfile;
