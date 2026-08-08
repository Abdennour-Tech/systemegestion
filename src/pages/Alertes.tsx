import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle, Package, PackagePlus, CheckCircle,
  ArrowRight, TrendingDown,
} from 'lucide-react';
import { useStock } from '../context/StockContext';
import { getStockStatus } from '../components/ui/StockBadge';
import type { Produit } from '../types';

function formatCurrency(n: number) {
  return new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'MAD' }).format(n);
}

// Urgence : rupture > critique > bas
function urgenceOrder(p: Produit): number {
  const s = getStockStatus(p);
  if (s === 'rupture') return 0;
  if (s === 'critique') return 1;
  if (s === 'bas') return 2;
  return 3;
}

const STATUS_CONFIG = {
  rupture: {
    label: 'Rupture de stock',
    sublabel: 'Stock à 0 — commande urgente',
    badgeClass: 'bg-red-100 text-red-700 border-red-200',
    cardClass: 'border-l-4 border-l-red-500 bg-red-50/40',
    iconClass: 'bg-red-100 text-red-600',
    dot: 'bg-red-500 animate-pulse',
  },
  critique: {
    label: 'Stock critique',
    sublabel: 'Moins de 50% du seuil minimum',
    badgeClass: 'bg-orange-100 text-orange-700 border-orange-200',
    cardClass: 'border-l-4 border-l-orange-500 bg-orange-50/40',
    iconClass: 'bg-orange-100 text-orange-600',
    dot: 'bg-orange-500',
  },
  bas: {
    label: 'Stock bas',
    sublabel: 'En-dessous du seuil minimum',
    badgeClass: 'bg-yellow-100 text-yellow-700 border-yellow-200',
    cardClass: 'border-l-4 border-l-yellow-400 bg-yellow-50/40',
    iconClass: 'bg-yellow-100 text-yellow-600',
    dot: 'bg-yellow-500',
  },
  ok: {
    label: 'En stock',
    sublabel: '',
    badgeClass: 'bg-emerald-100 text-emerald-700 border-emerald-200',
    cardClass: '',
    iconClass: 'bg-emerald-100 text-emerald-600',
    dot: 'bg-emerald-500',
  },
};

export default function Alertes() {
  const { produits, bonsReception } = useStock();

  const alertes = useMemo(
    () =>
      produits
        .filter((p) => getStockStatus(p) !== 'ok')
        .sort((a, b) => urgenceOrder(a) - urgenceOrder(b)),
    [produits]
  );

  const ruptures = alertes.filter((p) => getStockStatus(p) === 'rupture');
  const critiques = alertes.filter((p) => getStockStatus(p) === 'critique');
  const bas = alertes.filter((p) => getStockStatus(p) === 'bas');

  // Calculer la valeur manquante (qté nécessaire pour atteindre seuil × prix)
  function valeurManquante(p: Produit): number {
    const manque = Math.max(0, p.seuilMin - p.quantite);
    return manque * p.prixUnitaire;
  }

  // Dernier approvisionnement
  function dernierAppro(produitId: string): string {
    const appros = bonsReception
      .filter((b) => b.lignes.some((l) => l.produitId === produitId))
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    if (appros.length === 0) return 'Jamais approvisionné';
    return `Il y a ${Math.ceil((Date.now() - new Date(appros[0].date).getTime()) / 86400000)} j. — ${appros[0].numero}`;
  }

  const totalValeurManquante = alertes.reduce((s, p) => s + valeurManquante(p), 0);

  return (
    <div className="space-y-6">
      {/* Banner global */}
      {alertes.length === 0 ? (
        <div className="bg-gradient-to-r from-emerald-500 to-teal-600 rounded-2xl p-6 text-white flex items-center gap-4 shadow-lg">
          <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
            <CheckCircle size={26} />
          </div>
          <div>
            <p className="font-bold text-lg">Tous les stocks sont OK</p>
            <p className="text-emerald-100 text-sm">Aucun produit n'a atteint son seuil d'alerte.</p>
          </div>
        </div>
      ) : (
        <div className="bg-gradient-to-r from-red-500 to-orange-500 rounded-2xl p-5 text-white shadow-lg">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 bg-white/20 rounded-xl flex items-center justify-center">
                <AlertTriangle size={22} />
              </div>
              <div>
                <p className="font-bold text-base">
                  {alertes.length} produit{alertes.length > 1 ? 's' : ''} nécessitent votre attention
                </p>
                <p className="text-red-100 text-sm">
                  {ruptures.length} rupture{ruptures.length > 1 ? 's' : ''} •{' '}
                  {critiques.length} critique{critiques.length > 1 ? 's' : ''} •{' '}
                  {bas.length} stock{bas.length > 1 ? 's' : ''} bas
                </p>
              </div>
            </div>
            <div className="text-right hidden sm:block">
              <p className="text-xs text-red-200">Réapprovisionnement estimé</p>
              <p className="text-xl font-bold">{formatCurrency(totalValeurManquante)}</p>
            </div>
          </div>
        </div>
      )}

      {/* Compteurs par niveau */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: 'Rupture totale', count: ruptures.length, color: 'bg-red-50 border-red-200 text-red-700', dot: 'bg-red-500 animate-pulse' },
          { label: 'Stock critique', count: critiques.length, color: 'bg-orange-50 border-orange-200 text-orange-700', dot: 'bg-orange-500' },
          { label: 'Stock bas', count: bas.length, color: 'bg-yellow-50 border-yellow-200 text-yellow-700', dot: 'bg-yellow-500' },
        ].map(({ label, count, color, dot }) => (
          <div key={label} className={`rounded-2xl border p-4 text-center ${color}`}>
            <div className="flex items-center justify-center gap-1.5 mb-1">
              <span className={`w-2 h-2 rounded-full ${dot}`} />
              <p className="text-xs font-semibold uppercase tracking-wide opacity-70">{label}</p>
            </div>
            <p className="text-3xl font-bold">{count}</p>
          </div>
        ))}
      </div>

      {/* Liste des alertes */}
      {alertes.length === 0 ? (
        <div className="bg-white rounded-2xl p-12 shadow-sm border border-gray-100 flex flex-col items-center text-gray-300">
          <Package size={48} className="mb-3" />
          <p className="text-lg font-medium">Aucune alerte active</p>
          <p className="text-sm mt-1">Tous vos produits sont au-dessus de leur seuil minimum.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {alertes.map((p) => {
            const status = getStockStatus(p);
            const cfg = STATUS_CONFIG[status];
            const manque = Math.max(0, p.seuilMin - p.quantite);
            const pct = p.seuilMin > 0 ? Math.min(100, (p.quantite / p.seuilMin) * 100) : 0;

            return (
              <div
                key={p.id}
                className={`bg-white rounded-2xl border border-gray-100 overflow-hidden shadow-sm ${cfg.cardClass}`}
              >
                <div className="p-4 flex flex-col sm:flex-row sm:items-center gap-4">
                  {/* Image / icône */}
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 overflow-hidden ${cfg.iconClass}`}>
                    {p.image ? (
                      <img
                        src={p.image}
                        alt={p.nom}
                        className="w-full h-full object-cover rounded-xl"
                        onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
                      />
                    ) : (
                      <Package size={20} />
                    )}
                  </div>

                  {/* Infos produit */}
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <p className="font-bold text-gray-900">{p.nom}</p>
                      <span className="font-mono text-xs text-gray-400">{p.code}</span>
                      <span className={`px-2 py-0.5 rounded-full text-xs font-semibold border ${cfg.badgeClass} flex items-center gap-1`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
                        {cfg.label}
                      </span>
                    </div>
                    <p className="text-xs text-gray-500 mb-2">
                      {p.fournisseur && <><span className="font-medium">{p.fournisseur}</span> · </>}
                      {p.categorie} · {dernierAppro(p.id)}
                    </p>

                    {/* Barre de progression */}
                    <div className="flex items-center gap-3">
                      <div className="flex-1 bg-gray-100 rounded-full h-2 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${
                            status === 'rupture' ? 'w-0 bg-red-500' :
                            status === 'critique' ? 'bg-orange-500' : 'bg-yellow-500'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="text-xs text-gray-400 whitespace-nowrap">
                        {p.quantite} / {p.seuilMin} {p.unite}
                      </span>
                    </div>
                  </div>

                  {/* Stats droite */}
                  <div className="flex sm:flex-col gap-4 sm:gap-2 items-center sm:items-end flex-shrink-0">
                    <div className="text-center sm:text-right">
                      <p className="text-xs text-gray-400">Manque</p>
                      <p className="font-bold text-gray-900">
                        {manque} <span className="font-normal text-xs text-gray-400">{p.unite}</span>
                      </p>
                    </div>
                    <div className="text-center sm:text-right">
                      <p className="text-xs text-gray-400">Coût réappro.</p>
                      <p className="font-bold text-red-600">{formatCurrency(valeurManquante(p))}</p>
                    </div>
                  </div>
                </div>

                {/* Pied de carte — actions */}
                <div className="px-4 py-3 bg-gray-50/80 border-t border-gray-100 flex items-center justify-between gap-3">
                  <p className="text-xs text-gray-400 flex items-center gap-1.5">
                    <TrendingDown size={12} />
                    Prix unitaire : {formatCurrency(p.prixUnitaire)} / {p.unite}
                  </p>
                  <Link
                    to="/bons-reception"
                    className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700 hover:text-emerald-800 bg-emerald-100 hover:bg-emerald-200 px-3 py-1.5 rounded-lg transition-colors"
                  >
                    <PackagePlus size={12} />
                    Commander / Approvisionner
                    <ArrowRight size={11} />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Produits OK (résumé) */}
      {produits.filter((p) => getStockStatus(p) === 'ok').length > 0 && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
          <div className="flex items-center gap-2 mb-3">
            <CheckCircle size={16} className="text-emerald-500" />
            <h3 className="font-semibold text-gray-700 text-sm">
              {produits.filter((p) => getStockStatus(p) === 'ok').length} produit{produits.filter((p) => getStockStatus(p) === 'ok').length > 1 ? 's' : ''} en stock normal
            </h3>
          </div>
          <div className="flex flex-wrap gap-2">
            {produits
              .filter((p) => getStockStatus(p) === 'ok')
              .map((p) => (
                <span
                  key={p.id}
                  className="bg-emerald-50 text-emerald-700 border border-emerald-200 px-3 py-1 rounded-full text-xs font-medium"
                >
                  {p.nom} — {p.quantite} {p.unite}
                </span>
              ))}
          </div>
        </div>
      )}
    </div>
  );
}
