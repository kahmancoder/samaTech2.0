
import React from 'react';
import { Link } from 'react-router-dom';

const CATEGORIES = [
  { id: 'electric', name: 'Électricité', icon: 'electrical_services', color: 'bg-amber-500/10 text-amber-400 border-amber-500/20', available: true },
  { id: 'plumbing', name: 'Plomberie', icon: 'plumbing', color: 'bg-blue-500/10 text-blue-400 border-blue-500/20', available: false },
  { id: 'masonry', name: 'Maçonnerie', icon: 'wall_art', color: 'bg-orange-500/10 text-orange-400 border-orange-500/20', available: false },
  { id: 'paint', name: 'Peinture', icon: 'format_paint', color: 'bg-rose-500/10 text-rose-400 border-rose-500/20', available: false },
  { id: 'hvac', name: 'Smart Home', icon: 'nest_eco_leaf', color: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20', available: false },
  { id: 'carpentry', name: 'Menuiserie', icon: 'carpenter', color: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20', available: false },
];

const REASONS = [
  { title: 'Certification État', desc: 'Techniciens diplômés et vérifiés par nos soins.', icon: 'verified_user' },
  { title: 'Prix Fixes', desc: 'Pas de surprises, des tarifs transparents et honnêtes.', icon: 'payments' },
  { title: 'Garantie 30 Jours', desc: 'Toutes nos interventions sont garanties.', icon: 'shield_check' },
  { title: 'Support 24/7', desc: 'Une assistance dédiée pour vos urgences.', icon: 'support_agent' },
];

const Home: React.FC = () => {
  return (
    <div className="space-y-32 pb-32">
      {/* Hero Section */}
      <section className="relative pt-24 pb-40 overflow-hidden">
        <div className="absolute top-0 right-0 -translate-y-1/2 translate-x-1/2 w-[800px] h-[800px] bg-blue-600/10 rounded-full blur-[120px] pointer-events-none"></div>
        <div className="absolute bottom-0 left-0 translate-y-1/2 -translate-x-1/2 w-[600px] h-[600px] bg-indigo-600/10 rounded-full blur-[100px] pointer-events-none"></div>
        
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative text-center md:text-left">
          <div className="max-w-4xl mx-auto lg:mx-0">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 glass rounded-full text-blue-400 text-xs font-bold mb-10 tracking-widest uppercase">
              <span className="flex h-2 w-2 rounded-full bg-blue-500 animate-pulse"></span>
              Live : 24 Électriciens actifs à Dakar
            </div>
            <h1 className="text-6xl md:text-8xl font-bold font-display text-white leading-[1] mb-10 text-gradient">
              L'artisanat <br/> <span className="text-blue-500">réinventé.</span>
            </h1>
            <p className="text-xl text-stone-400 mb-14 leading-relaxed max-w-2xl mx-auto lg:mx-0">
              SamaTechnicien connecte les foyers dakarois aux meilleurs experts certifiés. Qualité, sécurité et transparence pour tous vos travaux électriques.
            </p>
            
            <div className="flex flex-col sm:flex-row gap-6 justify-center lg:justify-start">
              <Link to="/recherche?category=Électricité" className="group px-10 py-5 bg-blue-600 text-white rounded-2xl font-bold text-lg hover:bg-blue-500 shadow-[0_0_30px_rgba(37,99,235,0.3)] transition-all transform hover:-translate-y-1 active:scale-95 text-center flex items-center justify-center gap-3">
                Trouver un électricien
                <span className="material-symbols-outlined group-hover:translate-x-1 transition-transform">arrow_forward</span>
              </Link>
              <Link to="/connexion" className="px-10 py-5 glass text-white rounded-2xl font-bold text-lg hover:bg-white/10 transition-all text-center">
                Devenir partenaire
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Trust Badges */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {REASONS.map((r, i) => (
            <div key={i} className="flex gap-5 items-start p-6 rounded-3xl hover:bg-white/[0.02] transition-colors group">
              <div className="w-12 h-12 rounded-2xl bg-blue-500/10 flex items-center justify-center text-blue-400 group-hover:bg-blue-600 group-hover:text-white transition-all">
                <span className="material-symbols-outlined">{r.icon}</span>
              </div>
              <div>
                <h4 className="font-bold text-white mb-1">{r.title}</h4>
                <p className="text-sm text-stone-500">{r.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Categories */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row justify-between items-end gap-10 mb-16">
          <div className="max-w-2xl">
            <h2 className="text-4xl font-bold font-display text-white mb-6">Expertises Certifiées</h2>
            <p className="text-lg text-stone-500">
              Déploiement progressif des métiers. Seule la catégorie Électricité est active à Dakar pour garantir un standard de qualité maximal.
            </p>
          </div>
        </div>
        
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-6">
          {CATEGORIES.map(cat => (
            <Link 
              key={cat.id} 
              to={cat.available ? `/recherche?category=${cat.name}` : '#'} 
              className={`group p-10 glass rounded-[32px] transition-all text-center relative overflow-hidden border border-white/5 ${cat.available ? 'hover:border-blue-500/50 hover:bg-white/[0.03]' : 'opacity-60 cursor-not-allowed'}`}
              onClick={(e) => !cat.available && e.preventDefault()}
            >
              <div className={`w-16 h-16 mx-auto rounded-2xl ${cat.color} border flex items-center justify-center mb-8 ${cat.available ? 'group-hover:scale-110 group-hover:shadow-lg transition-all' : ''}`}>
                <span className="material-symbols-outlined text-3xl">{cat.icon}</span>
              </div>
              <h3 className="font-bold text-stone-200 group-hover:text-white transition-colors text-sm">{cat.name}</h3>
              {!cat.available && <span className="text-[9px] font-black uppercase text-stone-500 tracking-widest mt-2 block">Bientôt disponible</span>}
            </Link>
          ))}
        </div>
      </section>

      {/* Guide de Prix */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="glass p-12 rounded-[48px] border border-blue-500/10 flex flex-col lg:flex-row items-center gap-16">
          <div className="lg:w-1/2">
            <h2 className="text-4xl font-bold text-white mb-6 font-display">Besoin d'estimer vos travaux ?</h2>
            <p className="text-stone-400 text-lg mb-10">
              Transparence totale. Voici les tarifs moyens pratiqués par nos experts certifiés à Dakar.
            </p>
            <div className="space-y-4">
              {[
                { label: 'Diagnostic de panne', price: '15.000 CFA' },
                { label: 'Installation de prise/interrupteur', price: '5.000 CFA' },
                { label: 'Installation climatiseur', price: '25.000 CFA' },
                { label: 'Câblage complet chambre', price: '45.000 CFA' },
              ].map((p, i) => (
                <div key={i} className="flex justify-between p-4 border-b border-white/5">
                  <span className="text-stone-300 font-medium">{p.label}</span>
                  <span className="text-blue-400 font-bold">{p.price}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="lg:w-1/2 relative">
            <div className="aspect-square bg-blue-600/20 rounded-[40px] flex items-center justify-center border border-blue-500/30">
               <span className="material-symbols-outlined text-[120px] text-blue-500/50">calculate</span>
               <div className="absolute bottom-8 left-8 right-8 glass p-6 rounded-3xl border-white/10">
                  <p className="text-xs text-stone-500 uppercase font-black tracking-widest mb-2">Conseil Expert</p>
                  <p className="text-white font-medium italic">"L'estimation finale dépendra de la complexité de votre installation électrique."</p>
               </div>
            </div>
          </div>
        </div>
      </section>

      {/* Geography Focus */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <div className="max-w-3xl mx-auto mb-16">
          <h2 className="text-3xl font-bold text-white mb-4">Un service de proximité</h2>
          <p className="text-stone-500">Nous déployons nos experts ville par ville pour garantir un standard de qualité élevé.</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="p-10 border border-blue-500/20 bg-blue-500/5 rounded-[40px] relative overflow-hidden group">
            <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-100 transition-opacity">
               <span className="material-symbols-outlined text-4xl text-blue-500">check_circle</span>
            </div>
            <div className="text-4xl font-black text-blue-500 mb-2 font-display">Dakar</div>
            <p className="text-blue-400 text-[10px] uppercase tracking-[0.2em] font-black">Opérationnel à 100%</p>
          </div>
          <div className="p-10 glass rounded-[40px] opacity-50 grayscale hover:grayscale-0 transition-all">
            <div className="text-4xl font-black text-white/50 mb-2 font-display">Thiès</div>
            <p className="text-stone-500 text-[10px] uppercase tracking-[0.2em] font-black">Phase de test</p>
          </div>
          <div className="p-10 glass rounded-[40px] opacity-50 grayscale hover:grayscale-0 transition-all">
            <div className="text-4xl font-black text-white/50 mb-2 font-display">St-Louis</div>
            <p className="text-stone-500 text-[10px] uppercase tracking-[0.2em] font-black">Planifié T3 2026</p>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Home;
