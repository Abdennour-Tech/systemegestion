import { Link } from 'react-router-dom';
import {
  Package, PackagePlus, PackageMinus, FileText, AlertTriangle,
  TrendingUp, TrendingDown, ArrowRight, Clock,
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Legend,
} from 'recharts';
import { useStock } from '../context/StockContext';
import StatCard from '../components/ui/StatCard';
import StockBadge, { getStockStatus } from '../components/ui/StockBadge';

function formatCurrency(n: number) {
  return new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'MAD' }).format(n);
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' });
}

export default function Dashboard() {
  const { produits, bonsReception, bonsSortie } = useStock();

  // Statistiques globales
  const totalProduits = produits.length;
  const alertes = produits.filter((p) => p.quantite <= p.seuilMin);
  const ruptures = produits.filter((p) => p.quantite === 0);
  const valeurStock = produits.reduce((sum, p) => sum + p.quantite * p.prixUnitaire, 0);

  // Total entrées / sorties (quantités)
  const totalEntrees = bonsReception.reduce(
    (sum, b) => sum + b.lignes.reduce((s, l) => s + l.quantite, 0), 0
  );
  const totalSorties = bonsSortie.reduce(
    (sum, b) => sum + b.lignes.reduce((s, l) => s + l.quantite, 0), 0
  );

  // Mouvements des 6 derniers mois pour le graphique
  const chartData = (() => {
    const months: { label: string; entrees: number; sorties: number }[] = [];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleDateString('fr-FR', { month: 'short', year: '2-digit' });

      const entrees = bonsReception
        .filter((b) => b.date.startsWith(key))
        .reduce((s, b) => s + b.lignes.reduce((ss, l) => ss + l.quantite, 0), 0);

      const sorties = bonsSortie
        .filter((b) => b.date.startsWith(key))
        .reduce((s, b) => s + b.lignes.reduce((ss, l) => ss + l.quantite, 0), 0);

      months.push({ label, entrees, sorties });
    }
    return months;
  })();

  // Derniers mouvements (5 bons les plus récents toutes catégories confondues)
  const recentActivity = [
    ...bonsReception.map((b) => ({ ...b, type: 'reception' as const })),
    ...bonsSortie.map((b) => ({ ...b, type: 'sortie' as const })),
  ]
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 6);

  // Top 5 produits les plus mouvementés
  const topProduits = produits
    .map((p) => {
      const mvt =
        bonsReception
          .flatMap((b) => b.lignes)
          .filter((l) => l.produitId === p.id)
          .reduce((s, l) => s + l.quantite, 0) +
        bonsSortie
          .flatMap((b) => b.lignes)
          .filter((l) => l.produitId === p.id)
          .reduce((s, l) => s + l.quantite, 0);
      return { ...p, mouvements: mvt };
    })
    .sort((a, b) => b.mouvements - a.mouvements)
    .slice(0, 5);

  return (
    <div className="space-y-6">
      {/* Bannière alerte globale */}
      {alertes.length > 0 && (
        <div className="bg-gradient-to-r from-red-500 to-orange-500 rounded-2xl p-4 flex items-center justify-between text-white shadow-lg">
          <div className="flex items-center gap-3">
            <AlertTriangle size={22} />
            <div>
              <p className="font-bold text-sm">
                {alertes.length} produit{alertes.length > 1 ? 's' : ''} en alerte stock
              </p>
              <p className="text-xs text-red-100">
                {ruptures.length} en rupture totale — Action immédiate requise
              </p>
            </div>
          </div>
          <Link
            to="/alertes"
            className="flex items-center gap-1.5 bg-white/20 hover:bg-white/30 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors"
          >
            Voir les alertes <ArrowRight size={13} />
          </Link>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Total produits"
          value={totalProduits}
          icon={Package}
          color="blue"
          sub={`${produits.filter((p) => getStockStatus(p) === 'ok').length} en stock normal`}
        />
        <StatCard
          label="Alertes actives"
          value={alertes.length}
          icon={AlertTriangle}
          color="red"
          sub={`${ruptures.length} en rupture`}
        />
        <StatCard
          label="Entrées (total)"
          value={totalEntrees}
          icon={PackagePlus}
          color="green"
          sub={`${bonsReception.length} bons de réception`}
        />
        <StatCard
          label="Sorties (total)"
          value={totalSorties}
          icon={PackageMinus}
          color="orange"
          sub={`${bonsSortie.length} bons de sortie`}
        />
      </div>

      {/* Valeur du stock */}
      <div className="bg-gradient-to-br from-indigo-600 to-blue-700 rounded-2xl p-5 text-white shadow-xl">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-indigo-200 text-sm font-medium">Valeur totale du stock</p>
            <p className="text-4xl font-bold mt-1">{formatCurrency(valeurStock)}</p>
            <p className="text-indigo-300 text-xs mt-1">
              Basé sur {totalProduits} références — Prix d'achat unitaire
            </p>
          </div>
          <div className="w-16 h-16 bg-white/10 rounded-2xl flex items-center justify-center">
            <TrendingUp size={32} className="text-white" />
          </div>
        </div>
      </div>

      {/* Graphique + Activité récente */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Graphique mouvements */}
        <div className="lg:col-span-2 bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold text-gray-900">Mouvements sur 6 mois</h2>
            <Link
              to="/historique"
              className="text-blue-600 hover:text-blue-700 text-xs font-medium flex items-center gap-1"
            >
              Voir l'historique <ArrowRight size={13} />
            </Link>
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={chartData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="label" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip
                contentStyle={{ borderRadius: 12, border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.1)' }}
              />
              <Legend iconSize={10} wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="entrees" fill="#10b981" name="Entrées" radius={[4, 4, 0, 0]} />
              <Bar dataKey="sorties" fill="#f59e0b" name="Sorties" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Activité récente */}
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold text-gray-900">Activité récente</h2>
            <Clock size={15} className="text-gray-400" />
          </div>
          <div className="space-y-3">
            {recentActivity.map((item) => (
              <div key={item.id} className="flex items-start gap-3">
                <div
                  className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${
                    item.type === 'reception'
                      ? 'bg-emerald-100 text-emerald-600'
                      : 'bg-orange-100 text-orange-600'
                  }`}
                >
                  {item.type === 'reception' ? (
                    <TrendingUp size={14} />
                  ) : (
                    <TrendingDown size={14} />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 truncate">{item.numero}</p>
                  <p className="text-xs text-gray-400 truncate">
                    {item.type === 'reception'
                      ? (item as typeof bonsReception[0]).fournisseur
                      : `${(item as typeof bonsSortie[0]).societe}`}
                  </p>
                </div>
                <span className="text-xs text-gray-400 flex-shrink-0">{formatDate(item.date)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Top produits + Produits en alerte */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top mouvements */}
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold text-gray-900">Top produits mouvementés</h2>
            <Link to="/produits" className="text-blue-600 text-xs font-medium flex items-center gap-1 hover:text-blue-700">
              Voir tout <ArrowRight size={13} />
            </Link>
          </div>
          <div className="space-y-3">
            {topProduits.map((p, i) => (
              <div key={p.id} className="flex items-center gap-3">
                <span className="w-6 h-6 bg-gray-100 rounded-full text-xs font-bold text-gray-500 flex items-center justify-center flex-shrink-0">
                  {i + 1}
                </span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 truncate">{p.nom}</p>
                  <p className="text-xs text-gray-400">{p.code}</p>
                </div>
                <div className="text-right flex-shrink-0">
                  <p className="text-sm font-bold text-indigo-600">{p.mouvements}</p>
                  <p className="text-xs text-gray-400">mvts</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Produits en alerte */}
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold text-gray-900">Produits en alerte</h2>
            <Link to="/alertes" className="text-red-600 text-xs font-medium flex items-center gap-1 hover:text-red-700">
              Voir tout <ArrowRight size={13} />
            </Link>
          </div>
          {alertes.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-6 text-gray-400">
              <Package size={32} className="mb-2 opacity-40" />
              <p className="text-sm">Tous les stocks sont OK</p>
            </div>
          ) : (
            <div className="space-y-3">
              {alertes.slice(0, 5).map((p) => (
                <div key={p.id} className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-gray-50 flex items-center justify-center flex-shrink-0 overflow-hidden">
                    {p.image ? (
                      <img src={p.image} alt={p.nom} className="w-full h-full object-cover" />
                    ) : (
                      <Package size={14} className="text-gray-400" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">{p.nom}</p>
                    <p className="text-xs text-gray-400">Min: {p.seuilMin} {p.unite}</p>
                  </div>
                  <div className="flex-shrink-0 text-right">
                    <StockBadge produit={p} />
                    <p className="text-xs text-gray-500 mt-0.5">{p.quantite} {p.unite}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Liens rapides */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {[
          { to: '/bons-reception', label: 'Nouveau bon de réception', icon: PackagePlus, color: 'from-emerald-500 to-teal-600' },
          { to: '/bons-sortie', label: 'Nouveau bon de sortie', icon: PackageMinus, color: 'from-orange-500 to-amber-600' },
          { to: '/devis', label: 'Créer un devis', icon: FileText, color: 'from-violet-500 to-purple-600' },
          { to: '/produits', label: 'Ajouter un produit', icon: Package, color: 'from-blue-500 to-indigo-600' },
          { to: '/alertes', label: 'Gérer les alertes', icon: AlertTriangle, color: 'from-red-500 to-rose-600' },
        ].map(({ to, label, icon: Icon, color }) => (
          <Link
            key={to}
            to={to}
            className={`bg-gradient-to-br ${color} rounded-2xl p-4 text-white shadow-md hover:shadow-xl hover:scale-[1.02] transition-all duration-200 flex flex-col gap-2`}
          >
            <Icon size={22} />
            <p className="text-sm font-semibold leading-tight">{label}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
