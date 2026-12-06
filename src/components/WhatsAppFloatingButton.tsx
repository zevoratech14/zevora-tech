import { MessageCircle } from 'lucide-react';
import { StoreSettings } from '../types/store';

interface WhatsAppFloatingButtonProps {
  settings: StoreSettings;
}

export function WhatsAppFloatingButton({ settings }: WhatsAppFloatingButtonProps) {
  const digits = settings.whatsappNumber.replace(/\D/g, '');
  const greeting = encodeURIComponent('Hello ZevoraTech, I would like assistance with an order.');
  const href = digits ? `https://wa.me/${digits}?text=${greeting}` : `https://wa.me/?text=${greeting}`;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with ZevoraTech on WhatsApp"
      className="group fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 px-4 py-3 bg-[#0A0A0B] text-white border border-[#C6A15B]/70 shadow-lg hover:bg-[#C6A15B] hover:text-[#0A0A0B] transition-colors duration-150"
    >
      <MessageCircle
        className="w-4 h-4 text-[#DFC48E] group-hover:text-[#0A0A0B] shrink-0 transition-colors"
        aria-hidden="true"
      />
      <span className="text-xs font-semibold tracking-wide whitespace-nowrap">WhatsApp</span>
    </a>
  );
}
