import { useState, useMemo } from 'react';
import {
  Search, TrendingUp, TrendingDown, Calendar,
  Package, Download, X, ChevronRight,
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Legend, LineChart, Line,
} from 'recharts';
import { useStock } from '../context/StockContext';
import type { BonReception, BonSortie } from '../types';
import Modal from '../components/ui/Modal';
import { generateBonPDF } from '../utils/pdf';
import { exportHistoriqueToExcel } from '../utils/excel';
import { QRCodeSVG } from 'qrcode.react';

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' });
}
function formatCurrency(n: number) {
  return new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'MAD' }).format(n);
}

type PeriodMode = 'jour' | 'semaine' | 'mois' | 'plage' | 'tout';

const PERIOD_LABELS: Record<PeriodMode, string> = {
  jour: "Aujourd'hui",
  semaine: '7 derniers jours',
  mois: 'Ce mois-ci',
  plage: 'Plage personnalisée',
  tout: 'Tout',
};

function isInRange(dateIso: string, mode: PeriodMode, from: string, to: string): boolean {
  const d = new Date(dateIso);
  const now = new Date();
  if (mode === 'tout') return true;
  if (mode === 'jour') return d.toDateString() === now.toDateString();
  if (mode === 'semaine') {
    const ago = new Date(now); ago.setDate(now.getDate() - 7);
    return d >= ago;
  }
  if (mode === 'mois') return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  if (mode === 'plage') {
    const f = from ? new Date(from) : new Date(0);
    const t = to   ? new Date(to + 'T23:59:59') : new Date(8640000000000000);
    return d >= f && d <= t;
  }
  return true;
}

// ─── Données graphique ────────────────────────────────────────────────────────

function buildChartData(
  bonsReception: BonReception[],
  bonsSortie: BonSortie[],
  mode: PeriodMode,
  from: string,
  to: string,
) {
  const filter = (d: string) => isInRange(d, mode, from, to);

  if (mode === 'jour') {
    const hours = Array.from({ length: 24 }, (_, h) => ({
      label: `${String(h).padStart(2, '0')}h`, entrees: 0, sorties: 0,
    }));
    bonsReception.filter((b) => filter(b.date)).forEach((b) => {
      hours[new Date(b.date).getHours()].entrees += b.lignes.reduce((s, l) => s + l.quantite, 0);
    });
    bonsSortie.filter((b) => filter(b.date)).forEach((b) => {
      hours[new Date(b.date).getHours()].sorties += b.lignes.reduce((s, l) => s + l.quantite, 0);
    });
    return hours.filter((h) => h.entrees > 0 || h.sorties > 0);
  }

  if (mode === 'semaine') {
    const days = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(); d.setDate(d.getDate() - (6 - i));
      return { label: d.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric' }), key: d.toDateString(), entrees: 0, sorties: 0 };
    });
    bonsReception.forEach((b) => { const day = days.find((d) => d.key === new Date(b.date).toDateString()); if (day) day.entrees += b.lignes.reduce((s, l) => s + l.quantite, 0); });
    bonsSortie.forEach((b) => { const day = days.find((d) => d.key === new Date(b.date).toDateString()); if (day) day.sorties += b.lignes.reduce((s, l) => s + l.quantite, 0); });
    return days;
  }

  // Par mois pour tout autre mode
  const monthMap = new Map<string, { label: string; entrees: number; sorties: number }>();
  const allDates = [...bonsReception, ...bonsSortie].map((b) => new Date(b.date));
  if (allDates.length === 0) return [];
  const minD = new Date(Math.min(...allDates.map((d) => d.getTime())));
  const maxD = new Date(Math.max(...allDates.map((d) => d.getTime())));
  const cursor = new Date(minD.getFullYear(), minD.getMonth(), 1);
  while (cursor <= maxD) {
    const key = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, '0')}`;
    monthMap.set(key, { label: cursor.toLocaleDateString('fr-FR', { month: 'short', year: '2-digit' }), entrees: 0, sorties: 0 });
    cursor.setMonth(cursor.getMonth() + 1);
  }
  bonsReception.filter((b) => filter(b.date)).forEach((b) => { const e = monthMap.get(b.date.slice(0, 7)); if (e) e.entrees += b.lignes.reduce((s, l) => s + l.quantite, 0); });
  bonsSortie.filter((b) => filter(b.date)).forEach((b) => { const e = monthMap.get(b.date.slice(0, 7)); if (e) e.sorties += b.lignes.reduce((s, l) => s + l.quantite, 0); });
  return Array.from(monthMap.values());
}

// ─── Composant vue détail d'un bon ───────────────────────────────────────────

type UnifiedBon =
  | (BonReception & { type: 'reception' })
  | (BonSortie    & { type: 'sortie' });

function BonDetailModal({ bon }: { bon: UnifiedBon }) {
  const { produits } = useStock();
  const [loading, setLoading] = useState(false);
  const total = bon.lignes.reduce((s, l) => s + l.quantite * l.prixUnitaire, 0);
  const isRec = bon.type === 'reception';
  const qrText = `${bon.numero} | /bons/${bon.type}/${bon.numero}`;
  const accentClass = isRec ? 'bg-emerald-600' : 'bg-blue-600';
  const lightClass  = isRec ? 'bg-emerald-50'  : 'bg-blue-50';
  const textClass   = isRec ? 'text-emerald-700' : 'text-blue-700';
  const borderClass = isRec ? 'border-emerald-200' : 'border-blue-200';

  async function handlePDF() {
    setLoading(true);
    try { await generateBonPDF(bon, bon.type, produits); }
    finally { setLoading(false); }
  }

  return (
    <div className="p-6 space-y-5">
      {/* Actions */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-wrap">
          <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wide ${isRec ? 'bg-emerald-100 text-emerald-700' : 'bg-blue-100 text-blue-700'}`}>
            {isRec ? 'Bon de réception' : 'Bon de sortie'}
          </span>
          <span className={`font-mono font-bold ${textClass}`}>{bon.numero}</span>
        </div>
        <button onClick={handlePDF} disabled={loading}
          className={`flex items-center gap-2 px-4 py-2 text-white rounded-xl text-sm font-medium transition-colors disabled:opacity-60 ${isRec ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-blue-600 hover:bg-blue-700'}`}>
          {loading
            ? <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
            : <Download size={15} />}
          Télécharger PDF
        </button>
      </div>

      {/* Infos tiers + QR */}
      <div className={`flex justify-between items-start rounded-2xl p-4 gap-4 ${lightClass}`}>
        <div className="space-y-1">
          <p className={`text-xs font-semibold uppercase tracking-wide ${textClass}`}>
            {isRec ? 'Fournisseur' : 'Client / Destinataire'}
          </p>
          {isRec
            ? <p className="text-lg font-bold text-gray-900">{(bon as BonReception).fournisseur}</p>
            : <>
                <p className="text-lg font-bold text-gray-900">{(bon as BonSortie).societe}</p>
                <p className="text-sm text-gray-600">Contact : <strong>{(bon as BonSortie).contact}</strong></p>
              </>
          }
          <p className="text-sm text-gray-500">Date : <strong>{formatDate(bon.date)}</strong></p>
          {bon.notes && <p className="text-xs text-gray-400 italic">Note : {bon.notes}</p>}
        </div>
        <div className="text-center flex-shrink-0">
          <div className={`bg-white p-2 rounded-xl shadow-sm border ${borderClass}`}>
            <QRCodeSVG value={qrText} size={72} />
          </div>
          <p className="text-[10px] text-gray-400 mt-1">{bon.numero}</p>
        </div>
      </div>

      {/* Tableau */}
      <div className="rounded-xl overflow-hidden border border-gray-100">
        <table className="w-full text-sm">
          <thead>
            <tr className={`${accentClass} text-white`}>
              {['Code', 'Désignation', 'Qté', 'Unité', 'P.U.', 'Total'].map((h) => (
                <th key={h} className="px-3 py-2.5 text-xs font-semibold text-left last:text-right">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {bon.lignes.map((l, i) => {
              const p = produits.find((pr) => pr.id === l.produitId);
              return (
                <tr key={i} className={i % 2 === 0 ? 'bg-gray-50' : 'bg-white'}>
                  <td className="px-3 py-2 font-mono text-xs text-gray-500">{p?.code ?? '—'}</td>
                  <td className="px-3 py-2 font-medium">{p?.nom ?? l.produitId}</td>
                  <td className="px-3 py-2 text-center font-bold">{l.quantite}</td>
                  <td className="px-3 py-2 text-center text-gray-500 text-xs">{p?.unite ?? ''}</td>
                  <td className="px-3 py-2 text-right text-gray-600">{formatCurrency(l.prixUnitaire)}</td>
                  <td className="px-3 py-2 text-right font-bold">{formatCurrency(l.quantite * l.prixUnitaire)}</td>
                </tr>
              );
            })}
          </tbody>
          <tfoot>
            <tr className={`border-t-2 ${borderClass} ${lightClass}`}>
              <td colSpan={5} className="px-3 py-3 text-right font-bold text-gray-700 text-sm">TOTAL HT</td>
              <td className={`px-3 py-3 text-right font-bold text-base ${textClass}`}>{formatCurrency(total)}</td>
            </tr>
          </tfoot>
        </table>
      </div>

      {/* Signatures */}
      <div className="grid grid-cols-2 gap-6 pt-2">
        {(isRec ? ['Signature Fournisseur', 'Signature Responsable Stock'] : ['Signature Client', 'Signature Responsable Livraison']).map((lbl) => (
          <div key={lbl} className={`border-t-2 border-dashed ${borderClass} pt-3`}>
            <p className={`text-xs font-semibold uppercase ${textClass}`}>{lbl}</p>
            <div className="h-12" />
            <p className="text-xs text-gray-400">Nom & cachet</p>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Page Historique ──────────────────────────────────────────────────────────

export default function Historique() {
  const { bonsReception, bonsSortie, produits } = useStock();

  const [mode, setMode]         = useState<PeriodMode>('tout');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate]     = useState('');
  const [search, setSearch]     = useState('');
  const [typeFilter, setTypeFilter] = useState<'tous' | 'reception' | 'sortie'>('tous');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // Bons unifiés filtrés par période
  const allBons: UnifiedBon[] = useMemo(() => {
    const rec = bonsReception
      .filter((b) => isInRange(b.date, mode, fromDate, toDate))
      .map((b) => ({ ...b, type: 'reception' as const }));
    const sor = bonsSortie
      .filter((b) => isInRange(b.date, mode, fromDate, toDate))
      .map((b) => ({ ...b, type: 'sortie' as const }));
    return [...rec, ...sor].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [bonsReception, bonsSortie, mode, fromDate, toDate]);

  // Filtre recherche + type
  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return allBons.filter((b) => {
      const matchType   = typeFilter === 'tous' || b.type === typeFilter;
      const tiers = b.type === 'reception'
        ? (b as BonReception).fournisseur
        : `${(b as BonSortie).societe} ${(b as BonSortie).contact}`;
      const matchSearch = !q || b.numero.toLowerCase().includes(q) || tiers.toLowerCase().includes(q)
        || b.lignes.some((l) => { const p = produits.find((pr) => pr.id === l.produitId); return p?.nom.toLowerCase().includes(q) || p?.code.toLowerCase().includes(q); });
      return matchType && matchSearch;
    });
  }, [allBons, typeFilter, search, produits]);

  // Stats période
  const stats = useMemo(() => {
    const recs = allBons.filter((b) => b.type === 'reception');
    const sors = allBons.filter((b) => b.type === 'sortie');
    return {
      totalEntrees:  recs.reduce((s, b) => s + b.lignes.reduce((ss, l) => ss + l.quantite, 0), 0),
      totalSorties:  sors.reduce((s, b) => s + b.lignes.reduce((ss, l) => ss + l.quantite, 0), 0),
      valeurEntrees: recs.reduce((s, b) => s + b.lignes.reduce((ss, l) => ss + l.quantite * l.prixUnitaire, 0), 0),
      valeurSorties: sors.reduce((s, b) => s + b.lignes.reduce((ss, l) => ss + l.quantite * l.prixUnitaire, 0), 0),
      totalBons:     allBons.length,
      nbRec:         recs.length,
      nbSor:         sors.length,
    };
  }, [allBons]);

  const chartData = useMemo(() => buildChartData(bonsReception, bonsSortie, mode, fromDate, toDate), [bonsReception, bonsSortie, mode, fromDate, toDate]);
  const selectedBon = allBons.find((b) => b.id === selectedId) ?? null;
  const valeurStock = produits.reduce((s, p) => s + p.quantite * p.prixUnitaire, 0);

  function handleExportExcel() {
    let title = 'mouvements.xlsx';
    if (mode === 'plage' && fromDate && toDate) {
      title = `mouvements_${fromDate}_au_${toDate}.xlsx`;
    } else if (mode !== 'tout') {
      title = `mouvements_${mode}.xlsx`;
    }
    exportHistoriqueToExcel(filtered, produits, title);
  }

  return (
    <div className="space-y-6">
      {/* ── Filtres période ── */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 space-y-3">
        <div className="flex flex-wrap gap-2 items-center">
          <Calendar size={15} className="text-gray-400" />
          {(Object.keys(PERIOD_LABELS) as PeriodMode[]).map((p) => (
            <button key={p} onClick={() => setMode(p)}
              className={`px-3 py-1.5 rounded-xl text-sm font-medium transition-colors ${mode === p ? 'bg-indigo-600 text-white shadow-sm' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>
              {PERIOD_LABELS[p]}
            </button>
          ))}
        </div>
        {/* Plage personnalisée */}
        {mode === 'plage' && (
          <div className="flex flex-wrap gap-3 items-center pt-1">
            <div className="flex items-center gap-2">
              <label className="text-xs font-medium text-gray-500">Du</label>
              <input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)}
                className="border border-gray-200 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
            </div>
            <div className="flex items-center gap-2">
              <label className="text-xs font-medium text-gray-500">Au</label>
              <input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)}
                className="border border-gray-200 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
            </div>
            {(fromDate || toDate) && (
              <button onClick={() => { setFromDate(''); setToDate(''); }} className="text-xs text-gray-400 hover:text-red-500 flex items-center gap-1">
                <X size={12} /> Effacer
              </button>
            )}
          </div>
        )}
      </div>

      {/* ── KPI stats ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Entrées', value: stats.totalEntrees, sub: formatCurrency(stats.valeurEntrees), icon: TrendingUp,  color: 'bg-emerald-50 text-emerald-700', ic: 'text-emerald-600' },
          { label: 'Sorties', value: stats.totalSorties, sub: formatCurrency(stats.valeurSorties), icon: TrendingDown, color: 'bg-orange-50 text-orange-700',   ic: 'text-orange-600' },
          { label: 'Bons',    value: stats.totalBons,    sub: `${stats.nbRec} réc. / ${stats.nbSor} sort.`, icon: Package, color: 'bg-blue-50 text-blue-700', ic: 'text-blue-600' },
          { label: 'Val. stock', value: formatCurrency(valeurStock), sub: `${produits.length} références`, icon: Package, color: 'bg-indigo-50 text-indigo-700', ic: 'text-indigo-600' },
        ].map(({ label, value, sub, icon: Icon, color, ic }) => (
          <div key={label} className={`${color} rounded-2xl p-4`}>
            <div className="flex items-center gap-2 mb-1">
              <Icon size={15} className={ic} />
              <p className="text-xs font-semibold uppercase tracking-wide opacity-70">{label}</p>
            </div>
            <p className="text-2xl font-bold">{value}</p>
            <p className="text-xs opacity-60 mt-0.5">{sub}</p>
          </div>
        ))}
      </div>

      {/* ── Graphiques ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
          <h2 className="font-bold text-gray-900 mb-4">Mouvements — {PERIOD_LABELS[mode]}</h2>
          {chartData.length === 0
            ? <div className="flex items-center justify-center h-44 text-gray-300 text-sm">Aucune donnée sur cette période</div>
            : <ResponsiveContainer width="100%" height={220}>
                <BarChart data={chartData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip contentStyle={{ borderRadius: 12, border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,.1)' }} />
                  <Legend iconSize={10} wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="entrees" fill="#10b981" name="Entrées" radius={[4,4,0,0]} />
                  <Bar dataKey="sorties" fill="#f59e0b" name="Sorties" radius={[4,4,0,0]} />
                </BarChart>
              </ResponsiveContainer>
          }
        </div>
        {/* Top produits */}
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
          <h2 className="font-bold text-gray-900 mb-4">Top produits mouvementés</h2>
          {(() => {
            const pm = new Map<string, number>();
            allBons.forEach((b) => b.lignes.forEach((l) => pm.set(l.produitId, (pm.get(l.produitId) ?? 0) + l.quantite)));
            const top = [...pm.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([id, qty]) => ({ p: produits.find((pr) => pr.id === id), qty })).filter((x) => x.p);
            if (top.length === 0) return <div className="flex items-center justify-center h-44 text-gray-300 text-sm">Aucune donnée</div>;
            return (
              <div className="space-y-3">
                {top.map(({ p, qty }, i) => (
                  <div key={p!.id} className="flex items-center gap-3">
                    <span className="w-6 h-6 bg-indigo-100 text-indigo-700 rounded-full text-xs font-bold flex items-center justify-center flex-shrink-0">{i+1}</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">{p!.nom}</p>
                      <div className="w-full bg-gray-100 rounded-full h-1.5 mt-1">
                        <div className="bg-indigo-500 h-1.5 rounded-full" style={{ width: `${Math.min(100, (qty / (top[0]?.qty ?? 1)) * 100)}%` }} />
                      </div>
                    </div>
                    <span className="text-sm font-bold text-indigo-600 flex-shrink-0">{qty}</span>
                  </div>
                ))}
              </div>
            );
          })()}
        </div>
      </div>

      {/* ── Line chart tendance ── */}
      {chartData.length > 1 && (
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
          <h2 className="font-bold text-gray-900 mb-4">Tendance des mouvements</h2>
          <ResponsiveContainer width="100%" height={180}>
            <LineChart data={chartData} margin={{ top: 0, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="label" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip contentStyle={{ borderRadius: 12, border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,.1)' }} />
              <Legend iconSize={10} wrapperStyle={{ fontSize: 12 }} />
              <Line type="monotone" dataKey="entrees" stroke="#10b981" strokeWidth={2} dot={{ r: 4 }} name="Entrées" />
              <Line type="monotone" dataKey="sorties" stroke="#f59e0b" strokeWidth={2} dot={{ r: 4 }} name="Sorties" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* ── Journal des mouvements ── */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100 flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
          <h2 className="font-bold text-gray-900">
            Journal des mouvements
            <span className="ml-2 text-sm font-normal text-gray-400">({filtered.length} entrée{filtered.length !== 1 ? 's' : ''})</span>
          </h2>
          <div className="flex gap-2 flex-wrap">
            <div className="relative">
              <Search size={14} className="absolute left-3 top-2.5 text-gray-400" />
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Numéro, société, produit..."
                className="pl-8 pr-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white w-52" />
              {search && <button onClick={() => setSearch('')} className="absolute right-2 top-2.5 text-gray-400 hover:text-gray-600"><X size={13} /></button>}
            </div>
            <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value as typeof typeFilter)}
              className="px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white">
              <option value="tous">Tous types</option>
              <option value="reception">Réceptions</option>
              <option value="sortie">Sorties</option>
            </select>
            <button onClick={handleExportExcel}
              className="flex items-center gap-2 px-3 py-2 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 rounded-xl text-sm font-semibold transition-colors">
              <Download size={15} />
              Excel
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-100">
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Type</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">N° Bon</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Fournisseur / Société</th>
                <th className="text-center px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide hidden sm:table-cell">Date</th>
                <th className="text-center px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide hidden md:table-cell">Produits</th>
                <th className="text-right px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Montant</th>
                <th className="text-center px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Détail</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {filtered.length === 0 && (
                <tr><td colSpan={7} className="text-center py-10 text-gray-400 text-sm">Aucun mouvement sur cette période</td></tr>
              )}
              {filtered.map((b) => {
                const isRec = b.type === 'reception';
                const tiers = isRec ? (b as BonReception).fournisseur : `${(b as BonSortie).societe} · ${(b as BonSortie).contact}`;
                const totalQty = b.lignes.reduce((s, l) => s + l.quantite, 0);
                const totalVal = b.lignes.reduce((s, l) => s + l.quantite * l.prixUnitaire, 0);
                return (
                  <tr key={b.id} className="hover:bg-gray-50/80 transition-colors cursor-pointer" onClick={() => setSelectedId(b.id)}>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${isRec ? 'bg-emerald-100 text-emerald-700' : 'bg-blue-100 text-blue-700'}`}>
                        {isRec ? <TrendingUp size={11} /> : <TrendingDown size={11} />}
                        {isRec ? 'Réception' : 'Sortie'}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono font-bold text-sm text-gray-700">{b.numero}</td>
                    <td className="px-4 py-3 text-gray-600 max-w-[180px] truncate">{tiers}</td>
                    <td className="px-4 py-3 text-center text-gray-500 hidden sm:table-cell whitespace-nowrap">{formatDate(b.date)}</td>
                    <td className="px-4 py-3 text-center hidden md:table-cell">
                      <span className="bg-gray-100 text-gray-700 px-2 py-0.5 rounded-full text-xs font-medium">{totalQty} unité{totalQty > 1 ? 's' : ''}</span>
                    </td>
                    <td className="px-4 py-3 text-right font-semibold">
                      <span className={isRec ? 'text-emerald-700' : 'text-blue-700'}>
                        {isRec ? '+' : '−'}{formatCurrency(totalVal)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <ChevronRight size={15} className="inline text-gray-400" />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── Modal vue détail ── */}
      <Modal
        open={!!selectedId}
        onClose={() => setSelectedId(null)}
        title={selectedBon ? `${selectedBon.numero} — Détail du bon` : ''}
        size="xl"
      >
        {selectedBon && <BonDetailModal bon={selectedBon} />}
      </Modal>
    </div>
  );
}
