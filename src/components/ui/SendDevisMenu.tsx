import { useState, useRef, useEffect } from 'react';
import { Send, MessageCircle, Mail, AlertCircle, Check } from 'lucide-react';
import type { Devis, Produit } from '../../types';
import { generateBonPDF } from '../../utils/pdf';

interface SendDevisMenuProps {
  devis: Devis;
  produits: Produit[];
  onSent: () => void;
  variant?: 'icon' | 'button';
}

function cleanPhoneNumber(phone: string): string {
  // Garde uniquement les chiffres
  const cleaned = phone.replace(/\D/g, '');
  // Si pas d'indicatif pays (moins de 10 chiffres), ajoute +212 (Maroc)
  if (cleaned.length < 10) {
    return `212${cleaned}`;
  }
  // Si commence par 0, remplace par 212
  if (cleaned.startsWith('0')) {
    return `212${cleaned.slice(1)}`;
  }
  // Sinon retourne tel quel
  return cleaned.length >= 10 ? cleaned : `212${cleaned}`;
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' });
}

function formatCurrency(n: number): string {
  return new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'MAD' }).format(n);
}

export default function SendDevisMenu({ devis, produits, onSent, variant = 'button' }: SendDevisMenuProps) {
  const [showMenu, setShowMenu] = useState(false);
  const [loading, setLoading] = useState(false);
  const [notification, setNotification] = useState<{ type: 'info' | 'error' | 'success'; message: string } | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  // Ferme le menu au clic dehors
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setShowMenu(false);
      }
    }
    if (showMenu) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [showMenu]);

  const total = devis.lignes.reduce((s, l) => s + l.quantite * l.prixUnitaire * (1 - l.remise / 100), 0);
  const ttc = total * (1 + devis.tauxTVA / 100);

  async function downloadPDF() {
    setLoading(true);
    try {
      await generateBonPDF(devis, 'devis', produits);
      setNotification({
        type: 'info',
        message: 'PDF téléchargé. Joignez-le au message qui va s\'ouvrir.',
      });
      setTimeout(() => setNotification(null), 4000);
    } catch (err) {
      setNotification({
        type: 'error',
        message: 'Erreur lors de la génération du PDF',
      });
      setTimeout(() => setNotification(null), 3000);
    } finally {
      setLoading(false);
    }
  }

  async function sendWhatsApp() {
    if (!devis.telephone) {
      setNotification({
        type: 'error',
        message: 'Aucun numéro de téléphone enregistré. Complétez le devis d\'abord.',
      });
      setTimeout(() => setNotification(null), 4000);
      return;
    }

    setLoading(true);
    await downloadPDF();
    setLoading(false);

    const message = `Bonjour ${devis.contact},\n\nVoici votre devis ${devis.numero} d'un montant de ${formatCurrency(ttc)}, valable jusqu'au ${formatDate(devis.dateValidite)}.\n\nLe PDF est joint à ce message. N'hésitez pas à me contacter pour toute question.`;

    const cleanedPhone = cleanPhoneNumber(devis.telephone);
    const whatsappURL = `https://wa.me/${cleanedPhone}?text=${encodeURIComponent(message)}`;
    window.open(whatsappURL, '_blank');

    onSent();
    setShowMenu(false);
  }

  async function sendEmail() {
    if (!devis.email) {
      setNotification({
        type: 'error',
        message: 'Aucune adresse email enregistrée. Complétez le devis d\'abord.',
      });
      setTimeout(() => setNotification(null), 4000);
      return;
    }

    setLoading(true);
    await downloadPDF();
    setLoading(false);

    const subject = `Devis ${devis.numero}`;
    const body = `Bonjour ${devis.contact},

Veuillez trouver ci-joint votre devis ${devis.numero}.

📋 Détails :
• Montant total TTC : ${formatCurrency(ttc)}
• Validité : jusqu'au ${formatDate(devis.dateValidite)}
• Numéro de devis : ${devis.numero}

N'hésitez pas à me contacter si vous avez des questions.

Cordialement,
StockPro`;

    const mailtoURL = `mailto:${devis.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    window.location.href = mailtoURL;

    onSent();
    setShowMenu(false);
  }

  if (variant === 'icon') {
    return (
      <div className="relative" ref={menuRef}>
        <button
          onClick={() => setShowMenu(!showMenu)}
          disabled={loading}
          className="p-1.5 rounded-lg text-gray-400 hover:text-violet-600 hover:bg-violet-50 transition-colors disabled:opacity-50"
          title="Envoyer"
        >
          {loading ? (
            <span className="w-[15px] h-[15px] border-2 border-violet-400 border-t-transparent rounded-full animate-spin block" />
          ) : (
            <Send size={15} />
          )}
        </button>

        {showMenu && (
          <div className="absolute right-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg z-20 min-w-max">
            <button
              onClick={sendWhatsApp}
              disabled={loading}
              className="flex items-center gap-2 w-full px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 transition-colors disabled:opacity-50 text-left"
            >
              <MessageCircle size={14} /> WhatsApp
            </button>
            <button
              onClick={sendEmail}
              disabled={loading}
              className="flex items-center gap-2 w-full px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 transition-colors disabled:opacity-50 text-left border-t border-gray-100"
            >
              <Mail size={14} /> Email
            </button>
          </div>
        )}

        {notification && (
          <div className={`absolute top-full right-0 mt-2 px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap z-30 flex items-center gap-2 ${
            notification.type === 'info' ? 'bg-blue-100 text-blue-700' :
            notification.type === 'success' ? 'bg-green-100 text-green-700' :
            'bg-red-100 text-red-700'
          }`}>
            {notification.type === 'info' && <AlertCircle size={12} />}
            {notification.type === 'success' && <Check size={12} />}
            {notification.type === 'error' && <AlertCircle size={12} />}
            {notification.message}
          </div>
        )}
      </div>
    );
  }

  // Variant button
  return (
    <div className="relative" ref={menuRef}>
      <button
        onClick={() => setShowMenu(!showMenu)}
        disabled={loading}
        className="flex items-center gap-2 px-4 py-2 bg-violet-600 hover:bg-violet-700 disabled:opacity-60 text-white rounded-xl text-sm font-medium transition-colors"
      >
        {loading ? (
          <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
        ) : (
          <Send size={15} />
        )}
        Envoyer
      </button>

      {showMenu && (
        <div className="absolute right-0 mt-2 bg-white border border-gray-200 rounded-lg shadow-lg z-20 min-w-max">
          <button
            onClick={sendWhatsApp}
            disabled={loading}
            className="flex items-center gap-2 px-4 py-3 text-sm text-gray-700 hover:bg-gray-50 transition-colors disabled:opacity-50 w-full text-left"
          >
            <MessageCircle size={16} className="text-green-600" /> WhatsApp
          </button>
          <button
            onClick={sendEmail}
            disabled={loading}
            className="flex items-center gap-2 px-4 py-3 text-sm text-gray-700 hover:bg-gray-50 transition-colors disabled:opacity-50 w-full text-left border-t border-gray-100"
          >
            <Mail size={16} className="text-blue-600" /> Email
          </button>
        </div>
      )}

      {notification && (
        <div className={`absolute top-full right-0 mt-2 px-4 py-3 rounded-lg text-sm font-medium whitespace-nowrap z-30 flex items-center gap-2 ${
          notification.type === 'info' ? 'bg-blue-50 border border-blue-200 text-blue-700' :
          notification.type === 'success' ? 'bg-green-50 border border-green-200 text-green-700' :
          'bg-red-50 border border-red-200 text-red-700'
        }`}>
          {notification.type === 'info' && <AlertCircle size={14} />}
          {notification.type === 'success' && <Check size={14} />}
          {notification.type === 'error' && <AlertCircle size={14} />}
          {notification.message}
        </div>
      )}
    </div>
  );
}
