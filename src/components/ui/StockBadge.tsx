import type { Produit } from '../../types';

export function getStockStatus(p: Produit): 'rupture' | 'critique' | 'bas' | 'ok' {
  if (p.quantite === 0) return 'rupture';
  if (p.quantite <= p.seuilMin * 0.5) return 'critique';
  if (p.quantite <= p.seuilMin) return 'bas';
  return 'ok';
}

const CONFIG = {
  rupture: { label: 'Rupture', className: 'bg-red-100 text-red-700 border-red-200' },
  critique: { label: 'Critique', className: 'bg-orange-100 text-orange-700 border-orange-200' },
  bas: { label: 'Stock bas', className: 'bg-yellow-100 text-yellow-700 border-yellow-200' },
  ok: { label: 'En stock', className: 'bg-green-100 text-green-700 border-green-200' },
};

const DOT = {
  rupture: 'bg-red-500',
  critique: 'bg-orange-500',
  bas: 'bg-yellow-500',
  ok: 'bg-green-500',
};

interface StockBadgeProps {
  produit: Produit;
  showDot?: boolean;
}

export default function StockBadge({ produit, showDot = true }: StockBadgeProps) {
  const status = getStockStatus(produit);
  const { label, className } = CONFIG[status];

  return (
    <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium border ${className}`}>
      {showDot && <span className={`w-1.5 h-1.5 rounded-full ${DOT[status]}`} />}
      {label}
    </span>
  );
}
