import * as XLSX from 'xlsx';
import type { BonReception, BonSortie, Produit } from '../types';

type UnifiedBon =
  | (BonReception & { type: 'reception' })
  | (BonSortie    & { type: 'sortie' });

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

export function exportHistoriqueToExcel(
  bons: UnifiedBon[],
  produits: Produit[],
  fileName: string = 'historique_mouvements.xlsx'
) {
  // Préparation des données pour Excel
  const data = bons.map((bon) => {
    const isRec = bon.type === 'reception';
    const tiers = isRec ? (bon as BonReception).fournisseur : `${(bon as BonSortie).societe} - ${(bon as BonSortie).contact}`;
    const totalQty = bon.lignes.reduce((sum, l) => sum + l.quantite, 0);
    const totalVal = bon.lignes.reduce((sum, l) => sum + l.quantite * l.prixUnitaire, 0);

    // Détail des produits (optionnel, pour l'avoir dans une colonne)
    const detailProduits = bon.lignes.map(l => {
      const p = produits.find(pr => pr.id === l.produitId);
      return `${l.quantite}x ${p?.nom ?? l.produitId}`;
    }).join(', ');

    return {
      'Type': isRec ? 'Réception' : 'Sortie',
      'N° Bon': bon.numero,
      'Date': formatDate(bon.date),
      'Tiers (Fournisseur/Client)': tiers,
      'Nb Articles': totalQty,
      'Montant (MAD)': totalVal,
      'Détail Produits': detailProduits,
    };
  });

  // Création du workbook et de la worksheet
  const worksheet = XLSX.utils.json_to_sheet(data);
  const workbook = XLSX.utils.book_new();

  // Ajustement de la largeur des colonnes
  const wscols = [
    { wch: 12 }, // Type
    { wch: 15 }, // N° Bon
    { wch: 12 }, // Date
    { wch: 30 }, // Tiers
    { wch: 12 }, // Nb Articles
    { wch: 15 }, // Montant
    { wch: 50 }, // Détails
  ];
  worksheet['!cols'] = wscols;

  XLSX.utils.book_append_sheet(workbook, worksheet, 'Mouvements');

  // Génération et téléchargement du fichier
  XLSX.writeFile(workbook, fileName);
}
