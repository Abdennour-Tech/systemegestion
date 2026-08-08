import { useState, useRef, useEffect } from 'react';
import { Check, ChevronDown, AlertCircle, CheckCircle, Truck } from 'lucide-react';
import type { StatutBon } from '../../types';

// ─── Config des statuts ───────────────────────────────────────────────────────

export const STATUT_CONFIG: Record<
  StatutBon,
  { label: string; badgeClass: string; menuClass: string; icon: typeof CheckCircle }
> = {
  en_attente: {
    label: 'En attente',
    badgeClass: 'bg-yellow-100 text-yellow-700 border-yellow-200 hover:bg-yellow-200',
    menuClass:  'text-yellow-700 hover:bg-yellow-50',
    icon: AlertCircle,
  },
  valide: {
    label: 'Validé',
    badgeClass: 'bg-blue-100 text-blue-700 border-blue-200 hover:bg-blue-200',
    menuClass:  'text-blue-700 hover:bg-blue-50',
    icon: CheckCircle,
  },
  livre: {
    label: 'Livré',
    badgeClass: 'bg-emerald-100 text-emerald-700 border-emerald-200 hover:bg-emerald-200',
    menuClass:  'text-emerald-700 hover:bg-emerald-50',
    icon: Truck,
  },
};

const ORDRE_STATUTS: StatutBon[] = ['en_attente', 'valide', 'livre'];

// ─── Boîte de confirmation inline ────────────────────────────────────────────

interface ConfirmPopupProps {
  numero: string;
  de: StatutBon;
  vers: StatutBon;
  onConfirm: () => void;
  onCancel: () => void;
}

function ConfirmPopup({ numero, de, vers, onConfirm, onCancel }: ConfirmPopupProps) {
  return (
    <div className="absolute right-0 top-full mt-1 z-50 w-72 bg-white rounded-2xl shadow-xl border border-gray-100 p-4">
      <p className="text-sm font-semibold text-gray-900 mb-1">Confirmer le changement</p>
      <p className="text-xs text-gray-500 mb-3 leading-relaxed">
        Changer le statut de <strong className="text-gray-700">{numero}</strong> de{' '}
        <span className="font-semibold text-gray-800">« {STATUT_CONFIG[de].label} »</span> à{' '}
        <span className="font-semibold text-gray-800">« {STATUT_CONFIG[vers].label} »</span> ?
      </p>
      <div className="flex gap-2 justify-end">
        <button
          onClick={(e) => { e.stopPropagation(); onCancel(); }}
          className="px-3 py-1.5 text-xs font-medium border border-gray-200 text-gray-600 rounded-lg hover:bg-gray-50 transition-colors"
        >
          Annuler
        </button>
        <button
          onClick={(e) => { e.stopPropagation(); onConfirm(); }}
          className="px-3 py-1.5 text-xs font-medium bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-colors"
        >
          Confirmer
        </button>
      </div>
    </div>
  );
}

// ─── Composant principal ──────────────────────────────────────────────────────

interface StatutDropdownProps {
  bonId: string;
  bonNumero: string;
  statut: StatutBon;
  onUpdate: (id: string, statut: StatutBon) => void;
}

export default function StatutDropdown({ bonId, bonNumero, statut, onUpdate }: StatutDropdownProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [pendingStatut, setPendingStatut] = useState<StatutBon | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const { label, badgeClass, icon: Icon } = STATUT_CONFIG[statut];

  // Fermer au clic extérieur
  useEffect(() => {
    if (!menuOpen && !pendingStatut) return;
    function handleOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
        setPendingStatut(null);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [menuOpen, pendingStatut]);

  function handleBadgeClick(e: React.MouseEvent) {
    e.stopPropagation();
    setPendingStatut(null);
    setMenuOpen((prev) => !prev);
  }

  function handleSelectStatut(e: React.MouseEvent, s: StatutBon) {
    e.stopPropagation();
    if (s === statut) {
      setMenuOpen(false);
      return;
    }
    setMenuOpen(false);
    setPendingStatut(s);
  }

  function handleConfirm() {
    if (pendingStatut) {
      onUpdate(bonId, pendingStatut);
    }
    setPendingStatut(null);
  }

  function handleCancel() {
    setPendingStatut(null);
  }

  return (
    <div ref={containerRef} className="relative inline-block">
      {/* Badge cliquable */}
      <button
        onClick={handleBadgeClick}
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border cursor-pointer transition-colors select-none ${badgeClass}`}
        title="Cliquer pour changer le statut"
      >
        <Icon size={11} />
        {label}
        <ChevronDown size={10} className={`transition-transform ${menuOpen ? 'rotate-180' : ''}`} />
      </button>

      {/* Menu déroulant */}
      {menuOpen && !pendingStatut && (
        <div className="absolute left-0 top-full mt-1 z-50 bg-white rounded-xl shadow-xl border border-gray-100 py-1 min-w-[160px]">
          <p className="px-3 py-1.5 text-[10px] font-semibold text-gray-400 uppercase tracking-wider border-b border-gray-50">
            Changer le statut
          </p>
          {ORDRE_STATUTS.map((s) => {
            const { label: lbl, icon: SIcon, menuClass } = STATUT_CONFIG[s];
            const isActive = s === statut;
            return (
              <button
                key={s}
                onClick={(e) => handleSelectStatut(e, s)}
                className={`w-full flex items-center gap-2.5 px-3 py-2 text-sm transition-colors ${menuClass} ${isActive ? 'font-semibold' : 'font-normal'}`}
              >
                <SIcon size={13} />
                <span className="flex-1 text-left">{lbl}</span>
                {isActive && <Check size={13} className="text-indigo-500 flex-shrink-0" />}
              </button>
            );
          })}
        </div>
      )}

      {/* Confirmation inline */}
      {pendingStatut && (
        <ConfirmPopup
          numero={bonNumero}
          de={statut}
          vers={pendingStatut}
          onConfirm={handleConfirm}
          onCancel={handleCancel}
        />
      )}
    </div>
  );
}
