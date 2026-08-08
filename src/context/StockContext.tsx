import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import type { Produit, BonReception, BonSortie, StatutBon, HistoriqueStatut, Devis, StatutDevis, HistoriqueStatutDevis } from '../types';
import { PRODUITS_DEMO, BONS_RECEPTION_DEMO, BONS_SORTIE_DEMO } from '../data/demo';

// ─── Storage helpers ──────────────────────────────────────────────────────────

const LS_KEYS = {
  produits: 'stockpro_produits',
  bonsReception: 'stockpro_bons_reception',
  bonsSortie: 'stockpro_bons_sortie',
  devis: 'stockpro_devis',
};

function loadFromLS<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function saveToLS<T>(key: string, value: T) {
  localStorage.setItem(key, JSON.stringify(value));
}

// ─── Générateurs de numéros ───────────────────────────────────────────────────

export function generateProduitCode(existing: Produit[]): string {
  const nums = existing
    .map((p) => parseInt(p.code.replace('PRD-', ''), 10))
    .filter((n) => !isNaN(n));
  const next = nums.length > 0 ? Math.max(...nums) + 1 : 1;
  return `PRD-${String(next).padStart(4, '0')}`;
}

function generateBRNumero(existing: BonReception[]): string {
  const year = new Date().getFullYear();
  const nums = existing
    .map((b) => {
      const parts = b.numero.split('-');
      return parseInt(parts[parts.length - 1], 10);
    })
    .filter((n) => !isNaN(n));
  const next = nums.length > 0 ? Math.max(...nums) + 1 : 1;
  return `BR-${year}-${String(next).padStart(4, '0')}`;
}

function generateBSNumero(existing: BonSortie[]): string {
  const year = new Date().getFullYear();
  const nums = existing
    .map((b) => {
      const parts = b.numero.split('-');
      return parseInt(parts[parts.length - 1], 10);
    })
    .filter((n) => !isNaN(n));
  const next = nums.length > 0 ? Math.max(...nums) + 1 : 1;
  return `BS-${year}-${String(next).padStart(4, '0')}`;
}

function generateDVNumero(existing: Devis[]): string {
  const year = new Date().getFullYear();
  const nums = existing
    .map((d) => {
      const parts = d.numero.split('-');
      return parseInt(parts[parts.length - 1], 10);
    })
    .filter((n) => !isNaN(n));
  const next = nums.length > 0 ? Math.max(...nums) + 1 : 1;
  return `DV-${year}-${String(next).padStart(4, '0')}`;
}

// ─── Context type ─────────────────────────────────────────────────────────────

interface StockContextType {
  produits: Produit[];
  bonsReception: BonReception[];
  bonsSortie: BonSortie[];
  devis: Devis[];

  // Produits CRUD
  addProduit: (p: Omit<Produit, 'id' | 'code' | 'dateAjout' | 'derniereMiseAJour'>) => void;
  updateProduit: (id: string, updates: Partial<Omit<Produit, 'id' | 'code' | 'dateAjout'>>) => void;
  deleteProduit: (id: string) => void;

  // Bons réception
  addBonReception: (bon: Omit<BonReception, 'id' | 'numero' | 'qrCode'>) => BonReception;
  deleteBonReception: (id: string) => void;

  // Bons sortie
  addBonSortie: (bon: Omit<BonSortie, 'id' | 'numero' | 'qrCode'>) => BonSortie;
  updateBonSortieStatut: (id: string, statut: StatutBon) => void;
  deleteBonSortie: (id: string) => void;

  // Devis
  addDevis: (d: Omit<Devis, 'id' | 'numero'>) => Devis;
  updateDevisStatut: (id: string, statut: StatutDevis) => void;
  deleteDevis: (id: string) => void;
  recordDevisSend: (id: string) => void;  // Enregistre l'envoi

  // Alertes
  alertCount: number;
  resetDemo: () => void;
}

const StockContext = createContext<StockContextType | null>(null);

// ─── Provider ─────────────────────────────────────────────────────────────────

export function StockProvider({ children }: { children: React.ReactNode }) {
  const [produits, setProduits] = useState<Produit[]>(() =>
    loadFromLS(LS_KEYS.produits, PRODUITS_DEMO)
  );
  const [bonsReception, setBonsReception] = useState<BonReception[]>(() =>
    loadFromLS(LS_KEYS.bonsReception, BONS_RECEPTION_DEMO)
  );
  const [bonsSortie, setBonsSortie] = useState<BonSortie[]>(() =>
    loadFromLS(LS_KEYS.bonsSortie, BONS_SORTIE_DEMO)
  );
  const [devis, setDevis] = useState<Devis[]>(() =>
    loadFromLS(LS_KEYS.devis, [] as Devis[])
  );

  // Persistance automatique
  useEffect(() => { saveToLS(LS_KEYS.produits, produits); }, [produits]);
  useEffect(() => { saveToLS(LS_KEYS.bonsReception, bonsReception); }, [bonsReception]);
  useEffect(() => { saveToLS(LS_KEYS.bonsSortie, bonsSortie); }, [bonsSortie]);
  useEffect(() => { saveToLS(LS_KEYS.devis, devis); }, [devis]);

  // ── Produits ────────────────────────────────────────────────────────────────

  const addProduit = useCallback((
    data: Omit<Produit, 'id' | 'code' | 'dateAjout' | 'derniereMiseAJour'>
  ) => {
    const now = new Date().toISOString();
    const newProduit: Produit = {
      ...data,
      id: `p_${Date.now()}`,
      code: generateProduitCode(produits),
      dateAjout: now,
      derniereMiseAJour: now,
    };
    setProduits((prev) => [...prev, newProduit]);
  }, [produits]);

  const updateProduit = useCallback((
    id: string,
    updates: Partial<Omit<Produit, 'id' | 'code' | 'dateAjout'>>
  ) => {
    setProduits((prev) =>
      prev.map((p) =>
        p.id === id
          ? { ...p, ...updates, derniereMiseAJour: new Date().toISOString() }
          : p
      )
    );
  }, []);

  const deleteProduit = useCallback((id: string) => {
    setProduits((prev) => prev.filter((p) => p.id !== id));
  }, []);

  // ── Bons réception ───────────────────────────────────────────────────────────

  const addBonReception = useCallback((
    data: Omit<BonReception, 'id' | 'numero' | 'qrCode'>
  ): BonReception => {
    const numero = generateBRNumero(bonsReception);
    const qrPayload = [
      numero,
      data.fournisseur,
      data.date.slice(0, 10),
      data.lignes.map((l) => `${l.quantite}x ${l.produitId}`).join(', '),
    ].join(' | ');

    const newBon: BonReception = {
      ...data,
      id: `br_${Date.now()}`,
      numero,
      qrCode: qrPayload,
    };

    setBonsReception((prev) => [newBon, ...prev]);

    // Mise à jour automatique du stock
    setProduits((prev) =>
      prev.map((p) => {
        const ligne = data.lignes.find((l) => l.produitId === p.id);
        if (!ligne) return p;
        return {
          ...p,
          quantite: p.quantite + ligne.quantite,
          derniereMiseAJour: new Date().toISOString(),
        };
      })
    );

    return newBon;
  }, [bonsReception]);

  const deleteBonReception = useCallback((id: string) => {
    setBonsReception((prev) => prev.filter((b) => b.id !== id));
  }, []);

  // ── Bons sortie ──────────────────────────────────────────────────────────────

  const addBonSortie = useCallback((
    data: Omit<BonSortie, 'id' | 'numero' | 'qrCode'>
  ): BonSortie => {
    const numero = generateBSNumero(bonsSortie);
    const qrPayload = [
      numero,
      data.societe,
      data.contact,
      data.date.slice(0, 10),
      data.lignes.map((l) => `${l.quantite}x ${l.produitId}`).join(', '),
    ].join(' | ');

    const newBon: BonSortie = {
      ...data,
      id: `bs_${Date.now()}`,
      numero,
      qrCode: qrPayload,
    };

    setBonsSortie((prev) => [newBon, ...prev]);

    // Déduction automatique du stock
    setProduits((prev) =>
      prev.map((p) => {
        const ligne = data.lignes.find((l) => l.produitId === p.id);
        if (!ligne) return p;
        return {
          ...p,
          quantite: Math.max(0, p.quantite - ligne.quantite),
          derniereMiseAJour: new Date().toISOString(),
        };
      })
    );

    return newBon;
  }, [bonsSortie]);

  const updateBonSortieStatut = useCallback((id: string, statut: StatutBon) => {
    setBonsSortie((prev) =>
      prev.map((b) => {
        if (b.id !== id) return b;
        const entry: HistoriqueStatut = {
          de: b.statut,
          vers: statut,
          date: new Date().toISOString(),
        };
        return {
          ...b,
          statut,
          historiqueStatuts: [...(b.historiqueStatuts ?? []), entry],
        };
      })
    );
  }, []);

  const deleteBonSortie = useCallback((id: string) => {
    setBonsSortie((prev) => prev.filter((b) => b.id !== id));
  }, []);

  // ── Devis ─────────────────────────────────────────────────────────────────

  const addDevis = useCallback((data: Omit<Devis, 'id' | 'numero'>): Devis => {
    const numero = generateDVNumero(devis);
    const newDevis: Devis = {
      ...data,
      id: `dv_${Date.now()}`,
      numero,
    };
    setDevis((prev) => [newDevis, ...prev]);
    return newDevis;
  }, [devis]);

  const updateDevisStatut = useCallback((id: string, statut: StatutDevis) => {
    setDevis((prev) =>
      prev.map((d) => {
        if (d.id !== id) return d;
        const entry: HistoriqueStatutDevis = { de: d.statut, vers: statut, date: new Date().toISOString() };
        return { ...d, statut, historiqueStatuts: [...(d.historiqueStatuts ?? []), entry] };
      })
    );
  }, []);

  const deleteDevis = useCallback((id: string) => {
    setDevis((prev) => prev.filter((d) => d.id !== id));
  }, []);

  const recordDevisSend = useCallback((id: string) => {
    setDevis((prev) =>
      prev.map((d) =>
        d.id === id ? { ...d, dernierEnvoi: new Date().toISOString() } : d
      )
    );
  }, []);

  // ── Alertes ──────────────────────────────────────────────────────────────────

  const alertCount = produits.filter((p) => p.quantite <= p.seuilMin).length;

  // ── Reset démo ────────────────────────────────────────────────────────────────

  const resetDemo = useCallback(() => {
    setProduits(PRODUITS_DEMO);
    setBonsReception(BONS_RECEPTION_DEMO);
    setBonsSortie(BONS_SORTIE_DEMO);
  }, []);

  return (
    <StockContext.Provider
      value={{
        produits,
        bonsReception,
        bonsSortie,
        devis,
        addProduit,
        updateProduit,
        deleteProduit,
        addBonReception,
        deleteBonReception,
        addBonSortie,
        updateBonSortieStatut,
        deleteBonSortie,
        addDevis,
        updateDevisStatut,
        deleteDevis,
        recordDevisSend,
        alertCount,
        resetDemo,
      }}
    >
      {children}
    </StockContext.Provider>
  );
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

export function useStock() {
  const ctx = useContext(StockContext);
  if (!ctx) throw new Error('useStock must be used within StockProvider');
  return ctx;
}
