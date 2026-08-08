import { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Plus, Search, Grid3X3, List, Edit2, Trash2,
  Package, Filter, X, Upload, ChevronDown, FileText,
} from 'lucide-react';
import { useStock, generateProduitCode } from '../context/StockContext';
import type { Produit } from '../types';
import Modal from '../components/ui/Modal';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import StockBadge, { getStockStatus } from '../components/ui/StockBadge';

// ─── Formulaire produit ───────────────────────────────────────────────────────

const UNITES = ['pièce', 'kg', 'litre', 'carton', 'boîte', 'palette', 'mètre', 'rouleau'];
const CATEGORIES = [
  'Informatique', 'Accessoires', 'Écrans', 'Câbles', 'Stockage',
  'Composants', 'Réseau', 'Impression', 'Fournitures bureau', 'Autre',
];

type FormData = Omit<Produit, 'id' | 'code' | 'dateAjout' | 'derniereMiseAJour'>;

const emptyForm = (): FormData => ({
  nom: '',
  categorie: 'Informatique',
  unite: 'pièce',
  quantite: 0,
  seuilMin: 5,
  prixUnitaire: 0,
  image: '',
  fournisseur: '',
});

interface ProduitFormProps {
  initial?: Produit;
  onSubmit: (data: FormData) => void;
  onCancel: () => void;
  previewCode: string;
}

function ProduitForm({ initial, onSubmit, onCancel, previewCode }: ProduitFormProps) {
  const [form, setForm] = useState<FormData>(
    initial
      ? {
          nom: initial.nom,
          categorie: initial.categorie,
          unite: initial.unite,
          quantite: initial.quantite,
          seuilMin: initial.seuilMin,
          prixUnitaire: initial.prixUnitaire,
          image: initial.image ?? '',
          fournisseur: initial.fournisseur ?? '',
        }
      : emptyForm()
  );
  const [errors, setErrors] = useState<Partial<Record<keyof FormData, string>>>({});

  function set<K extends keyof FormData>(key: K, value: FormData[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  }

  function validate(): boolean {
    const errs: Partial<Record<keyof FormData, string>> = {};
    if (!form.nom.trim()) errs.nom = 'Le nom est requis';
    if (form.prixUnitaire < 0) errs.prixUnitaire = 'Prix invalide';
    if (form.seuilMin < 0) errs.seuilMin = 'Seuil invalide';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (validate()) onSubmit(form);
  }

  return (
    <form onSubmit={handleSubmit} className="p-6 space-y-5">
      {/* Code produit (lecture seule) */}
      <div className="bg-gray-50 rounded-xl p-3 flex items-center gap-3">
        <span className="text-xs font-medium text-gray-500 uppercase tracking-wide">Code SKU</span>
        <span className="font-mono font-bold text-blue-700 text-sm">{initial?.code ?? previewCode}</span>
        <span className="text-xs text-gray-400">(généré automatiquement)</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Nom */}
        <div className="sm:col-span-2">
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Nom du produit <span className="text-red-500">*</span>
          </label>
          <input
            value={form.nom}
            onChange={(e) => set('nom', e.target.value)}
            className={`w-full border rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${
              errors.nom ? 'border-red-400' : 'border-gray-200'
            }`}
            placeholder="Ex: Ordinateur Portable Dell XPS"
          />
          {errors.nom && <p className="text-red-500 text-xs mt-1">{errors.nom}</p>}
        </div>

        {/* Catégorie */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Catégorie</label>
          <div className="relative">
            <select
              value={form.categorie}
              onChange={(e) => set('categorie', e.target.value)}
              className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 appearance-none"
            >
              {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
            </select>
            <ChevronDown size={14} className="absolute right-3 top-3.5 text-gray-400 pointer-events-none" />
          </div>
        </div>

        {/* Unité */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Unité</label>
          <div className="relative">
            <select
              value={form.unite}
              onChange={(e) => set('unite', e.target.value)}
              className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 appearance-none"
            >
              {UNITES.map((u) => <option key={u}>{u}</option>)}
            </select>
            <ChevronDown size={14} className="absolute right-3 top-3.5 text-gray-400 pointer-events-none" />
          </div>
        </div>

        {/* Quantité */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Quantité initiale</label>
          <input
            type="number"
            min={0}
            value={form.quantite}
            onChange={(e) => set('quantite', Number(e.target.value))}
            className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        {/* Seuil min */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Seuil minimum d'alerte</label>
          <input
            type="number"
            min={0}
            value={form.seuilMin}
            onChange={(e) => set('seuilMin', Number(e.target.value))}
            className={`w-full border rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${
              errors.seuilMin ? 'border-red-400' : 'border-gray-200'
            }`}
          />
        </div>

        {/* Prix unitaire */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Prix unitaire (€)</label>
          <input
            type="number"
            min={0}
            step="0.01"
            value={form.prixUnitaire}
            onChange={(e) => set('prixUnitaire', Number(e.target.value))}
            className={`w-full border rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${
              errors.prixUnitaire ? 'border-red-400' : 'border-gray-200'
            }`}
          />
        </div>

        {/* Fournisseur */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Fournisseur</label>
          <input
            value={form.fournisseur}
            onChange={(e) => set('fournisseur', e.target.value)}
            className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="Nom du fournisseur"
          />
        </div>

        {/* Image URL */}
        <div className="sm:col-span-2">
          <label className="block text-sm font-medium text-gray-700 mb-1">
            <Upload size={13} className="inline mr-1" />Image (URL)
          </label>
          <input
            value={form.image}
            onChange={(e) => set('image', e.target.value)}
            className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="https://..."
          />
          {form.image && (
            <img
              src={form.image}
              alt="preview"
              className="mt-2 h-20 w-20 rounded-xl object-cover border border-gray-200"
              onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
            />
          )}
        </div>
      </div>

      {/* Actions */}
      <div className="flex gap-3 justify-end pt-2 border-t border-gray-100">
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2 rounded-xl border border-gray-200 text-gray-600 text-sm font-medium hover:bg-gray-50 transition-colors"
        >
          Annuler
        </button>
        <button
          type="submit"
          className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors shadow-sm"
        >
          {initial ? 'Enregistrer' : 'Ajouter le produit'}
        </button>
      </div>
    </form>
  );
}

// ─── Page principale ──────────────────────────────────────────────────────────

export default function Produits() {
  const { produits, addProduit, updateProduit, deleteProduit } = useStock();

  const [view, setView] = useState<'liste' | 'grille'>('liste');
  const [search, setSearch] = useState('');
  const [filterCat, setFilterCat] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editTarget, setEditTarget] = useState<Produit | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Produit | null>(null);

  const categories = useMemo(
    () => [...new Set(produits.map((p) => p.categorie))].sort(),
    [produits]
  );

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return produits.filter((p) => {
      const matchSearch =
        !q ||
        p.nom.toLowerCase().includes(q) ||
        p.code.toLowerCase().includes(q) ||
        (p.fournisseur ?? '').toLowerCase().includes(q) ||
        p.categorie.toLowerCase().includes(q);
      const matchCat = !filterCat || p.categorie === filterCat;
      const matchStatus = !filterStatus || getStockStatus(p) === filterStatus;
      return matchSearch && matchCat && matchStatus;
    });
  }, [produits, search, filterCat, filterStatus]);

  const previewCode = generateProduitCode(produits);

  function handleAdd(data: FormData) {
    addProduit(data);
    setShowForm(false);
  }

  function handleEdit(data: FormData) {
    if (!editTarget) return;
    updateProduit(editTarget.id, data);
    setEditTarget(null);
  }

  function handleDelete() {
    if (!deleteTarget) return;
    deleteProduit(deleteTarget.id);
    setDeleteTarget(null);
  }

  function formatCurrency(n: number) {
    return new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'MAD' }).format(n);
  }

  const stockRowColor = (p: Produit) => {
    const s = getStockStatus(p);
    if (s === 'rupture') return 'bg-red-50 border-l-4 border-l-red-400';
    if (s === 'critique') return 'bg-orange-50 border-l-4 border-l-orange-400';
    if (s === 'bas') return 'bg-yellow-50 border-l-4 border-l-yellow-400';
    return '';
  };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
        <div className="flex flex-wrap gap-2 flex-1">
          {/* Recherche */}
          <div className="relative flex-1 min-w-48">
            <Search size={15} className="absolute left-3 top-2.5 text-gray-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Rechercher un produit..."
              className="w-full pl-9 pr-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
            />
            {search && (
              <button onClick={() => setSearch('')} className="absolute right-3 top-2.5 text-gray-400 hover:text-gray-600">
                <X size={14} />
              </button>
            )}
          </div>

          {/* Filtre catégorie */}
          <div className="relative">
            <Filter size={14} className="absolute left-3 top-2.5 text-gray-400" />
            <select
              value={filterCat}
              onChange={(e) => setFilterCat(e.target.value)}
              className="pl-8 pr-8 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white appearance-none"
            >
              <option value="">Toutes catégories</option>
              {categories.map((c) => <option key={c}>{c}</option>)}
            </select>
          </div>

          {/* Filtre statut stock */}
          <div className="relative">
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
            >
              <option value="">Tous les statuts</option>
              <option value="ok">En stock</option>
              <option value="bas">Stock bas</option>
              <option value="critique">Critique</option>
              <option value="rupture">Rupture</option>
            </select>
          </div>
        </div>

        {/* Vue + bouton ajout */}
        <div className="flex gap-2">
          <div className="flex border border-gray-200 rounded-xl overflow-hidden bg-white">
            <button
              onClick={() => setView('liste')}
              className={`px-3 py-2 ${view === 'liste' ? 'bg-blue-600 text-white' : 'text-gray-500 hover:bg-gray-50'}`}
            >
              <List size={16} />
            </button>
            <button
              onClick={() => setView('grille')}
              className={`px-3 py-2 ${view === 'grille' ? 'bg-blue-600 text-white' : 'text-gray-500 hover:bg-gray-50'}`}
            >
              <Grid3X3 size={16} />
            </button>
          </div>
          <Link
            to="/devis"
            className="flex items-center gap-2 bg-violet-600 hover:bg-violet-700 text-white px-4 py-2 rounded-xl text-sm font-semibold shadow-sm transition-colors"
          >
            <FileText size={16} /> Devis
          </Link>
          <button
            onClick={() => setShowForm(true)}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-xl text-sm font-semibold shadow-sm transition-colors"
          >
            <Plus size={16} /> Ajouter
          </button>
        </div>
      </div>

      {/* Compteur */}
      <p className="text-sm text-gray-500">
        {filtered.length} produit{filtered.length > 1 ? 's' : ''} trouvé{filtered.length > 1 ? 's' : ''}
        {(search || filterCat || filterStatus) && (
          <button
            onClick={() => { setSearch(''); setFilterCat(''); setFilterStatus(''); }}
            className="ml-2 text-blue-600 hover:underline text-xs"
          >
            Réinitialiser les filtres
          </button>
        )}
      </p>

      {/* Vue liste */}
      {view === 'liste' && (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-100">
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Produit</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide hidden sm:table-cell">Catégorie</th>
                  <th className="text-center px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Stock</th>
                  <th className="text-center px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide hidden md:table-cell">Seuil</th>
                  <th className="text-right px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide hidden md:table-cell">Prix unitaire</th>
                  <th className="text-center px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Statut</th>
                  <th className="text-center px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={7} className="text-center py-12 text-gray-400">
                      <Package size={32} className="mx-auto mb-2 opacity-30" />
                      Aucun produit trouvé
                    </td>
                  </tr>
                )}
                {filtered.map((p) => (
                  <tr key={p.id} className={`hover:bg-gray-50/80 transition-colors ${stockRowColor(p)}`}>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-gray-100 overflow-hidden flex-shrink-0 flex items-center justify-center">
                          {p.image ? (
                            <img
                              src={p.image}
                              alt={p.nom}
                              className="w-full h-full object-cover"
                              onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
                            />
                          ) : (
                            <Package size={16} className="text-gray-400" />
                          )}
                        </div>
                        <div>
                          <p className="font-semibold text-gray-900 leading-tight">{p.nom}</p>
                          <p className="text-xs text-gray-400 font-mono">{p.code}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 hidden sm:table-cell">
                      <span className="bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded-full text-xs font-medium">{p.categorie}</span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className="font-bold text-gray-800">{p.quantite}</span>
                      <span className="text-gray-400 text-xs ml-1">{p.unite}</span>
                    </td>
                    <td className="px-4 py-3 text-center hidden md:table-cell text-gray-500 text-xs">{p.seuilMin}</td>
                    <td className="px-4 py-3 text-right hidden md:table-cell font-medium text-gray-800">
                      {formatCurrency(p.prixUnitaire)}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <StockBadge produit={p} />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-center gap-1">
                        <button
                          onClick={() => setEditTarget(p)}
                          className="p-1.5 rounded-lg text-gray-400 hover:text-blue-600 hover:bg-blue-50 transition-colors"
                          title="Modifier"
                        >
                          <Edit2 size={15} />
                        </button>
                        <button
                          onClick={() => setDeleteTarget(p)}
                          className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                          title="Supprimer"
                        >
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
      )}

      {/* Vue grille */}
      {view === 'grille' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filtered.length === 0 && (
            <div className="col-span-full flex flex-col items-center py-16 text-gray-400">
              <Package size={40} className="mb-3 opacity-30" />
              <p>Aucun produit trouvé</p>
            </div>
          )}
          {filtered.map((p) => {
            const status = getStockStatus(p);
            const borderColor = status === 'rupture' ? 'border-red-300' : status === 'critique' ? 'border-orange-300' : status === 'bas' ? 'border-yellow-300' : 'border-gray-100';
            return (
              <div
                key={p.id}
                className={`bg-white rounded-2xl border-2 ${borderColor} shadow-sm overflow-hidden hover:shadow-md transition-shadow`}
              >
                {/* Image */}
                <div className="h-40 bg-gray-50 flex items-center justify-center overflow-hidden relative">
                  {p.image ? (
                    <img
                      src={p.image}
                      alt={p.nom}
                      className="w-full h-full object-cover"
                      onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
                    />
                  ) : (
                    <Package size={40} className="text-gray-300" />
                  )}
                  <div className="absolute top-2 right-2">
                    <StockBadge produit={p} />
                  </div>
                </div>
                {/* Contenu */}
                <div className="p-4">
                  <p className="font-mono text-xs text-gray-400 mb-0.5">{p.code}</p>
                  <p className="font-bold text-gray-900 text-sm leading-snug mb-1 line-clamp-2">{p.nom}</p>
                  <p className="text-xs text-indigo-600 font-medium mb-3">{p.categorie}</p>
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <p className="text-xs text-gray-400">Stock</p>
                      <p className="font-bold text-gray-800">{p.quantite} <span className="text-xs font-normal text-gray-400">{p.unite}</span></p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-gray-400">Prix unit.</p>
                      <p className="font-bold text-blue-700">{formatCurrency(p.prixUnitaire)}</p>
                    </div>
                  </div>
                  {/* Barre de stock */}
                  <div className="mb-3">
                    <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          status === 'rupture' ? 'bg-red-500 w-0' :
                          status === 'critique' ? 'bg-orange-500' :
                          status === 'bas' ? 'bg-yellow-500' : 'bg-emerald-500'
                        }`}
                        style={{
                          width: `${Math.min(100, (p.quantite / Math.max(p.seuilMin * 3, 1)) * 100)}%`,
                        }}
                      />
                    </div>
                    <p className="text-xs text-gray-400 mt-0.5">Seuil min: {p.seuilMin}</p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setEditTarget(p)}
                      className="flex-1 flex items-center justify-center gap-1.5 py-1.5 border border-gray-200 rounded-lg text-xs font-medium text-gray-600 hover:bg-gray-50 transition-colors"
                    >
                      <Edit2 size={12} /> Modifier
                    </button>
                    <button
                      onClick={() => setDeleteTarget(p)}
                      className="p-1.5 border border-red-100 rounded-lg text-red-400 hover:bg-red-50 hover:text-red-600 transition-colors"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal ajout */}
      <Modal open={showForm} onClose={() => setShowForm(false)} title="Ajouter un produit" size="lg">
        <ProduitForm previewCode={previewCode} onSubmit={handleAdd} onCancel={() => setShowForm(false)} />
      </Modal>

      {/* Modal modification */}
      <Modal open={!!editTarget} onClose={() => setEditTarget(null)} title="Modifier le produit" size="lg">
        {editTarget && (
          <ProduitForm
            initial={editTarget}
            previewCode={editTarget.code}
            onSubmit={handleEdit}
            onCancel={() => setEditTarget(null)}
          />
        )}
      </Modal>

      {/* Confirmation suppression */}
      <ConfirmDialog
        open={!!deleteTarget}
        title="Supprimer le produit"
        message={`Êtes-vous sûr de vouloir supprimer « ${deleteTarget?.nom} » ? Cette action est irréversible.`}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
