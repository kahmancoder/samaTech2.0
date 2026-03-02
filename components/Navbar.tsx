
import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '../utils/supabase';
import { User } from '@supabase/supabase-js';
import { Notification } from '../types';

const Navbar: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      if (session?.user) fetchNotifications(session.user.id);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      if (session?.user) fetchNotifications(session.user.id);
    });

    return () => subscription.unsubscribe();
  }, []);

  const fetchNotifications = async (userId: string) => {
    const { data } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(5);
    if (data) setNotifications(data);

    // Realtime subscription
    const channel = supabase
      .channel(`notifications:${userId}`)
      .on('postgres_changes', { 
        event: 'INSERT', 
        schema: 'public', 
        table: 'notifications',
        filter: `user_id=eq.${userId}`
      }, (payload) => {
        setNotifications(prev => [payload.new as Notification, ...prev]);
      })
      .subscribe();

    return () => supabase.removeChannel(channel);
  };

  const handleMarkAsRead = async (id: string) => {
    const { error } = await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('id', id);
    if (!error) {
      setNotifications(notifications.map(n => n.id === id ? { ...n, is_read: true } : n));
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setIsMenuOpen(false);
    navigate('/connexion');
  };

  return (
    <nav className="sticky top-0 z-50 glass border-b border-white/5">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-20 items-center">
          <div className="flex-shrink-0 flex items-center gap-2">
            <Link to="/" className="flex items-center gap-3" onClick={() => setIsMenuOpen(false)}>
              <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center text-white shadow-[0_0_20px_rgba(37,99,235,0.4)]">
                <span className="material-symbols-outlined font-bold">handyman</span>
              </div>
              <span className="text-2xl font-bold font-display text-white tracking-tight">
                Sama<span className="text-blue-500">Technicien</span>
              </span>
            </Link>
          </div>
          
          <div className="hidden md:flex items-center space-x-10">
            <Link to="/recherche" className="text-stone-400 hover:text-white font-medium transition-all">Artisans</Link>
            <Link to="/dashboard" className="text-stone-400 hover:text-white font-medium transition-all">Mes Projets</Link>
            
            {user ? (
              <div className="flex items-center gap-6">
                {/* Notifications Bell */}
                <div className="relative">
                  <button 
                    onClick={() => setShowNotifications(!showNotifications)}
                    className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-stone-400 hover:text-white transition-all relative"
                  >
                    <span className="material-symbols-outlined text-xl">notifications</span>
                    {notifications.some(n => !n.is_read) && (
                      <span className="absolute top-2 right-2 w-2 h-2 bg-blue-500 rounded-full animate-pulse"></span>
                    )}
                  </button>

                  {showNotifications && (
                    <div className="absolute right-0 mt-4 w-80 glass border border-white/10 rounded-3xl shadow-2xl overflow-hidden animate-in fade-in slide-in-from-top-5 duration-300">
                      <div className="p-6 border-b border-white/5 flex justify-between items-center">
                        <h4 className="text-xs font-black uppercase tracking-widest text-white">Notifications</h4>
                        <button onClick={() => setShowNotifications(false)} className="text-stone-500 hover:text-white">
                          <span className="material-symbols-outlined text-sm">close</span>
                        </button>
                      </div>
                      <div className="max-h-96 overflow-y-auto">
                        {notifications.length > 0 ? notifications.map(notif => (
                          <div 
                            key={notif.id} 
                            onClick={() => handleMarkAsRead(notif.id)}
                            className={`p-6 border-b border-white/5 hover:bg-white/5 transition-colors cursor-pointer ${!notif.is_read ? 'bg-blue-500/5' : ''}`}
                          >
                            <div className="text-xs font-bold text-white mb-1">{notif.title}</div>
                            <div className="text-[10px] text-stone-500 leading-relaxed">{notif.content}</div>
                            <div className="text-[8px] text-stone-700 mt-2 uppercase font-black">{new Date(notif.created_at).toLocaleDateString()}</div>
                          </div>
                        )) : (
                          <div className="p-10 text-center text-[10px] text-stone-600 uppercase font-black tracking-widest">Aucune notification</div>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                <Link to="/profil" className="flex items-center gap-3 px-4 py-2 bg-white/5 rounded-full border border-white/10 hover:border-blue-500/50 transition-all">
                  <div className="w-6 h-6 bg-blue-500 rounded-full flex items-center justify-center text-[10px] font-bold text-white">
                    {user.email?.[0].toUpperCase()}
                  </div>
                  <span className="text-xs text-stone-300 font-medium max-w-[100px] truncate">{user.email}</span>
                </Link>
                <button 
                  onClick={handleLogout}
                  className="text-stone-500 hover:text-rose-400 transition-colors"
                  title="Déconnexion"
                >
                  <span className="material-symbols-outlined">logout</span>
                </button>
              </div>
            ) : (
              <Link to="/connexion" className="px-6 py-2.5 bg-blue-600/10 border border-blue-600/30 text-blue-400 rounded-full font-bold hover:bg-blue-600 hover:text-white transition-all transform active:scale-95">
                Accès Membre
              </Link>
            )}
          </div>

          <div className="md:hidden">
            <button 
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className="p-2 text-stone-400 hover:text-white transition-colors"
            >
              <span className="material-symbols-outlined">{isMenuOpen ? 'close' : 'menu'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu */}
      {isMenuOpen && (
        <div className="md:hidden glass border-t border-white/5 animate-in slide-in-from-top-5 duration-300">
          <div className="px-4 pt-4 pb-8 space-y-4">
            <Link 
              to="/recherche" 
              onClick={() => setIsMenuOpen(false)}
              className="block px-4 py-3 text-stone-300 hover:text-white hover:bg-white/5 rounded-xl transition-all font-medium"
            >
              Artisans
            </Link>
            <Link 
              to="/dashboard" 
              onClick={() => setIsMenuOpen(false)}
              className="block px-4 py-3 text-stone-300 hover:text-white hover:bg-white/5 rounded-xl transition-all font-medium"
            >
              Mes Projets
            </Link>
            
            {user ? (
              <div className="pt-4 border-t border-white/5 space-y-4">
                <Link 
                  to="/profil"
                  onClick={() => setIsMenuOpen(false)}
                  className="flex items-center gap-3 px-4 py-3 bg-white/5 rounded-xl border border-white/10 hover:border-blue-500/50 transition-all"
                >
                  <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center text-xs font-bold text-white">
                    {user.email?.[0].toUpperCase()}
                  </div>
                  <div className="flex flex-col">
                    <span className="text-sm text-stone-300 font-medium truncate">{user.email}</span>
                    <span className="text-[10px] text-blue-500 font-black uppercase tracking-widest">Modifier le profil</span>
                  </div>
                </Link>
                <button 
                  onClick={handleLogout}
                  className="w-full flex items-center gap-3 px-4 py-3 text-rose-400 hover:bg-rose-500/10 rounded-xl transition-all font-bold uppercase text-[10px] tracking-widest"
                >
                  <span className="material-symbols-outlined text-lg">logout</span>
                  Se déconnecter
                </button>
              </div>
            ) : (
              <Link 
                to="/connexion" 
                onClick={() => setIsMenuOpen(false)}
                className="block w-full text-center py-4 bg-blue-600 text-white rounded-xl font-bold shadow-lg shadow-blue-900/20"
              >
                Accès Membre
              </Link>
            )}
          </div>
        </div>
      )}
    </nav>
  );
};

export default Navbar;
