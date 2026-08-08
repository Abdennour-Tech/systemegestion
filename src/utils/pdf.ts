import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import QRCode from 'qrcode';
import type { BonReception, BonSortie, Produit, Devis } from '../types';

// ─── Helpers ─────────────────────────────────────────────────────────────────

function fmtDate(iso: string): string {
  return new Date(iso).toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
}

function fmtCurrency(n: number): string {
  return new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'MAD' }).format(n);
}

/** Génère une data URL PNG du QR code à partir d'un texte. */
async function buildQRDataURL(text: string): Promise<string> {
  return QRCode.toDataURL(text, {
    width: 120,
    margin: 1,
    color: { dark: '#1e293b', light: '#ffffff' },
  });
}

// ─── Couleurs thème ───────────────────────────────────────────────────────────

const THEME = {
  reception: {
    primary: [16, 185, 129] as [number, number, number],   // emerald-500
    light:   [209, 250, 229] as [number, number, number],  // emerald-100
    label:   'BON DE RÉCEPTION',
  },
  sortie: {
    primary: [37, 99, 235] as [number, number, number],    // blue-600
    light:   [219, 234, 254] as [number, number, number],  // blue-100
    label:   'BON DE SORTIE / COMMANDE',
  },
  devis: {
    primary: [139, 92, 246] as [number, number, number],   // violet-500
    light:   [237, 233, 254] as [number, number, number],  // violet-100
    label:   'DEVIS / COTATION',
  },
};

// ─── generateBonPDF ───────────────────────────────────────────────────────────

/**
 * Génère et télécharge un PDF pour un bon de réception, de sortie, ou un devis.
 *
 * @param bon     BonReception | BonSortie | Devis
 * @param type    'reception' | 'sortie' | 'devis'
 * @param produits Liste complète des produits pour résoudre les noms/codes
 */
export async function generateBonPDF(
  bon: BonReception | BonSortie | Devis,
  type: 'reception' | 'sortie' | 'devis',
  produits: Produit[]
): Promise<void> {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const theme = THEME[type];
  const pageW = doc.internal.pageSize.getWidth();   // 210 mm
  const margin = 14;
  const contentW = pageW - margin * 2;

  // ── 1. Bannière en-tête colorée ───────────────────────────────────────────
  doc.setFillColor(...theme.primary);
  doc.roundedRect(0, 0, pageW, 28, 0, 0, 'F');

  // Logo texte StockPro
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(18);
  doc.setFont('helvetica', 'bold');
  doc.text('StockPro', margin, 11);

  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.text('Système de Gestion de Stock', margin, 17);
  doc.text('contact@stockpro.fr  •  +212 6 00 00 00 00', margin, 22);

  // Libellé type de bon (droite)
  doc.setFontSize(13);
  doc.setFont('helvetica', 'bold');
  const labelW = doc.getTextWidth(theme.label);
  doc.text(theme.label, pageW - margin - labelW, 12);

  // Numéro + date (droite)
  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.text(`N° ${bon.numero}`, pageW - margin - doc.getTextWidth(`N° ${bon.numero}`), 18);
  const dateField = type === 'devis' ? (bon as Devis).dateEmission : (bon as BonReception | BonSortie).date;
  const dateStr = `Date : ${fmtDate(dateField)}`;
  doc.text(dateStr, pageW - margin - doc.getTextWidth(dateStr), 24);

  // ── 2. QR Code (haut droite, en-dessous de la bannière) ──────────────────
  const qrText = `${bon.numero} | /bons/${type}/${bon.numero}`;
  const qrDataUrl = await buildQRDataURL(qrText);
  const qrSize = 28;
  const qrX = pageW - margin - qrSize;
  const qrY = 32;
  doc.addImage(qrDataUrl, 'PNG', qrX, qrY, qrSize, qrSize);
  doc.setFontSize(6);
  doc.setTextColor(120, 120, 120);
  doc.text(bon.numero, qrX + qrSize / 2, qrY + qrSize + 3, { align: 'center' });

  // ── 3. Bloc tiers (fournisseur, client, ou client devis) ─────────────────
  doc.setFillColor(...theme.light);
  doc.roundedRect(margin, 32, contentW - qrSize - 6, 30, 3, 3, 'F');

  doc.setFontSize(7);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...theme.primary);
  let tiersLabel = 'TIERS';
  if (type === 'reception') tiersLabel = 'FOURNISSEUR';
  else if (type === 'sortie') tiersLabel = 'CLIENT / DESTINATAIRE';
  else if (type === 'devis') tiersLabel = 'CLIENT';
  doc.text(tiersLabel, margin + 4, 40);

  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(30, 41, 59);

  if (type === 'reception') {
    const br = bon as BonReception;
    doc.text(br.fournisseur, margin + 4, 48);
  } else if (type === 'sortie') {
    const bs = bon as BonSortie;
    doc.text(bs.societe, margin + 4, 47);
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(71, 85, 105);
    doc.text(`Contact : ${bs.contact}`, margin + 4, 54);

    // Badge statut
    const STATUT_LABELS: Record<string, string> = {
      en_attente: 'EN ATTENTE',
      valide: 'VALIDÉ',
      livre: 'LIVRÉ',
    };
    const statutLabel = STATUT_LABELS[bs.statut] ?? bs.statut.toUpperCase();
    const badgeX = margin + 4;
    const badgeY = 57;
    doc.setFillColor(...theme.primary);
    doc.roundedRect(badgeX, badgeY, doc.getTextWidth(statutLabel) + 6, 5, 1, 1, 'F');
    doc.setFontSize(6);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(255, 255, 255);
    doc.text(statutLabel, badgeX + 3, badgeY + 3.5);
  } else if (type === 'devis') {
    const dv = bon as Devis;
    doc.text(dv.societe, margin + 4, 47);
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(71, 85, 105);
    doc.text(`Contact : ${dv.contact}`, margin + 4, 54);

    // Badge statut devis
    const STATUT_LABELS_DV: Record<string, string> = {
      brouillon: 'BROUILLON',
      envoye: 'ENVOYÉ',
      accepte: 'ACCEPTÉ',
      refuse: 'REFUSÉ',
      expire: 'EXPIRÉ',
    };
    const statutLabel = STATUT_LABELS_DV[dv.statut] ?? dv.statut.toUpperCase();
    const badgeX = margin + 4;
    const badgeY = 57;
    doc.setFillColor(...theme.primary);
    doc.roundedRect(badgeX, badgeY, doc.getTextWidth(statutLabel) + 6, 5, 1, 1, 'F');
    doc.setFontSize(6);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(255, 255, 255);
    doc.text(statutLabel, badgeX + 3, badgeY + 3.5);

    // Dates de validité
    doc.setFontSize(7);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(100, 116, 139);
    doc.text(`Émis : ${fmtDate(dv.dateEmission)} • Valide jusqu'au : ${fmtDate(dv.dateValidite)}`, margin + 4, 64);
  }

  // Notes si présentes
  const notes = type === 'devis' ? (bon as Devis).notesInternes : (bon as BonReception | BonSortie).notes;
  if (notes) {
    doc.setFontSize(7);
    doc.setFont('helvetica', 'italic');
    doc.setTextColor(100, 116, 139);
    const notesY = type === 'devis' ? 68 : (type === 'sortie' ? 64 : 57);
    doc.text(`Note : ${notes}`, margin + 4, notesY, {
      maxWidth: contentW - qrSize - 14,
    });
  }

  // ── 4. Tableau des produits ───────────────────────────────────────────────
  const tableTop = type === 'devis' ? 72 : 68;

  let rows: string[][];
  let total: number;
  let totalHT: number = 0;
  let totalTVA: number = 0;
  let totalTTC: number = 0;

  if (type === 'devis') {
    const dv = bon as Devis;
    totalHT = dv.lignes.reduce((s, l) => s + l.quantite * l.prixUnitaire * (1 - l.remise / 100), 0);
    totalTVA = totalHT * (dv.tauxTVA / 100);
    totalTTC = totalHT + totalTVA;
    total = totalTTC;

    rows = dv.lignes.map((l) => {
      const p = produits.find((pr) => pr.id === l.produitId);
      const prixLigneHT = l.quantite * l.prixUnitaire * (1 - l.remise / 100);
      return [
        p?.code ?? '—',
        p?.nom ?? l.produitId,
        String(l.quantite),
        p?.unite ?? '',
        fmtCurrency(l.prixUnitaire),
        l.remise > 0 ? `${l.remise}%` : '—',
        fmtCurrency(prixLigneHT),
      ];
    });
  } else {
    total = (bon as BonReception | BonSortie).lignes.reduce((s, l) => s + l.quantite * l.prixUnitaire, 0);
    rows = (bon as BonReception | BonSortie).lignes.map((l) => {
      const p = produits.find((pr) => pr.id === l.produitId);
      const totalLigne = l.quantite * l.prixUnitaire;
      return [
        p?.code ?? '—',
        p?.nom ?? l.produitId,
        String(l.quantite),
        p?.unite ?? '',
        fmtCurrency(l.prixUnitaire),
        fmtCurrency(totalLigne),
      ];
    });
  }

  const headerRow = type === 'devis' 
    ? ['Code', 'Désignation', 'Qté', 'Unité', 'Prix unitaire', 'Remise', 'Total HT']
    : ['Code', 'Désignation', 'Qté', 'Unité', 'Prix unitaire', 'Total ligne'];

  const footerRow = type === 'devis'
    ? [
        '',
        '',
        '',
        '',
        'Sous-total HT',
        '',
        fmtCurrency(totalHT),
      ]
    : ['', '', '', '', 'TOTAL HT', fmtCurrency(total)];

  autoTable(doc, {
    startY: tableTop,
    head: [headerRow],
    body: rows,
    foot: [footerRow],
    margin: { left: margin, right: margin },
    styles: {
      fontSize: 9,
      cellPadding: { top: 3, bottom: 3, left: 4, right: 4 },
      textColor: [30, 41, 59],
    },
    headStyles: {
      fillColor: theme.primary,
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 8,
      halign: 'center',
    },
    footStyles: {
      fillColor: theme.light,
      textColor: theme.primary,
      fontStyle: 'bold',
      fontSize: 10,
    },
    columnStyles: type === 'devis' ? {
      0: { halign: 'center', fontStyle: 'bold', cellWidth: 18 },
      1: { halign: 'left' },
      2: { halign: 'center', cellWidth: 12 },
      3: { halign: 'center', cellWidth: 14 },
      4: { halign: 'right', cellWidth: 24 },
      5: { halign: 'center', cellWidth: 14 },
      6: { halign: 'right', fontStyle: 'bold', cellWidth: 24 },
    } : {
      0: { halign: 'center', fontStyle: 'bold', cellWidth: 22 },
      1: { halign: 'left' },
      2: { halign: 'center', cellWidth: 14 },
      3: { halign: 'center', cellWidth: 16 },
      4: { halign: 'right', cellWidth: 28 },
      5: { halign: 'right', fontStyle: 'bold', cellWidth: 28 },
    },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    tableLineColor: [226, 232, 240],
    tableLineWidth: 0.1,
  });

  // Pour les devis : ajouter TVA et TTC en-dessous
  if (type === 'devis') {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const tableY: number = (doc as any).lastAutoTable.finalY;

    const dv = bon as Devis;

    // Ligne TVA
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(71, 85, 105);
    const tvaLabelX = pageW - margin - doc.getTextWidth('TVA') - 80;
    doc.text('TVA (' + dv.tauxTVA + '%)', tvaLabelX, tableY + 6);
    doc.text(fmtCurrency(totalTVA), pageW - margin - doc.getTextWidth(fmtCurrency(totalTVA)) - 4, tableY + 6, { align: 'right' });

    // Ligne TTC (en gras, couleur primaire)
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...theme.primary);
    doc.text('TOTAL TTC', tvaLabelX, tableY + 13);
    doc.text(fmtCurrency(totalTTC), pageW - margin - doc.getTextWidth(fmtCurrency(totalTTC)) - 4, tableY + 13, { align: 'right' });

    // Conditions si présentes
    if (dv.conditions) {
      doc.setFontSize(7);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(...theme.primary);
      doc.text('CONDITIONS DE VENTE', margin, tableY + 22);

      doc.setFontSize(7);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(71, 85, 105);
      const splitConditions = doc.splitTextToSize(dv.conditions, contentW);
      doc.text(splitConditions, margin, tableY + 26);
    }
  }

  // ── 5. Zone signatures ────────────────────────────────────────────────────
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const afterTable: number = (doc as any).lastAutoTable.finalY + (type === 'devis' && (bon as Devis).conditions ? 25 : 12);

  const sigBlockW = (contentW - 10) / 2;

  const leftLabel  = type === 'reception' ? 'Signature Fournisseur' : (type === 'sortie' ? 'Signature Client' : 'Signature Client');
  const rightLabel = type === 'reception' ? 'Signature Responsable Stock' : (type === 'sortie' ? 'Signature Responsable Livraison' : 'Signature Responsable');

  [
    { x: margin, label: leftLabel },
    { x: margin + sigBlockW + 10, label: rightLabel },
  ].forEach(({ x, label }) => {
    doc.setDrawColor(...theme.primary);
    doc.setLineWidth(0.3);
    doc.line(x, afterTable, x + sigBlockW, afterTable);

    doc.setFontSize(7);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...theme.primary);
    doc.text(label.toUpperCase(), x, afterTable - 2);

    doc.setFontSize(7);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(148, 163, 184);
    doc.text('Nom & cachet', x, afterTable + 14);
  });

  // ── 6. Pied de page ───────────────────────────────────────────────────────
  const pageH = doc.internal.pageSize.getHeight();
  doc.setFillColor(...theme.primary);
  doc.rect(0, pageH - 10, pageW, 10, 'F');
  doc.setFontSize(7);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(255, 255, 255);
  const footer = `StockPro  •  ${bon.numero}  •  Généré le ${new Date().toLocaleDateString('fr-FR')}`;
  doc.text(footer, pageW / 2, pageH - 4, { align: 'center' });

  // ── 7. Sauvegarde ─────────────────────────────────────────────────────────
  doc.save(`${bon.numero}.pdf`);
}

// Conservé pour compatibilité descendante (utilisé nulle part désormais mais
// exporté au cas où d'autres modules l'importeraient encore)
export { generateBonPDF as exportToPDF };
