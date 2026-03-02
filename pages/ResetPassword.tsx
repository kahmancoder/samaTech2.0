
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../utils/supabase';

const ResetPassword: React.FC = () => {
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const { error: updateError } = await supabase.auth.updateUser({
        password: password,
      });
      if (updateError) throw updateError;
      setSuccess("Votre mot de passe a été mis à jour avec succès !");
      setTimeout(() => navigate('/connexion'), 2000);
    } catch (err: any) {
      setError(err.message || "Erreur lors de la mise à jour du mot de passe.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[90vh] flex items-center justify-center px-4 py-20 relative overflow-hidden">
      <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_50%_0%,#1e3a8a33_0,transparent_50%)]"></div>
      
      <div className="max-w-md w-full glass rounded-[48px] border border-white/10 p-10 relative z-10 shadow-2xl">
        <div className="text-center mb-10">
          <div className="w-16 h-16 bg-blue-600 rounded-2xl flex items-center justify-center text-white mx-auto mb-6 shadow-lg shadow-blue-900/40">
            <span className="material-symbols-outlined text-3xl font-bold">lock_open</span>
          </div>
          <h1 className="text-3xl font-bold font-display mb-2 text-white tracking-tight">
            Nouveau Mot de Passe
          </h1>
          <p className="text-stone-500 text-[10px] font-black uppercase tracking-widest">
            Sécurisez votre accès au terminal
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

        <form className="space-y-5" onSubmit={handleUpdatePassword}>
          <div>
            <label className="block text-[10px] font-black text-stone-500 uppercase tracking-[0.2em] mb-2.5">Nouveau Mot de Passe</label>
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
              'Mettre à jour'
            )}
          </button>
        </form>
      </div>
    </div>
  );
};

export default ResetPassword;
