import { ArrowRight } from 'lucide-react';
import { HERO_BANNER_IMAGE } from '../lib/catalogSeed';

interface HeroSectionProps {
  onShopNow: () => void;
  onExploreCategories: () => void;
}

export function HeroSection({ onShopNow, onExploreCategories }: HeroSectionProps) {
  return (
    <section className="relative bg-[#0A0A0B] text-white overflow-hidden border-b border-[#C6A15B]/15">
      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 items-stretch min-h-[540px] lg:min-h-[600px]">
        {/* Left editorial copy column */}
        <div className="lg:col-span-5 px-6 sm:px-10 lg:px-12 py-14 lg:py-20 flex flex-col justify-center z-10">
          <p className="text-xs tracking-[0.22em] uppercase text-[#DFC48E] font-medium">
            ZevoraTech Signature Collection
          </p>
          <h1
            className="[font-family:system-ui] text-4xl sm:text-5xl lg:text-[3.75rem] font-bold leading-[1.05] tracking-tight mt-4 text-white"
            style={{ textWrap: 'balance' }}
          >
            Elevate Your Everyday Sound.
          </h1>
          <p className="mt-5 text-sm sm:text-base text-white/75 leading-relaxed max-w-md">
            Discover a smarter way to experience sound and technology. Explore premium audio and
            everyday tech essentials, thoughtfully selected to bring style, comfort, and convenience
            to your everyday life.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={onShopNow}
              className="inline-flex items-center gap-2.5 px-7 py-3.5 bg-[#C6A15B] text-[#0A0A0B] text-sm font-semibold tracking-wide hover:bg-[#DFC48E] transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Shop Now</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onExploreCategories}
              className="inline-flex items-center px-5 py-3.5 border border-white/25 text-white text-sm font-medium hover:border-[#C6A15B] hover:text-[#DFC48E] transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Browse Categories
            </button>
          </div>
        </div>

        {/* Right studio product showcase */}
        <div className="lg:col-span-7 relative min-h-[300px] lg:min-h-full bg-[#111113]">
          <img
            src={HERO_BANNER_IMAGE}
            alt="ZevoraTech matte black wireless AirPods and champagne gold GaN fast charger"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-center lg:absolute lg:inset-0"
          />
          <div
            aria-hidden="true"
            className="hidden lg:block absolute inset-y-0 left-0 w-28 bg-gradient-to-r from-[#0A0A0B] to-transparent"
          />
          <div
            aria-hidden="true"
            className="lg:hidden absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-[#0A0A0B] to-transparent"
          />
        </div>
      </div>
    </section>
  );
}
