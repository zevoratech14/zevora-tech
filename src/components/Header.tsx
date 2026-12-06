import { User } from 'firebase/auth';
import { ChevronDown, LogOut, Menu, Package, ShoppingBag, User as UserIcon, X } from 'lucide-react';
import { useState } from 'react';
import { PageView } from '../types/store';

interface HeaderProps {
  currentPage: PageView;
  cartCount: number;
  user: User | null;
  authBusy?: boolean;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onNavigate: (page: PageView, options?: { categoryId?: string }) => void;
  onOpenCart: () => void;
}

export function Header({
  currentPage,
  cartCount,
  user,
  authBusy = false,
  onSignIn,
  onSignOut,
  onNavigate,
  onOpenCart,
}: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);

  const navItems: { label: string; page: PageView; hash?: string }[] = [
    { label: 'Shop', page: 'shop' },
    { label: 'Categories', page: 'home', hash: 'categories-section' },
    { label: 'About', page: 'about' },
    { label: 'FAQ', page: 'faq' },
    { label: 'Contact', page: 'contact' },
  ];

  const displayName =
    user?.displayName?.split(' ')[0] || user?.email?.split('@')[0] || 'Account';

  const handleNavClick = (item: { label: string; page: PageView; hash?: string }) => {
    setMobileMenuOpen(false);
    setAccountMenuOpen(false);
    if (item.hash) {
      onNavigate('home');
      setTimeout(() => {
        const el = document.getElementById(item.hash!);
        el?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    } else {
      onNavigate(item.page);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-[#0A0A0B]/95 backdrop-blur-md border-b border-[#C6A15B]/20">
      <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2 sm:gap-8">
        {/* Zone 1: Brand logo & wordmark */}
        <button
          type="button"
          onClick={() => {
            setAccountMenuOpen(false);
            onNavigate('home');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="group inline-flex items-center gap-2 sm:gap-2.5 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <img
            src="/assets/aistudio/Golden_Z_on_Black_401bcece.png"
            alt="ZevoraTech logo"
            className="w-8 h-8 sm:w-9 sm:h-9 object-contain bg-black border border-[#C6A15B]/35 shrink-0"
          />
          <span className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-[#DFC48E] group-hover:text-white transition-colors">
            ZevoraTech
          </span>
        </button>

        {/* Zone 2: 5 concise single-line text nav links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-white/75">
          {navItems.map((item) => {
            const isActive =
              (item.page === currentPage && !item.hash) ||
              (item.page === 'shop' && currentPage === 'product');
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => handleNavClick(item)}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer hover:text-[#DFC48E] ${
                  isActive ? 'text-[#DFC48E]' : ''
                }`}
              >
                {item.label}
                <span
                  className={`absolute left-0 right-0 bottom-0 h-[1.5px] bg-[#C6A15B] transition-transform duration-200 origin-left ${
                    isActive ? 'scale-x-100' : 'scale-x-0'
                  }`}
                />
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Customer Sign In / Account + Shopping Bag + mobile drawer trigger */}
        <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
          {!user ? (
            <button
              type="button"
              disabled={authBusy}
              onClick={() => {
                void onSignIn().catch(() => {
                  // Sign-in cancelled or blocked; user can retry
                });
              }}
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3.5 py-2 border border-[#C6A15B]/55 text-[#DFC48E] text-xs font-semibold tracking-wide hover:bg-[#C6A15B] hover:text-[#0A0A0B] transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              <UserIcon className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{authBusy ? 'Signing In...' : 'Sign In'}</span>
            </button>
          ) : (
            <div className="relative">
              <button
                type="button"
                onClick={() => setAccountMenuOpen((prev) => !prev)}
                aria-expanded={accountMenuOpen}
                className="inline-flex items-center gap-1.5 px-3 py-2 border border-[#C6A15B]/45 bg-[#121215] text-[#DFC48E] text-xs font-semibold hover:border-[#C6A15B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <UserIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span className="max-w-[90px] truncate">{displayName}</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform ${
                    accountMenuOpen ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>

              {accountMenuOpen && (
                <div className="absolute right-0 mt-2 w-56 bg-[#121215] border border-[#C6A15B]/35 shadow-2xl z-50 py-2">
                  <div className="px-4 py-2 border-b border-white/10">
                    <p className="text-[11px] uppercase tracking-wider text-white/45">Signed In</p>
                    <p className="text-xs text-[#DFC48E] truncate mt-0.5">{user.email}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setAccountMenuOpen(false);
                      onNavigate('orders');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="w-full px-4 py-2.5 text-left text-xs font-medium text-white/85 hover:bg-white/5 hover:text-[#DFC48E] flex items-center gap-2 cursor-pointer"
                  >
                    <Package className="w-3.5 h-3.5 text-[#DFC48E]" aria-hidden="true" />
                    <span>Track Orders</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAccountMenuOpen(false);
                      void onSignOut();
                    }}
                    className="w-full px-4 py-2.5 text-left text-xs font-medium text-white/75 hover:bg-white/5 hover:text-red-300 flex items-center gap-2 cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Sign Out</span>
                  </button>
                </div>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={() => {
              setAccountMenuOpen(false);
              onOpenCart();
            }}
            className="inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-4 py-2 bg-[#C6A15B] text-[#0A0A0B] text-xs font-semibold tracking-wide hover:bg-[#DFC48E] transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
            aria-label="Open shopping bag"
          >
            <ShoppingBag className="w-3.5 h-3.5 text-[#0A0A0B]" aria-hidden="true" />
            <span>Bag</span>
            <span className="tabular-nums">({cartCount})</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setAccountMenuOpen(false);
              setMobileMenuOpen((prev) => !prev);
            }}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 text-[#DFC48E] hover:bg-white/10 transition-colors cursor-pointer"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile navigation drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-[#C6A15B]/20 bg-[#0E0E11] px-4 py-4 space-y-1">
          {navItems.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => handleNavClick(item)}
              className="block w-full text-left px-3 py-3 text-sm font-medium text-white/85 hover:text-[#DFC48E] hover:bg-white/5 transition-colors cursor-pointer"
            >
              {item.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              onNavigate('orders');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="block w-full text-left px-3 py-3 text-sm font-medium text-[#DFC48E] hover:bg-white/5 transition-colors cursor-pointer border-t border-white/10 mt-2 pt-3"
          >
            Track Order
          </button>
        </div>
      )}
    </header>
  );
}
