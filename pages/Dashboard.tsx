
import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { supabase } from '../utils/supabase';
import { Reservation, Profile, Artisan, ReservationStatus, Service } from '../types';
import { GoogleGenAI } from '@google/genai';

const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [artisanData, setArtisanData] = useState<Artisan | null>(null);
  const [loading, setLoading] = useState(true);
  
  // Review State
  const [showReviewModal, setShowReviewModal] = useState<string | null>(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);
  
  // Payment State
  const [showPaymentModal, setShowPaymentModal] = useState<string | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<'wave' | 'orange'>('wave');
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  
  // AI State
  const [showAI, setShowAI] = useState(false);
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiResponse, setAiResponse] = useState('');
  const [aiLoading, setAiLoading] = useState(false);

  const fetchDashboardData = async () => {
    setLoading(true);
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
      
      if (profileData.user_type === 'artisan') {
        const { data: artData } = await supabase
          .from('artisans')
          .select('*')
          .eq('user_id', session.user.id)
          .single();
        if (artData) setArtisanData(artData);
      }

      let query = supabase.from('reservations').select('*, artisan:artisan_id (*, profile:user_id (*)), client:client_id (*)').order('reservation_date', { ascending: false });
      
      if (profileData.user_type === 'artisan') {
        // En tant qu'artisan, on veut voir les réservations reçues
        const { data: artIdData } = await supabase.from('artisans').select('id').eq('user_id', session.user.id).single();
        if (artIdData) query = query.eq('artisan_id', artIdData.id);
      } else {
        query = query.eq('client_id', session.user.id);
      }

      const { data, error } = await query;
      if (!error && data) setReservations(data as any);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchDashboardData();
  }, [navigate]);

  const handleAskAI = async () => {
    if (!aiPrompt) return;
    setAiLoading(true);
    setAiResponse('');
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: `Tu es l'assistant technique expert de SamaTechnicien au Sénégal. Aide l'utilisateur avec ce problème technique : "${aiPrompt}". Ta mission est de diagnostiquer sommairement le problème et de suggérer si une intervention d'un électricien professionnel est nécessaire. Réponds de manière concise, précise et rassurante en français.`,
      });
      setAiResponse(response.text || "Diagnostic impossible pour le moment.");
    } catch (err) {
      setAiResponse("Erreur de connexion au Core IA.");
    } finally {
      setAiLoading(false);
    }
  };

  const handleStatusChange = async (id: string, newStatus: ReservationStatus) => {
    const { error } = await supabase
      .from('reservations')
      .update({ status: newStatus })
      .eq('id', id);

    if (!error) {
      const reservation = reservations.find(r => r.id === id);
      if (reservation) {
        // Notify the other party
        const targetUserId = profile?.user_type === 'artisan' ? reservation.client_id : reservation.artisan?.user_id;
        if (targetUserId) {
          await supabase.from('notifications').insert([{
            user_id: targetUserId,
            title: 'Statut Mis à Jour',
            content: `Votre réservation est maintenant : ${newStatus}.`,
            type: 'reservation'
          }]);
        }
      }
      setReservations(reservations.map(res => res.id === id ? { ...res, status: newStatus } : res));
    }
  };

  const handleSubmitReview = async () => {
    if (!showReviewModal) return;
    const reservation = reservations.find(r => r.id === showReviewModal);
    if (!reservation) return;

    setIsSubmittingReview(true);
    const { error } = await supabase
      .from('reviews')
      .insert({
        reservation_id: reservation.id,
        client_id: reservation.client_id,
        artisan_id: reservation.artisan_id,
        rating: reviewRating,
        comment: reviewComment
      });

    if (!error) {
      setShowReviewModal(null);
      setReviewComment('');
      setReviewRating(5);
      alert("Merci pour votre avis !");
    } else {
      alert("Erreur lors de l'envoi de l'avis.");
    }
    setIsSubmittingReview(false);
  };

  const handleProcessPayment = async () => {
    if (!showPaymentModal) return;
    setIsProcessingPayment(true);
    
    // Simulate payment processing
    await new Promise(resolve => setTimeout(resolve, 2000));

    const { error } = await supabase
      .from('reservations')
      .update({ payment_status: 'paid' })
      .eq('id', showPaymentModal);

    if (!error) {
      const res = reservations.find(r => r.id === showPaymentModal);
      if (res?.artisan?.user_id) {
        await supabase.from('notifications').insert([{
          user_id: res.artisan.user_id,
          title: 'Paiement Reçu',
          content: `Un client a payé ${res.total_price?.toLocaleString()} CFA pour une intervention.`,
          type: 'payment'
        }]);
      }
      setReservations(reservations.map(res => res.id === showPaymentModal ? { ...res, payment_status: 'paid' } : res));
      setShowPaymentModal(null);
      alert("Paiement effectué avec succès !");
    } else {
      alert("Erreur lors du paiement.");
    }
    setIsProcessingPayment(false);
  };

  if (loading && !profile) return (
    <div className="min-h-screen flex items-center justify-center bg-black">
      <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
      <div className="flex flex-col md:flex-row justify-between items-start gap-10 mb-20">
        <div>
          <div className="flex items-center gap-3 mb-4">
            <span className="px-3 py-1 bg-blue-600/10 text-blue-500 rounded-full text-[10px] font-black uppercase tracking-widest border border-blue-600/20">
              Session {profile?.user_type?.toUpperCase()}
            </span>
          </div>
          <h1 className="text-5xl font-bold font-display text-white tracking-tight">
            Bonjour, {profile?.full_name?.split(' ')[0]}
          </h1>
          <div className="flex items-center gap-4 mt-4">
            <p className="text-stone-500 text-lg">Suivi en temps réel de vos interventions.</p>
            <Link to="/profil" className="text-blue-500 hover:text-blue-400 text-xs font-black uppercase tracking-widest flex items-center gap-2">
              <span className="material-symbols-outlined text-sm">edit</span>
              Modifier mon profil
            </Link>
          </div>
        </div>
        
        <button 
            onClick={() => setShowAI(!showAI)}
            className="px-8 py-4 bg-blue-600 text-white rounded-2xl font-bold hover:bg-blue-500 transition-all flex items-center gap-3 shadow-xl shadow-blue-900/30"
        >
            <span className="material-symbols-outlined">psychology</span>
            Core IA Assistant
        </button>
      </div>

      {showAI && (
        <div className="mb-12 animate-in fade-in slide-in-from-top-10 duration-500">
            <div className="glass p-10 rounded-[40px] border border-blue-500/30 relative overflow-hidden">
                <h3 className="text-2xl font-bold text-white mb-8 flex items-center gap-4 font-display">
                    <span className="material-symbols-outlined text-blue-500 animate-pulse">terminal</span>
                    Terminal de Diagnostic
                </h3>
                <div className="space-y-6">
                    <textarea 
                        value={aiPrompt}
                        onChange={(e) => setAiPrompt(e.target.value)}
                        placeholder="Décrivez votre panne électrique ici..."
                        className="w-full h-32 bg-white/5 border border-white/10 rounded-3xl p-6 outline-none focus:ring-2 focus:ring-blue-500 text-white transition-all resize-none"
                    ></textarea>
                    <button 
                        onClick={handleAskAI}
                        disabled={aiLoading}
                        className="px-10 py-4 bg-white text-black rounded-2xl font-bold hover:bg-stone-200 transition-all flex items-center gap-3 disabled:opacity-50"
                    >
                        {aiLoading ? 'Analyse...' : 'Lancer le diagnostic'}
                    </button>
                    {aiResponse && (
                        <div className="mt-10 p-8 bg-blue-500/5 border border-blue-500/20 rounded-3xl text-blue-100 font-light leading-relaxed whitespace-pre-wrap">
                            {aiResponse}
                        </div>
                    )}
                </div>
            </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
        <div className="lg:col-span-2">
          <section className="glass rounded-[40px] overflow-hidden border border-white/5">
            <div className="px-10 py-8 border-b border-white/5 flex justify-between items-center">
              <h2 className="text-xl font-bold text-white">Historique des interventions</h2>
            </div>
            <div className="overflow-x-auto">
              {reservations.length > 0 ? (
                <table className="w-full text-left">
                  <thead className="bg-white/[0.02] text-stone-600 text-[10px] font-black uppercase tracking-widest">
                    <tr>
                      <th className="px-10 py-6">Entité</th>
                      <th className="px-10 py-6">Contact</th>
                      <th className="px-10 py-6">Date</th>
                      <th className="px-10 py-6">Status</th>
                      <th className="px-10 py-6">Coût</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {reservations.map(res => {
                      const otherParty = profile?.user_type === 'artisan' ? res.client : res.artisan?.profile;
                      return (
                        <tr key={res.id} className="hover:bg-white/[0.03] transition-colors">
                          <td className="px-10 py-8">
                            <div className="flex items-center gap-4">
                              <div className="w-12 h-12 rounded-xl overflow-hidden bg-blue-500/20 flex items-center justify-center border border-white/5">
                                {otherParty?.avatar_url ? (
                                  <img src={otherParty.avatar_url} alt={otherParty.full_name} className="w-full h-full object-cover" />
                                ) : (
                                  <img 
                                    src={`https://api.dicebear.com/7.x/initials/svg?seed=${otherParty?.full_name}&backgroundColor=3b82f6`} 
                                    alt={otherParty?.full_name} 
                                    className="w-full h-full object-cover"
                                  />
                                )}
                              </div>
                              <div>
                                <div className="text-sm font-bold text-white">{otherParty?.full_name}</div>
                                <div className="text-[10px] text-stone-500 uppercase font-black tracking-widest">
                                  {profile?.user_type === 'artisan' ? 'Client' : 'Artisan'}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="px-10 py-8">
                            <a 
                              href={`tel:${otherParty?.phone}`} 
                              className="flex items-center gap-2 text-blue-400 hover:text-blue-300 transition-colors text-sm font-bold"
                            >
                              <span className="material-symbols-outlined text-lg">call</span>
                              {otherParty?.phone || 'Non renseigné'}
                            </a>
                          </td>
                          <td className="px-10 py-8 text-xs text-stone-500">
                            {new Date(res.reservation_date).toLocaleDateString()}
                          </td>
                          <td className="px-10 py-8">
                            <span className="px-2 py-1 rounded text-[9px] font-black uppercase bg-blue-500/10 text-blue-400 border border-blue-500/20">
                              {res.status}
                            </span>
                          </td>
                          <td className="px-10 py-8 font-bold text-white text-sm">
                            {res.total_price?.toLocaleString()} CFA
                          </td>
                          <td className="px-10 py-8">
                            <div className="flex gap-2">
                              {profile?.user_type === 'client' && res.status === 'completed' && (
                                <button 
                                  onClick={() => setShowReviewModal(res.id)}
                                  className="px-4 py-2 bg-amber-500/10 text-amber-500 border border-amber-500/20 rounded-xl text-[9px] font-black uppercase tracking-widest hover:bg-amber-500 hover:text-white transition-all"
                                >
                                  Laisser un avis
                                </button>
                              )}
                              {profile?.user_type === 'artisan' && res.status === 'pending' && (
                                <button 
                                  onClick={() => handleStatusChange(res.id, 'confirmed')}
                                  className="px-4 py-2 bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 rounded-xl text-[9px] font-black uppercase tracking-widest hover:bg-emerald-500 hover:text-white transition-all"
                                >
                                  Accepter
                                </button>
                              )}
                              {profile?.user_type === 'client' && res.status === 'confirmed' && res.payment_status === 'unpaid' && (
                                <button 
                                  onClick={() => setShowPaymentModal(res.id)}
                                  className="px-4 py-2 bg-blue-600 text-white rounded-xl text-[9px] font-black uppercase tracking-widest hover:bg-blue-500 transition-all shadow-lg shadow-blue-900/20"
                                >
                                  Payer
                                </button>
                              )}
                              <Link 
                                to={`/chat/${otherParty?.id}`}
                                className="px-4 py-2 bg-blue-500/10 text-blue-500 border border-blue-500/20 rounded-xl text-[9px] font-black uppercase tracking-widest hover:bg-blue-500 hover:text-white transition-all flex items-center gap-1"
                              >
                                <span className="material-symbols-outlined text-[10px]">chat</span>
                                Message
                              </Link>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              ) : (
                <div className="p-20 text-center text-stone-600 uppercase text-[10px] font-black tracking-widest">
                  Aucune donnée disponible.
                </div>
              )}
            </div>
          </section>
        </div>

        <div className="space-y-8">
          <div className="bg-blue-600 p-10 rounded-[40px] text-white shadow-2xl shadow-blue-900/40">
            <h3 className="text-xl font-bold mb-6 font-display">Statistiques Globales</h3>
            <div className="space-y-6">
                <div>
                    <div className="text-4xl font-black">{reservations.length}</div>
                    <div className="text-[10px] uppercase font-black opacity-60">Total Missions</div>
                </div>
                <div>
                    <div className="text-4xl font-black">
                        {reservations.reduce((acc, r) => acc + (r.total_price || 0), 0).toLocaleString()} <span className="text-sm">CFA</span>
                    </div>
                    <div className="text-[10px] uppercase font-black opacity-60">Volume Généré</div>
                </div>
            </div>
          </div>
        </div>
      </div>

      {/* Review Modal */}
      {showReviewModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="glass p-10 rounded-[40px] border border-white/5 w-full max-w-lg space-y-8 animate-in zoom-in duration-300">
            <div className="flex justify-between items-center">
              <h3 className="text-2xl font-bold text-white font-display">Laisser un avis</h3>
              <button onClick={() => setShowReviewModal(null)} className="text-stone-500 hover:text-white transition-colors">
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <div className="space-y-6">
              <div>
                <label className="block text-[10px] font-black text-stone-500 uppercase tracking-widest mb-4 text-center">Note sur 5</label>
                <div className="flex justify-center gap-4">
                  {[1, 2, 3, 4, 5].map(star => (
                    <button 
                      key={star}
                      onClick={() => setReviewRating(star)}
                      className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-all ${reviewRating >= star ? 'bg-amber-500 text-white shadow-lg shadow-amber-900/20' : 'bg-white/5 text-stone-600 hover:text-amber-500'}`}
                    >
                      <span className="material-symbols-outlined fill-1">star</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-black text-stone-500 uppercase tracking-widest mb-3">Commentaire (optionnel)</label>
                <textarea 
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder="Comment s'est passée l'intervention ?"
                  className="w-full h-32 bg-white/5 border border-white/10 rounded-3xl p-6 outline-none focus:ring-2 focus:ring-blue-500 text-white transition-all resize-none"
                ></textarea>
              </div>

              <button 
                onClick={handleSubmitReview}
                disabled={isSubmittingReview}
                className="w-full py-5 bg-blue-600 text-white rounded-2xl font-bold hover:bg-blue-500 shadow-xl shadow-blue-900/30 transition-all disabled:opacity-50"
              >
                {isSubmittingReview ? 'Envoi...' : 'Publier mon avis'}
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Payment Modal */}
      {showPaymentModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="glass p-10 rounded-[40px] border border-white/5 w-full max-w-md space-y-8 animate-in zoom-in duration-300">
            <div className="flex justify-between items-center">
              <h3 className="text-2xl font-bold text-white font-display">Paiement Sécurisé</h3>
              <button onClick={() => setShowPaymentModal(null)} className="text-stone-500 hover:text-white transition-colors">
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <button 
                  onClick={() => setPaymentMethod('wave')}
                  className={`p-6 rounded-3xl border transition-all flex flex-col items-center gap-3 ${paymentMethod === 'wave' ? 'bg-blue-600/20 border-blue-500 text-white' : 'bg-white/5 border-white/10 text-stone-500'}`}
                >
                  <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center overflow-hidden">
                    <img src="https://picsum.photos/seed/wave/100/100" alt="Wave" className="w-full h-full object-cover" />
                  </div>
                  <span className="text-[10px] font-black uppercase tracking-widest">Wave</span>
                </button>
                <button 
                  onClick={() => setPaymentMethod('orange')}
                  className={`p-6 rounded-3xl border transition-all flex flex-col items-center gap-3 ${paymentMethod === 'orange' ? 'bg-orange-600/20 border-orange-500 text-white' : 'bg-white/5 border-white/10 text-stone-500'}`}
                >
                  <div className="w-12 h-12 bg-orange-500 rounded-xl flex items-center justify-center overflow-hidden">
                    <img src="https://picsum.photos/seed/orange/100/100" alt="Orange Money" className="w-full h-full object-cover" />
                  </div>
                  <span className="text-[10px] font-black uppercase tracking-widest">Orange Money</span>
                </button>
              </div>

              <div className="p-6 bg-white/5 rounded-3xl border border-white/5 space-y-4">
                <div className="flex justify-between text-xs">
                  <span className="text-stone-500 uppercase font-black">Montant à payer</span>
                  <span className="text-white font-bold">{reservations.find(r => r.id === showPaymentModal)?.total_price?.toLocaleString()} CFA</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-stone-500 uppercase font-black">Frais de service</span>
                  <span className="text-emerald-400 font-bold">0 CFA</span>
                </div>
                <div className="pt-4 border-t border-white/5 flex justify-between">
                  <span className="text-stone-300 font-black uppercase text-[10px]">Total</span>
                  <span className="text-blue-400 font-black text-lg">{reservations.find(r => r.id === showPaymentModal)?.total_price?.toLocaleString()} CFA</span>
                </div>
              </div>

              <button 
                onClick={handleProcessPayment}
                disabled={isProcessingPayment}
                className="w-full py-5 bg-blue-600 text-white rounded-2xl font-bold hover:bg-blue-500 shadow-xl shadow-blue-900/30 transition-all disabled:opacity-50 flex items-center justify-center gap-3"
              >
                {isProcessingPayment ? (
                  <>
                    <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                    Traitement...
                  </>
                ) : (
                  <>
                    <span className="material-symbols-outlined">lock</span>
                    Confirmer le paiement
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
