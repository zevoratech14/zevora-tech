import { ArrowLeft, Check, ChevronLeft, ChevronRight, Headphones, Minus, Plus, Star } from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import { fetchProductGallery, formatCurrency } from '../lib/storeService';
import { Product, Review } from '../types/store';
import { ProductCard } from './ProductCard';

interface ProductDetailViewProps {
  product: Product;
  relatedProducts: Product[];
  reviews: Review[];
  currencySymbol: string;
  isUsingStarterFallback: boolean;
  onBackToShop: () => void;
  onSelectProduct: (product: Product) => void;
  onAddToCart: (product: Product, quantity: number) => void;
  onBuyNow: (product: Product, quantity: number) => void;
  onSubmitReview: (input: {
    productId: string;
    productName: string;
    authorName: string;
    rating: number;
    comment: string;
  }) => Promise<void>;
}

export function ProductDetailView({
  product,
  relatedProducts,
  reviews,
  currencySymbol,
  isUsingStarterFallback,
  onBackToShop,
  onSelectProduct,
  onAddToCart,
  onBuyNow,
  onSubmitReview,
}: ProductDetailViewProps) {
  const [quantity, setQuantity] = useState(1);
  const [imgError, setImgError] = useState(false);
  const [activeImgIndex, setActiveImgIndex] = useState(0);
  const [addedFeedback, setAddedFeedback] = useState(false);

  const initialGallery = (
    product.images && product.images.length > 0 ? product.images : [product.imageUrl]
  ).filter((u) => Boolean(u && u.trim()));

  const [galleryImages, setGalleryImages] = useState<string[]>(initialGallery);

  useEffect(() => {
    let active = true;
    const fallback = (
      product.images && product.images.length > 0 ? product.images : [product.imageUrl]
    ).filter((u) => Boolean(u && u.trim()));
    setGalleryImages(fallback);
    setActiveImgIndex(0);
    setImgError(false);
    setQuantity(1);

    if (!isUsingStarterFallback) {
      fetchProductGallery(product.id).then((hdGallery) => {
        if (active && hdGallery.length > 0) {
          setGalleryImages(hdGallery);
        }
      });
    }

    return () => {
      active = false;
    };
  }, [product.id, product.imageUrl, product.images, isUsingStarterFallback]);

  const currentImage = galleryImages[activeImgIndex] || galleryImages[0] || product.imageUrl;

  // Review form state
  const [authorName, setAuthorName] = useState('');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewMessage, setReviewMessage] = useState('');
  const [reviewError, setReviewError] = useState('');

  const inStock = product.stock > 0;
  const maxQty = Math.max(1, product.stock);
  const productReviews = reviews.filter((r) => r.productId === product.id);

  const handleAdd = () => {
    onAddToCart(product, quantity);
    setAddedFeedback(true);
    setTimeout(() => setAddedFeedback(false), 1800);
  };

  const handleReviewSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setReviewError('');
    setReviewMessage('');
    if (isUsingStarterFallback) {
      setReviewError(
        'Reviews will be enabled shortly once the live store catalog is finalized.'
      );
      return;
    }
    if (authorName.trim().length < 2 || comment.trim().length < 5) {
      setReviewError('Please enter your name and a brief review (at least 5 characters).');
      return;
    }
    setReviewSubmitting(true);
    try {
      await onSubmitReview({
        productId: product.id,
        productName: product.name,
        authorName,
        rating,
        comment,
      });
      setAuthorName('');
      setRating(5);
      setComment('');
      setReviewMessage('Thank you. Your review has been published.');
    } catch {
      setReviewError('Could not submit review right now. Please try again.');
    } finally {
      setReviewSubmitting(false);
    }
  };

  return (
    <div className="bg-[#0A0A0B] text-[#F5F3EE] min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        {/* Breadcrumb */}
        <button
          type="button"
          onClick={onBackToShop}
          className="inline-flex items-center gap-2 text-xs font-medium text-white/65 hover:text-[#DFC48E] transition-colors cursor-pointer mb-8"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Back to Catalog</span>
          <span aria-hidden="true">/</span>
          <span className="text-[#DFC48E]">{product.categoryName}</span>
        </button>

        {/* Contiguous Product Module */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          {/* Sticky Gallery Left */}
          <div className="lg:col-span-6 lg:sticky lg:top-24 space-y-3">
            <div className="relative bg-[#141418] border border-[#C6A15B]/25 aspect-[4/3] overflow-hidden">
              {!imgError && currentImage ? (
                <img
                  src={currentImage}
                  alt={`${product.name} — view ${activeImgIndex + 1}`}
                  referrerPolicy="no-referrer"
                  onError={() => setImgError(true)}
                  className="w-full h-full object-cover object-center"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center">
                  <Headphones className="w-12 h-12 text-[#DFC48E] mb-3" aria-hidden="true" />
                  <span className="text-sm font-medium text-white/75">{product.name}</span>
                </div>
              )}

              {galleryImages.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setImgError(false);
                      setActiveImgIndex(
                        (prev) => (prev - 1 + galleryImages.length) % galleryImages.length
                      );
                    }}
                    aria-label="Previous product photo"
                    className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 bg-[#0A0A0B]/80 border border-[#C6A15B]/45 text-[#DFC48E] hover:bg-[#C6A15B] hover:text-[#0A0A0B] flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setImgError(false);
                      setActiveImgIndex((prev) => (prev + 1) % galleryImages.length);
                    }}
                    aria-label="Next product photo"
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 bg-[#0A0A0B]/80 border border-[#C6A15B]/45 text-[#DFC48E] hover:bg-[#C6A15B] hover:text-[#0A0A0B] flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                  <span className="absolute bottom-3 right-3 px-2.5 py-1 bg-[#0A0A0B]/85 border border-[#C6A15B]/35 text-[11px] font-medium text-[#DFC48E] tabular-nums">
                    {activeImgIndex + 1} / {galleryImages.length}
                  </span>
                </>
              )}
            </div>

            {galleryImages.length > 1 && (
              <div className="grid grid-cols-6 gap-2">
                {galleryImages.map((imgUrl, idx) => (
                  <button
                    key={`${idx}-${imgUrl.slice(0, 32)}`}
                    type="button"
                    onClick={() => {
                      setImgError(false);
                      setActiveImgIndex(idx);
                    }}
                    aria-label={`View photo ${idx + 1}`}
                    className={`aspect-square bg-[#141418] border overflow-hidden cursor-pointer transition-colors ${
                      idx === activeImgIndex
                        ? 'border-[#C6A15B] ring-1 ring-[#C6A15B]'
                        : 'border-white/15 opacity-70 hover:opacity-100 hover:border-[#C6A15B]/50'
                    }`}
                  >
                    <img
                      src={imgUrl}
                      alt={`${product.name} thumbnail ${idx + 1}`}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Contiguous Purchase Module Right */}
          <div className="lg:col-span-6 space-y-6">
            <div>
              <div className="flex items-center gap-2.5 text-xs text-white/60">
                <span>{product.categoryName}</span>
                <span aria-hidden="true">·</span>
                <span
                  className={
                    inStock ? 'text-[#DFC48E] font-semibold' : 'text-red-400 font-semibold'
                  }
                >
                  {inStock ? `In Stock (${product.stock} available)` : 'Out of Stock'}
                </span>
              </div>

              <h1
                className="font-display text-3xl sm:text-4xl lg:text-5xl font-semibold text-white mt-2 leading-tight"
                style={{ textWrap: 'balance' }}
              >
                {product.name}
              </h1>

              <div className="mt-4 flex items-baseline gap-3 tabular-nums">
                <span className="text-2xl font-semibold text-[#DFC48E]">
                  {formatCurrency(product.price, currencySymbol)}
                </span>
                {typeof product.compareAtPrice === 'number' &&
                  product.compareAtPrice > product.price && (
                    <span className="text-base text-white/40 line-through">
                      {formatCurrency(product.compareAtPrice, currencySymbol)}
                    </span>
                  )}
              </div>
            </div>

            <p className="text-sm sm:text-base text-white/75 leading-relaxed border-t border-white/10 pt-5">
              {product.description}
            </p>

            {/* Quantity & Primary Purchase CTAs */}
            <div className="space-y-4 pt-2">
              <div className="flex flex-wrap items-center gap-4">
                <div className="flex items-center border border-[#C6A15B]/40 bg-[#141418]">
                  <button
                    type="button"
                    disabled={!inStock || quantity <= 1}
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="w-11 h-11 flex items-center justify-center text-white hover:bg-white/10 disabled:opacity-35 cursor-pointer"
                    aria-label="Decrease quantity"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="w-12 text-center text-sm font-medium tabular-nums text-white">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    disabled={!inStock || quantity >= maxQty}
                    onClick={() => setQuantity((q) => Math.min(maxQty, q + 1))}
                    className="w-11 h-11 flex items-center justify-center text-white hover:bg-white/10 disabled:opacity-35 cursor-pointer"
                    aria-label="Increase quantity"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                <button
                  type="button"
                  disabled={!inStock}
                  onClick={handleAdd}
                  className="flex-1 min-w-[160px] h-11 px-6 bg-[#141418] border border-[#C6A15B]/70 text-[#DFC48E] text-sm font-semibold hover:bg-[#C6A15B] hover:text-[#0A0A0B] transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer inline-flex items-center justify-center gap-2 whitespace-nowrap"
                >
                  {addedFeedback ? (
                    <>
                      <Check className="w-4 h-4" aria-hidden="true" />
                      <span>Added to Bag</span>
                    </>
                  ) : (
                    <span>{inStock ? 'Add to Cart' : 'Out of Stock'}</span>
                  )}
                </button>
              </div>

              <button
                type="button"
                disabled={!inStock}
                onClick={() => onBuyNow(product, quantity)}
                className="w-full h-12 px-6 bg-[#C6A15B] text-[#0A0A0B] text-sm font-semibold tracking-wide hover:bg-[#DFC48E] transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                Buy Now via WhatsApp Checkout
              </button>
            </div>

            {/* Specifications Table */}
            {product.specs && product.specs.length > 0 && (
              <div className="pt-6 border-t border-white/10">
                <h2 className="font-display text-2xl font-semibold text-[#DFC48E] mb-4">
                  Technical Specifications
                </h2>
                <dl className="divide-y divide-white/10 border-y border-white/10 bg-[#121215]">
                  {product.specs.map((line, index) => {
                    const colonIndex = line.indexOf(':');
                    const label =
                      colonIndex > -1 ? line.slice(0, colonIndex).trim() : `Spec ${index + 1}`;
                    const value = colonIndex > -1 ? line.slice(colonIndex + 1).trim() : line;
                    return (
                      <div
                        key={`${line}-${index}`}
                        className="px-4 py-3 flex flex-col sm:flex-row sm:justify-between gap-1 text-sm"
                      >
                        <dt className="font-medium text-white/60">{label}</dt>
                        <dd className="text-[#F5F3EE] font-medium sm:text-right">{value}</dd>
                      </div>
                    );
                  })}
                </dl>
              </div>
            )}
          </div>
        </div>

        {/* Product Reviews */}
        <section className="mt-16 pt-12 border-t border-[#C6A15B]/20 grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-7">
            <h2 className="font-display text-3xl font-semibold text-white">Customer Reviews</h2>
            {productReviews.length === 0 ? (
              <p className="mt-3 text-sm text-white/60">
                No customer reviews have been submitted for {product.name} yet.
              </p>
            ) : (
              <div className="mt-6 space-y-4">
                {productReviews.map((review) => (
                  <div
                    key={review.id}
                    className="bg-[#121215] border border-white/10 p-5 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-sm font-semibold text-[#DFC48E]">
                        {review.authorName}
                      </span>
                      <div className="flex items-center gap-0.5 text-[#C6A15B]">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star
                            key={i}
                            className={`w-3.5 h-3.5 ${
                              i < review.rating ? 'fill-[#C6A15B]' : 'text-white/20'
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                    <p className="text-sm text-white/80 leading-relaxed">{review.comment}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="lg:col-span-5">
            <form
              onSubmit={handleReviewSubmit}
              className="bg-[#121215] border border-[#C6A15B]/25 p-6 space-y-4"
            >
              <h3 className="font-display text-2xl font-semibold text-[#DFC48E]">
                Share Your Experience
              </h3>
              <div>
                <label className="block text-xs font-medium text-white/70 mb-1.5">Your Name</label>
                <input
                  type="text"
                  required
                  maxLength={60}
                  value={authorName}
                  onChange={(e) => setAuthorName(e.target.value)}
                  placeholder="Enter your name"
                  className="w-full px-3.5 py-2.5 border border-white/15 text-sm bg-[#0A0A0B] text-white placeholder:text-white/35 focus:border-[#C6A15B] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-white/70 mb-1.5">Rating</label>
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((value) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setRating(value)}
                      className="p-1.5 border border-white/15 hover:border-[#C6A15B] cursor-pointer"
                      aria-label={`Rate ${value} stars`}
                    >
                      <Star
                        className={`w-4 h-4 ${
                          value <= rating ? 'fill-[#C6A15B] text-[#C6A15B]' : 'text-white/25'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-white/70 mb-1.5">Review</label>
                <textarea
                  required
                  rows={3}
                  maxLength={800}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="How does it perform in your daily setup?"
                  className="w-full px-3.5 py-2.5 border border-white/15 text-sm bg-[#0A0A0B] text-white placeholder:text-white/35 focus:border-[#C6A15B] focus:outline-none"
                />
              </div>
              {reviewError && <p className="text-xs text-red-400">{reviewError}</p>}
              {reviewMessage && <p className="text-xs text-[#DFC48E] font-medium">{reviewMessage}</p>}
              <button
                type="submit"
                disabled={reviewSubmitting}
                className="w-full py-2.5 bg-[#C6A15B] text-[#0A0A0B] text-sm font-semibold hover:bg-[#DFC48E] transition-colors disabled:opacity-50 cursor-pointer"
              >
                {reviewSubmitting ? 'Publishing...' : 'Submit Review'}
              </button>
            </form>
          </div>
        </section>

        {/* Related Products */}
        {relatedProducts.length > 0 && (
          <section className="mt-16 pt-12 border-t border-white/10">
            <h2 className="font-display text-3xl font-semibold text-white mb-8">
              Complementary Essentials
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
              {relatedProducts.slice(0, 3).map((rel) => (
                <ProductCard
                  key={rel.id}
                  product={rel}
                  currencySymbol={currencySymbol}
                  onSelectProduct={onSelectProduct}
                  onAddToCart={(p) => onAddToCart(p, 1)}
                />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
