import { User } from 'firebase/auth';
import {
  Check,
  ChevronDown,
  ExternalLink,
  Lock,
  Package,
  RefreshCw,
  Search,
} from 'lucide-react';
import { FormEvent, useCallback, useEffect, useState } from 'react';
import { fetchCustomerOrders, formatCurrency, submitContactMessage } from '../lib/storeService';
import { Order, OrderStatus, PageView, StoreSettings } from '../types/store';

interface InfoPagesProps {
  page: Extract<PageView, 'about' | 'faq' | 'orders' | 'contact' | 'shipping' | 'returns' | 'privacy'>;
  settings: StoreSettings;
  user?: User | null;
  authBusy?: boolean;
  onSignIn?: () => Promise<void>;
  onBackToShop: () => void;
  onOpenContact?: () => void;
}

const TRACKING_STEPS: { status: OrderStatus; label: string }[] = [
  { status: 'Pending', label: 'Order Placed' },
  { status: 'Confirmed', label: 'Payment Verified' },
  { status: 'Shipped', label: 'Dispatched' },
  { status: 'Delivered', label: 'Delivered' },
];

export function InfoPages({
  page,
  settings,
  user = null,
  authBusy = false,
  onSignIn,
  onBackToShop,
  onOpenContact,
}: InfoPagesProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const [customerOrders, setCustomerOrders] = useState<Order[]>([]);
  const [orderLookup, setOrderLookup] = useState('');
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [ordersError, setOrdersError] = useState('');

  const loadCustomerOrders = useCallback(async () => {
    if (!user) {
      setCustomerOrders([]);
      return;
    }
    setLoadingOrders(true);
    setOrdersError('');
    try {
      const list = await fetchCustomerOrders(user.uid);
      setCustomerOrders(list);
    } catch {
      setOrdersError('Unable to load your orders right now. Please try again.');
    } finally {
      setLoadingOrders(false);
    }
  }, [user]);

  useEffect(() => {
    if (page === 'orders' && user) {
      void loadCustomerOrders();
    } else if (!user) {
      setCustomerOrders([]);
    }
  }, [page, user, loadCustomerOrders]);

  const faqItems = [
    {
      question: 'How do I place an order?',
      answer:
        'Browse our catalog, add your selected items to the Bag, and click Proceed to WhatsApp Checkout. Sign in with your Google account if you have not already signed in, fill in your delivery details, and tap Complete Order on WhatsApp to generate your Order Number and send your summary to our team.',
    },
    {
      question: 'Can I order without signing in?',
      answer:
        'No. Customers must sign in with their Google account before placing an order on ZevoraTech. Signing in verifies your order and lets you track your order history and status anytime.',
    },
    {
      question: 'How can I check my order?',
      answer: `Once signed in, click your account name in the top-right header and select My Orders to view all your orders and live status (Pending, Confirmed, Shipped, or Delivered). You can also message us on your WhatsApp order thread with your Order Number or email ${
        settings.supportEmail || 'zevoratech14@gmail.com'
      }.`,
    },
    {
      question: 'Which payment methods are available?',
      answer:
        'ZevoraTech operates strictly on Advance Payment across Pakistan (Cash on Delivery is not offered). Once you send your order summary on WhatsApp, our team directly shares our official online bank transfer or mobile wallet account details in the chat.',
    },
    {
      question: 'How can I get help with a product or order?',
      answer: `Tap the floating WhatsApp button on any page to message us directly, submit a message via the Contact Us page, or email ${
        settings.supportEmail || 'zevoratech14@gmail.com'
      } with your device model or Order Number for quick assistance.`,
    },
    {
      question: 'What are the shipping charges and delivery times?',
      answer: `Standard nationwide delivery across Pakistan is ${formatCurrency(
        settings.flatShippingFee,
        settings.currencySymbol
      )}, and orders of ${formatCurrency(
        settings.freeShippingThreshold,
        settings.currencySymbol
      )} or above qualify for free delivery. Confirmed orders typically arrive within 2–4 working days across major cities.`,
    },
    {
      question: 'What is your return or exchange policy?',
      answer:
        'If you receive a damaged, defective, or incorrect item, contact us within 7 days of delivery with your Order Number and clear photos. Unused items in original packaging are eligible for exchange or refund after inspection.',
    },
  ];

  const handleContactSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSent(false);
    if (name.trim().length < 2 || subject.trim().length < 2 || message.trim().length < 5) {
      setError('Please complete all required inquiry fields.');
      return;
    }
    setSubmitting(true);
    try {
      await submitContactMessage({ name, email, subject, message });
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
      setSent(true);
    } catch {
      setError('Could not send your message right now. Please email us directly.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-[#0A0A0B] text-[#F5F3EE] min-h-[75vh] py-14 sm:py-18">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {page === 'about' && (
          <article className="space-y-8">
            <div>
              <p className="text-xs tracking-[0.2em] uppercase text-[#DFC48E] font-medium">
                Brand Story
              </p>
              <h1 className="font-display text-4xl sm:text-5xl font-semibold text-white mt-2">
                About ZevoraTech
              </h1>
              <p className="mt-3 text-lg sm:text-xl font-medium text-[#DFC48E]">
                Technology That Elevates Your Everyday.
              </p>
            </div>

            <div className="bg-[#121215] border border-[#C6A15B]/20 p-8 space-y-5 text-sm sm:text-base text-white/80 leading-relaxed">
              <p>
                Welcome to ZevoraTech, your destination for modern tech accessories designed to
                make everyday life better.
              </p>
              <p>
                We focus on bringing you a selection of audio accessories, AirPods, chargers and
                everyday tech essentials that combine style, convenience and value.
              </p>
              <p>
                At ZevoraTech, we believe that great technology should feel simple, accessible and
                reliable. Our goal is to make your shopping experience smooth, provide clear
                product information and help you find the right accessories for your everyday needs.
              </p>
              <p>
                Whether you&apos;re upgrading your listening experience or looking for essential
                charging accessories, we&apos;re here to make your choice easier.
              </p>

              <div className="pt-6 border-t border-[#C6A15B]/20">
                <h2 className="font-display text-2xl font-semibold text-[#DFC48E]">Our Promise</h2>
                <ul className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm sm:text-base text-white/85">
                  <li className="bg-[#0A0A0B] border border-white/10 px-4 py-3 flex items-center gap-3">
                    <span className="font-mono text-xs text-[#DFC48E]">01</span>
                    <span>Carefully selected tech accessories</span>
                  </li>
                  <li className="bg-[#0A0A0B] border border-white/10 px-4 py-3 flex items-center gap-3">
                    <span className="font-mono text-xs text-[#DFC48E]">02</span>
                    <span>Clear and honest product information</span>
                  </li>
                  <li className="bg-[#0A0A0B] border border-white/10 px-4 py-3 flex items-center gap-3">
                    <span className="font-mono text-xs text-[#DFC48E]">03</span>
                    <span>A smooth shopping experience</span>
                  </li>
                  <li className="bg-[#0A0A0B] border border-white/10 px-4 py-3 flex items-center gap-3">
                    <span className="font-mono text-xs text-[#DFC48E]">04</span>
                    <span>Customer support whenever you need it</span>
                  </li>
                </ul>
              </div>

              <div className="pt-4 space-y-1.5">
                <p className="text-white/85">Thank you for choosing ZevoraTech.</p>
                <p className="font-display text-xl font-semibold text-[#DFC48E]">
                  ZevoraTech — Elevate Your Everyday Sound.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onBackToShop}
              className="px-6 py-3 bg-[#C6A15B] text-[#0A0A0B] text-xs font-semibold tracking-wider uppercase hover:bg-[#DFC48E] transition-colors cursor-pointer"
            >
              Explore Our Collection
            </button>
          </article>
        )}

        {page === 'faq' && (
          <section className="space-y-8">
            <div>
              <p className="text-xs tracking-[0.2em] uppercase text-[#DFC48E] font-medium">
                Customer Guide
              </p>
              <h1 className="font-display text-4xl sm:text-5xl font-semibold text-white mt-2">
                Frequently Asked Questions
              </h1>
              <p className="mt-3 text-sm sm:text-base text-white/65 max-w-2xl">
                Clear answers on WhatsApp ordering, advance payment, nationwide shipping across
                Pakistan, and warranty support.
              </p>
            </div>

            <div className="space-y-3">
              {faqItems.map((item, idx) => {
                const isOpen = openFaqIndex === idx;
                return (
                  <div
                    key={item.question}
                    className={`bg-[#121215] border transition-colors ${
                      isOpen ? 'border-[#C6A15B]/60' : 'border-[#C6A15B]/20'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                      aria-expanded={isOpen}
                      className="w-full px-6 py-5 flex items-center justify-between gap-4 text-left cursor-pointer"
                    >
                      <div className="flex items-baseline gap-3.5">
                        <span className="font-mono text-xs text-[#DFC48E] tabular-nums shrink-0">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <span className="text-sm sm:text-base font-semibold text-white">
                          {item.question}
                        </span>
                      </div>
                      <ChevronDown
                        className={`w-4 h-4 text-[#DFC48E] shrink-0 transition-transform duration-200 ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                    {isOpen && (
                      <div className="px-6 pb-5 pl-14 text-sm text-white/75 leading-relaxed border-t border-white/5 pt-4">
                        {item.answer}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="bg-[#121215] border border-[#C6A15B]/25 p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
              <div>
                <h2 className="font-display text-2xl font-semibold text-white">
                  Still need assistance?
                </h2>
                <p className="mt-1 text-sm text-white/65">
                  Reach our team directly for order help or device compatibility advice.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3 shrink-0">
                {onOpenContact && (
                  <button
                    type="button"
                    onClick={onOpenContact}
                    className="px-5 py-2.5 bg-[#C6A15B] text-[#0A0A0B] text-xs font-semibold tracking-wider uppercase hover:bg-[#DFC48E] transition-colors cursor-pointer"
                  >
                    Contact Us
                  </button>
                )}
                <button
                  type="button"
                  onClick={onBackToShop}
                  className="px-5 py-2.5 border border-[#C6A15B] text-[#DFC48E] text-xs font-semibold tracking-wider uppercase hover:bg-[#C6A15B] hover:text-[#0A0A0B] transition-colors cursor-pointer"
                >
                  Browse Store
                </button>
              </div>
            </div>
          </section>
        )}

        {page === 'orders' && (
          <section className="space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <p className="text-xs tracking-[0.2em] uppercase text-[#DFC48E] font-medium">
                  Live Order Tracking
                </p>
                <h1 className="font-display text-4xl sm:text-5xl font-semibold text-white mt-2">
                  Track Your Orders
                </h1>
                {user && (
                  <p className="mt-2 text-sm text-white/60">
                    Signed in as <span className="text-[#DFC48E]">{user.email}</span>
                  </p>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-3 shrink-0">
                {user && (
                  <button
                    type="button"
                    disabled={loadingOrders}
                    onClick={() => void loadCustomerOrders()}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 border border-white/20 text-xs font-semibold text-white/85 hover:border-[#C6A15B] hover:text-[#DFC48E] transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 ${loadingOrders ? 'animate-spin' : ''}`}
                      aria-hidden="true"
                    />
                    <span>Refresh Status</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={onBackToShop}
                  className="px-5 py-2.5 border border-[#C6A15B] text-[#DFC48E] text-xs font-semibold tracking-wider uppercase hover:bg-[#C6A15B] hover:text-[#0A0A0B] transition-colors cursor-pointer"
                >
                  Continue Shopping
                </button>
              </div>
            </div>

            {!user ? (
              <div className="bg-[#121215] border border-[#C6A15B]/30 p-8 sm:p-10 text-center space-y-5">
                <div className="w-12 h-12 mx-auto bg-[#C6A15B] text-[#0A0A0B] flex items-center justify-center">
                  <Lock className="w-5 h-5" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="font-display text-2xl font-semibold text-white">
                    Sign In to Track Your Orders
                  </h2>
                  <p className="mt-2 text-sm text-white/65 max-w-md mx-auto">
                    Sign in with the Google account you used during checkout to track live order
                    confirmation, dispatch, and delivery status.
                  </p>
                </div>
                {onSignIn && (
                  <button
                    type="button"
                    disabled={authBusy}
                    onClick={() => void onSignIn()}
                    className="px-6 py-3 bg-[#C6A15B] text-[#0A0A0B] text-xs font-semibold tracking-wider uppercase hover:bg-[#DFC48E] transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {authBusy ? 'Signing In...' : 'Sign in with Google'}
                  </button>
                )}
              </div>
            ) : loadingOrders ? (
              <div className="bg-[#121215] border border-white/10 p-10 text-center text-sm text-white/65">
                Loading your live order tracking...
              </div>
            ) : ordersError ? (
              <div className="bg-red-950/50 border border-red-500/40 p-6 text-sm text-red-200">
                {ordersError}
              </div>
            ) : customerOrders.length === 0 ? (
              <div className="bg-[#121215] border border-white/10 p-10 text-center space-y-4">
                <Package className="w-9 h-9 mx-auto text-[#C6A15B]/50" aria-hidden="true" />
                <p className="font-display text-2xl font-semibold text-white">No Orders Yet</p>
                <p className="text-sm text-white/60 max-w-md mx-auto">
                  Orders you place while signed in with {user.email} will appear here with live
                  tracking steps.
                </p>
                <button
                  type="button"
                  onClick={onBackToShop}
                  className="px-6 py-2.5 bg-[#C6A15B] text-[#0A0A0B] text-xs font-semibold tracking-wider uppercase hover:bg-[#DFC48E] cursor-pointer"
                >
                  Browse Store
                </button>
              </div>
            ) : (
              <div className="space-y-5">
                {customerOrders.length > 1 && (
                  <div className="relative max-w-sm">
                    <Search
                      className="w-4 h-4 text-[#DFC48E]/70 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      type="search"
                      value={orderLookup}
                      onChange={(e) => setOrderLookup(e.target.value)}
                      placeholder="Filter by Order # (e.g., ZVT-...)"
                      aria-label="Filter orders by order number"
                      className="w-full pl-9 pr-3.5 py-2.5 bg-[#121215] border border-white/15 text-sm text-white placeholder:text-white/40 focus:border-[#C6A15B] focus:outline-none"
                    />
                  </div>
                )}

                {customerOrders
                  .filter((o) =>
                    orderLookup.trim()
                      ? o.orderNumber.toLowerCase().includes(orderLookup.trim().toLowerCase())
                      : true
                  )
                  .map((order) => {
                    const digits = (settings.whatsappNumber || '').replace(/\D/g, '');
                    const waHref = digits
                      ? `https://wa.me/${digits}?text=${encodeURIComponent(
                          `Hello ZevoraTech, I would like an update on my order ${order.orderNumber}.`
                        )}`
                      : '';
                    const activeStepIndex = TRACKING_STEPS.findIndex(
                      (s) => s.status === order.status
                    );

                    return (
                      <article
                        key={order.id}
                        className="bg-[#121215] border border-[#C6A15B]/25 p-6 space-y-5"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-white/10">
                          <div>
                            <div className="flex flex-wrap items-center gap-2.5">
                              <span className="font-mono text-sm font-semibold text-[#DFC48E]">
                                {order.orderNumber}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span
                                className={`text-xs font-semibold uppercase tracking-wider ${
                                  order.status === 'Cancelled' ? 'text-red-400' : 'text-white'
                                }`}
                              >
                                {order.status}
                              </span>
                            </div>
                            <p className="text-xs text-white/60 mt-1">
                              Deliver to {order.customerName} · {order.city}
                            </p>
                          </div>

                          <div className="flex items-center gap-3">
                            <span className="font-mono text-base font-semibold text-[#DFC48E] tabular-nums">
                              {formatCurrency(order.total, settings.currencySymbol)}
                            </span>
                            {waHref && (
                              <a
                                href={waHref}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#C6A15B]/50 text-xs font-semibold text-[#DFC48E] hover:bg-[#C6A15B] hover:text-[#0A0A0B] transition-colors"
                              >
                                <span>WhatsApp Help</span>
                                <ExternalLink className="w-3 h-3" aria-hidden="true" />
                              </a>
                            )}
                          </div>
                        </div>

                        {/* Visual Step-by-Step Tracking Timeline */}
                        {order.status === 'Cancelled' ? (
                          <div className="bg-red-950/40 border border-red-500/40 px-4 py-3 text-xs text-red-200">
                            This order was cancelled. Contact our support team on WhatsApp if you
                            need assistance.
                          </div>
                        ) : (
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                            {TRACKING_STEPS.map((step, idx) => {
                              const isCompleted = activeStepIndex >= idx;
                              const isCurrent = activeStepIndex === idx;
                              return (
                                <div
                                  key={step.status}
                                  className={`p-3 border transition-colors ${
                                    isCurrent
                                      ? 'border-[#C6A15B] bg-[#C6A15B]/15'
                                      : isCompleted
                                        ? 'border-[#C6A15B]/45 bg-[#0A0A0B]'
                                        : 'border-white/10 bg-[#0A0A0B]/60 opacity-60'
                                  }`}
                                >
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="font-mono text-[10px] text-[#DFC48E] tabular-nums">
                                      0{idx + 1}
                                    </span>
                                    {isCompleted && (
                                      <Check
                                        className="w-3.5 h-3.5 text-[#DFC48E]"
                                        aria-hidden="true"
                                      />
                                    )}
                                  </div>
                                  <p
                                    className={`text-xs font-semibold mt-1.5 ${
                                      isCompleted ? 'text-white' : 'text-white/60'
                                    }`}
                                  >
                                    {step.label}
                                  </p>
                                </div>
                              );
                            })}
                          </div>
                        )}

                        <div className="text-xs text-white/75 space-y-1 pt-1">
                          {order.itemsSummary.map((line, i) => (
                            <p key={i}>{line}</p>
                          ))}
                        </div>

                        <p className="text-xs text-white/55">Address: {order.address}</p>
                      </article>
                    );
                  })}
              </div>
            )}
          </section>
        )}

        {page === 'contact' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
            <div className="lg:col-span-5 space-y-5">
              <p className="text-xs tracking-[0.2em] uppercase text-[#DFC48E] font-medium">
                Direct Support
              </p>
              <h1 className="font-display text-4xl font-semibold text-white">Contact Us</h1>
              <p className="text-sm text-white/70 leading-relaxed">
                Questions about product compatibility, order dispatch, or wholesale inquiries? Send
                us a note below or reach our support inbox directly.
              </p>

              <div className="pt-4 border-t border-white/10 space-y-3 text-sm">
                <div>
                  <p className="text-xs text-white/50 uppercase tracking-wider">Email</p>
                  <a
                    href={`mailto:${settings.supportEmail || 'zevoratech14@gmail.com'}`}
                    className="font-medium text-[#DFC48E] hover:text-white"
                  >
                    {settings.supportEmail || 'zevoratech14@gmail.com'}
                  </a>
                </div>
                {settings.whatsappNumber && (
                  <div>
                    <p className="text-xs text-white/50 uppercase tracking-wider">WhatsApp</p>
                    <p className="font-medium text-white tabular-nums">{settings.whatsappNumber}</p>
                  </div>
                )}
                {settings.businessAddress && (
                  <div>
                    <p className="text-xs text-white/50 uppercase tracking-wider">Dispatch</p>
                    <p className="text-white/75">{settings.businessAddress}</p>
                  </div>
                )}
              </div>
            </div>

            <div className="lg:col-span-7">
              <form
                onSubmit={handleContactSubmit}
                className="bg-[#121215] border border-[#C6A15B]/20 p-7 space-y-4"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-white/70 mb-1.5">Name</label>
                    <input
                      type="text"
                      required
                      maxLength={100}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-[#0A0A0B] border border-white/15 text-sm text-white focus:border-[#C6A15B] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-white/70 mb-1.5">Email</label>
                    <input
                      type="email"
                      required
                      maxLength={160}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-[#0A0A0B] border border-white/15 text-sm text-white focus:border-[#C6A15B] focus:outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-white/70 mb-1.5">Subject</label>
                  <input
                    type="text"
                    required
                    maxLength={140}
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#0A0A0B] border border-white/15 text-sm text-white focus:border-[#C6A15B] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-white/70 mb-1.5">Message</label>
                  <textarea
                    required
                    rows={4}
                    maxLength={2000}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#0A0A0B] border border-white/15 text-sm text-white focus:border-[#C6A15B] focus:outline-none"
                  />
                </div>

                {error && <p className="text-xs text-red-400">{error}</p>}
                {sent && (
                  <p className="text-xs text-[#DFC48E] font-medium">
                    Message received. Our team will respond shortly.
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="px-6 py-3 bg-[#C6A15B] text-[#0A0A0B] text-sm font-semibold hover:bg-[#DFC48E] transition-colors cursor-pointer disabled:opacity-50"
                >
                  {submitting ? 'Sending...' : 'Send Message'}
                </button>
              </form>
            </div>
          </div>
        )}

        {page === 'shipping' && (
          <article className="space-y-6">
            <p className="text-xs tracking-[0.2em] uppercase text-[#DFC48E] font-medium">
              Dispatch &amp; Delivery across Pakistan
            </p>
            <h1 className="font-display text-4xl font-semibold text-white">
              Shipping &amp; Payment Information
            </h1>
            <div className="bg-[#121215] border border-[#C6A15B]/20 p-8 space-y-4 text-sm text-white/75 leading-relaxed">
              <p>
                ZevoraTech delivers nationwide across Pakistan—including Karachi, Lahore,
                Islamabad, Rawalpindi, Faisalabad, Multan, Peshawar, Sialkot, Gujranwala, and
                Hyderabad.
              </p>
              <p>
                We operate strictly on <strong className="text-[#DFC48E]">Advance Payment</strong>.
                Once you place your order and send the summary on WhatsApp, our team will share our
                official online bank or mobile wallet account details directly with you.
              </p>
              <p>
                Standard nationwide delivery fee is{' '}
                {formatCurrency(settings.flatShippingFee, settings.currencySymbol)}, with free
                delivery on orders of{' '}
                {formatCurrency(settings.freeShippingThreshold, settings.currencySymbol)} or above.
                Orders are dispatched promptly after payment confirmation and typically arrive within
                2–4 working days across major cities.
              </p>
            </div>
          </article>
        )}

        {page === 'returns' && (
          <article className="space-y-6">
            <p className="text-xs tracking-[0.2em] uppercase text-[#DFC48E] font-medium">
              Customer Guarantee
            </p>
            <h1 className="font-display text-4xl font-semibold text-white">
              Return &amp; Exchange Policy
            </h1>
            <div className="bg-[#121215] border border-[#C6A15B]/20 p-8 space-y-4 text-sm text-white/75 leading-relaxed">
              <p>
                If you receive a damaged, defective, or incorrect item, contact us within 7 days of
                delivery with your order number and clear product photos.
              </p>
              <p>
                Eligible items in unused condition with original packaging can be exchanged or
                refunded promptly after inspection.
              </p>
              <p>
                To initiate a return or replacement, email{' '}
                <span className="font-medium text-[#DFC48E]">
                  {settings.supportEmail || 'zevoratech14@gmail.com'}
                </span>{' '}
                or reply directly to your WhatsApp order thread.
              </p>
            </div>
          </article>
        )}

        {page === 'privacy' && (
          <article className="space-y-6">
            <p className="text-xs tracking-[0.2em] uppercase text-[#DFC48E] font-medium">
              Data Protection
            </p>
            <h1 className="font-display text-4xl font-semibold text-white">Privacy Policy</h1>
            <div className="bg-[#121215] border border-[#C6A15B]/20 p-8 space-y-4 text-sm text-white/75 leading-relaxed">
              <p>
                ZevoraTech collects only the contact and delivery details you provide when placing an
                order, subscribing to release updates, or submitting a support inquiry.
              </p>
              <p>
                Order records (name, phone number, city, and delivery address) are restricted
                exclusively to store administration for fulfillment and delivery coordination and are
                never sold or shared with third-party advertisers.
              </p>
              <p>
                To request updates or deletion of your order inquiry or newsletter subscription,
                contact{' '}
                <span className="font-medium text-[#DFC48E]">
                  {settings.supportEmail || 'zevoratech14@gmail.com'}
                </span>
                .
              </p>
            </div>
          </article>
        )}
      </div>
    </div>
  );
}
