import { Headphones } from 'lucide-react';
import { useState } from 'react';
import { formatCurrency } from '../lib/storeService';
import { Product } from '../types/store';

interface ProductCardProps {
  product: Product;
  currencySymbol: string;
  onSelectProduct: (product: Product) => void;
  onAddToCart: (product: Product) => void;
}

export function ProductCard({
  product,
  currencySymbol,
  onSelectProduct,
  onAddToCart,
}: ProductCardProps) {
  const [imgError, setImgError] = useState(false);
  const inStock = product.stock > 0;
  const gallery = product.images && product.images.length > 0 ? product.images : [product.imageUrl];
  const coverUrl = gallery[0] || product.imageUrl;
  const totalPhotos = Math.max(gallery.length, product.photoCount || 1);

  return (
    <article className="group bg-[#121215] border border-white/10 flex flex-col transition-transform duration-200 hover:-translate-y-0.5 hover:border-[#C6A15B]/70">
      <button
        type="button"
        onClick={() => onSelectProduct(product)}
        className="relative aspect-[4/3] w-full bg-[#18181C] overflow-hidden cursor-pointer block text-left"
        aria-label={`View ${product.name}`}
      >
        {!imgError && coverUrl ? (
          <img
            src={coverUrl}
            alt={product.name}
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="w-full h-full object-cover object-center transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#18181C] to-[#0E0E11] p-6 text-center">
            <Headphones className="w-8 h-8 text-[#DFC48E] mb-2" aria-hidden="true" />
            <span className="text-xs font-medium text-white/75">{product.name}</span>
          </div>
        )}
        {totalPhotos > 1 && (
          <span className="absolute bottom-2.5 right-2.5 px-2 py-0.5 bg-[#0A0A0B]/85 border border-[#C6A15B]/45 text-[10px] font-medium text-[#DFC48E] tabular-nums">
            {totalPhotos} Photos
          </span>
        )}
      </button>

      <div className="p-5 flex-1 flex flex-col justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-white/55">
            <span className="truncate">{product.categoryName}</span>
            <span aria-hidden="true">·</span>
            <span className={inStock ? 'text-[#DFC48E] font-medium' : 'text-red-400 font-medium'}>
              {inStock ? 'In Stock' : 'Out of Stock'}
            </span>
          </div>

          <button
            type="button"
            onClick={() => onSelectProduct(product)}
            className="mt-1.5 text-left block w-full cursor-pointer"
          >
            <h3 className="text-base font-semibold text-[#F5F3EE] leading-snug group-hover:text-[#DFC48E] transition-colors tracking-wide">
              {product.name}
            </h3>
          </button>
        </div>

        <div className="flex items-center justify-between gap-3 pt-3 border-t border-white/10">
          <div className="flex items-baseline gap-2 tabular-nums">
            <span className="text-base font-semibold text-[#DFC48E]">
              {formatCurrency(product.price, currencySymbol)}
            </span>
            {typeof product.compareAtPrice === 'number' &&
              product.compareAtPrice > product.price && (
                <span className="text-xs text-white/40 line-through">
                  {formatCurrency(product.compareAtPrice, currencySymbol)}
                </span>
              )}
          </div>

          <button
            type="button"
            disabled={!inStock}
            onClick={() => onAddToCart(product)}
            className={`px-4 py-2 text-xs font-semibold transition-colors duration-150 whitespace-nowrap shrink-0 ${
              inStock
                ? 'bg-[#C6A15B] text-[#0A0A0B] hover:bg-[#DFC48E] cursor-pointer'
                : 'bg-white/10 text-white/35 cursor-not-allowed'
            }`}
          >
            {inStock ? 'Add to Cart' : 'Sold Out'}
          </button>
        </div>
      </div>
    </article>
  );
}
