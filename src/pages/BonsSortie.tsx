import { useState } from 'react';
import {
  Plus, Eye, Trash2, Download, X,
  PackageMinus, ChevronDown, Search, Clock,
} from 'lucide-react';
import { useStock } from '../context/StockContext';
import type { BonSortie, LigneBon, StatutBon } from '../types';
import Modal from '../components/ui/Modal';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import { generateBonPDF } from '../utils/pdf';
import { getStockStatus } from '../components/ui/StockBadge';
import { QRCodeSVG } from 'qrcode.react';
import StatutDropdown, { STATUT_CONFIG } from '../components/ui/StatutDropdown';

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' });
}
function formatCurrency(n: number) {
  return new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'MAD' }).format(n);
}

const STATUT_LABELS: Record<StatutBon, string> = {
  en_attente: 'EN ATTENTE',
  valide: 'VALIDÉ',
  livre: 'LIVRÉ',
};

// ─── Bouton PDF réutilisable ──────────────────────────────────────────────────

interface PDFButtonProps {
  bon: BonSortie;
  variant?: 'icon' | 'full';
}

function PDFButton({ bon, variant = 'full' }: PDFButtonProps) {
  const { produits } = useStock();
  const [loading, setLoading] = useState(false);

  async function handle() {
    setLoading(true);
    try {
      await generateBonPDF(bon, 'sortie', produits);
    } finally {
      setLoading(false);
    }
  }

  if (variant === 'icon') {
    return (
      <button
        onClick={(e) => { e.stopPropagation(); handle(); }}
        disabled={loading}
        className="p-1.5 rounded-lg text-gray-400 hover:text-blue-600 hover:bg-blue-50 transition-colors disabled:opacity-50"
        title="Télécharger PDF"
      >
        {loading ? (
          <span className="w-[15px] h-[15px] border-2 border-blue-400 border-t-transparent rounded-full animate-spin block" />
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
      className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white rounded-xl text-sm font-medium transition-colors"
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

// ─── Vue détail d'un bon de sortie ────────────────────────────────────────────

function BonDetail({ bon }: { bon: BonSortie }) {
  const { produits } = useStock();
  const total = bon.lignes.reduce((s, l) => s + l.quantite * l.prixUnitaire, 0);
  const qrText = `${bon.numero} | /bons/sortie/${bon.numero}`;
  const { label, badgeClass, icon: StatutIcon } = STATUT_CONFIG[bon.statut];

  function formatDatetime(iso: string) {
    return new Date(iso).toLocaleString('fr-FR', {
      day: '2-digit', month: '2-digit', year: 'numeric',
      hour: '2-digit', minute: '2-digit',
    });
  }

  return (
    <div className="p-6 space-y-5">
      {/* Barre d'actions */}
      <div className="flex gap-3 items-center justify-between">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="bg-blue-100 text-blue-700 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wide">
            Bon de sortie
          </span>
          <span className="font-mono font-bold text-blue-700">{bon.numero}</span>
          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium border ${badgeClass}`}>
            <StatutIcon size={11} /> {label}
          </span>
        </div>
        <PDFButton bon={bon} variant="full" />
      </div>

      {/* En-tête infos + QR */}
      <div className="flex justify-between items-start bg-blue-50 rounded-2xl p-4 gap-4">
        <div className="space-y-1">
          <p className="text-xs font-semibold text-blue-600 uppercase tracking-wide">Client / Destinataire</p>
          <p className="text-lg font-bold text-gray-900">{bon.societe}</p>
          <p className="text-sm text-gray-600">Contact : <strong>{bon.contact}</strong></p>
          <p className="text-sm text-gray-500">Date : <strong>{formatDate(bon.date)}</strong></p>
          {bon.notes && <p className="text-xs text-gray-400 italic mt-1">Note : {bon.notes}</p>}
        </div>
        <div className="text-center flex-shrink-0">
          <div className="bg-white p-2 rounded-xl shadow-sm border border-blue-100">
            <QRCodeSVG value={qrText} size={72} />
          </div>
          <p className="text-[10px] text-gray-400 mt-1">{bon.numero}</p>
        </div>
      </div>

      {/* Tableau produits */}
      <div className="rounded-xl overflow-hidden border border-gray-100">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-blue-600 text-white">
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
            <tr className="bg-blue-50 border-t-2 border-blue-200">
              <td colSpan={5} className="px-3 py-3 text-right font-bold text-gray-700 text-sm">TOTAL HT</td>
              <td className="px-3 py-3 text-right font-bold text-blue-700 text-base">{formatCurrency(total)}</td>
            </tr>
          </tfoot>
        </table>
      </div>

      {/* Historique des statuts */}
      {bon.historiqueStatuts && bon.historiqueStatuts.length > 0 && (
        <div className="bg-gray-50 rounded-xl p-4 border border-gray-100">
          <div className="flex items-center gap-2 mb-3">
            <Clock size={14} className="text-gray-400" />
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Historique des statuts</p>
          </div>
          <div className="space-y-2">
            {bon.historiqueStatuts.map((h, i) => {
              const { label: lDe, icon: IDe } = STATUT_CONFIG[h.de];
              const { label: lVers, icon: IVers } = STATUT_CONFIG[h.vers];
              return (
                <div key={i} className="flex items-center gap-2 text-xs text-gray-600">
                  <span className="w-1.5 h-1.5 rounded-full bg-gray-300 flex-shrink-0" />
                  <IDe size={11} className="text-gray-400 flex-shrink-0" />
                  <span className="font-medium text-gray-500">{lDe}</span>
                  <span className="text-gray-300 mx-0.5">→</span>
                  <IVers size={11} className="text-indigo-400 flex-shrink-0" />
                  <span className="font-semibold text-gray-700">{lVers}</span>
                  <span className="text-gray-400 ml-auto flex-shrink-0">le {formatDatetime(h.date)}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Zone signatures */}
      <div className="grid grid-cols-2 gap-6 pt-2">
        {['Signature Client', 'Signature Responsable Livraison'].map((label) => (
          <div key={label} className="border-t-2 border-dashed border-blue-200 pt-3">
            <p className="text-xs font-semibold text-blue-600 uppercase">{label}</p>
            <div className="h-12" />
            <p className="text-xs text-gray-400">Nom & cachet</p>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Formulaire création bon sortie ──────────────────────────────────────────

function CreerBonSortie({ onClose }: { onClose: () => void }) {
  const { produits, addBonSortie } = useStock();
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [societe, setSociete] = useState('');
  const [contact, setContact] = useState('');
  const [notes, setNotes] = useState('');
  const [lignes, setLignes] = useState<LigneBon[]>([{ produitId: '', quantite: 1, prixUnitaire: 0 }]);
  const [errors, setErrors] = useState<string[]>([]);

  function addLigne() { setLignes((p) => [...p, { produitId: '', quantite: 1, prixUnitaire: 0 }]); }
  function removeLigne(i: number) { setLignes((p) => p.filter((_, idx) => idx !== i)); }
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
    if (!societe.trim()) errs.push('Le nom de la société est requis.');
    if (!contact.trim()) errs.push('Le nom du contact est requis.');
    if (lignes.some((l) => !l.produitId)) errs.push('Sélectionnez un produit pour chaque ligne.');
    if (lignes.some((l) => l.quantite <= 0)) errs.push('Les quantités doivent être > 0.');
    lignes.forEach((l) => {
      const p = produits.find((pr) => pr.id === l.produitId);
      if (p && l.quantite > p.quantite)
        errs.push(`Stock insuffisant pour "${p.nom}" : demandé ${l.quantite}, disponible ${p.quantite}.`);
    });
    setErrors(errs);
    return errs.length === 0;
  }
  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!validate()) return;
    addBonSortie({ date: new Date(date).toISOString(), societe, contact, lignes, statut: 'en_attente', notes });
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
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Date</label>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)}
            className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Société <span className="text-red-500">*</span></label>
          <input value={societe} onChange={(e) => setSociete(e.target.value)} placeholder="Nom de la société"
            className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
        </div>
        <div className="sm:col-span-2">
          <label className="block text-sm font-medium text-gray-700 mb-1">Contact <span className="text-red-500">*</span></label>
          <input value={contact} onChange={(e) => setContact(e.target.value)} placeholder="Prénom Nom du contact"
            className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-2">
          <label className="text-sm font-medium text-gray-700">Produits demandés</label>
          <button type="button" onClick={addLigne} className="text-xs text-blue-600 hover:text-blue-700 font-medium flex items-center gap-1">
            <Plus size={13} /> Ajouter une ligne
          </button>
        </div>
        <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
          {lignes.map((l, i) => {
            const prod = produits.find((p) => p.id === l.produitId);
            const insuf = prod && l.quantite > prod.quantite;
            return (
              <div key={i} className={`flex gap-2 items-center rounded-xl p-2 ${insuf ? 'bg-red-50 border border-red-200' : 'bg-gray-50'}`}>
                <div className="relative flex-1">
                  <select value={l.produitId} onChange={(e) => setLigne(i, 'produitId', e.target.value)}
                    className="w-full border border-gray-200 rounded-lg px-2 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 appearance-none bg-white">
                    <option value="">Sélectionner...</option>
                    {produits.map((p) => <option key={p.id} value={p.id}>{p.code} — {p.nom} (dispo: {p.quantite})</option>)}
                  </select>
                  <ChevronDown size={12} className="absolute right-2 top-3 text-gray-400 pointer-events-none" />
                </div>
                {prod && (
                  <span className={`text-xs whitespace-nowrap ${insuf ? 'text-red-600 font-semibold' : getStockStatus(prod) === 'ok' ? 'text-emerald-600' : 'text-orange-600'}`}>
                    {insuf ? '⚠ ' : ''}Dispo: {prod.quantite}
                  </span>
                )}
                <input type="number" min={1} value={l.quantite} onChange={(e) => setLigne(i, 'quantite', Number(e.target.value))}
                  className={`w-16 border rounded-lg px-2 py-2 text-sm text-center focus:outline-none focus:ring-1 bg-white ${insuf ? 'border-red-400 focus:ring-red-400' : 'border-gray-200 focus:ring-blue-500'}`} />
                <input type="number" min={0} step="0.01" value={l.prixUnitaire} onChange={(e) => setLigne(i, 'prixUnitaire', Number(e.target.value))}
                  className="w-24 border border-gray-200 rounded-lg px-2 py-2 text-sm text-right focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white" />
                {lignes.length > 1 && (
                  <button type="button" onClick={() => removeLigne(i)} className="text-red-400 hover:text-red-600 p-1"><X size={14} /></button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div className="bg-blue-50 rounded-xl p-3 flex justify-between items-center">
        <span className="text-sm font-medium text-blue-700">Total bon</span>
        <span className="text-lg font-bold text-blue-700">{formatCurrency(total)}</span>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Notes (optionnel)</label>
        <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} placeholder="Adresse livraison, instructions..."
          className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
      </div>

      <div className="flex gap-3 justify-end pt-2 border-t border-gray-100">
        <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl border border-gray-200 text-gray-600 text-sm font-medium hover:bg-gray-50">Annuler</button>
        <button type="submit" className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold shadow-sm transition-colors">Valider le bon</button>
      </div>
    </form>
  );
}

// ─── Page principale ──────────────────────────────────────────────────────────

export default function BonsSortie() {
  const { bonsSortie, deleteBonSortie, updateBonSortieStatut } = useStock();
  const [showCreate, setShowCreate] = useState(false);
  const [viewBon, setViewBon] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);
  const [filterStatut, setFilterStatut] = useState<StatutBon | ''>('');
  const [search, setSearch] = useState('');

  const filtered = bonsSortie.filter((b) => {
    const q = search.toLowerCase();
    const matchSearch = !q || b.numero.toLowerCase().includes(q) || b.societe.toLowerCase().includes(q) || b.contact.toLowerCase().includes(q);
    const matchStatut = !filterStatut || b.statut === filterStatut;
    return matchSearch && matchStatut;
  });

  const selectedBon = bonsSortie.find((b) => b.id === viewBon) ?? null;

  function getBonTotal(bon: BonSortie) {
    return bon.lignes.reduce((s, l) => s + l.quantite * l.prixUnitaire, 0);
  }

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
        <div className="flex gap-2 flex-1">
          <div className="relative flex-1 max-w-xs">
            <Search size={15} className="absolute left-3 top-2.5 text-gray-400" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Rechercher..."
              className="w-full pl-9 pr-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white" />
          </div>
          <select value={filterStatut} onChange={(e) => setFilterStatut(e.target.value as StatutBon | '')}
            className="px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white">
            <option value="">Tous les statuts</option>
            <option value="en_attente">En attente</option>
            <option value="valide">Validé</option>
            <option value="livre">Livré</option>
          </select>
        </div>
        <button onClick={() => setShowCreate(true)}
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-xl text-sm font-semibold shadow-sm transition-colors">
          <Plus size={16} /> Nouveau bon
        </button>
      </div>

      {/* Statistiques */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: 'En attente', value: bonsSortie.filter((b) => b.statut === 'en_attente').length, color: 'bg-yellow-50 text-yellow-700' },
          { label: 'Validés',    value: bonsSortie.filter((b) => b.statut === 'valide').length,     color: 'bg-blue-50 text-blue-700' },
          { label: 'Livrés',     value: bonsSortie.filter((b) => b.statut === 'livre').length,      color: 'bg-emerald-50 text-emerald-700' },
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
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Société</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide hidden sm:table-cell">Contact</th>
                <th className="text-center px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide hidden md:table-cell">Date</th>
                <th className="text-center px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Statut</th>
                <th className="text-right px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Montant</th>
                <th className="text-center px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={7} className="text-center py-12 text-gray-400">
                    <PackageMinus size={32} className="mx-auto mb-2 opacity-30" />Aucun bon de sortie
                  </td>
                </tr>
              )}
              {filtered.map((b) => {
                const { label, badgeClass, icon: Icon } = STATUT_CONFIG[b.statut];
                return (
                  <tr key={b.id} className="hover:bg-gray-50/80 transition-colors">
                    <td className="px-4 py-3"><span className="font-mono font-bold text-blue-700 text-sm">{b.numero}</span></td>
                    <td className="px-4 py-3 font-medium text-gray-800">{b.societe}</td>
                    <td className="px-4 py-3 text-gray-500 hidden sm:table-cell">{b.contact}</td>
                    <td className="px-4 py-3 text-center text-gray-500 hidden md:table-cell">{formatDate(b.date)}</td>
                    {/* Statut : dropdown avec confirmation */}
                    <td className="px-4 py-3 text-center">
                      <StatutDropdown
                        bonId={b.id}
                        bonNumero={b.numero}
                        statut={b.statut}
                        onUpdate={updateBonSortieStatut}
                      />
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-gray-900">{formatCurrency(getBonTotal(b))}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-center gap-1">
                        {/* Voir détail */}
                        <button
                          onClick={(e) => { e.stopPropagation(); setViewBon(b.id); }}
                          className="p-1.5 rounded-lg text-gray-400 hover:text-blue-600 hover:bg-blue-50 transition-colors"
                          title="Voir le détail"
                        >
                          <Eye size={15} />
                        </button>
                        {/* PDF */}
                        <PDFButton bon={b} variant="icon" />
                        {/* Supprimer */}
                        <button
                          onClick={(e) => { e.stopPropagation(); setDeleteTarget(b.id); }}
                          className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                          title="Supprimer"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal création */}
      <Modal open={showCreate} onClose={() => setShowCreate(false)} title="Créer un bon de sortie" size="lg">
        <CreerBonSortie onClose={() => setShowCreate(false)} />
      </Modal>

      {/* Modal vue détail */}
      <Modal
        open={!!viewBon}
        onClose={() => setViewBon(null)}
        title={selectedBon ? `${selectedBon.numero} — ${STATUT_LABELS[selectedBon.statut]}` : ''}
        size="xl"
      >
        {selectedBon && <BonDetail bon={selectedBon} />}
      </Modal>

      {/* Confirmation suppression */}
      <ConfirmDialog
        open={!!deleteTarget}
        title="Supprimer le bon de sortie"
        message={`Supprimer ${bonsSortie.find(b => b.id === deleteTarget)?.numero ?? 'ce bon'} ? Le stock ne sera pas recalculé. Cette action est irréversible.`}
        onConfirm={() => { if (deleteTarget) { deleteBonSortie(deleteTarget); setDeleteTarget(null); } }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
