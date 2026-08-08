import { useState } from 'react';
import {
  Plus, Eye, Trash2, Download, X,
  PackagePlus, ChevronDown, Search, FileText,
} from 'lucide-react';
import { useStock } from '../context/StockContext';
import type { BonReception, LigneBon } from '../types';
import Modal from '../components/ui/Modal';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import { generateBonPDF } from '../utils/pdf';
import { QRCodeSVG } from 'qrcode.react';

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' });
}
function formatCurrency(n: number) {
  return new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'MAD' }).format(n);
}

// ─── Bouton PDF réutilisable ──────────────────────────────────────────────────

interface PDFButtonProps {
  bon: BonReception;
  variant?: 'icon' | 'full';
}

function PDFButton({ bon, variant = 'full' }: PDFButtonProps) {
  const { produits } = useStock();
  const [loading, setLoading] = useState(false);

  async function handle() {
    setLoading(true);
    try {
      await generateBonPDF(bon, 'reception', produits);
    } finally {
      setLoading(false);
    }
  }

  if (variant === 'icon') {
    return (
      <button
        onClick={(e) => { e.stopPropagation(); handle(); }}
        disabled={loading}
        className="p-1.5 rounded-lg text-gray-400 hover:text-emerald-600 hover:bg-emerald-50 transition-colors disabled:opacity-50"
        title="Télécharger PDF"
      >
        {loading ? (
          <span className="w-[15px] h-[15px] border-2 border-emerald-400 border-t-transparent rounded-full animate-spin block" />
        ) : (
          <Download size={15} />
        )}
      </button>
    );
  }

  return (
    <button
      onClick={(e) => { e.stopPropagation(); handle(); }}
      disabled={loading}
      className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white rounded-xl text-sm font-medium transition-colors"
    >
      {loading ? (
        <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
      ) : (
        <Download size={15} />
      )}
      Télécharger PDF
    </button>
  );
}

// ─── Vue détail d'un bon ──────────────────────────────────────────────────────

interface BonDetailProps {
  bon: BonReception;
}

function BonDetail({ bon }: BonDetailProps) {
  const { produits } = useStock();
  const total = bon.lignes.reduce((s, l) => s + l.quantite * l.prixUnitaire, 0);
  const qrText = `${bon.numero} | /bons/reception/${bon.numero}`;

  return (
    <div className="p-6 space-y-5">
      {/* Barre d'actions */}
      <div className="flex gap-3 items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="bg-emerald-100 text-emerald-700 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wide">
            Bon de réception
          </span>
          <span className="font-mono font-bold text-emerald-700">{bon.numero}</span>
        </div>
        <PDFButton bon={bon} variant="full" />
      </div>

      {/* En-tête infos + QR */}
      <div className="flex justify-between items-start bg-emerald-50 rounded-2xl p-4 gap-4">
        <div className="space-y-1">
          <p className="text-xs font-semibold text-emerald-600 uppercase tracking-wide">Fournisseur</p>
          <p className="text-lg font-bold text-gray-900">{bon.fournisseur}</p>
          <p className="text-sm text-gray-500">Date : <strong>{formatDate(bon.date)}</strong></p>
          {bon.notes && (
            <p className="text-xs text-gray-400 italic mt-1">Note : {bon.notes}</p>
          )}
        </div>
        <div className="text-center flex-shrink-0">
          <div className="bg-white p-2 rounded-xl shadow-sm border border-emerald-100">
            <QRCodeSVG value={qrText} size={72} />
          </div>
          <p className="text-[10px] text-gray-400 mt-1">{bon.numero}</p>
        </div>
      </div>

      {/* Tableau produits */}
      <div className="rounded-xl overflow-hidden border border-gray-100">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-emerald-600 text-white">
              <th className="text-left px-3 py-2.5 text-xs font-semibold">Code</th>
              <th className="text-left px-3 py-2.5 text-xs font-semibold">Désignation</th>
              <th className="text-center px-3 py-2.5 text-xs font-semibold">Qté</th>
              <th className="text-center px-3 py-2.5 text-xs font-semibold">Unité</th>
              <th className="text-right px-3 py-2.5 text-xs font-semibold">P.U.</th>
              <th className="text-right px-3 py-2.5 text-xs font-semibold">Total</th>
            </tr>
          </thead>
          <tbody>
            {bon.lignes.map((l, i) => {
              const p = produits.find((pr) => pr.id === l.produitId);
              return (
                <tr key={i} className={i % 2 === 0 ? 'bg-gray-50' : 'bg-white'}>
                  <td className="px-3 py-2 font-mono text-xs text-gray-500">{p?.code ?? '—'}</td>
                  <td className="px-3 py-2 font-medium text-gray-900">{p?.nom ?? l.produitId}</td>
                  <td className="px-3 py-2 text-center font-bold">{l.quantite}</td>
                  <td className="px-3 py-2 text-center text-gray-500 text-xs">{p?.unite ?? ''}</td>
                  <td className="px-3 py-2 text-right text-gray-600">{formatCurrency(l.prixUnitaire)}</td>
                  <td className="px-3 py-2 text-right font-bold text-gray-900">{formatCurrency(l.quantite * l.prixUnitaire)}</td>
                </tr>
              );
            })}
          </tbody>
          <tfoot>
            <tr className="bg-emerald-50 border-t-2 border-emerald-200">
              <td colSpan={5} className="px-3 py-3 text-right font-bold text-gray-700 text-sm">TOTAL HT</td>
              <td className="px-3 py-3 text-right font-bold text-emerald-700 text-base">{formatCurrency(total)}</td>
            </tr>
          </tfoot>
        </table>
      </div>

      {/* Zone signatures */}
      <div className="grid grid-cols-2 gap-6 pt-2">
        {['Signature Fournisseur', 'Signature Responsable Stock'].map((label) => (
          <div key={label} className="border-t-2 border-dashed border-emerald-200 pt-3">
            <p className="text-xs font-semibold text-emerald-600 uppercase">{label}</p>
            <div className="h-12" />
            <p className="text-xs text-gray-400">Nom & cachet</p>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Formulaire création bon ──────────────────────────────────────────────────

function CreerBonReception({ onClose }: { onClose: () => void }) {
  const { produits, addBonReception } = useStock();
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [fournisseur, setFournisseur] = useState('');
  const [notes, setNotes] = useState('');
  const [lignes, setLignes] = useState<LigneBon[]>([{ produitId: '', quantite: 1, prixUnitaire: 0 }]);
  const [errors, setErrors] = useState<string[]>([]);

  function addLigne() {
    setLignes((prev) => [...prev, { produitId: '', quantite: 1, prixUnitaire: 0 }]);
  }
  function removeLigne(i: number) {
    setLignes((prev) => prev.filter((_, idx) => idx !== i));
  }
  function setLigne<K extends keyof LigneBon>(i: number, key: K, value: LigneBon[K]) {
    setLignes((prev) => {
      const next = [...prev];
      next[i] = { ...next[i], [key]: value };
      if (key === 'produitId') {
        const p = produits.find((pr) => pr.id === value);
        if (p) next[i].prixUnitaire = p.prixUnitaire;
      }
      return next;
    });
  }
  function validate() {
    const errs: string[] = [];
    if (!fournisseur.trim()) errs.push('Le fournisseur est requis.');
    if (lignes.some((l) => !l.produitId)) errs.push('Sélectionnez un produit pour chaque ligne.');
    if (lignes.some((l) => l.quantite <= 0)) errs.push('Les quantités doivent être > 0.');
    setErrors(errs);
    return errs.length === 0;
  }
  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!validate()) return;
    addBonReception({ date: new Date(date).toISOString(), fournisseur, lignes, notes });
    onClose();
  }

  const total = lignes.reduce((s, l) => s + l.quantite * l.prixUnitaire, 0);

  return (
    <form onSubmit={handleSubmit} className="p-6 space-y-5">
      {errors.length > 0 && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl px-4 py-3 text-sm space-y-1">
          {errors.map((e, i) => <p key={i}>• {e}</p>)}
        </div>
      )}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Date de réception</label>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)}
            className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Fournisseur <span className="text-red-500">*</span></label>
          <input value={fournisseur} onChange={(e) => setFournisseur(e.target.value)} placeholder="Nom du fournisseur"
            className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500" />
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-2">
          <label className="text-sm font-medium text-gray-700">Produits reçus</label>
          <button type="button" onClick={addLigne} className="text-xs text-emerald-600 hover:text-emerald-700 font-medium flex items-center gap-1">
            <Plus size={13} /> Ajouter une ligne
          </button>
        </div>
        <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
          {lignes.map((l, i) => {
            const prod = produits.find((p) => p.id === l.produitId);
            return (
              <div key={i} className="flex gap-2 items-center bg-gray-50 rounded-xl p-2">
                <div className="relative flex-1">
                  <select value={l.produitId} onChange={(e) => setLigne(i, 'produitId', e.target.value)}
                    className="w-full border border-gray-200 rounded-lg px-2 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-emerald-500 appearance-none bg-white">
                    <option value="">Sélectionner...</option>
                    {produits.map((p) => <option key={p.id} value={p.id}>{p.code} — {p.nom}</option>)}
                  </select>
                  <ChevronDown size={12} className="absolute right-2 top-3 text-gray-400 pointer-events-none" />
                </div>
                {prod && <span className="text-xs text-gray-400 whitespace-nowrap">Stock: {prod.quantite}</span>}
                <input type="number" min={1} value={l.quantite} onChange={(e) => setLigne(i, 'quantite', Number(e.target.value))}
                  className="w-16 border border-gray-200 rounded-lg px-2 py-2 text-sm text-center focus:outline-none focus:ring-1 focus:ring-emerald-500 bg-white" />
                <input type="number" min={0} step="0.01" value={l.prixUnitaire} onChange={(e) => setLigne(i, 'prixUnitaire', Number(e.target.value))}
                  className="w-24 border border-gray-200 rounded-lg px-2 py-2 text-sm text-right focus:outline-none focus:ring-1 focus:ring-emerald-500 bg-white" placeholder="P.U." />
                {lignes.length > 1 && (
                  <button type="button" onClick={() => removeLigne(i)} className="text-red-400 hover:text-red-600 p-1"><X size={14} /></button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div className="bg-emerald-50 rounded-xl p-3 flex justify-between items-center">
        <span className="text-sm font-medium text-emerald-700">Total bon</span>
        <span className="text-lg font-bold text-emerald-700">{formatCurrency(total)}</span>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Notes (optionnel)</label>
        <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} placeholder="Remarques, observations..."
          className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500" />
      </div>

      <div className="flex gap-3 justify-end pt-2 border-t border-gray-100">
        <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl border border-gray-200 text-gray-600 text-sm font-medium hover:bg-gray-50">Annuler</button>
        <button type="submit" className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold shadow-sm transition-colors">Valider le bon</button>
      </div>
    </form>
  );
}

// ─── Page principale ──────────────────────────────────────────────────────────

export default function BonsReception() {
  const { bonsReception, deleteBonReception } = useStock();
  const [showCreate, setShowCreate] = useState(false);
  const [viewBon, setViewBon] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  const filtered = bonsReception.filter((b) => {
    const q = search.toLowerCase();
    return !q || b.numero.toLowerCase().includes(q) || b.fournisseur.toLowerCase().includes(q);
  });

  const selectedBon = bonsReception.find((b) => b.id === viewBon) ?? null;

  function getBonTotal(b: BonReception) {
    return b.lignes.reduce((s, l) => s + l.quantite * l.prixUnitaire, 0);
  }

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
        <div className="relative flex-1 max-w-xs">
          <Search size={15} className="absolute left-3 top-2.5 text-gray-400" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Rechercher un bon..."
            className="w-full pl-9 pr-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white" />
        </div>
        <button onClick={() => setShowCreate(true)}
          className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-xl text-sm font-semibold shadow-sm transition-colors">
          <Plus size={16} /> Nouveau bon
        </button>
      </div>

      {/* Statistiques rapides */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: 'Total bons', value: bonsReception.length, color: 'bg-emerald-50 text-emerald-700' },
          { label: 'Produits reçus', value: bonsReception.reduce((s, b) => s + b.lignes.reduce((ss, l) => ss + l.quantite, 0), 0), color: 'bg-teal-50 text-teal-700' },
          { label: 'Valeur totale', value: formatCurrency(bonsReception.reduce((s, b) => s + b.lignes.reduce((ss, l) => ss + l.quantite * l.prixUnitaire, 0), 0)), color: 'bg-green-50 text-green-700' },
        ].map(({ label, value, color }) => (
          <div key={label} className={`${color} rounded-2xl p-4 text-center`}>
            <p className="text-2xl font-bold">{value}</p>
            <p className="text-xs font-medium opacity-70 mt-0.5">{label}</p>
          </div>
        ))}
      </div>

      {/* Liste */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-100">
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">N° Bon</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Fournisseur</th>
                <th className="text-center px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide hidden sm:table-cell">Date</th>
                <th className="text-center px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide hidden md:table-cell">Produits</th>
                <th className="text-right px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Montant</th>
                <th className="text-center px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="text-center py-12 text-gray-400">
                    <PackagePlus size={32} className="mx-auto mb-2 opacity-30" />
                    Aucun bon de réception
                  </td>
                </tr>
              )}
              {filtered.map((b) => (
                <tr key={b.id} className="hover:bg-gray-50/80 transition-colors">
                  <td className="px-4 py-3">
                    <span className="font-mono font-bold text-emerald-700 text-sm">{b.numero}</span>
                  </td>
                  <td className="px-4 py-3 font-medium text-gray-800">{b.fournisseur}</td>
                  <td className="px-4 py-3 text-center text-gray-500 hidden sm:table-cell">{formatDate(b.date)}</td>
                  <td className="px-4 py-3 text-center hidden md:table-cell">
                    <span className="bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full text-xs font-medium">
                      {b.lignes.length} produit{b.lignes.length > 1 ? 's' : ''}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right font-semibold text-gray-900">{formatCurrency(getBonTotal(b))}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-center gap-1">
                      {/* Voir détail */}
                      <button onClick={() => setViewBon(b.id)}
                        className="p-1.5 rounded-lg text-gray-400 hover:text-blue-600 hover:bg-blue-50 transition-colors" title="Voir le détail">
                        <Eye size={15} />
                      </button>
                      {/* Télécharger PDF directement depuis la liste */}
                      <PDFButton bon={b} variant="icon" />
                      {/* Supprimer */}
                      <button onClick={() => setDeleteTarget(b.id)}
                        className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors" title="Supprimer">
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal création */}
      <Modal open={showCreate} onClose={() => setShowCreate(false)} title="Créer un bon de réception" size="lg">
        <CreerBonReception onClose={() => setShowCreate(false)} />
      </Modal>

      {/* Modal vue détail avec PDF */}
      <Modal
        open={!!viewBon}
        onClose={() => setViewBon(null)}
        title={selectedBon ? `${selectedBon.numero} — Bon de réception` : ''}
        size="xl"
      >
        {selectedBon && <BonDetail bon={selectedBon} />}
      </Modal>

      {/* Confirmation suppression */}
      <ConfirmDialog
        open={!!deleteTarget}
        title="Supprimer le bon de réception"
        message={`Supprimer ${bonsReception.find(b => b.id === deleteTarget)?.numero ?? 'ce bon'} ? Le stock ne sera pas recalculé. Cette action est irréversible.`}
        onConfirm={() => { if (deleteTarget) { deleteBonReception(deleteTarget); setDeleteTarget(null); } }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
