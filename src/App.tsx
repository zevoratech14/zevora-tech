import {
  getRedirectResult,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  User,
} from 'firebase/auth';
import { useCallback, useEffect, useState } from 'react';
import { AdminDashboard } from './components/AdminDashboard';
import { CartDrawer } from './components/CartDrawer';
import { CatalogSection } from './components/CatalogSection';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { InfoPages } from './components/InfoPages';
import { ProductDetailView } from './components/ProductDetailView';
import { WhatsAppFloatingButton } from './components/WhatsAppFloatingButton';
import {
  DEFAULT_STORE_SETTINGS,
  STARTER_CATEGORIES,
  STARTER_PRODUCTS,
} from './lib/catalogSeed';
import { auth, googleProvider } from './lib/firebase';
import {
  fetchCategories,
  fetchProducts,
  fetchReviews,
  fetchStoreSettings,
  submitProductReview,
} from './lib/storeService';
import { CartItem, Category, PageView, Product, Review, StoreSettings } from './types/store';

const CART_STORAGE_KEY = 'zevoratech_cart_v1';

function checkIsAdminRoute(): boolean {
  if (typeof window === 'undefined') return false;
  const path = window.location.pathname.replace(/\/+$/, '');
  const hash = window.location.hash.toLowerCase();
  const params = new URLSearchParams(window.location.search);
  return (
    path === '/admin' ||
    path.startsWith('/admin/') ||
    hash === '#/admin' ||
    hash.startsWith('#/admin/') ||
    hash === '#admin' ||
    params.get('admin') === '1'
  );
}

export default function App() {
  const [isAdminRoute, setIsAdminRoute] = useState<boolean>(checkIsAdminRoute);
  const [currentPage, setCurrentPage] = useState<PageView>('home');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('all');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [cartOpen, setCartOpen] = useState(false);

  // Auth state
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);

  // Persistent Firestore catalog & settings state
  const [dbCategories, setDbCategories] = useState<Category[]>([]);
  const [dbProducts, setDbProducts] = useState<Product[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_STORE_SETTINGS);
  const [catalogLoaded, setCatalogLoaded] = useState(false);

  // Cart state persisted locally
  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      return saved ? (JSON.parse(saved) as CartItem[]) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // Ignore storage quota errors
    }
  }, [cart]);

  useEffect(() => {
    const syncRoute = () => setIsAdminRoute(checkIsAdminRoute());
    window.addEventListener('popstate', syncRoute);
    window.addEventListener('hashchange', syncRoute);
    return () => {
      window.removeEventListener('popstate', syncRoute);
      window.removeEventListener('hashchange', syncRoute);
    };
  }, []);

  useEffect(() => {
    getRedirectResult(auth).catch(() => {
      // Ignore stale redirect errors on load
    });
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  const loadPublicData = useCallback(async () => {
    try {
      const [catsRes, prodsRes, revsRes, cfgRes] = await Promise.allSettled([
        fetchCategories(),
        fetchProducts(),
        fetchReviews(),
        fetchStoreSettings(),
      ]);
      if (catsRes.status === 'fulfilled') setDbCategories(catsRes.value);
      if (prodsRes.status === 'fulfilled') setDbProducts(prodsRes.value);
      if (revsRes.status === 'fulfilled') setReviews(revsRes.value);
      if (cfgRes.status === 'fulfilled') setSettings(cfgRes.value);
    } finally {
      setCatalogLoaded(true);
    }
  }, []);

  const refreshAndBroadcast = useCallback(async () => {
    await loadPublicData();
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        const channel = new BroadcastChannel('zevoratech_catalog_sync');
        channel.postMessage('refresh');
        channel.close();
      }
    } catch {
      // Ignore BroadcastChannel errors
    }
  }, [loadPublicData]);

  useEffect(() => {
    loadPublicData();
  }, [loadPublicData]);

  useEffect(() => {
    if (isAdminRoute) return;

    const handleFocusOrVisible = () => {
      if (document.visibilityState === 'visible') {
        loadPublicData();
      }
    };
    window.addEventListener('focus', loadPublicData);
    document.addEventListener('visibilitychange', handleFocusOrVisible);

    let channel: BroadcastChannel | null = null;
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        channel = new BroadcastChannel('zevoratech_catalog_sync');
        channel.onmessage = () => {
          loadPublicData();
        };
      }
    } catch {
      // Ignore BroadcastChannel errors
    }

    return () => {
      window.removeEventListener('focus', loadPublicData);
      document.removeEventListener('visibilitychange', handleFocusOrVisible);
      channel?.close();
    };
  }, [isAdminRoute, loadPublicData]);

  const hasFirestoreCatalog = dbCategories.length > 0 || dbProducts.length > 0;
  const categories = dbCategories.length > 0 ? dbCategories : STARTER_CATEGORIES;
  const products = dbProducts.length > 0 ? dbProducts : STARTER_PRODUCTS;
  const isUsingStarterFallback = catalogLoaded && dbProducts.length === 0;

  const activeProduct = selectedProduct
    ? products.find((p) => p.id === selectedProduct.id) || selectedProduct
    : null;

  const handleNavigate = (page: PageView, options?: { categoryId?: string }) => {
    if (options?.categoryId !== undefined) {
      setSelectedCategoryId(options.categoryId);
    }
    setCurrentPage(page);
  };

  const handleSelectProduct = (product: Product) => {
    setSelectedProduct(product);
    setCurrentPage('product');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAddToCart = (product: Product, quantity = 1) => {
    if (product.stock <= 0) return;
    setCart((prev) => {
      const existing = prev.find((item) => item.product.id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.product.id === product.id
            ? { ...item, product, quantity: Math.min(product.stock, item.quantity + quantity) }
            : item
        );
      }
      return [...prev, { product, quantity: Math.min(product.stock, quantity) }];
    });
    setCartOpen(true);
  };

  const handleBuyNow = (product: Product, quantity = 1) => {
    handleAddToCart(product, quantity);
  };

  const handleUpdateQty = (productId: string, quantity: number) => {
    if (quantity <= 0) {
      setCart((prev) => prev.filter((i) => i.product.id !== productId));
      return;
    }
    setCart((prev) =>
      prev.map((item) =>
        item.product.id === productId
          ? { ...item, quantity: Math.min(item.product.stock, quantity) }
          : item
      )
    );
  };

  const handleRemoveItem = (productId: string) => {
    setCart((prev) => prev.filter((item) => item.product.id !== productId));
  };

  const handleClearCart = () => {
    setCart([]);
  };

  const handleSubmitReview = async (input: {
    productId: string;
    productName: string;
    authorName: string;
    rating: number;
    comment: string;
  }) => {
    const newRev = await submitProductReview(input);
    setReviews((prev) => [newRev, ...prev]);
  };

  const handleCustomerSignIn = async () => {
    setAuthBusy(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      const code =
        typeof error === 'object' && error !== null && 'code' in error
          ? String((error as { code?: unknown }).code)
          : '';
      if (
        code === 'auth/popup-blocked' ||
        code === 'auth/operation-not-supported-in-this-environment'
      ) {
        await signInWithRedirect(auth, googleProvider);
      } else if (code !== 'auth/popup-closed-by-user' && code !== 'auth/cancelled-popup-request') {
        throw error;
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleCustomerSignOut = async () => {
    await signOut(auth);
  };

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  if (isAdminRoute) {
    return (
      <ErrorBoundary>
        <AdminDashboard
          user={user}
          authReady={authReady}
          categories={categories}
          products={products}
          reviews={reviews}
          settings={settings}
          hasFirestoreCatalog={hasFirestoreCatalog}
          hasLiveProducts={dbProducts.length > 0}
          onRefreshPublicData={refreshAndBroadcast}
        />
      </ErrorBoundary>
    );
  }

  return (
    <ErrorBoundary>
      <div className="min-h-screen flex flex-col bg-[#0A0A0B] text-[#F5F3EE]">
        <Header
          currentPage={currentPage}
          cartCount={cartCount}
          user={user}
          authBusy={authBusy}
          onSignIn={handleCustomerSignIn}
          onSignOut={handleCustomerSignOut}
          onNavigate={handleNavigate}
          onOpenCart={() => setCartOpen(true)}
        />

        <main className="flex-1">
          {currentPage === 'home' && (
            <>
              <HeroSection
                onShopNow={() => {
                  const el = document.getElementById('shop-collection');
                  el?.scrollIntoView({ behavior: 'smooth' });
                }}
                onExploreCategories={() => {
                  const el = document.getElementById('categories-section');
                  el?.scrollIntoView({ behavior: 'smooth' });
                }}
              />
              <CatalogSection
                mode="home"
                categories={categories}
                products={products}
                reviews={reviews}
                settings={settings}
                selectedCategoryId={selectedCategoryId}
                isUsingStarterFallback={isUsingStarterFallback}
                onChangeCategory={setSelectedCategoryId}
                onSelectProduct={handleSelectProduct}
                onAddToCart={(p) => handleAddToCart(p, 1)}
                onOpenShop={(catId) => {
                  setSelectedCategoryId(catId || 'all');
                  setCurrentPage('shop');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                onSubmitReview={handleSubmitReview}
              />
            </>
          )}

          {currentPage === 'shop' && (
            <CatalogSection
              mode="shop"
              categories={categories}
              products={products}
              reviews={reviews}
              settings={settings}
              selectedCategoryId={selectedCategoryId}
              isUsingStarterFallback={isUsingStarterFallback}
              onChangeCategory={setSelectedCategoryId}
              onSelectProduct={handleSelectProduct}
              onAddToCart={(p) => handleAddToCart(p, 1)}
              onOpenShop={(catId) => setSelectedCategoryId(catId || 'all')}
              onSubmitReview={handleSubmitReview}
            />
          )}

          {currentPage === 'product' && activeProduct && (
            <ProductDetailView
              product={activeProduct}
              relatedProducts={products.filter(
                (p) => p.id !== activeProduct.id && p.categoryId === activeProduct.categoryId
              )}
              reviews={reviews}
              currencySymbol={settings.currencySymbol}
              isUsingStarterFallback={isUsingStarterFallback}
              onBackToShop={() => {
                setCurrentPage('shop');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onSelectProduct={handleSelectProduct}
              onAddToCart={handleAddToCart}
              onBuyNow={handleBuyNow}
              onSubmitReview={handleSubmitReview}
            />
          )}

          {(currentPage === 'about' ||
            currentPage === 'faq' ||
            currentPage === 'orders' ||
            currentPage === 'contact' ||
            currentPage === 'shipping' ||
            currentPage === 'returns' ||
            currentPage === 'privacy') && (
            <InfoPages
              page={currentPage}
              settings={settings}
              user={user}
              authBusy={authBusy}
              onSignIn={handleCustomerSignIn}
              onBackToShop={() => {
                setCurrentPage('shop');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onOpenContact={() => {
                setCurrentPage('contact');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />
          )}
        </main>

        <Footer categories={categories} settings={settings} onNavigate={handleNavigate} />

        <CartDrawer
          isOpen={cartOpen}
          items={cart}
          settings={settings}
          user={user}
          authBusy={authBusy}
          onSignIn={handleCustomerSignIn}
          onClose={() => setCartOpen(false)}
          onUpdateQty={handleUpdateQty}
          onRemoveItem={handleRemoveItem}
          onClearCart={handleClearCart}
          onTrackOrders={() => {
            setCartOpen(false);
            setCurrentPage('orders');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />

        <WhatsAppFloatingButton settings={settings} />
      </div>
    </ErrorBoundary>
  );
}
