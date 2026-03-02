
import React, { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { supabase } from '../utils/supabase';
import { Artisan } from '../types';

const Search: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [artisans, setArtisans] = useState<Artisan[]>([]);
  const [loading, setLoading] = useState(true);
  const [userLocation, setUserLocation] = useState<{lat: number, lng: number} | null>(null);
  const [filters, setFilters] = useState({
    speciality: searchParams.get('category') || 'Électricité',
    city: 'Dakar',
    priceRange: 'all',
    sortByDistance: false
  });

  const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
    const R = 6371; // Radius of the earth in km
    const dLat = deg2rad(lat2 - lat1);
    const dLon = deg2rad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(deg2rad(lat1)) * Math.cos(deg2rad(lat2)) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const d = R * c; // Distance in km
    return d;
  };

  const deg2rad = (deg: number) => {
    return deg * (Math.PI / 180);
  };

  const handleGetLocation = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition((pos) => {
      setUserLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude });
      setFilters(prev => ({ ...prev, sortByDistance: true }));
    });
  };

  const isServiceAvailable = filters.speciality === 'Électricité' && filters.city === 'Dakar';

  const fetchArtisans = async () => {
    if (!isServiceAvailable) {
      setLoading(false);
      setArtisans([]);
      return;
    }

    setLoading(true);
    let query = supabase
      .from('artisans')
      .select(`
        *,
        profile:user_id (*)
      `)
      .eq('speciality', 'Électricité')
      .eq('city', 'Dakar');

    if (filters.priceRange === 'low') query = query.lt('hourly_rate', 15000);
    if (filters.priceRange === 'high') query = query.gte('hourly_rate', 15000);

    const { data, error } = await query;
    if (!error && data) {
      let results = data as any[];
      
      if (userLocation && filters.sortByDistance) {
        results = results.map(art => ({
          ...art,
          distance: art.latitude && art.longitude ? calculateDistance(userLocation.lat, userLocation.lng, art.latitude, art.longitude) : null
        })).sort((a, b) => {
          if (a.distance === null) return 1;
          if (b.distance === null) return -1;
          return a.distance - b.distance;
        });
      }
      
      setArtisans(results);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchArtisans();
  }, [filters]);

  const handleFilterChange = (e: React.ChangeEvent<HTMLSelectElement | HTMLInputElement>) => {
    const { name, value } = e.target;
    setFilters(prev => ({ ...prev, [name]: value }));
    if (name === 'speciality') {
      setSearchParams({ category: value });
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
      <div className="flex flex-col lg:flex-row gap-12">
        {/* Filters Sidebar */}
        <div className="w-full lg:w-80 space-y-10">
          <div className="glass p-8 rounded-[32px] sticky top-28 border-white/5">
            <h3 className="text-xl font-bold mb-8 text-white flex items-center gap-3 font-display">
              <span className="material-symbols-outlined text-blue-500">tune</span>
              Filtres
            </h3>
            
            <div className="space-y-8">
              <div>
                <label className="block text-[10px] font-black text-stone-500 uppercase tracking-widest mb-3">Corps de métier</label>
                <select 
                  name="speciality"
                  value={filters.speciality}
                  onChange={handleFilterChange}
                  className={`w-full p-4 bg-white/5 border rounded-2xl outline-none text-white transition-all appearance-none text-sm ${filters.speciality !== 'Électricité' ? 'border-blue-500/20' : 'border-white/10'}`}
                >
                  <option value="Électricité" className="bg-stone-900 text-amber-400">⚡ Électricité (Actif)</option>
                  <option value="Plomberie" className="bg-stone-900">🚰 Plomberie (Bientôt)</option>
                  <option value="Maçonnerie" className="bg-stone-900">🏗️ Maçonnerie (Bientôt)</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-black text-stone-500 uppercase tracking-widest mb-3">Budget / h</label>
                <select 
                  name="priceRange"
                  value={filters.priceRange}
                  onChange={handleFilterChange}
                  className="w-full p-4 bg-white/5 border border-white/10 rounded-2xl outline-none text-white text-sm"
                >
                  <option value="all" className="bg-stone-900">Tous les tarifs</option>
                  <option value="low" className="bg-stone-900">Moins de 15.000 CFA</option>
                  <option value="high" className="bg-stone-900">Plus de 15.000 CFA</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-black text-stone-500 uppercase tracking-widest mb-3">Ville</label>
                <select 
                  name="city"
                  value={filters.city}
                  onChange={handleFilterChange}
                  className={`w-full p-4 bg-white/5 border rounded-2xl outline-none text-white transition-all appearance-none text-sm ${filters.city !== 'Dakar' ? 'border-blue-500/20' : 'border-white/10'}`}
                >
                  <option value="Dakar" className="bg-stone-900">Dakar</option>
                  <option value="Thiès" className="bg-stone-900">Thiès (Bientôt)</option>
                </select>
              </div>

              <div className="pt-4">
                <button 
                  onClick={handleGetLocation}
                  className={`w-full py-4 rounded-2xl font-bold text-[10px] uppercase tracking-widest transition-all flex items-center justify-center gap-2 border ${userLocation ? 'bg-blue-600 text-white border-blue-600 shadow-lg shadow-blue-900/20' : 'bg-white/5 text-stone-400 border-white/10 hover:border-white/20'}`}
                >
                  <span className="material-symbols-outlined text-sm">my_location</span>
                  {userLocation ? 'Localisation Active' : 'Me localiser'}
                </button>
                {userLocation && (
                  <p className="mt-2 text-[9px] text-emerald-400 font-black uppercase text-center tracking-widest">Trié par proximité</p>
                )}
              </div>

              {!isServiceAvailable && (
                <div className="p-4 bg-blue-500/5 border border-blue-500/10 rounded-2xl text-[9px] font-black text-blue-400 uppercase tracking-widest leading-relaxed text-center">
                   Expansion en cours vers votre secteur.
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Results */}
        <div className="flex-grow">
          <div className="mb-12 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6">
            <h2 className="text-3xl font-bold text-white tracking-tight font-display">
              {loading ? 'Recherche...' : !isServiceAvailable ? 'Services Indisponibles' : `${artisans.length} Électriciens à Dakar`}
            </h2>
            {isServiceAvailable && (
              <div className="flex gap-2 p-1 bg-white/5 rounded-xl border border-white/5">
                <button className="px-4 py-2 text-[10px] font-black uppercase text-white bg-blue-600 rounded-lg">Grille</button>
                <button className="px-4 py-2 text-[10px] font-black uppercase text-stone-500 hover:text-white transition-colors">Carte</button>
              </div>
            )}
          </div>

          {!isServiceAvailable ? (
            <div className="py-32 text-center glass rounded-[48px] border border-white/5 relative">
                <h3 className="text-2xl font-bold text-white mb-4">Service Bientôt Disponible</h3>
                <p className="text-stone-500 max-w-sm mx-auto mb-10 leading-relaxed uppercase text-[10px] font-black tracking-widest">
                  Nous privilégions la qualité sur la quantité. Nos experts électriciens de Dakar sont les seuls actifs pour le moment.
                </p>
                <button 
                  onClick={() => setFilters({ ...filters, speciality: 'Électricité', city: 'Dakar' })}
                  className="px-10 py-4 bg-white text-black rounded-2xl font-bold hover:bg-stone-200 transition-all shadow-xl"
                >
                  Découvrir nos électriciens
                </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {loading ? (
                [1, 2, 3, 4].map(i => (
                  <div key={i} className="h-80 bg-white/5 animate-pulse rounded-[32px] border border-white/5"></div>
                ))
              ) : artisans.length > 0 ? (
                artisans.map(artisan => (
                  <Link key={artisan.id} to={`/artisan/${artisan.id}`} className="group glass p-8 rounded-[32px] hover:border-blue-500/40 transition-all flex flex-col gap-8 relative">
                    <div className="flex gap-6 items-start">
                      <div className="w-24 h-24 flex-shrink-0 relative">
                          <img 
                            src={artisan.profile?.avatar_url || `https://api.dicebear.com/7.x/initials/svg?seed=${artisan.profile?.full_name}&backgroundColor=3b82f6`} 
                            className="w-full h-full object-cover rounded-2xl" 
                            alt={artisan.profile?.full_name} 
                          />
                          <div className={`absolute -top-1 -right-1 w-4 h-4 rounded-full border-2 border-black ${artisan.is_available ? 'bg-emerald-500' : 'bg-stone-500'}`}></div>
                      </div>
                      
                      <div className="flex-grow space-y-3">
                          <div className="flex justify-between items-start">
                              <div>
                                  <div className="flex items-center gap-2 mb-1">
                                    <span className="text-blue-400 font-bold text-sm font-display">{artisan.profile?.full_name}</span>
                                    {artisan.is_verified && <span className="material-symbols-outlined text-blue-500 text-sm">verified</span>}
                                  </div>
                                  <div className="flex items-center gap-2 text-[10px] font-black text-stone-500 uppercase tracking-widest">
                                    <span className="material-symbols-outlined text-xs">location_on</span>
                                    {artisan.city}
                                    {(artisan as any).distance !== undefined && (artisan as any).distance !== null && (
                                      <span className="text-blue-400 ml-2">
                                        • {(artisan as any).distance.toFixed(1)} km
                                      </span>
                                    )}
                                  </div>
                              </div>
                              <div className="flex items-center gap-1 font-bold text-amber-500 bg-amber-500/10 px-2 py-1 rounded-lg">
                                  <span className="material-symbols-outlined fill-1 text-xs">star</span>
                                  <span className="text-xs">{Number(artisan.rating).toFixed(1)}</span>
                              </div>
                          </div>
                      </div>
                    </div>

                    <p className="text-stone-400 text-sm leading-relaxed line-clamp-2">
                      {artisan.description || "Électricien certifié avec plus de 10 ans d'expérience. Spécialiste en dépannage urgent et installations domestiques."}
                    </p>
                    
                    <div className="pt-6 border-t border-white/5 flex justify-between items-center">
                      <div>
                        <div className="text-[9px] font-black text-stone-600 uppercase tracking-widest">Tarif Moyen</div>
                        <div className="text-white font-black text-lg">
                          {artisan.hourly_rate ? `${artisan.hourly_rate.toLocaleString()} CFA` : 'Sur devis'}
                        </div>
                      </div>
                      <button className="px-6 py-3 bg-blue-600/10 text-blue-400 border border-blue-600/30 rounded-xl text-[10px] font-black uppercase tracking-widest group-hover:bg-blue-600 group-hover:text-white transition-all">
                        Réserver
                      </button>
                    </div>
                  </Link>
                ))
              ) : (
                <div className="col-span-full py-32 text-center glass rounded-[40px]">
                  <p className="text-xl text-stone-500 font-display">Aucun artisan ne correspond à vos filtres.</p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Search;
