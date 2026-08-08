import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Package,
  PackagePlus,
  PackageMinus,
  FileText,
  History,
  AlertTriangle,
  RotateCcw,
  X,
} from 'lucide-react';
import { useStock } from '../../context/StockContext';

const navItems = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, exact: true },
  { to: '/produits', label: 'Produits', icon: Package },
  { to: '/bons-reception', label: 'Bons de réception', icon: PackagePlus },
  { to: '/bons-sortie', label: 'Bons de sortie', icon: PackageMinus },
  { to: '/devis', label: 'Devis', icon: FileText },
  { to: '/historique', label: 'Historique', icon: History },
  { to: '/alertes', label: 'Alertes stock', icon: AlertTriangle },
];

interface SidebarProps {
  open: boolean;
  onClose: () => void;
}

export default function Sidebar({ open, onClose }: SidebarProps) {
  const { alertCount, devis, resetDemo } = useStock();

  return (
    <>
      {/* Overlay mobile */}
      {open && (
        <div
          className="fixed inset-0 bg-black/40 z-20 lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={`
          fixed top-0 left-0 h-full z-30 w-64
          bg-gradient-to-b from-slate-900 to-slate-800
          flex flex-col shadow-2xl transition-transform duration-300
          ${open ? 'translate-x-0' : '-translate-x-full'}
          lg:translate-x-0 lg:static lg:z-auto
        `}
      >
        {/* Logo */}
        <div className="flex items-center justify-between px-5 py-5 border-b border-slate-700">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-lg">
              <Package size={18} className="text-white" />
            </div>
            <div>
              <p className="text-white font-bold text-base leading-tight">StockPro</p>
              <p className="text-slate-400 text-xs">Gestion de stock</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="lg:hidden text-slate-400 hover:text-white p-1 rounded"
          >
            <X size={18} />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {navItems.map(({ to, label, icon: Icon, exact }) => (
            <NavLink
              key={to}
              to={to}
              end={exact}
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150 group ${
                  isActive
                    ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/40'
                    : 'text-slate-300 hover:bg-slate-700/60 hover:text-white'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon
                    size={17}
                    className={isActive ? 'text-white' : 'text-slate-400 group-hover:text-slate-200'}
                  />
                  <span className="flex-1">{label}</span>
                  {label === 'Alertes stock' && alertCount > 0 && (
                    <span className="bg-red-500 text-white text-xs font-bold px-1.5 py-0.5 rounded-full min-w-[20px] text-center">
                      {alertCount}
                    </span>
                  )}
                  {label === 'Devis' && devis.length > 0 && (
                    <span className="bg-violet-600 text-white text-xs font-bold px-1.5 py-0.5 rounded-full min-w-[20px] text-center">
                      {devis.length}
                    </span>
                  )}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Footer */}
        <div className="px-3 py-4 border-t border-slate-700 space-y-2">
          <button
            onClick={resetDemo}
            className="flex items-center gap-2 w-full px-3 py-2 rounded-lg text-slate-400 hover:text-amber-400 hover:bg-slate-700/60 text-xs font-medium transition-all"
            title="Réinitialiser les données de démonstration"
          >
            <RotateCcw size={14} />
            Réinitialiser la démo
          </button>
          <p className="text-slate-600 text-xs text-center">v1.0.0 — 2026</p>
        </div>
      </aside>
    </>
  );
}
