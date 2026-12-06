import { User } from 'firebase/auth';
import {
  Check,
  Copy,
  ExternalLink,
  Lock,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import { buildWhatsAppOrderUrl, formatCurrency, submitOrder } from '../lib/storeService';
import { CartItem, StoreSettings } from '../types/store';

interface CartDrawerProps {
  isOpen: boolean;
  items: CartItem[];
  settings: StoreSettings;
  user: User | null;
  authBusy?: boolean;
  onSignIn: () => Promise<void>;
  onClose: () => void;
  onUpdateQty: (productId: string, quantity: number) => void;
  onRemoveItem: (productId: string) => void;
  onClearCart: () => void;
  onTrackOrders?: () => void;
}

export function CartDrawer({
  isOpen,
  items,
  settings,
  user,
  authBusy = false,
  onSignIn,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  onTrackOrders,
}: CartDrawerProps) {
  const [step, setStep] = useState<'cart' | 'checkout' | 'confirmed'>('cart');
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Post-order confirmation receipt state
  const [confirmedOrderNumber, setConfirmedOrderNumber] = useState('');
  const [whatsAppUrl, setWhatsAppUrl] = useState('');
  const [whatsAppMessage, setWhatsAppMessage] = useState('');
  const [copiedSummary, setCopiedSummary] = useState(false);

  useEffect(() => {
    if (user?.displayName && !customerName) {
      setCustomerName(user.displayName);
    }
  }, [user, customerName]);

  if (!isOpen) return null;

  const subtotal = items.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  const freeThreshold = settings.freeShippingThreshold ?? 5000;
  const shippingFee =
    items.length === 0 ? 0 : subtotal >= freeThreshold ? 0 : settings.flatShippingFee ?? 250;
  const total = subtotal + shippingFee;

  const handleCheckoutSignIn = async () => {
    setErrorMsg('');
    try {
      await onSignIn();
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Unable to complete Google sign-in. Please allow popups and try again.'
      );
    }
  };

  const handleCheckoutSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!user) {
      setErrorMsg('Please sign in with your Google account before placing an order.');
      return;
    }

    if (customerName.trim().length < 2) {
      setErrorMsg('Please enter your full name.');
      return;
    }
    if (phone.trim().length < 6) {
      setErrorMsg('Please enter a valid phone or WhatsApp number.');
      return;
    }
    if (city.trim().length < 2) {
      setErrorMsg('Please enter your delivery city.');
      return;
    }
    if (address.trim().length < 5) {
      setErrorMsg('Please enter your complete delivery address.');
      return;
    }

    setSubmitting(true);
    try {
      const { orderNumber } = await submitOrder({
        customerName,
        phone,
        city,
        address,
        notes,
        items,
        subtotal,
        shippingFee,
        total,
        currencySymbol: settings.currencySymbol,
      });

      const { url, message } = buildWhatsAppOrderUrl({
        whatsappNumber: settings.whatsappNumber,
        orderNumber,
        customerName: customerName.trim(),
        phone: phone.trim(),
        city: city.trim(),
        address: address.trim(),
        notes: notes.trim(),
        items,
        subtotal,
        shippingFee,
        total,
        currencySymbol: settings.currencySymbol,
      });

      setConfirmedOrderNumber(orderNumber);
      setWhatsAppUrl(url);
      setWhatsAppMessage(message);
      setStep('confirmed');
      onClearCart();
      window.open(url, '_blank', 'noopener,noreferrer');
    } catch {
      setErrorMsg('We could not save your order. Please check your details and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopySummary = async () => {
    try {
      await navigator.clipboard.writeText(whatsAppMessage);
      setCopiedSummary(true);
      setTimeout(() => setCopiedSummary(false), 2000);
    } catch {
      // Clipboard API restricted fallback ignored safely
    }
  };

  const handleResetAndClose = () => {
    setStep('cart');
    setErrorMsg('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/75 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping Bag"
    >
      <div className="w-full max-w-md bg-[#0E0E11] text-[#F5F3EE] h-full flex flex-col border-l border-[#C6A15B]/30 shadow-2xl">
        {/* Drawer Header */}
        <div className="px-6 py-4 bg-[#0A0A0B] border-b border-[#C6A15B]/20 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-4 h-4 text-[#DFC48E]" aria-hidden="true" />
            <h2 className="font-display text-xl font-semibold text-[#DFC48E]">
              {step === 'cart'
                ? 'Your Shopping Bag'
                : step === 'checkout'
                  ? 'WhatsApp Checkout'
                  : 'Order Confirmed'}
            </h2>
          </div>
          <button
            type="button"
            onClick={handleResetAndClose}
            className="w-9 h-9 flex items-center justify-center text-white/70 hover:text-[#DFC48E] cursor-pointer"
            aria-label="Close shopping bag"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {step === 'confirmed' ? (
            <div className="space-y-5">
              <div className="bg-[#141418] border border-[#C6A15B] p-5">
                <p className="text-xs tracking-wider uppercase text-[#DFC48E] font-semibold">
                  Order #{confirmedOrderNumber} Recorded
                </p>
                <p className="mt-2 text-sm text-white/80 leading-relaxed">
                  Your order has been saved to ZevoraTech. Send your order summary on WhatsApp to
                  receive our official payment account details and confirm dispatch.
                </p>
              </div>

              <a
                href={whatsAppUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-3.5 px-5 bg-[#C6A15B] text-[#0A0A0B] text-sm font-semibold flex items-center justify-center gap-2 hover:bg-[#DFC48E] transition-colors"
              >
                <span>Send Order Summary on WhatsApp</span>
                <ExternalLink className="w-4 h-4" aria-hidden="true" />
              </a>

              {onTrackOrders && (
                <button
                  type="button"
                  onClick={() => {
                    setStep('cart');
                    onTrackOrders();
                  }}
                  className="w-full py-3 border border-[#C6A15B]/60 text-xs font-semibold tracking-wider uppercase text-[#DFC48E] hover:bg-[#C6A15B] hover:text-[#0A0A0B] transition-colors cursor-pointer"
                >
                  Track My Order Status
                </button>
              )}

              <div className="bg-[#141418] border border-white/10 p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-white/70">Order Summary</span>
                  <button
                    type="button"
                    onClick={handleCopySummary}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#DFC48E] hover:text-white cursor-pointer"
                  >
                    {copiedSummary ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
                <pre className="whitespace-pre-wrap font-sans text-xs text-white/75 leading-relaxed">
                  {whatsAppMessage}
                </pre>
              </div>

              <button
                type="button"
                onClick={handleResetAndClose}
                className="w-full py-3 border border-white/20 text-xs font-semibold text-white hover:border-[#C6A15B] hover:text-[#DFC48E] cursor-pointer"
              >
                Continue Shopping
              </button>
            </div>
          ) : items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-16">
              <ShoppingBag className="w-10 h-10 text-[#C6A15B]/45 mb-3" aria-hidden="true" />
              <p className="font-display text-2xl font-semibold text-white">Your bag is empty</p>
              <p className="mt-2 text-sm text-white/60 max-w-xs">
                Explore wireless AirPods, GaN chargers, and braided cables to get started.
              </p>
              <button
                type="button"
                onClick={handleResetAndClose}
                className="mt-6 px-6 py-2.5 bg-[#C6A15B] text-[#0A0A0B] text-xs font-semibold hover:bg-[#DFC48E] cursor-pointer"
              >
                Browse Products
              </button>
            </div>
          ) : step === 'cart' ? (
            <div className="space-y-4">
              {freeThreshold > 0 && subtotal < freeThreshold && (
                <p className="text-xs text-[#DFC48E] bg-[#141418] border border-[#C6A15B]/40 px-4 py-2.5">
                  Add {formatCurrency(freeThreshold - subtotal, settings.currencySymbol)} more for
                  free delivery across Pakistan.
                </p>
              )}

              {items.map((item) => (
                <div
                  key={item.product.id}
                  className="bg-[#141418] border border-white/10 p-4 flex gap-4 items-center"
                >
                  <img
                    src={item.product.imageUrl}
                    alt={item.product.name}
                    referrerPolicy="no-referrer"
                    className="w-20 h-16 object-cover bg-[#18181C] shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <h3 className="text-sm font-semibold text-white truncate">
                      {item.product.name}
                    </h3>
                    <p className="text-xs text-[#DFC48E] mt-0.5 tabular-nums">
                      {formatCurrency(item.product.price, settings.currencySymbol)} each
                    </p>
                    <div className="mt-2.5 flex items-center justify-between gap-2">
                      <div className="inline-flex items-center border border-white/15 bg-[#0A0A0B]">
                        <button
                          type="button"
                          onClick={() => onUpdateQty(item.product.id, item.quantity - 1)}
                          className="w-7 h-7 flex items-center justify-center text-white hover:bg-white/10 cursor-pointer"
                          aria-label="Decrease quantity"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-8 text-center text-xs font-medium tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateQty(item.product.id, item.quantity + 1)}
                          className="w-7 h-7 flex items-center justify-center text-white hover:bg-white/10 cursor-pointer"
                          aria-label="Increase quantity"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => onRemoveItem(item.product.id)}
                        className="text-xs text-white/50 hover:text-red-400 inline-flex items-center gap-1 cursor-pointer"
                        aria-label={`Remove ${item.product.name}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : !user ? (
            <div className="space-y-5">
              <div className="bg-[#141418] border border-[#C6A15B]/45 p-6 space-y-3">
                <div className="w-10 h-10 bg-[#C6A15B] text-[#0A0A0B] flex items-center justify-center">
                  <Lock className="w-4 h-4" aria-hidden="true" />
                </div>
                <h3 className="font-display text-2xl font-semibold text-white">
                  Sign In Required to Order
                </h3>
                <p className="text-xs sm:text-sm text-white/75 leading-relaxed">
                  Customers must sign in with a Google account before placing an order on
                  ZevoraTech. This verifies your order and lets you check your order status anytime.
                </p>
              </div>

              {errorMsg && <p className="text-xs text-red-400 font-medium">{errorMsg}</p>}

              <button
                type="button"
                disabled={authBusy}
                onClick={handleCheckoutSignIn}
                className="w-full py-3.5 px-5 bg-[#C6A15B] text-[#0A0A0B] text-sm font-semibold hover:bg-[#DFC48E] transition-colors cursor-pointer disabled:opacity-50"
              >
                {authBusy ? 'Signing In...' : 'Sign in with Google to Continue'}
              </button>
            </div>
          ) : (
            <form id="whatsapp-checkout-form" onSubmit={handleCheckoutSubmit} className="space-y-4">
              <div className="bg-[#141418] border border-[#C6A15B]/45 p-3.5 text-xs text-white/80 leading-relaxed space-y-1">
                <p>
                  <span className="font-semibold text-[#DFC48E]">Advance Payment:</span> Submit your
                  details below and send your order on WhatsApp to receive our official online
                  payment account details.
                </p>
                <p className="text-[11px] text-white/55">
                  Ordering as <span className="text-[#DFC48E]">{user.email}</span>
                </p>
              </div>

              <div>
                <label className="block text-xs font-medium text-white/70 mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  maxLength={100}
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Enter your full name"
                  className="w-full px-3.5 py-2.5 bg-[#141418] border border-white/15 text-sm text-white placeholder:text-white/35 focus:border-[#C6A15B] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-white/70 mb-1">
                  Mobile / WhatsApp Number *
                </label>
                <input
                  type="tel"
                  required
                  maxLength={30}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="e.g., 0300 1234567"
                  className="w-full px-3.5 py-2.5 bg-[#141418] border border-white/15 text-sm text-white placeholder:text-white/35 focus:border-[#C6A15B] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-white/70 mb-1">City *</label>
                <input
                  type="text"
                  required
                  maxLength={80}
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="e.g., Lahore, Karachi, Islamabad, Rawalpindi"
                  className="w-full px-3.5 py-2.5 bg-[#141418] border border-white/15 text-sm text-white placeholder:text-white/35 focus:border-[#C6A15B] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-white/70 mb-1">
                  Complete Delivery Address *
                </label>
                <textarea
                  required
                  rows={3}
                  maxLength={400}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="House / Flat no., Street, Sector / Phase / Block, Nearby Landmark"
                  className="w-full px-3.5 py-2.5 bg-[#141418] border border-white/15 text-sm text-white placeholder:text-white/35 focus:border-[#C6A15B] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-white/70 mb-1">
                  Delivery Notes (Optional)
                </label>
                <input
                  type="text"
                  maxLength={400}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Preferred call or delivery timing"
                  className="w-full px-3.5 py-2.5 bg-[#141418] border border-white/15 text-sm text-white placeholder:text-white/35 focus:border-[#C6A15B] focus:outline-none"
                />
              </div>

              {errorMsg && <p className="text-xs text-red-400 font-medium">{errorMsg}</p>}
            </form>
          )}
        </div>

        {/* Drawer Footer Totals & CTAs */}
        {items.length > 0 && step !== 'confirmed' && (
          <div className="p-6 bg-[#0A0A0B] border-t border-[#C6A15B]/20 space-y-4">
            <div className="space-y-2 text-sm">
              <div className="flex justify-between text-white/65">
                <span>Subtotal</span>
                <span className="tabular-nums font-medium text-white">
                  {formatCurrency(subtotal, settings.currencySymbol)}
                </span>
              </div>
              <div className="flex justify-between text-white/65">
                <span>Delivery</span>
                <span className="tabular-nums font-medium text-[#DFC48E]">
                  {shippingFee === 0
                    ? 'Free Delivery'
                    : formatCurrency(shippingFee, settings.currencySymbol)}
                </span>
              </div>
              <div className="flex justify-between text-base font-semibold text-white pt-2 border-t border-white/10">
                <span>Total</span>
                <span className="tabular-nums text-[#DFC48E]">
                  {formatCurrency(total, settings.currencySymbol)}
                </span>
              </div>
            </div>

            {step === 'cart' ? (
              <button
                type="button"
                onClick={() => setStep('checkout')}
                className="w-full py-3.5 bg-[#C6A15B] text-[#0A0A0B] text-sm font-semibold hover:bg-[#DFC48E] transition-colors cursor-pointer"
              >
                Proceed to WhatsApp Checkout
              </button>
            ) : !user ? (
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setStep('cart')}
                  className="px-4 py-3.5 border border-white/20 text-xs font-semibold text-white hover:border-[#C6A15B] cursor-pointer"
                >
                  Back
                </button>
                <button
                  type="button"
                  disabled={authBusy}
                  onClick={handleCheckoutSignIn}
                  className="flex-1 py-3.5 bg-[#C6A15B] text-[#0A0A0B] text-sm font-semibold hover:bg-[#DFC48E] transition-colors disabled:opacity-50 cursor-pointer"
                >
                  {authBusy ? 'Signing In...' : 'Sign in to Continue'}
                </button>
              </div>
            ) : (
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setStep('cart')}
                  className="px-4 py-3.5 border border-white/20 text-xs font-semibold text-white hover:border-[#C6A15B] cursor-pointer"
                >
                  Back
                </button>
                <button
                  type="submit"
                  form="whatsapp-checkout-form"
                  disabled={submitting}
                  className="flex-1 py-3.5 bg-[#C6A15B] text-[#0A0A0B] text-sm font-semibold hover:bg-[#DFC48E] transition-colors disabled:opacity-50 cursor-pointer"
                >
                  {submitting ? 'Placing Order...' : 'Complete Order on WhatsApp'}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
