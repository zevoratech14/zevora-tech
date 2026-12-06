import { ArrowRight, Search, SlidersHorizontal, Star } from 'lucide-react';
import { FormEvent, useMemo, useState } from 'react';
import { formatCurrency } from '../lib/storeService';
import { Category, Product, Review, StoreSettings } from '../types/store';
import { ProductCard } from './ProductCard';

interface CatalogSectionProps {
  mode: 'home' | 'shop';
  categories: Category[];
  products: Product[];
  reviews: Review[];
  settings: StoreSettings;
  selectedCategoryId: string;
  isUsingStarterFallback: boolean;
  onChangeCategory: (categoryId: string) => void;
  onSelectProduct: (product: Product) => void;
  onAddToCart: (product: Product) => void;
  onOpenShop: (categoryId?: string) => void;
  onSubmitReview: (input: {
    productId: string;
    productName: string;
    authorName: string;
    rating: number;
    comment: string;
  }) => Promise<void>;
}

type CollectionTab = 'featured' | 'bestsellers' | 'new' | 'all';
type PriceBand = 'all' | 'under3000' | '3000to8000' | 'over8000';

export function CatalogSection({
  mode,
  categories,
  products,
  reviews,
  settings,
  selectedCategoryId,
  isUsingStarterFallback,
  onChangeCategory,
  onSelectProduct,
  onAddToCart,
  onOpenShop,
  onSubmitReview,
}: CatalogSectionProps) {
  const [collectionTab, setCollectionTab] = useState<CollectionTab>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [priceBand, setPriceBand] = useState<PriceBand>('all');

  // Homepage Review form state
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [revProductId, setRevProductId] = useState(products[0]?.id || '');
  const [revAuthor, setRevAuthor] = useState('');
  const [revRating, setRevRating] = useState(5);
  const [revComment, setRevComment] = useState('');
  const [revSubmitting, setRevSubmitting] = useState(false);
  const [revFeedback, setRevFeedback] = useState('');

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      if (selectedCategoryId !== 'all' && p.categoryId !== selectedCategoryId) return false;
      if (
        mode === 'home' &&
        selectedCategoryId === 'all' &&
        !searchQuery.trim() &&
        priceBand === 'all'
      ) {
        if (collectionTab === 'featured' && !p.isFeatured) return false;
        if (collectionTab === 'bestsellers' && !p.isBestSeller) return false;
        if (collectionTab === 'new' && !p.isNewArrival) return false;
      } else if (mode === 'shop') {
        if (collectionTab === 'featured' && !p.isFeatured) return false;
        if (collectionTab === 'bestsellers' && !p.isBestSeller) return false;
        if (collectionTab === 'new' && !p.isNewArrival) return false;
      }

      if (priceBand === 'under3000' && p.price >= 3000) return false;
      if (priceBand === '3000to8000' && (p.price < 3000 || p.price > 8000)) return false;
      if (priceBand === 'over8000' && p.price <= 8000) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesName = p.name.toLowerCase().includes(q);
        const matchesCat = p.categoryName.toLowerCase().includes(q);
        const matchesDesc = p.description.toLowerCase().includes(q);
        if (!matchesName && !matchesCat && !matchesDesc) return false;
      }

      return true;
    });
  }, [products, selectedCategoryId, collectionTab, priceBand, searchQuery, mode]);

  const handleHomeReviewSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setRevFeedback('');
    if (isUsingStarterFallback) {
      setRevFeedback('Live reviews will be enabled shortly once the store catalog is finalized.');
      return;
    }
    const targetProduct = products.find((p) => p.id === revProductId) || products[0];
    if (!targetProduct) {
      setRevFeedback('Please select a product to review.');
      return;
    }
    if (revAuthor.trim().length < 2 || revComment.trim().length < 5) {
      setRevFeedback('Please enter your name and a review of at least 5 characters.');
      return;
    }
    setRevSubmitting(true);
    try {
      await onSubmitReview({
        productId: targetProduct.id,
        productName: targetProduct.name,
        authorName: revAuthor,
        rating: revRating,
        comment: revComment,
      });
      setRevAuthor('');
      setRevComment('');
      setRevRating(5);
      setShowReviewForm(false);
      setRevFeedback('Thank you. Your review is now live.');
    } catch {
      setRevFeedback('Unable to publish review right now.');
    } finally {
      setRevSubmitting(false);
    }
  };

  const collectionTabs: { id: CollectionTab; label: string }[] = [
    { id: 'all', label: 'All Products' },
    { id: 'featured', label: 'Featured' },
    { id: 'bestsellers', label: 'Best Sellers' },
    { id: 'new', label: 'New Arrivals' },
  ];

  return (
    <div className="bg-[#0A0A0B] text-[#F5F3EE]">
      {/* Curated Collections & Filterable Catalog */}
      <section
        id="shop-collection"
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-18"
      >
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-[#C6A15B]/20">
          <div>
            <p className="text-xs tracking-[0.2em] uppercase text-[#DFC48E] font-medium">
              {mode === 'home' ? 'Curated Hardware' : 'Complete Storefront'}
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-white mt-1">
              {mode === 'home' ? 'Signature Audio & Power' : 'ZevoraTech Catalog'}
            </h2>
          </div>

          {/* Collection Tabs */}
          <div className="flex flex-wrap items-center gap-1 p-1 bg-[#141418] border border-[#C6A15B]/20">
            {collectionTabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCollectionTab(tab.id)}
                className={`px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  collectionTab === tab.id
                    ? 'bg-[#C6A15B] text-[#0A0A0B]'
                    : 'text-white/70 hover:text-[#DFC48E]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Search & Filter Toolbar */}
        <div className="mt-6 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
          {/* Category Filter Button */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onChangeCategory('all')}
              className={`px-3.5 py-2 text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                selectedCategoryId === 'all'
                  ? 'border-[#C6A15B] bg-[#C6A15B] text-[#0A0A0B] font-semibold'
                  : 'border-white/15 bg-[#121215] text-white/75 hover:border-[#C6A15B]/60 hover:text-[#DFC48E]'
              }`}
            >
              All Categories
            </button>
          </div>

          {/* Search & Price Filter */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="relative flex-1 sm:w-64">
              <Search
                className="w-4 h-4 text-[#DFC48E]/70 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search AirPods, chargers..."
                aria-label="Search products"
                className="w-full pl-9 pr-3.5 py-2 bg-[#121215] border border-white/15 text-sm text-[#F5F3EE] placeholder:text-white/40 focus:border-[#C6A15B] focus:outline-none"
              />
            </div>

            <div className="relative flex items-center">
              <SlidersHorizontal
                className="w-3.5 h-3.5 text-[#DFC48E]/80 absolute left-3 pointer-events-none"
                aria-hidden="true"
              />
              <select
                value={priceBand}
                onChange={(e) => setPriceBand(e.target.value as PriceBand)}
                aria-label="Filter by price"
                className="pl-8 pr-8 py-2 bg-[#121215] border border-white/15 text-xs font-medium text-[#F5F3EE] focus:border-[#C6A15B] focus:outline-none cursor-pointer"
              >
                <option value="all">All Prices</option>
                <option value="under3000">Under {formatCurrency(3000, settings.currencySymbol)}</option>
                <option value="3000to8000">
                  {formatCurrency(3000, settings.currencySymbol)} –{' '}
                  {formatCurrency(8000, settings.currencySymbol)}
                </option>
                <option value="over8000">Above {formatCurrency(8000, settings.currencySymbol)}</option>
              </select>
            </div>
          </div>
        </div>

        {/* Product Grid */}
        {filteredProducts.length === 0 ? (
          <div className="mt-10 bg-[#121215] border border-white/10 p-12 text-center">
            <p className="font-display text-2xl font-semibold text-white">
              No matching products found
            </p>
            <p className="mt-2 text-sm text-white/60">
              Try adjusting your search query, price range, or category selection.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setPriceBand('all');
                setCollectionTab('all');
                onChangeCategory('all');
              }}
              className="mt-5 px-5 py-2.5 bg-[#C6A15B] text-[#0A0A0B] text-xs font-semibold hover:bg-[#DFC48E] transition-colors cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
            {filteredProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                currencySymbol={settings.currencySymbol}
                onSelectProduct={onSelectProduct}
                onAddToCart={onAddToCart}
              />
            ))}
          </div>
        )}

        {mode === 'home' && (
          <div className="mt-10 flex justify-center">
            <button
              type="button"
              onClick={() => onOpenShop('all')}
              className="inline-flex items-center gap-2 px-7 py-3 border border-[#C6A15B] text-xs font-semibold tracking-wider uppercase text-[#DFC48E] hover:bg-[#C6A15B] hover:text-[#0A0A0B] transition-colors cursor-pointer"
            >
              <span>View Full Storefront</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        )}
      </section>

      {/* Homepage-only Sections */}
      {mode === 'home' && (
        <>
          {/* Shop by Category */}
          <section
            id="categories-section"
            className="bg-[#0E0E11] border-y border-[#C6A15B]/15"
          >
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
              <div className="mb-8">
                <p className="text-[10px] tracking-[0.2em] uppercase text-[#DFC48E] font-bold">
                  Shop by Category
                </p>
                <h2
                  className="text-3xl sm:text-4xl lg:text-[44px] font-semibold tracking-tight text-white mt-3"
                  style={{ textWrap: 'balance' }}
                >
                  Find your <span className="text-[#DFC48E]">essentials.</span>
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {categories.map((cat, idx) => {
                  const productCount = products.filter(
                    (p) => p.categoryId === cat.id || p.categoryName === cat.name
                  ).length;

                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => onOpenShop(cat.id)}
                      className="group relative overflow-hidden text-left min-h-[145px] sm:min-h-[190px] bg-[#141418] border border-white/15 p-6 flex flex-col justify-end items-start gap-3 transition-all duration-300 ease-out hover:-translate-y-1.5 hover:border-[#C6A15B] hover:bg-gradient-to-br hover:from-[#221F15] hover:to-[#0E0E11] hover:shadow-[0_16px_34px_rgba(0,0,0,0.65),0_0_24px_rgba(198,161,91,0.16)] shadow-[inset_0_0_0_1px_rgba(198,161,91,0.06)] cursor-pointer"
                    >
                      {cat.imageUrl && (
                        <>
                          <img
                            src={cat.imageUrl}
                            alt={cat.name}
                            referrerPolicy="no-referrer"
                            className="absolute inset-0 w-full h-full object-cover opacity-55 transition-transform duration-500 group-hover:scale-105"
                          />
                          <div
                            className="absolute inset-0 bg-gradient-to-t from-[#0A0A0B]/95 via-[#0A0A0B]/55 to-[#0A0A0B]/25"
                            aria-hidden="true"
                          />
                        </>
                      )}

                      <span className="absolute top-5 right-5.5 z-10 text-xs font-semibold tracking-wider text-white/55 tabular-nums">
                        {String(idx + 1).padStart(2, '0')}
                      </span>

                      <span className="relative z-10 max-w-[85%] text-lg sm:text-[22px] font-semibold leading-snug text-white">
                        {cat.name}
                      </span>

                      <span className="relative z-10 text-[10px] font-extrabold tracking-[0.16em] uppercase text-[#DFC48E] tabular-nums">
                        {productCount} {productCount === 1 ? 'PRODUCT' : 'PRODUCTS'}
                      </span>

                      <ArrowRight
                        className="absolute bottom-6 right-5.5 z-10 w-[19px] h-[19px] text-[#DFC48E] transition-transform duration-200 group-hover:translate-x-1"
                        aria-hidden="true"
                      />
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Customer Reviews (Strictly Authentic) */}
          <section className="bg-[#0A0A0B]">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-8 border-b border-white/10">
                <div>
                  <p className="text-xs tracking-[0.2em] uppercase text-[#DFC48E] font-medium">
                    Customer Feedback
                  </p>
                  <h2 className="font-display text-3xl sm:text-4xl font-semibold text-white mt-1">
                    Verified Customer Reviews
                  </h2>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    if (!revProductId && products[0]) setRevProductId(products[0].id);
                    setShowReviewForm((prev) => !prev);
                  }}
                  className="px-5 py-2.5 border border-[#C6A15B] text-xs font-semibold tracking-wide text-[#DFC48E] hover:bg-[#C6A15B] hover:text-[#0A0A0B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {showReviewForm ? 'Close Form' : 'Write a Review'}
                </button>
              </div>

              {revFeedback && (
                <p className="mt-4 text-sm font-medium text-[#DFC48E]">{revFeedback}</p>
              )}

              {showReviewForm && (
                <form
                  onSubmit={handleHomeReviewSubmit}
                  className="mt-6 bg-[#141418] border border-[#C6A15B]/25 p-6 grid grid-cols-1 md:grid-cols-2 gap-4"
                >
                  <div>
                    <label className="block text-xs font-medium text-white/70 mb-1.5">
                      Product
                    </label>
                    <select
                      value={revProductId || products[0]?.id || ''}
                      onChange={(e) => setRevProductId(e.target.value)}
                      className="w-full px-3.5 py-2.5 border border-white/15 bg-[#0A0A0B] text-sm text-white focus:border-[#C6A15B] focus:outline-none"
                    >
                      {products.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-white/70 mb-1.5">
                      Your Name
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={60}
                      value={revAuthor}
                      onChange={(e) => setRevAuthor(e.target.value)}
                      placeholder="Your name"
                      className="w-full px-3.5 py-2.5 border border-white/15 bg-[#0A0A0B] text-sm text-white placeholder:text-white/35 focus:border-[#C6A15B] focus:outline-none"
                    />
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-xs font-medium text-white/70 mb-1.5">Rating</label>
                    <div className="flex items-center gap-2">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setRevRating(star)}
                          className="p-1.5 border border-white/15 hover:border-[#C6A15B] cursor-pointer"
                          aria-label={`Rate ${star} stars`}
                        >
                          <Star
                            className={`w-4 h-4 ${
                              star <= revRating
                                ? 'fill-[#C6A15B] text-[#C6A15B]'
                                : 'text-white/25'
                            }`}
                          />
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-xs font-medium text-white/70 mb-1.5">
                      Review Comment
                    </label>
                    <textarea
                      required
                      rows={3}
                      maxLength={800}
                      value={revComment}
                      onChange={(e) => setRevComment(e.target.value)}
                      placeholder="Share honest feedback about sound quality, build, or charging speed..."
                      className="w-full px-3.5 py-2.5 border border-white/15 bg-[#0A0A0B] text-sm text-white placeholder:text-white/35 focus:border-[#C6A15B] focus:outline-none"
                    />
                  </div>

                  <div className="md:col-span-2">
                    <button
                      type="submit"
                      disabled={revSubmitting}
                      className="px-6 py-2.5 bg-[#C6A15B] text-[#0A0A0B] text-xs font-semibold tracking-wide hover:bg-[#DFC48E] transition-colors cursor-pointer disabled:opacity-50"
                    >
                      {revSubmitting ? 'Submitting...' : 'Publish Review'}
                    </button>
                  </div>
                </form>
              )}

              {reviews.length === 0 ? (
                <div className="mt-8 bg-[#141418] border border-white/10 p-10 text-center">
                  <p className="font-display text-2xl font-semibold text-white">
                    No Customer Reviews Yet
                  </p>
                  <p className="mt-2 text-sm text-white/60 max-w-md mx-auto">
                    ZevoraTech only publishes authentic customer feedback. Be the first customer to
                    share your experience with our audio and charging essentials.
                  </p>
                </div>
              ) : (
                <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
                  {reviews.slice(0, 6).map((review) => (
                    <article
                      key={review.id}
                      className="bg-[#141418] border border-white/10 p-6 flex flex-col justify-between gap-4"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-medium text-[#DFC48E] truncate">
                            {review.productName}
                          </span>
                          <div className="flex items-center gap-0.5 shrink-0">
                            {Array.from({ length: 5 }).map((_, i) => (
                              <Star
                                key={i}
                                className={`w-3.5 h-3.5 ${
                                  i < review.rating
                                    ? 'fill-[#C6A15B] text-[#C6A15B]'
                                    : 'text-white/20'
                                }`}
                              />
                            ))}
                          </div>
                        </div>
                        <p className="mt-3 text-sm text-white/80 leading-relaxed">
                          {review.comment}
                        </p>
                      </div>
                      <p className="text-xs font-semibold text-[#DFC48E] pt-3 border-t border-white/10">
                        {review.authorName}
                      </p>
                    </article>
                  ))}
                </div>
              )}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
