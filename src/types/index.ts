// ─── Types de base ───────────────────────────────────────────────────────────

export type Produit = {
  id: string;
  code: string;
  nom: string;
  categorie: string;
  unite: string;
  quantite: number;
  seuilMin: number;
  prixUnitaire: number;
  image?: string;
  fournisseur?: string;
  dateAjout: string;
  derniereMiseAJour: string;
};

export type LigneBon = {
  produitId: string;
  quantite: number;
  prixUnitaire: number;
};

export type BonReception = {
  id: string;
  numero: string;
  date: string;
  fournisseur: string;
  lignes: LigneBon[];
  qrCode: string;
  notes?: string;
};

export type StatutBon = 'en_attente' | 'valide' | 'livre';

export type HistoriqueStatut = {
  de: StatutBon;
  vers: StatutBon;
  date: string; // ISO
};

export type BonSortie = {
  id: string;
  numero: string;
  date: string;
  societe: string;
  contact: string;
  lignes: LigneBon[];
  qrCode: string;
  statut: StatutBon;
  notes?: string;
  historiqueStatuts?: HistoriqueStatut[];
};

// ─── Types pour les statistiques ─────────────────────────────────────────────

export type StockStatus = 'ok' | 'bas' | 'critique' | 'rupture';

export type MouvementStock = {
  date: string;
  entrees: number;
  sorties: number;
  valeur: number;
};

// ─── Filtre pour l'historique ─────────────────────────────────────────────────

export type PeriodFilter = 'jour' | 'semaine' | 'mois' | 'tout';

// ─── Devis ────────────────────────────────────────────────────────────────────

export type StatutDevis = 'brouillon' | 'envoye' | 'accepte' | 'refuse' | 'expire';

export type HistoriqueStatutDevis = {
  de: StatutDevis;
  vers: StatutDevis;
  date: string; // ISO
};

export type LigneDevis = {
  produitId: string;
  quantite: number;
  prixUnitaire: number;
  remise: number; // pourcentage 0-100
};

export type Devis = {
  id: string;
  numero: string;
  dateEmission: string;     // ISO
  dateValidite: string;     // ISO
  societe: string;
  contact: string;
  email: string;
  telephone: string;
  adresse: string;
  lignes: LigneDevis[];
  tauxTVA: number;          // ex: 20
  conditions: string;       // modalités paiement, délai livraison…
  notesInternes: string;    // non visibles sur le PDF
  statut: StatutDevis;
  historiqueStatuts?: HistoriqueStatutDevis[];
  dernierEnvoi?: string;    // ISO date du dernier envoi
};
