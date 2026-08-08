import { Menu, Bell, AlertTriangle } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { useStock } from '../../context/StockContext';

const PAGE_TITLES: Record<string, string> = {
  '/': 'Dashboard',
  '/produits': 'Produits',
  '/bons-reception': 'Bons de réception',
  '/bons-sortie': 'Bons de sortie',
  '/historique': 'Historique',
  '/alertes': 'Alertes stock',
};

interface HeaderProps {
  onMenuClick: () => void;
}

export default function Header({ onMenuClick }: HeaderProps) {
  const { alertCount } = useStock();
  const location = useLocation();

  // Trouver le titre selon la route (gère aussi les sous-routes)
  const title =
    Object.entries(PAGE_TITLES)
      .sort((a, b) => b[0].length - a[0].length)
      .find(([path]) => location.pathname.startsWith(path))?.[1] ?? 'StockPro';

  const today = new Date().toLocaleDateString('fr-FR', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return (
    <header className="bg-white border-b border-gray-200 px-4 lg:px-6 py-3 flex items-center justify-between sticky top-0 z-10 shadow-sm">
      {/* Gauche : menu burger + titre */}
      <div className="flex items-center gap-3">
        <button
          onClick={onMenuClick}
          className="lg:hidden p-2 rounded-lg text-gray-500 hover:bg-gray-100 transition-colors"
        >
          <Menu size={20} />
        </button>
        <div>
          <h1 className="text-lg font-bold text-gray-900 leading-tight">{title}</h1>
          <p className="text-xs text-gray-400 capitalize hidden sm:block">{today}</p>
        </div>
      </div>

      {/* Droite : notifications */}
      <div className="flex items-center gap-2">
        <Link
          to="/alertes"
          className="relative p-2 rounded-lg text-gray-500 hover:bg-gray-100 transition-colors"
          title="Alertes stock"
        >
          <Bell size={20} />
          {alertCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 bg-red-500 text-white text-[10px] font-bold w-4.5 h-4.5 flex items-center justify-center rounded-full min-w-[18px] px-1">
              {alertCount}
            </span>
          )}
        </Link>

        {alertCount > 0 && (
          <Link
            to="/alertes"
            className="hidden sm:flex items-center gap-1.5 bg-red-50 text-red-600 border border-red-200 px-3 py-1.5 rounded-lg text-xs font-medium hover:bg-red-100 transition-colors"
          >
            <AlertTriangle size={13} />
            {alertCount} alerte{alertCount > 1 ? 's' : ''} active{alertCount > 1 ? 's' : ''}
          </Link>
        )}
      </div>
    </header>
  );
}
