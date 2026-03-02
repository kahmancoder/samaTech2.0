
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../utils/supabase';
import { UserType } from '../types';

const SPECIALITIES = [
  { id: 'Plomberie', icon: 'plumbing' },
  { id: 'Électricité', icon: 'electrical_services' },
  { id: 'Maçonnerie', icon: 'wall_art' },
  { id: 'Peinture', icon: 'format_paint' },
  { id: 'Menuiserie', icon: 'carpenter' },
  { id: 'Climatisation', icon: 'nest_eco_leaf' },
];

const CITIES = ['Dakar', 'Thiès', 'Saint-Louis', 'Mbour', 'Ziguinchor'];

const Login: React.FC = () => {
  const navigate = useNavigate();
  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Form states
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [userType, setUserType] = useState<UserType>('client');
  const [showForgot, setShowForgot] = useState(false);
  
  // Artisan specific states
  const [speciality, setSpeciality] = useState('');
  const [city, setCity] = useState('Dakar');

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) navigate('/dashboard');
    });
  }, [navigate]);

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/#/reset-password`,
      });
      if (resetError) throw resetError;
      setSuccess("Un email de réinitialisation a été envoyé à " + email);
      setShowForgot(false);
    } catch (err: any) {
      setError(err.message || "Erreur lors de l'envoi de l'email.");
    } finally {
      setLoading(false);
    }
  };

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      if (isLogin) {
        const { data, error: signInError } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        
        if (signInError) {
          if (signInError.message.includes("Failed to fetch")) {
            throw new Error("Impossible de contacter le serveur Supabase. Vérifiez votre connexion internet et la configuration de vos clés API.");
          }
          if (signInError.message.includes("Invalid login credentials") || signInError.message.includes("Email not found")) {
            throw new Error("Identifiants incorrects. Veuillez vérifier votre email et mot de passe.");
          }
          throw signInError;
        }
        
        if (data.user) navigate('/dashboard');
      } else {
        // Validation artisan
        if (userType === 'artisan' && !speciality) {
          throw new Error("Veuillez sélectionner votre corps de métier.");
        }

        const { data: authData, error: signUpError } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { full_name: fullName, user_type: userType, phone: phone },
          },
        });

        if (signUpError) {
          if (signUpError.message.includes("Failed to fetch")) {
            throw new Error("Impossible de contacter le serveur Supabase. Vérifiez votre connexion internet et la configuration de vos clés API.");
          }
          throw signUpError;
        }

        if (authData.user) {
          // Prepare promises for parallel execution
          const profilePromise = supabase
            .from('profiles')
            .upsert([{
              id: authData.user.id,
              email: email,
              full_name: fullName,
              phone: phone,
              user_type: userType,
            }]);

          let artisanPromise = null;
          if (userType === 'artisan') {
            artisanPromise = supabase
              .from('artisans')
              .insert([{
                user_id: authData.user.id,
                speciality: speciality,
                city: city,
                is_verified: false,
                is_available: true,
                rating: 5.0,
                total_reviews: 0
              }]);
          }

          // Execute database operations in parallel
          const results = await Promise.all([
            profilePromise,
            ...(artisanPromise ? [artisanPromise] : [])
          ]);

          // Check for errors in any of the operations
          for (const result of results) {
            if (result.error) throw result.error;
          }
          
          setSuccess("Compte créé avec succès ! Redirection...");
          
          // Redirect immediately if session exists, no artificial delay
          if (authData.session) {
            navigate('/dashboard');
          } else {
            setSuccess("Compte créé ! Veuillez vérifier vos emails pour activer votre accès.");
            setIsLogin(true);
            setPassword('');
          }
        }
      }
    } catch (err: any) {
      setError(err.message || "Une erreur technique est survenue.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[90vh] flex items-center justify-center px-4 py-20 relative overflow-hidden">
      <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_50%_0%,#1e3a8a33_0,transparent_50%)]"></div>
      
      <div className={`max-w-md w-full glass rounded-[48px] border border-white/10 p-10 relative z-10 shadow-2xl transition-all duration-500 ${!isLogin && userType === 'artisan' ? 'max-w-xl' : 'max-w-md'}`}>
        <div className="text-center mb-10">
          <div className="w-16 h-16 bg-blue-600 rounded-2xl flex items-center justify-center text-white mx-auto mb-6 shadow-lg shadow-blue-900/40">
            <span className="material-symbols-outlined text-3xl font-bold">
              {showForgot ? 'lock_reset' : (!isLogin && userType === 'artisan' ? 'engineering' : 'handyman')}
            </span>
          </div>
          <h1 className="text-3xl font-bold font-display mb-2 text-white tracking-tight">
            {showForgot ? 'Réinitialisation' : (isLogin ? 'Authentification' : 'Rejoindre le Réseau')}
          </h1>
          <p className="text-stone-500 text-[10px] font-black uppercase tracking-widest">
            {showForgot ? 'Récupération de vos accès sécurisés' : (isLogin ? 'Accès au terminal de services' : 'Déploiement de votre identité numérique')}
          </p>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-rose-500/10 border border-rose-500/20 rounded-2xl text-rose-400 text-xs font-semibold flex items-center gap-3">
            <span className="material-symbols-outlined text-lg">error</span>
            {error}
          </div>
        )}

        {success && (
          <div className="mb-6 p-4 bg-emerald-500/10 border border-emerald-500/20 rounded-2xl text-emerald-400 text-xs font-semibold flex items-center gap-3 animate-pulse">
            <span className="material-symbols-outlined text-lg">check_circle</span>
            {success}
          </div>
        )}

        {showForgot ? (
          <form className="space-y-5" onSubmit={handleResetPassword}>
            <div>
              <label className="block text-[10px] font-black text-stone-500 uppercase tracking-[0.2em] mb-2.5">Email de récupération</label>
              <input 
                required
                type="email" 
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full p-4 bg-white/[0.03] border border-white/5 rounded-xl outline-none focus:ring-1 focus:ring-blue-500 text-white transition-all text-sm" 
                placeholder="votre@email.com"
              />
            </div>
            <button 
              type="submit"
              disabled={loading}
              className={`w-full py-5 bg-blue-600 text-white rounded-2xl font-bold text-sm hover:bg-blue-500 shadow-xl shadow-blue-900/20 transition-all transform active:scale-95 flex items-center justify-center gap-3 mt-4 ${loading ? 'opacity-70' : ''}`}
            >
              {loading ? (
                <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
              ) : (
                'Envoyer le lien'
              )}
            </button>
            <button 
              type="button"
              onClick={() => setShowForgot(false)}
              className="w-full text-stone-500 text-[10px] font-black uppercase tracking-widest hover:text-white transition-colors mt-2"
            >
              Retour à la connexion
            </button>
          </form>
        ) : (
          <form className="space-y-5" onSubmit={handleAuth}>
            {!isLogin && (
              <>
                <div className="p-1 bg-white/5 rounded-2xl flex gap-1 border border-white/5 mb-6">
                  <button 
                    type="button"
                    onClick={() => setUserType('client')}
                    className={`flex-1 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all flex items-center justify-center gap-2 ${userType === 'client' ? 'bg-blue-600 text-white shadow-lg' : 'text-stone-500 hover:text-white'}`}
                  >
                    <span className="material-symbols-outlined text-sm">person</span> Client
                  </button>
                  <button 
                    type="button"
                    onClick={() => setUserType('artisan')}
                    className={`flex-1 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all flex items-center justify-center gap-2 ${userType === 'artisan' ? 'bg-blue-600 text-white shadow-lg' : 'text-stone-500 hover:text-white'}`}
                  >
                    <span className="material-symbols-outlined text-sm">construction</span> Artisan
                  </button>
                </div>

                <div>
                  <label className="block text-[10px] font-black text-stone-500 uppercase tracking-[0.2em] mb-2.5">Nom Complet</label>
                  <input 
                    required
                    type="text" 
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full p-4 bg-white/[0.03] border border-white/5 rounded-xl outline-none focus:ring-1 focus:ring-blue-500 text-white transition-all text-sm" 
                    placeholder="Ex: Abdoulaye Ndiaye"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-black text-stone-500 uppercase tracking-[0.2em] mb-2.5">Téléphone</label>
                  <input 
                    required
                    type="tel" 
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full p-4 bg-white/[0.03] border border-white/5 rounded-xl outline-none focus:ring-1 focus:ring-blue-500 text-white transition-all text-sm" 
                    placeholder="Ex: 77 000 00 00"
                  />
                </div>

                {userType === 'artisan' && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
                    <div className="col-span-full">
                      <label className="block text-[10px] font-black text-stone-500 uppercase tracking-[0.2em] mb-2.5">Spécialité</label>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                        {SPECIALITIES.map(spec => (
                          <button
                            key={spec.id}
                            type="button"
                            onClick={() => setSpeciality(spec.id)}
                            className={`p-3 rounded-xl border text-center transition-all group ${speciality === spec.id ? 'bg-blue-600/20 border-blue-500 text-blue-400' : 'bg-white/5 border-white/5 text-stone-500 hover:border-white/20'}`}
                          >
                            <span className="material-symbols-outlined block text-xl mb-1">{spec.icon}</span>
                            <span className="text-[10px] font-bold uppercase tracking-tighter">{spec.id}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="col-span-full">
                      <label className="block text-[10px] font-black text-stone-500 uppercase tracking-[0.2em] mb-2.5">Ville d'Activité</label>
                      <select 
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        className="w-full p-4 bg-white/5 border border-white/5 rounded-xl outline-none text-white text-sm"
                      >
                        {CITIES.map(c => <option key={c} value={c} className="bg-stone-900">{c}</option>)}
                      </select>
                    </div>
                  </div>
                )}
              </>
            )}
            
            <div>
              <label className="block text-[10px] font-black text-stone-500 uppercase tracking-[0.2em] mb-2.5">Email</label>
              <input 
                required
                type="email" 
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full p-4 bg-white/[0.03] border border-white/5 rounded-xl outline-none focus:ring-1 focus:ring-blue-500 text-white transition-all text-sm" 
                placeholder="votre@email.com"
              />
            </div>

            <div>
              <div className="flex justify-between items-center mb-2.5">
                <label className="block text-[10px] font-black text-stone-500 uppercase tracking-[0.2em]">Mot de Passe</label>
                {isLogin && (
                  <button 
                    type="button"
                    onClick={() => {
                      setShowForgot(true);
                      setError(null);
                      setSuccess(null);
                    }}
                    className="text-[9px] font-black text-blue-500 uppercase tracking-widest hover:text-blue-400 transition-colors"
                  >
                    Oublié ?
                  </button>
                )}
              </div>
              <input 
                required
                type="password" 
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full p-4 bg-white/[0.03] border border-white/5 rounded-xl outline-none focus:ring-1 focus:ring-blue-500 text-white transition-all text-sm" 
                placeholder="••••••••"
              />
            </div>

            <button 
              type="submit"
              disabled={loading}
              className={`w-full py-5 bg-blue-600 text-white rounded-2xl font-bold text-sm hover:bg-blue-500 shadow-xl shadow-blue-900/20 transition-all transform active:scale-95 flex items-center justify-center gap-3 mt-4 ${loading ? 'opacity-70' : ''}`}
            >
              {loading ? (
                <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
              ) : (
                isLogin ? 'Se Connecter' : 'S\'inscrire & Accéder'
              )}
            </button>
          </form>
        )}

        <div className="mt-10 pt-8 border-t border-white/5 text-center">
          <button 
            onClick={() => {
              setIsLogin(!isLogin);
              setError(null);
              setSuccess(null);
            }}
            className="text-stone-500 text-[10px] font-black uppercase tracking-widest hover:text-blue-500 transition-colors"
          >
            {isLogin ? "Nouveau ? Créer un compte instantané" : "Déjà membre ? S'identifier ici"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default Login;
