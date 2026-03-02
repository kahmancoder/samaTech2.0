
import React from 'react';
import { Link } from 'react-router-dom';

const Footer: React.FC = () => {
  return (
    <footer className="bg-black border-t border-white/5 text-stone-500 py-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-16">
          <div className="col-span-1 md:col-span-2">
            <Link to="/" className="flex items-center gap-3 mb-8">
              <div className="w-8 h-8 bg-blue-600/20 border border-blue-600/40 rounded flex items-center justify-center text-blue-500">
                <span className="material-symbols-outlined text-sm font-bold">handyman</span>
              </div>
              <span className="text-xl font-bold font-display text-white tracking-tight">
                SamaTechnicien
              </span>
            </Link>
            <p className="text-stone-500 max-w-sm leading-relaxed">
              Propulser l'artisanat sénégalais dans l'ère numérique. La solution de confiance pour moderniser les services techniques à Dakar, Thiès et Saint-Louis.
            </p>
          </div>
          
          <div>
            <h4 className="text-white font-bold mb-8 text-sm uppercase tracking-widest">Navigation</h4>
            <ul className="space-y-4">
              <li><Link to="/recherche" className="hover:text-blue-400 transition-colors">Trouver un artisan</Link></li>
              <li><Link to="/dashboard" className="hover:text-blue-400 transition-colors">Espace personnel</Link></li>
              <li><Link to="/connexion" className="hover:text-blue-400 transition-colors">Devenir partenaire</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-white font-bold mb-8 text-sm uppercase tracking-widest">Soutien</h4>
            <ul className="space-y-4">
              <li><a href="#" className="hover:text-blue-400 transition-colors">Aide & Support</a></li>
              <li><a href="#" className="hover:text-blue-400 transition-colors">Vérification de profil</a></li>
              <li><a href="#" className="hover:text-blue-400 transition-colors">Réclamation</a></li>
            </ul>
          </div>
        </div>
        
        <div className="mt-20 pt-8 border-t border-white/5 flex flex-col md:flex-row justify-between items-center gap-6">
          <p className="text-xs font-medium uppercase tracking-wider">© 2026 SAMA TECHNICIEN • SÉNÉGAL NUMÉRIQUE</p>
          <div className="flex gap-8">
            <span className="material-symbols-outlined cursor-pointer hover:text-white transition-colors" title="Dakar">location_city</span>
            <span className="material-symbols-outlined cursor-pointer hover:text-white transition-colors" title="Thiès">domain</span>
            <span className="material-symbols-outlined cursor-pointer hover:text-white transition-colors" title="Saint-Louis">account_balance</span>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
