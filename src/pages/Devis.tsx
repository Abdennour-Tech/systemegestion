import { useState, useMemo } from 'react';
import {
  Plus, Eye, Trash2, Download, X,
  FileText, ChevronDown, Search, Clock, Send, Check, XCircle, AlertCircle,
} from 'lucide-react';
import { useStock } from '../context/StockContext';
import type { Devis, LigneDevis, StatutDevis } from '../types';
import Modal from '../components/ui/Modal';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import SendDevisMenu from '../components/ui/SendDevisMenu';
import { generateBonPDF } from '../utils/pdf';
import { QRCodeSVG } from 'qrcode.react';

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' });
}

function formatCurrency(n: number) {
  return new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'MAD' }).format(n);
}

function formatDatetime(iso: string) {
  return new Date(iso).toLocaleString('fr-FR', {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
}

const STATUT_CONFIG: Record<StatutDevis, { label: string; badgeClass: string; icon: any }> = {
  brouillon: { label: 'Brouillon', badgeClass: 'bg-gray-100 text-gray-700 border-gray-300', icon: FileText },
  envoye: { label: 'Envoyé', badgeClass: 'bg-blue-100 text-blue-700 border-blue-300', icon: Send },
  accepte: { label: 'Accepté', badgeClass: 'bg-green-100 text-green-700 border-green-300', icon: Check },
  refuse: { label: 'Refusé', badgeClass: 'bg-red-100 text-red-700 border-red-300', icon: XCircle },
  expire: { label: 'Expiré', badgeClass: 'bg-yellow-100 text-yellow-700 border-yellow-300', icon: AlertCircle },
};

interface PDFButtonProps {
  devis: Devis;
  variant?: 'icon' | 'full';
}

function PDFButton({ devis, variant = 'full' }: PDFButtonProps) {
  const { produits } = useStock();
  const [loading, setLoading] = useState(false);

  async function handle() {
    setLoading(true);
    try {
      await generateBonPDF(devis, 'devis', produits);
    } finally {
      setLoading(false);
    }
  }

  if (variant === 'icon') {
    return (
      <button
        onClick={(e) => { e.stopPropagation(); handle(); }}
        disabled={loading}
        className="p-1.5 rounded-lg text-gray-400 hover:text-violet-600 hover:bg-violet-50 transition-colors disabled:opacity-50"
        title="Télécharger PDF"
      >
        {loading ? (
          <span className="w-[15px] h-[15px] border-2 border-violet-400 border-t-transparent rounded-full animate-spin block" />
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
      className="flex items-center gap-2 px-4 py-2 bg-violet-600 hover:bg-violet-700 disabled:opacity-60 text-white rounded-xl text-sm font-medium transition-colors"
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

interface CreerDevisProps {
  onClose: () => void;
}

function CreerDevis({ onClose }: CreerDevisProps) {
  const { produits, addDevis } = useStock();
  const [dateEmission, setDateEmission] = useState(new Date().toISOString().slice(0, 10));
  const defaultValidite = new Date();
  defaultValidite.setDate(defaultValidite.getDate() + 30);
  const [dateValidite, setDateValidite] = useState(defaultValidite.toISOString().slice(0, 10));

  const [societe, setSociete] = useState('');
  const [contact, setContact] = useState('');
  const [email, setEmail] = useState('');
  const [telephone, setTelephone] = useState('');
  const [adresse, setAdresse] = useState('');
  const [tauxTVA, setTauxTVA] = useState(20);
  const [conditions, setConditions] = useState('');
  const [notesInternes, setNotesInternes] = useState('');
  const [lignes, setLignes] = useState<LigneDevis[]>([{ produitId: '', quantite: 1, prixUnitaire: 0, remise: 0 }]);
  const [errors, setErrors] = useState<string[]>([]);

  const addLigne = () => setLignes((p) => [...p, { produitId: '', quantite: 1, prixUnitaire: 0, remise: 0 }]);
  const removeLigne = (i: number) => setLignes((p) => p.filter((_, idx) => idx !== i));
  const setLigne = <K extends keyof LigneDevis>(i: number, key: K, value: LigneDevis[K]) => {
    setLignes((prev) => {
      const next = [...prev];
      next[i] = { ...next[i], [key]: value };
      if (key === 'produitId') {
        const p = produits.find((pr) => pr.id === value);
        if (p) next[i].prixUnitaire = p.prixUnitaire;
      }
      return next;
    });
  };

  const validate = () => {
    const errs: string[] = [];
    if (!societe.trim()) errs.push('Le nom de la société est requis.');
    if (!contact.trim()) errs.push('Le nom du contact est requis.');
    if (lignes.some((l) => !l.produitId)) errs.push('Sélectionnez un produit pour chaque ligne.');
    if (lignes.some((l) => l.quantite <= 0)) errs.push('Les quantités doivent être > 0.');
    setErrors(errs);
    return errs.length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    addDevis({
      dateEmission: new Date(dateEmission).toISOString(),
      dateValidite: new Date(dateValidite).toISOString(),
      societe,
      contact,
      email,
      telephone,
      adresse,
      lignes,
      tauxTVA,
      conditions,
      notesInternes,
      statut: 'brouillon',
    });
    onClose();
  };

  const sousTotal = lignes.reduce((s, l) => s + l.quantite * l.prixUnitaire * (1 - l.remise / 100), 0);
  const tva = sousTotal * (tauxTVA / 100);
  const ttc = sousTotal + tva;

  return (
    <form onSubmit={handleSubmit} className="p-6 space-y-5 max-h-[80vh] overflow-y-auto">
      {errors.length > 0 && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl px-4 py-3 text-sm space-y-1">
          {errors.map((e, i) => <p key={i}>• {e}</p>)}
        </div>
      )}

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Date d'émission</label>
          <input type="date" value={dateEmission} onChange={(e) => setDateEmission(e.target.value)}
            className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Date de validité</label>
          <input type="date" value={dateValidite} onChange={(e) => setDateValidite(e.target.value)}
            className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500" />
        </div>
      </div>

      <div className="bg-violet-50 rounded-xl p-4 space-y-3">
        <p className="text-xs font-semibold text-violet-600 uppercase tracking-wide">Informations client</p>
        <div className="grid grid-cols-2 gap-3">
          <input value={societe} onChange={(e) => setSociete(e.target.value)} placeholder="Société *"
            className="col-span-2 border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500" />
          <input value={contact} onChange={(e) => setContact(e.target.value)} placeholder="Contact *"
            className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500" />
          <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email"
            className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500" />
          <input value={telephone} onChange={(e) => setTelephone(e.target.value)} placeholder="Téléphone"
            className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500" />
          <input value={adresse} onChange={(e) => setAdresse(e.target.value)} placeholder="Adresse" maxLength={80}
            className="col-span-2 border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500" />
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-2">
          <label className="text-sm font-medium text-gray-700">Produits</label>
          <button type="button" onClick={addLigne} className="text-xs text-violet-600 hover:text-violet-700 font-medium flex items-center gap-1">
            <Plus size={13} /> Ajouter une ligne
          </button>
        </div>
        <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
          {lignes.map((l, i) => {
            const prod = produits.find((p) => p.id === l.produitId);
            const prixLigneHT = l.quantite * l.prixUnitaire * (1 - l.remise / 100);
            return (
              <div key={i} className="flex gap-1.5 items-center bg-gray-50 rounded-lg p-2 text-xs">
                <div className="relative flex-1">
                  <select value={l.produitId} onChange={(e) => setLigne(i, 'produitId', e.target.value)}
                    className="w-full border border-gray-200 rounded-lg px-2 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-violet-500 appearance-none bg-white">
                    <option value="">Sélectionner...</option>
                    {produits.map((p) => <option key={p.id} value={p.id}>{p.code} — {p.nom}</option>)}
                  </select>
                  <ChevronDown size={10} className="absolute right-1 top-2.5 text-gray-400 pointer-events-none" />
                </div>
                <input type="number" min={1} value={l.quantite} onChange={(e) => setLigne(i, 'quantite', Number(e.target.value))}
                  className="w-12 border border-gray-200 rounded-lg px-1.5 py-1.5 text-center focus:outline-none focus:ring-1 focus:ring-violet-500 bg-white" placeholder="Q" />
                <input type="number" min={0} step="0.01" value={l.prixUnitaire} onChange={(e) => setLigne(i, 'prixUnitaire', Number(e.target.value))}
                  className="w-16 border border-gray-200 rounded-lg px-1.5 py-1.5 text-center focus:outline-none focus:ring-1 focus:ring-violet-500 bg-white" placeholder="PU" />
                <input type="number" min={0} max={100} value={l.remise} onChange={(e) => setLigne(i, 'remise', Number(e.target.value))}
                  className="w-12 border border-gray-200 rounded-lg px-1.5 py-1.5 text-center focus:outline-none focus:ring-1 focus:ring-violet-500 bg-white" placeholder="%" title="Remise %" />
                <span className="text-gray-500 w-16 text-right">{formatCurrency(prixLigneHT)}</span>
                {lignes.length > 1 && <button type="button" onClick={() => removeLigne(i)} className="text-red-400 hover:text-red-600 p-1"><X size={12} /></button>}
              </div>
            );
          })}
        </div>
      </div>

      <div className="bg-violet-50 rounded-xl p-3 space-y-1 text-sm">
        <div className="flex justify-between">
          <span className="text-gray-600">Sous-total HT</span>
          <span className="font-semibold text-gray-900">{formatCurrency(sousTotal)}</span>
        </div>
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-2">
            <label className="text-gray-600">TVA</label>
            <input type="number" min={0} max={100} value={tauxTVA} onChange={(e) => setTauxTVA(Number(e.target.value))}
              className="w-12 border border-gray-200 rounded px-2 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-violet-500" />
            <span className="text-gray-500">%</span>
          </div>
          <span className="font-semibold text-gray-900">{formatCurrency(tva)}</span>
        </div>
        <div className="flex justify-between pt-1 border-t border-violet-200">
          <span className="font-bold text-gray-700">TOTAL TTC</span>
          <span className="text-base font-bold text-violet-700">{formatCurrency(ttc)}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">Conditions</label>
          <textarea value={conditions} onChange={(e) => setConditions(e.target.value)} rows={3}
            className="w-full border border-gray-200 rounded-lg px-2 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-violet-500"
            placeholder="Modalités de paiement, délai de livraison..." />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">Notes internes</label>
          <textarea value={notesInternes} onChange={(e) => setNotesInternes(e.target.value)} rows={3}
            className="w-full border border-gray-200 rounded-lg px-2 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-violet-500"
            placeholder="Non visibles sur le PDF client" />
        </div>
      </div>

      <div className="flex gap-3 justify-end pt-2 border-t border-gray-100">
        <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl border border-gray-200 text-gray-600 text-sm font-medium hover:bg-gray-50">
          Annuler
        </button>
        <button type="submit" className="px-5 py-2 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-sm font-semibold shadow-sm transition-colors">
          Créer le devis
        </button>
      </div>
    </form>
  );
}

function DevisDetail({ devis }: { devis: Devis }) {
  const { produits, updateDevisStatut, addBonSortie, recordDevisSend } = useStock();
  const [showConversion, setShowConversion] = useState(false);
  const [showStatusDropdown, setShowStatusDropdown] = useState(false);
  const [showStatusConfirm, setShowStatusConfirm] = useState(false);
  const [pendingStatut, setPendingStatut] = useState<StatutDevis | null>(null);

  const total = devis.lignes.reduce((s, l) => s + l.quantite * l.prixUnitaire * (1 - l.remise / 100), 0);
  const tva = total * (devis.tauxTVA / 100);
  const ttc = total + tva;
  const qrText = `${devis.numero} | /devis/${devis.numero}`;
  const { label, badgeClass, icon: StatutIcon } = STATUT_CONFIG[devis.statut];

  const handleStatusChange = (newStatut: StatutDevis) => {
    if (newStatut === devis.statut) {
      setShowStatusDropdown(false);
      return;
    }
    setPendingStatut(newStatut);
    setShowStatusDropdown(false);
    setShowStatusConfirm(true);
  };

  const confirmStatusChange = () => {
    if (pendingStatut) {
      updateDevisStatut(devis.id, pendingStatut);
      setShowStatusConfirm(false);
      setPendingStatut(null);
    }
  };

  const handleConvertToBonSortie = () => {
    addBonSortie({
      date: new Date().toISOString(),
      societe: devis.societe,
      contact: devis.contact,
      lignes: devis.lignes.map((l) => ({ produitId: l.produitId, quantite: l.quantite, prixUnitaire: l.prixUnitaire })),
      statut: 'en_attente',
      notes: `Généré depuis devis ${devis.numero}`,
    });
    setShowConversion(false);
  };

  return (
    <div className="p-6 space-y-5">
      <div className="flex gap-3 items-center justify-between flex-wrap">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="bg-violet-100 text-violet-700 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wide">Devis</span>
          <span className="font-mono font-bold text-violet-700">{devis.numero}</span>
          <div className="relative">
            <button onClick={() => setShowStatusDropdown(!showStatusDropdown)}
              className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium border cursor-pointer hover:opacity-80 transition-opacity ${badgeClass}`}>
              <StatutIcon size={12} /> {label}
              <ChevronDown size={11} />
            </button>
            {showStatusDropdown && (
              <div className="absolute top-full mt-1 left-0 bg-white border border-gray-200 rounded-lg shadow-lg z-20 min-w-max">
                {Object.entries(STATUT_CONFIG).map(([stat, { label: lbl }]) => (
                  <button key={stat} onClick={() => handleStatusChange(stat as StatutDevis)}
                    className={`block w-full text-left px-3 py-2 text-xs font-medium transition-colors ${stat === devis.statut ? 'bg-violet-100 text-violet-700' : 'hover:bg-gray-100 text-gray-700'}`}>
                    {stat === devis.statut && <span className="mr-2">✓</span>}
                    {lbl}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
        <div className="flex gap-2">
          {devis.statut === 'accepte' && (
            <button onClick={() => setShowConversion(true)}
              className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-xl text-xs font-medium transition-colors">
              → Convertir en BS
            </button>
          )}
          <SendDevisMenu devis={devis} produits={produits} onSent={() => recordDevisSend(devis.id)} variant="button" />
          <PDFButton devis={devis} variant="full" />
        </div>
      </div>

      <div className="flex justify-between items-start bg-violet-50 rounded-2xl p-4 gap-4">
        <div className="space-y-1 text-sm">
          <p className="text-xs font-semibold text-violet-600 uppercase tracking-wide">Client</p>
          <p className="font-bold text-gray-900">{devis.societe}</p>
          <p className="text-gray-600">Contact : <strong>{devis.contact}</strong></p>
          {devis.email && <p className="text-gray-500 text-xs">{devis.email}</p>}
          {devis.telephone && <p className="text-gray-500 text-xs">{devis.telephone}</p>}
          <p className="text-xs text-gray-500 mt-1">Émission : <strong>{formatDate(devis.dateEmission)}</strong></p>
          <p className="text-xs text-gray-500">Validité : <strong>{formatDate(devis.dateValidite)}</strong></p>
        </div>
        <div className="text-center flex-shrink-0">
          <div className="bg-white p-2 rounded-xl shadow-sm border border-violet-100">
            <QRCodeSVG value={qrText} size={72} />
          </div>
          <p className="text-[10px] text-gray-400 mt-1">{devis.numero}</p>
        </div>
      </div>

      <div className="rounded-xl overflow-hidden border border-gray-100">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-violet-600 text-white">
              <th className="text-left px-3 py-2.5 text-xs font-semibold">Code</th>
              <th className="text-left px-3 py-2.5 text-xs font-semibold">Désignation</th>
              <th className="text-center px-3 py-2.5 text-xs font-semibold">Qté</th>
              <th className="text-right px-3 py-2.5 text-xs font-semibold">P.U.</th>
              <th className="text-center px-3 py-2.5 text-xs font-semibold">Remise</th>
              <th className="text-right px-3 py-2.5 text-xs font-semibold">Total</th>
            </tr>
          </thead>
          <tbody>
            {devis.lignes.map((l, i) => {
              const p = produits.find((pr) => pr.id === l.produitId);
              const prixLigneHT = l.quantite * l.prixUnitaire * (1 - l.remise / 100);
              return (
                <tr key={i} className={i % 2 === 0 ? 'bg-gray-50' : 'bg-white'}>
                  <td className="px-3 py-2 font-mono text-xs text-gray-500">{p?.code ?? '—'}</td>
                  <td className="px-3 py-2 font-medium text-gray-900">{p?.nom ?? l.produitId}</td>
                  <td className="px-3 py-2 text-center font-bold">{l.quantite}</td>
                  <td className="px-3 py-2 text-right text-gray-600">{formatCurrency(l.prixUnitaire)}</td>
                  <td className="px-3 py-2 text-center text-gray-600">{l.remise > 0 ? `${l.remise}%` : '—'}</td>
                  <td className="px-3 py-2 text-right font-bold text-gray-900">{formatCurrency(prixLigneHT)}</td>
                </tr>
              );
            })}
          </tbody>
          <tfoot>
            <tr className="bg-violet-50 border-t-2 border-violet-200">
              <td colSpan={5} className="px-3 py-2 text-right font-bold text-gray-700">Sous-total HT</td>
              <td className="px-3 py-2 text-right font-bold text-gray-900">{formatCurrency(total)}</td>
            </tr>
            <tr className="bg-violet-50">
              <td colSpan={5} className="px-3 py-2 text-right font-bold text-gray-700">TVA ({devis.tauxTVA}%)</td>
              <td className="px-3 py-2 text-right font-bold text-gray-900">{formatCurrency(tva)}</td>
            </tr>
            <tr className="bg-violet-50 border-t-2 border-violet-200">
              <td colSpan={5} className="px-3 py-3 text-right font-bold text-gray-700 text-base">TOTAL TTC</td>
              <td className="px-3 py-3 text-right font-bold text-violet-700 text-base">{formatCurrency(ttc)}</td>
            </tr>
          </tfoot>
        </table>
      </div>

      {(devis.conditions || devis.notesInternes) && (
        <div className="space-y-3">
          {devis.conditions && (
            <div className="bg-gray-50 rounded-xl p-3">
              <p className="text-xs font-semibold text-gray-600 uppercase mb-1">Conditions</p>
              <p className="text-sm text-gray-700 whitespace-pre-wrap">{devis.conditions}</p>
            </div>
          )}
          {devis.notesInternes && (
            <div className="bg-yellow-50 rounded-xl p-3 border border-yellow-200">
              <p className="text-xs font-semibold text-yellow-700 uppercase mb-1">📌 Notes internes</p>
              <p className="text-sm text-yellow-800 whitespace-pre-wrap">{devis.notesInternes}</p>
            </div>
          )}
        </div>
      )}

      {devis.historiqueStatuts && devis.historiqueStatuts.length > 0 && (
        <div className="bg-gray-50 rounded-xl p-4 border border-gray-100">
          <div className="flex items-center gap-2 mb-3">
            <Clock size={14} className="text-gray-400" />
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Historique des statuts</p>
          </div>
          <div className="space-y-2">
            {devis.historiqueStatuts.map((h, i) => {
              const { label: lDe } = STATUT_CONFIG[h.de];
              const { label: lVers } = STATUT_CONFIG[h.vers];
              return (
                <div key={i} className="flex items-center gap-2 text-xs text-gray-600">
                  <span className="w-1.5 h-1.5 rounded-full bg-gray-300" />
                  {lDe} → <span className="font-semibold">{lVers}</span> le {formatDatetime(h.date)}
                </div>
              );
            })}
            {devis.dernierEnvoi && (
              <div className="flex items-center gap-2 text-xs text-gray-600 pt-2 border-t border-gray-200">
                <span className="w-1.5 h-1.5 rounded-full bg-violet-300" />
                Dernier envoi le {formatDatetime(devis.dernierEnvoi)}
              </div>
            )}
          </div>
        </div>
      )}

      {showStatusConfirm && pendingStatut && (
        <ConfirmDialog
          open={true}
          title="Changer le statut du devis"
          message={`Changer ${devis.numero} de "${label}" à "${STATUT_CONFIG[pendingStatut].label}" ?`}
          onConfirm={confirmStatusChange}
          onCancel={() => { setShowStatusConfirm(false); setPendingStatut(null); }}
        />
      )}

      {showConversion && (
        <ConfirmDialog
          open={true}
          title="Convertir en bon de sortie"
          message={`Créer un nouveau bon de sortie avec les ${devis.lignes.length} ligne(s) de ${devis.numero} ?`}
          onConfirm={handleConvertToBonSortie}
          onCancel={() => setShowConversion(false)}
        />
      )}
    </div>
  );
}

export default function DevisPage() {
  const { produits, devis, deleteDevis, recordDevisSend } = useStock();
  const [showModal, setShowModal] = useState(false);
  const [selectedDevis, setSelectedDevis] = useState<Devis | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [filterStatut, setFilterStatut] = useState<StatutDevis | 'tous'>('tous');

  const filteredDevis = useMemo(() => {
    return devis.filter((d) => {
      const matchStatut = filterStatut === 'tous' || d.statut === filterStatut;
      const matchSearch = search === '' || 
        d.numero.toLowerCase().includes(search.toLowerCase()) ||
        d.societe.toLowerCase().includes(search.toLowerCase()) ||
        d.contact.toLowerCase().includes(search.toLowerCase());
      return matchStatut && matchSearch;
    }).sort((a, b) => new Date(b.dateEmission).getTime() - new Date(a.dateEmission).getTime());
  }, [devis, search, filterStatut]);

  const handleDelete = (id: string) => {
    setDeleteTarget(id);
    setShowDeleteConfirm(true);
  };

  const confirmDelete = () => {
    if (deleteTarget) {
      deleteDevis(deleteTarget);
      setShowDeleteConfirm(false);
      setDeleteTarget(null);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-violet-50 to-indigo-50 p-6">
      <div className="max-w-7xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-2">
              <FileText className="text-violet-600" size={32} />
              Devis
            </h1>
            <p className="text-sm text-gray-500 mt-1">Gestion des devis et cotations</p>
          </div>
          <button onClick={() => setShowModal(true)}
            className="flex items-center gap-2 px-5 py-3 bg-violet-600 hover:bg-violet-700 text-white rounded-2xl font-semibold shadow-lg transition-colors">
            <Plus size={18} /> Créer un devis
          </button>
        </div>

        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 mb-6">
          <div className="flex gap-4 items-center flex-wrap">
            <div className="flex-1 min-w-56 relative">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input type="text" value={search} onChange={(e) => setSearch(e.target.value)}
                placeholder="Recherche par n°, société, contact..."
                className="w-full pl-9 pr-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-violet-500" />
            </div>
            <div className="relative">
              <select value={filterStatut} onChange={(e) => setFilterStatut(e.target.value as any)}
                className="px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-violet-500 appearance-none bg-white pr-8">
                <option value="tous">Tous les statuts</option>
                {Object.entries(STATUT_CONFIG).map(([key, { label }]) => (
                  <option key={key} value={key}>{label}</option>
                ))}
              </select>
              <ChevronDown size={13} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
          {[
            { label: 'Total', count: filteredDevis.length, color: 'violet' },
            { label: 'Brouillons', count: filteredDevis.filter(d => d.statut === 'brouillon').length, color: 'gray' },
            { label: 'Envoyés', count: filteredDevis.filter(d => d.statut === 'envoye').length, color: 'blue' },
            { label: 'Acceptés', count: filteredDevis.filter(d => d.statut === 'accepte').length, color: 'green' },
          ].map(({ label, count, color }) => (
            <div key={label} className="bg-white rounded-xl p-3 border border-gray-100 text-center">
              <p className={`text-2xl font-bold text-${color}-600`}>{count}</p>
              <p className="text-xs text-gray-600 font-medium">{label}</p>
            </div>
          ))}
        </div>

        {filteredDevis.length === 0 ? (
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-12 text-center">
            <FileText size={48} className="mx-auto text-gray-300 mb-3" />
            <p className="text-gray-500 font-medium">Aucun devis trouvé</p>
            <p className="text-sm text-gray-400 mt-1">Créez un premier devis pour commencer</p>
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-100">
                  <tr>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-600 uppercase">Numéro</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-600 uppercase">Société</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-600 uppercase">Date</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-600 uppercase">Statut</th>
                    <th className="text-right px-4 py-3 text-xs font-semibold text-gray-600 uppercase">Total</th>
                    <th className="text-right px-4 py-3 text-xs font-semibold text-gray-600 uppercase">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredDevis.map((d, i) => {
                    const total = d.lignes.reduce((s, l) => s + l.quantite * l.prixUnitaire * (1 - l.remise / 100), 0);
                    const ttc = total * (1 + d.tauxTVA / 100);
                    const { label, badgeClass, icon: StatutIcon } = STATUT_CONFIG[d.statut];
                    return (
                      <tr key={d.id} className={`border-b border-gray-100 ${i % 2 === 0 ? 'bg-white' : 'bg-gray-50'} hover:bg-violet-50 transition-colors`}>
                        <td className="px-4 py-3 font-mono font-bold text-violet-700 cursor-pointer hover:underline" onClick={() => setSelectedDevis(d)}>{d.numero}</td>
                        <td className="px-4 py-3 text-sm text-gray-900 font-medium">{d.societe}</td>
                        <td className="px-4 py-3 text-sm text-gray-600">{formatDate(d.dateEmission)}</td>
                        <td className="px-4 py-3">
                          <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium border ${badgeClass}`}>
                            <StatutIcon size={11} /> {label}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right font-semibold text-gray-900">{formatCurrency(ttc)}</td>
                        <td className="px-4 py-3 text-right space-x-2 flex justify-end gap-1">
                          <button onClick={() => setSelectedDevis(d)} className="p-2 rounded-lg text-gray-400 hover:text-blue-600 hover:bg-blue-50 transition-colors" title="Voir">
                            <Eye size={16} />
                          </button>
                          <SendDevisMenu devis={d} produits={produits} onSent={() => recordDevisSend(d.id)} variant="icon" />
                          <PDFButton devis={d} variant="icon" />
                          <button onClick={() => handleDelete(d.id)} className="p-2 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors" title="Supprimer">
                            <Trash2 size={16} />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {showModal && <Modal open={true} title="Créer un devis" onClose={() => setShowModal(false)}><CreerDevis onClose={() => setShowModal(false)} /></Modal>}
      {selectedDevis && <Modal open={true} title={`Détail - ${selectedDevis.numero}`} onClose={() => setSelectedDevis(null)}><DevisDetail devis={selectedDevis} /></Modal>}
      {showDeleteConfirm && deleteTarget && (
        <ConfirmDialog
          open={true}
          title="Supprimer le devis"
          message="Cette action est irréversible."
          onConfirm={confirmDelete}
          onCancel={() => setShowDeleteConfirm(false)}
        />
      )}
    </div>
  );
}
