
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../utils/supabase';
import { Profile, Artisan, Service } from '../types';

const ProfileSettings: React.FC = () => {
  const navigate = useNavigate();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [artisan, setArtisan] = useState<Artisan | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Form states
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  
  // Artisan specific
  const [description, setDescription] = useState('');
  const [hourlyRate, setHourlyRate] = useState<number | string>('');
  const [city, setCity] = useState('');
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [services, setServices] = useState<Service[]>([]);
  const [newService, setNewService] = useState({ name: '', price: '' });
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  useEffect(() => {
    const fetchProfile = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        navigate('/connexion');
        return;
      }

      const { data: profileData } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', session.user.id)
        .single();

      if (profileData) {
        setProfile(profileData);
        setFullName(profileData.full_name || '');
        setPhone(profileData.phone || '');
        setAvatarUrl(profileData.avatar_url || '');

        if (profileData.user_type === 'artisan') {
          const { data: artisanData } = await supabase
            .from('artisans')
            .select('*')
            .eq('user_id', session.user.id)
            .single();
          
          if (artisanData) {
            setArtisan(artisanData);
            setDescription(artisanData.description || '');
            setHourlyRate(artisanData.hourly_rate || '');
            setCity(artisanData.city || '');
            setLatitude(artisanData.latitude || null);
            setLongitude(artisanData.longitude || null);

            // Fetch services
            const { data: servicesData } = await supabase
              .from('services')
              .select('*')
              .eq('artisan_id', artisanData.id);
            if (servicesData) setServices(servicesData);
          }
        }
      }
      setLoading(false);
    };

    fetchProfile();
  }, [navigate]);

  const handleAddService = async () => {
    if (!newService.name || !newService.price || !artisan) return;
    
    setSaving(true);
    const { data, error } = await supabase
      .from('services')
      .insert({
        artisan_id: artisan.id,
        name: newService.name,
        price: Number(newService.price),
        is_active: true
      })
      .select()
      .single();

    if (!error && data) {
      setServices([...services, data]);
      setNewService({ name: '', price: '' });
      setSuccess("Service ajouté !");
      setTimeout(() => setSuccess(null), 2000);
    } else {
      setError("Erreur lors de l'ajout du service.");
    }
    setSaving(false);
  };

  const handleDeleteService = async (id: string) => {
    const { error } = await supabase
      .from('services')
      .delete()
      .eq('id', id);

    if (!error) {
      setServices(services.filter(s => s.id !== id));
    }
  };

  const handleGetLocation = () => {
    if (!navigator.geolocation) {
      setError("La géolocalisation n'est pas supportée par votre navigateur.");
      return;
    }

    setSaving(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLatitude(position.coords.latitude);
        setLongitude(position.coords.longitude);
        setSaving(false);
        setSuccess("Position récupérée avec succès ! N'oubliez pas d'enregistrer.");
        setTimeout(() => setSuccess(null), 3000);
      },
      (err) => {
        setError("Impossible de récupérer votre position : " + err.message);
        setSaving(false);
      }
    );
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setSaving(true);
    setError(null);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error("Session expirée");

      const fileExt = file.name.split('.').pop();
      const fileName = `${session.user.id}-${Math.random()}.${fileExt}`;
      const filePath = `avatars/${fileName}`;

      // Upload to Supabase Storage
      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(filePath, file);

      if (uploadError) {
        // If bucket doesn't exist, we might get an error. 
        // Fallback to base64 for demo purposes if storage is not set up
        const reader = new FileReader();
        reader.onloadend = () => {
          setAvatarUrl(reader.result as string);
          setSaving(false);
        };
        reader.readAsDataURL(file);
        return;
      }

      const { data: { publicUrl } } = supabase.storage
        .from('avatars')
        .getPublicUrl(filePath);

      setAvatarUrl(publicUrl);
    } catch (err: any) {
      setError("Erreur lors de l'envoi de l'image. Utilisation du mode local.");
      // Fallback
      const reader = new FileReader();
      reader.onloadend = () => {
        setAvatarUrl(reader.result as string);
        setSaving(false);
      };
      reader.readAsDataURL(file);
    } finally {
      setSaving(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSuccess(null);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error("Session expirée");

      // 1. Update Profile
      const { error: profileError } = await supabase
        .from('profiles')
        .update({
          full_name: fullName,
          phone: phone,
          avatar_url: avatarUrl
        })
        .eq('id', session.user.id);

      if (profileError) throw profileError;

      // 2. Update Artisan data if applicable
      if (profile?.user_type === 'artisan') {
        const { error: artisanError } = await supabase
          .from('artisans')
          .update({
            description: description,
            hourly_rate: hourlyRate === '' ? null : Number(hourlyRate),
            city: city,
            latitude: latitude,
            longitude: longitude
          })
          .eq('user_id', session.user.id);

        if (artisanError) throw artisanError;
      }

      setSuccess("Profil mis à jour avec succès !");
      setTimeout(() => setSuccess(null), 3000);
    } catch (err: any) {
      setError(err.message || "Erreur lors de la mise à jour.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-black">
      <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
    </div>
  );

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
      <div className="mb-12">
        <button 
          onClick={() => navigate('/dashboard')}
          className="flex items-center gap-2 text-stone-500 hover:text-white transition-colors mb-6 text-xs font-black uppercase tracking-widest"
        >
          <span className="material-symbols-outlined text-sm">arrow_back</span>
          Retour au Dashboard
        </button>
        <h1 className="text-4xl font-bold font-display text-white tracking-tight">Paramètres du Profil</h1>
        <p className="text-stone-500">Gérez vos informations personnelles et professionnelles.</p>
      </div>

      <form onSubmit={handleSave} className="space-y-8">
        <div className="glass p-10 rounded-[40px] border border-white/5 space-y-8">
          <div className="flex flex-col md:flex-row gap-10 items-start">
            <div className="relative group cursor-pointer" onClick={() => fileInputRef.current?.click()}>
              <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleFileUpload} 
                accept="image/*" 
                className="hidden" 
              />
              <div className="w-32 h-32 rounded-[32px] overflow-hidden bg-blue-500/10 border-2 border-white/5 group-hover:border-blue-500/50 transition-all">
                <img 
                  src={avatarUrl || `https://api.dicebear.com/7.x/initials/svg?seed=${fullName}&backgroundColor=3b82f6`} 
                  alt={fullName} 
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="absolute -bottom-2 -right-2 w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center text-white shadow-lg group-hover:scale-110 transition-transform">
                <span className="material-symbols-outlined text-sm">photo_camera</span>
              </div>
            </div>

            <div className="flex-grow space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-[10px] font-black text-stone-500 uppercase tracking-widest mb-2">Nom Complet</label>
                  <input 
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full p-4 bg-white/5 border border-white/10 rounded-2xl outline-none focus:ring-1 focus:ring-blue-500 text-white text-sm"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-black text-stone-500 uppercase tracking-widest mb-2">Téléphone</label>
                  <input 
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full p-4 bg-white/5 border border-white/10 rounded-2xl outline-none focus:ring-1 focus:ring-blue-500 text-white text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[10px] font-black text-stone-500 uppercase tracking-widest mb-2">URL de l'Avatar</label>
                <input 
                  type="url"
                  value={avatarUrl}
                  onChange={(e) => setAvatarUrl(e.target.value)}
                  placeholder="https://votre-image.jpg"
                  className="w-full p-4 bg-white/5 border border-white/10 rounded-2xl outline-none focus:ring-1 focus:ring-blue-500 text-white text-sm"
                />
              </div>
            </div>
          </div>
        </div>

        {profile?.user_type === 'artisan' && (
          <div className="glass p-10 rounded-[40px] border border-white/5 space-y-8">
            <h3 className="text-xl font-bold text-white font-display flex items-center gap-3">
              <span className="material-symbols-outlined text-blue-500">engineering</span>
              Informations Professionnelles
            </h3>
            <div className="space-y-6">
              <div>
                <label className="block text-[10px] font-black text-stone-500 uppercase tracking-widest mb-2">Description / Bio</label>
                <textarea 
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full h-32 bg-white/5 border border-white/10 rounded-2xl p-4 outline-none focus:ring-1 focus:ring-blue-500 text-white text-sm resize-none"
                  placeholder="Décrivez votre expertise..."
                ></textarea>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-[10px] font-black text-stone-500 uppercase tracking-widest mb-2">Tarif Horaire (CFA)</label>
                  <input 
                    type="number"
                    value={hourlyRate}
                    onChange={(e) => setHourlyRate(e.target.value)}
                    className="w-full p-4 bg-white/5 border border-white/10 rounded-2xl outline-none focus:ring-1 focus:ring-blue-500 text-white text-sm"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-black text-stone-500 uppercase tracking-widest mb-2">Ville</label>
                  <input 
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full p-4 bg-white/5 border border-white/10 rounded-2xl outline-none focus:ring-1 focus:ring-blue-500 text-white text-sm"
                  />
                </div>
              </div>
              
              <div className="pt-4">
                <label className="block text-[10px] font-black text-stone-500 uppercase tracking-widest mb-4">Position Géographique</label>
                <div className="flex flex-col sm:flex-row gap-4 items-center">
                  <button 
                    type="button"
                    onClick={handleGetLocation}
                    className="w-full sm:w-auto px-6 py-3 bg-blue-600/10 text-blue-400 border border-blue-600/30 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-blue-600 hover:text-white transition-all flex items-center justify-center gap-2"
                  >
                    <span className="material-symbols-outlined text-sm">my_location</span>
                    Me localiser précisément
                  </button>
                  {latitude && longitude && (
                    <div className="text-[10px] text-emerald-400 font-black uppercase tracking-widest flex items-center gap-2">
                      <span className="material-symbols-outlined text-sm">check_circle</span>
                      Coordonnées capturées ({latitude.toFixed(4)}, {longitude.toFixed(4)})
                    </div>
                  )}
                </div>
                <p className="mt-2 text-[9px] text-stone-600 uppercase font-bold">Ceci permet aux clients de vous trouver par proximité.</p>
              </div>
            </div>
          </div>
        )}

        {profile?.user_type === 'artisan' && (
          <div className="glass p-10 rounded-[40px] border border-white/5 space-y-8">
            <h3 className="text-xl font-bold text-white font-display flex items-center gap-3">
              <span className="material-symbols-outlined text-blue-500">list_alt</span>
              Mes Services
            </h3>
            
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <input 
                    type="text"
                    placeholder="Nom du service (ex: Installation disjoncteur)"
                    value={newService.name}
                    onChange={(e) => setNewService({ ...newService, name: e.target.value })}
                    className="w-full p-4 bg-white/5 border border-white/10 rounded-2xl outline-none focus:ring-1 focus:ring-blue-500 text-white text-sm"
                  />
                </div>
                <div className="flex gap-2">
                  <input 
                    type="number"
                    placeholder="Prix (CFA)"
                    value={newService.price}
                    onChange={(e) => setNewService({ ...newService, price: e.target.value })}
                    className="w-full p-4 bg-white/5 border border-white/10 rounded-2xl outline-none focus:ring-1 focus:ring-blue-500 text-white text-sm"
                  />
                  <button 
                    type="button"
                    onClick={handleAddService}
                    className="p-4 bg-blue-600 text-white rounded-2xl hover:bg-blue-700 transition-all flex items-center justify-center"
                  >
                    <span className="material-symbols-outlined">add</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {services.map(service => (
                  <div key={service.id} className="p-4 bg-white/5 border border-white/10 rounded-2xl flex justify-between items-center group">
                    <div>
                      <div className="text-white font-bold text-sm">{service.name}</div>
                      <div className="text-blue-400 text-xs font-black uppercase tracking-widest">{service.price?.toLocaleString()} CFA</div>
                    </div>
                    <button 
                      type="button"
                      onClick={() => handleDeleteService(service.id)}
                      className="text-stone-500 hover:text-red-500 transition-colors opacity-0 group-hover:opacity-100"
                    >
                      <span className="material-symbols-outlined text-sm">delete</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {error && (
          <div className="p-4 bg-rose-500/10 border border-rose-500/20 rounded-2xl text-rose-400 text-xs font-semibold flex items-center gap-3">
            <span className="material-symbols-outlined text-lg">error</span>
            {error}
          </div>
        )}

        {success && (
          <div className="p-4 bg-emerald-500/10 border border-emerald-500/20 rounded-2xl text-emerald-400 text-xs font-semibold flex items-center gap-3">
            <span className="material-symbols-outlined text-lg">check_circle</span>
            {success}
          </div>
        )}

        <div className="flex justify-end">
          <button 
            type="submit"
            disabled={saving}
            className="px-12 py-5 bg-blue-600 text-white rounded-2xl font-bold hover:bg-blue-500 shadow-xl shadow-blue-900/30 transition-all transform active:scale-95 flex items-center gap-3 disabled:opacity-50"
          >
            {saving ? (
              <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
            ) : (
              <>
                <span className="material-symbols-outlined">save</span>
                Enregistrer les modifications
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};

export default ProfileSettings;
