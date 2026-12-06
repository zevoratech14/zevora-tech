import { Category, PageView, StoreSettings } from '../types/store';

interface FooterProps {
  categories: Category[];
  settings: StoreSettings;
  onNavigate: (page: PageView, options?: { categoryId?: string }) => void;
}

export function Footer({ categories, settings, onNavigate }: FooterProps) {
  const go = (page: PageView, categoryId?: string) => {
    onNavigate(page, categoryId ? { categoryId } : undefined);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="bg-[#0A0A0B] text-white border-t border-[#C6A15B]/20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10">
          {/* Brand */}
          <div className="space-y-3">
            <p className="font-display text-2xl font-semibold text-white">ZevoraTech</p>
            <p className="text-xs tracking-widest uppercase text-[#DFC48E]">
              Elevate Your Everyday Sound
            </p>
            <p className="text-sm text-white/65 leading-relaxed">
              Precision wireless audio, fast GaN chargers, braided cables, and sculpted mobile
              accessories.
            </p>
          </div>

          {/* Categories */}
          <div>
            <h3 className="text-xs font-semibold tracking-wider uppercase text-[#DFC48E] mb-4">
              Categories
            </h3>
            <ul className="space-y-2.5 text-sm text-white/75">
              {categories.map((cat) => (
                <li key={cat.id}>
                  <button
                    type="button"
                    onClick={() => go('shop', cat.id)}
                    className="hover:text-[#DFC48E] transition-colors cursor-pointer text-left"
                  >
                    {cat.name}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Policies & Info */}
          <div>
            <h3 className="text-xs font-semibold tracking-wider uppercase text-[#DFC48E] mb-4">
              Customer Care
            </h3>
            <ul className="space-y-2.5 text-sm text-white/75">
              <li>
                <button
                  type="button"
                  onClick={() => go('about')}
                  className="hover:text-[#DFC48E] transition-colors cursor-pointer"
                >
                  About Us
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => go('faq')}
                  className="hover:text-[#DFC48E] transition-colors cursor-pointer"
                >
                  FAQs
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => go('orders')}
                  className="hover:text-[#DFC48E] transition-colors cursor-pointer"
                >
                  Track Order
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => go('contact')}
                  className="hover:text-[#DFC48E] transition-colors cursor-pointer"
                >
                  Contact Us
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => go('shipping')}
                  className="hover:text-[#DFC48E] transition-colors cursor-pointer"
                >
                  Shipping Information
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => go('returns')}
                  className="hover:text-[#DFC48E] transition-colors cursor-pointer"
                >
                  Return &amp; Exchange Policy
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => go('privacy')}
                  className="hover:text-[#DFC48E] transition-colors cursor-pointer"
                >
                  Privacy Policy
                </button>
              </li>
            </ul>
          </div>

          {/* Direct Contact & Socials */}
          <div>
            <h3 className="text-xs font-semibold tracking-wider uppercase text-[#DFC48E] mb-4">
              Connect
            </h3>
            <ul className="space-y-2.5 text-sm text-white/75">
              <li>
                <a
                  href={`mailto:${settings.supportEmail || 'zevoratech14@gmail.com'}`}
                  className="hover:text-[#DFC48E] transition-colors break-all"
                >
                  {settings.supportEmail || 'zevoratech14@gmail.com'}
                </a>
              </li>
              {settings.businessAddress && (
                <li className="text-white/60 text-xs leading-relaxed">
                  {settings.businessAddress}
                </li>
              )}
              <li className="pt-2 flex items-center gap-4">
                <a
                  href={
                    settings.instagramUrl
                      ? settings.instagramUrl.startsWith('http')
                        ? settings.instagramUrl
                        : `https://instagram.com/${settings.instagramUrl.replace(/^@+/, '')}`
                      : 'https://instagram.com'
                  }
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-medium text-white hover:text-[#DFC48E] underline underline-offset-4 transition-colors"
                >
                  Instagram
                </a>
                <a
                  href={
                    settings.facebookUrl
                      ? settings.facebookUrl.startsWith('http')
                        ? settings.facebookUrl
                        : `https://facebook.com/${settings.facebookUrl.replace(/^@+/, '')}`
                      : 'https://facebook.com'
                  }
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-medium text-white hover:text-[#DFC48E] underline underline-offset-4 transition-colors"
                >
                  Facebook
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-white/50">
          <p>© {new Date().getFullYear()} ZevoraTech. All rights reserved.</p>
          <p className="text-[#DFC48E]/70">Nationwide Delivery Across Pakistan</p>
        </div>
      </div>
    </footer>
  );
}
