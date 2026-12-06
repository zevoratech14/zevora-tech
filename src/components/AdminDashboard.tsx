import { signInWithPopup, signInWithRedirect, signOut, User } from 'firebase/auth';
import {
  Check,
  Edit3,
  ExternalLink,
  FolderPlus,
  Lock,
  LogOut,
  PackagePlus,
  Plus,
  RefreshCw,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { ChangeEvent, FormEvent, useCallback, useEffect, useState } from 'react';
import { DEFAULT_STORE_SETTINGS } from '../lib/catalogSeed';
import { ADMIN_EMAIL, auth, googleProvider, isUserAdmin } from '../lib/firebase';
import {
  compressImageToDataUrl,
  deleteCategory,
  deleteOrderAdmin,
  deleteProduct,
  deleteReviewAdmin,
  fetchContactMessagesAdmin,
  fetchOrdersAdmin,
  fetchProductGallery,
  fetchSubscribersAdmin,
  formatCurrency,
  importStarterCatalogToFirestore,
  normalizeSocialUrl,
  saveCategory,
  saveProduct,
  saveStoreSettings,
  updateContactMessageStatus,
  updateOrderStatus,
} from '../lib/storeService';
import {
  Category,
  ContactMessage,
  Order,
  OrderStatus,
  Product,
  Review,
  StoreSettings,
  Subscriber,
} from '../types/store';

interface AdminDashboardProps {
  user: User | null;
  authReady: boolean;
  categories: Category[];
  products: Product[];
  reviews: Review[];
  settings: StoreSettings;
  hasFirestoreCatalog: boolean;
  hasLiveProducts?: boolean;
  onRefreshPublicData: () => Promise<void>;
}

type AdminTab = 'products' | 'categories' | 'orders' | 'feedback' | 'settings';

const ORDER_STATUSES: OrderStatus[] = [
  'Pending',
  'Confirmed',
  'Shipped',
  'Delivered',
  'Cancelled',
];

export function AdminDashboard({
  user,
  authReady,
  categories,
  products,
  reviews,
  settings,
  hasFirestoreCatalog,
  hasLiveProducts = hasFirestoreCatalog,
  onRefreshPublicData,
}: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('products');
  const [authError, setAuthError] = useState('');
  const [statusBanner, setStatusBanner] = useState('');
  const [errorBanner, setErrorBanner] = useState('');
  const [busyAction, setBusyAction] = useState(false);

  // Admin-only collections state
  const [orders, setOrders] = useState<Order[]>([]);
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [subscribers, setSubscribers] = useState<Subscriber[]>([]);
  const [orderStatusFilter, setOrderStatusFilter] = useState<string>('All');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Product Form State
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [prodName, setProdName] = useState('');
  const [prodCategoryId, setProdCategoryId] = useState('');
  const [prodPrice, setProdPrice] = useState('');
  const [prodComparePrice, setProdComparePrice] = useState('');
  const [prodStock, setProdStock] = useState('10');
  const [prodDescription, setProdDescription] = useState('');
  const [prodImages, setProdImages] = useState<string[]>([]);
  const [prodImageUrlInput, setProdImageUrlInput] = useState('');
  const [prodSpecsText, setProdSpecsText] = useState('');
  const [prodFeatured, setProdFeatured] = useState(true);
  const [prodBestSeller, setProdBestSeller] = useState(false);
  const [prodNewArrival, setProdNewArrival] = useState(true);
  const [uploadingImage, setUploadingImage] = useState(false);

  // Category Form State
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null);
  const [catName, setCatName] = useState('');
  const [catDescription, setCatDescription] = useState('');
  const [catImageUrl, setCatImageUrl] = useState('');
  const [catOrder, setCatOrder] = useState('1');
  const [uploadingCatImage, setUploadingCatImage] = useState(false);

  // Store Settings Form State
  const [settingsForm, setSettingsForm] = useState<StoreSettings>(settings);
  const [settingsDirty, setSettingsDirty] = useState(false);

  const isAdmin = isUserAdmin(user);

  useEffect(() => {
    if (!settingsDirty) {
      setSettingsForm(settings);
    }
  }, [settings, settingsDirty]);

  useEffect(() => {
    if (categories.length > 0 && !categories.some((c) => c.id === prodCategoryId)) {
      setProdCategoryId(categories[0].id);
    }
  }, [categories, prodCategoryId]);

  const loadAdminRecords = useCallback(async () => {
    if (!isAdmin) return;
    try {
      const [ords, msgs, subs] = await Promise.all([
        fetchOrdersAdmin(),
        fetchContactMessagesAdmin(),
        fetchSubscribersAdmin(),
      ]);
      setOrders(ords);
      setMessages(msgs);
      setSubscribers(subs);
    } catch {
      setErrorBanner('Failed to load admin orders or inquiries. Please refresh.');
    }
  }, [isAdmin]);

  useEffect(() => {
    if (authReady && isAdmin) {
      loadAdminRecords();
    }
  }, [authReady, isAdmin, loadAdminRecords]);

  const notify = (msg: string) => {
    setErrorBanner('');
    setStatusBanner(msg);
    setTimeout(() => setStatusBanner(''), 3500);
  };

  const handleGoogleSignIn = async () => {
    setAuthError('');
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
      } else {
        setAuthError(error instanceof Error ? error.message : 'Unable to complete Google sign-in.');
      }
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
  };

  const formatActionError = (err: unknown, fallback: string): string => {
    if (!(err instanceof Error)) return fallback;
    try {
      const parsed = JSON.parse(err.message) as { error?: string };
      if (parsed?.error) return parsed.error;
    } catch {
      // Plain error message
    }
    return err.message || fallback;
  };

  const handleImportStarter = async () => {
    setBusyAction(true);
    setErrorBanner('');
    try {
      await importStarterCatalogToFirestore();
      await onRefreshPublicData();
      notify('Starter categories, 5 flagship products, and default settings saved to Firestore.');
    } catch (err) {
      setErrorBanner(formatActionError(err, 'Could not import starter catalog.'));
    } finally {
      setBusyAction(false);
    }
  };

  const resetProductForm = () => {
    setEditingProductId(null);
    setProdName('');
    setProdCategoryId(categories[0]?.id || '');
    setProdPrice('');
    setProdComparePrice('');
    setProdStock('10');
    setProdDescription('');
    setProdImages([]);
    setProdImageUrlInput('');
    setProdSpecsText('');
    setProdFeatured(true);
    setProdBestSeller(false);
    setProdNewArrival(true);
  };

  const startEditProduct = async (product: Product) => {
    setEditingProductId(product.id);
    setProdName(product.name);
    setProdCategoryId(product.categoryId);
    setProdPrice(String(product.price));
    setProdComparePrice(
      typeof product.compareAtPrice === 'number' ? String(product.compareAtPrice) : ''
    );
    setProdStock(String(product.stock));
    setProdDescription(product.description);
    const existingGallery =
      product.images && product.images.length > 0
        ? product.images
        : product.imageUrl
          ? [product.imageUrl]
          : [];
    setProdImages(existingGallery.slice(0, 6));
    setProdImageUrlInput('');
    setProdSpecsText((product.specs || []).join('\n'));
    setProdFeatured(product.isFeatured);
    setProdBestSeller(product.isBestSeller);
    setProdNewArrival(product.isNewArrival);
    window.scrollTo({ top: 0, behavior: 'smooth' });

    const hdGallery = await fetchProductGallery(product.id);
    if (hdGallery.length > 0) {
      setProdImages(hdGallery.slice(0, 6));
    }
  };

  const appendProductImages = (newUrls: string[]) => {
    setProdImages((prev) => {
      const combined = [...prev];
      for (const u of newUrls) {
        if (combined.length >= 6) break;
        if (u && !combined.includes(u)) {
          combined.push(u);
        }
      }
      return combined;
    });
  };

  const handleProductImageUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList);
    e.target.value = '';

    const remainingSlots = Math.max(0, 6 - prodImages.length);
    if (remainingSlots <= 0) {
      setErrorBanner('Maximum 6 photos allowed per product. Remove one to add another.');
      return;
    }

    const filesToProcess = files.slice(0, remainingSlots);
    setUploadingImage(true);
    setErrorBanner('');
    try {
      const compressedList: string[] = [];
      for (const file of filesToProcess) {
        const compressed = await compressImageToDataUrl(file, {
          maxDim: 1920,
          maxChars: 750000,
        });
        compressedList.push(compressed);
      }
      appendProductImages(compressedList);
      notify(
        `${compressedList.length} HD product photo${compressedList.length > 1 ? 's' : ''} added.`
      );
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Failed to process image upload.');
    } finally {
      setUploadingImage(false);
    }
  };

  const handleAddImageUrl = () => {
    const trimmed = prodImageUrlInput.trim();
    if (!trimmed) return;
    if (trimmed.length > 790000) {
      setErrorBanner('Image URL/data is too large. Please upload the image file instead.');
      return;
    }
    if (prodImages.length >= 6) {
      setErrorBanner('Maximum 6 photos allowed per product.');
      return;
    }
    setErrorBanner('');
    appendProductImages([trimmed]);
    setProdImageUrlInput('');
  };

  const handleSetCoverImage = (idx: number) => {
    if (idx <= 0 || idx >= prodImages.length) return;
    setProdImages((prev) => {
      const next = [...prev];
      const [picked] = next.splice(idx, 1);
      return [picked, ...next];
    });
  };

  const handleRemoveImage = (idx: number) => {
    setProdImages((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSaveProduct = async (e: FormEvent) => {
    e.preventDefault();
    setErrorBanner('');
    const category = categories.find((c) => c.id === prodCategoryId) || categories[0];
    if (!category) {
      setErrorBanner('Please create or select a category first.');
      return;
    }
    if (!prodName.trim()) {
      setErrorBanner('Please enter a product name.');
      return;
    }
    const numericPrice = Number(prodPrice);
    const numericStock = Number(prodStock);
    const numericComparePrice = prodComparePrice ? Number(prodComparePrice) : undefined;
    if (Number.isNaN(numericPrice) || numericPrice < 0 || numericPrice > 1000000) {
      setErrorBanner('Please enter a valid price between 0 and 1,000,000.');
      return;
    }
    if (
      numericComparePrice !== undefined &&
      (Number.isNaN(numericComparePrice) || numericComparePrice < 0 || numericComparePrice > 1000000)
    ) {
      setErrorBanner('Original price must be between 0 and 1,000,000.');
      return;
    }
    if (Number.isNaN(numericStock) || numericStock < 0 || numericStock > 100000) {
      setErrorBanner('Please enter a valid stock count between 0 and 100,000.');
      return;
    }
    if (!prodDescription.trim()) {
      setErrorBanner('Please enter a short product description.');
      return;
    }
    const pendingInput = prodImageUrlInput.trim();
    const cleanedImages = [
      ...prodImages,
      ...(pendingInput && prodImages.length < 6 ? [pendingInput] : []),
    ]
      .map((u) => u.trim())
      .filter((u) => u.length > 0)
      .slice(0, 6);

    if (cleanedImages.length === 0) {
      setErrorBanner('Please add at least 1 product photo.');
      return;
    }
    if (cleanedImages.some((u) => u.length > 790000)) {
      setErrorBanner('One of the images exceeds 790KB. Please re-upload it using Upload Photos.');
      return;
    }

    setBusyAction(true);
    try {
      await saveProduct({
        id: editingProductId || undefined,
        name: prodName,
        categoryId: category.id,
        categoryName: category.name,
        price: numericPrice,
        compareAtPrice: numericComparePrice,
        stock: numericStock,
        description: prodDescription,
        imageUrl: cleanedImages[0],
        images: cleanedImages,
        specs: prodSpecsText.split('\n'),
        isFeatured: prodFeatured,
        isBestSeller: prodBestSeller,
        isNewArrival: prodNewArrival,
      });
      await onRefreshPublicData();
      notify(editingProductId ? 'Product updated.' : 'New product published.');
      resetProductForm();
    } catch (err) {
      setErrorBanner(
        formatActionError(err, 'Failed to save product. Verify all fields and try again.')
      );
    } finally {
      setBusyAction(false);
    }
  };

  const handleQuickStockPriceAdjust = async (
    product: Product,
    newStock: number,
    newPrice: number
  ) => {
    setBusyAction(true);
    try {
      await saveProduct({
        id: product.id,
        name: product.name,
        categoryId: product.categoryId,
        categoryName: product.categoryName,
        price: Math.max(0, newPrice),
        compareAtPrice: product.compareAtPrice,
        stock: Math.max(0, Math.round(newStock)),
        description: product.description,
        imageUrl: product.imageUrl,
        photoCount: product.photoCount || product.images?.length || 1,
        specs: product.specs || [],
        isFeatured: product.isFeatured,
        isBestSeller: product.isBestSeller,
        isNewArrival: product.isNewArrival,
      });
      await onRefreshPublicData();
      notify(`Updated ${product.name}.`);
    } catch {
      setErrorBanner('Could not update stock/price.');
    } finally {
      setBusyAction(false);
    }
  };

  const handleDeleteProduct = async (productId: string) => {
    setBusyAction(true);
    try {
      await deleteProduct(productId);
      setConfirmDeleteId(null);
      await onRefreshPublicData();
      notify('Product deleted.');
    } catch {
      setErrorBanner('Could not delete product.');
    } finally {
      setBusyAction(false);
    }
  };

  const handleCategoryImageUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingCatImage(true);
    setErrorBanner('');
    try {
      const compressed = await compressImageToDataUrl(file, {
        maxDim: 1600,
        maxChars: 480000,
      });
      setCatImageUrl(compressed);
      notify('Category photo added.');
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Failed to process category photo.');
    } finally {
      setUploadingCatImage(false);
    }
  };

  const resetCategoryForm = () => {
    setEditingCategoryId(null);
    setCatName('');
    setCatDescription('');
    setCatImageUrl('');
    setCatOrder(String(categories.length + 1));
  };

  const handleSaveCategory = async (e: FormEvent) => {
    e.preventDefault();
    setErrorBanner('');
    if (!catName.trim()) {
      setErrorBanner('Please enter a category name.');
      return;
    }
    if (catImageUrl.trim().length > 495000) {
      setErrorBanner('Category photo is too large. Please upload the image file instead.');
      return;
    }
    setBusyAction(true);
    try {
      await saveCategory({
        id: editingCategoryId || undefined,
        name: catName,
        description: catDescription,
        imageUrl: catImageUrl,
        displayOrder: Number(catOrder) || 1,
      });
      await onRefreshPublicData();
      notify(editingCategoryId ? 'Category updated.' : 'Category created.');
      resetCategoryForm();
    } catch (err) {
      setErrorBanner(formatActionError(err, 'Could not save category.'));
    } finally {
      setBusyAction(false);
    }
  };

  const handleDeleteCategory = async (categoryId: string) => {
    const inUse = products.some((p) => p.categoryId === categoryId);
    if (inUse) {
      setErrorBanner(
        'Cannot delete a category that still contains products. Reassign or remove its products first.'
      );
      return;
    }
    setBusyAction(true);
    try {
      await deleteCategory(categoryId);
      setConfirmDeleteId(null);
      await onRefreshPublicData();
      notify('Category deleted.');
    } catch {
      setErrorBanner('Could not delete category.');
    } finally {
      setBusyAction(false);
    }
  };

  const handleOrderStatusChange = async (orderId: string, status: OrderStatus) => {
    try {
      await updateOrderStatus(orderId, status);
      setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, status } : o)));
      notify(`Order marked ${status}.`);
    } catch {
      setErrorBanner('Could not update order status.');
    }
  };

  const handleDeleteOrder = async (orderId: string) => {
    try {
      await deleteOrderAdmin(orderId);
      setConfirmDeleteId(null);
      setOrders((prev) => prev.filter((o) => o.id !== orderId));
      notify('Order deleted.');
    } catch {
      setErrorBanner('Could not delete order.');
    }
  };

  const updateSettingsField = <K extends keyof StoreSettings>(
    key: K,
    value: StoreSettings[K]
  ) => {
    setSettingsDirty(true);
    setSettingsForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    setBusyAction(true);
    setErrorBanner('');
    try {
      await saveStoreSettings(settingsForm);
      setSettingsDirty(false);
      await onRefreshPublicData();
      notify('Store settings & social accounts saved.');
    } catch (err) {
      setErrorBanner(formatActionError(err, 'Could not save store settings.'));
    } finally {
      setBusyAction(false);
    }
  };

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0A0A0B] text-[#F5F3EE]">
        <p className="text-sm text-white/65">Verifying admin session...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-[#0A0A0B] text-[#F5F3EE] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-[#121215] border border-[#C6A15B]/30 p-8 text-center space-y-5">
          <div className="w-12 h-12 mx-auto bg-[#C6A15B] text-[#0A0A0B] flex items-center justify-center">
            <Lock className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs tracking-[0.2em] uppercase text-[#DFC48E] font-medium">
              ZevoraTech Store Administration
            </p>
            <h1 className="font-display text-3xl font-semibold text-white mt-2">
              Owner Sign-In Required
            </h1>
            <p className="mt-2 text-sm text-white/70 leading-relaxed">
              Sign in with your verified store administrator Google account ({ADMIN_EMAIL}) to
              manage products, categories, pricing, stock, and customer orders.
            </p>
          </div>
          {authError && <p className="text-xs text-red-400">{authError}</p>}
          <button
            type="button"
            onClick={handleGoogleSignIn}
            className="w-full py-3.5 bg-[#C6A15B] text-[#0A0A0B] text-sm font-semibold hover:bg-[#DFC48E] transition-colors cursor-pointer"
          >
            Sign in with Google
          </button>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-[#0A0A0B] text-[#F5F3EE] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-[#121215] border border-[#C6A15B]/30 p-8 text-center space-y-4">
          <h1 className="font-display text-3xl font-semibold text-white">
            Administrator Access Restricted
          </h1>
          <p className="text-sm text-white/70 leading-relaxed">
            Signed in as <span className="font-medium text-[#DFC48E]">{user.email}</span>. Only the
            verified store owner account ({ADMIN_EMAIL}) can access the ZevoraTech Admin Dashboard.
          </p>
          <button
            type="button"
            onClick={handleSignOut}
            className="px-6 py-2.5 border border-[#C6A15B] text-xs font-semibold text-[#DFC48E] hover:bg-[#C6A15B] hover:text-[#0A0A0B] transition-colors cursor-pointer"
          >
            Sign Out &amp; Switch Account
          </button>
        </div>
      </div>
    );
  }

  const filteredOrders =
    orderStatusFilter === 'All'
      ? orders
      : orders.filter((o) => o.status === orderStatusFilter);

  return (
    <div className="bg-[#0A0A0B] text-[#F5F3EE] min-h-screen py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Admin Top Header */}
        <div className="bg-[#121215] border border-[#C6A15B]/25 text-white p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <p className="text-xs tracking-[0.2em] uppercase text-[#DFC48E]">
              ZevoraTech Control Center
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold mt-1">
              Store Management Dashboard
            </h1>
            <p className="text-xs text-white/60 mt-1">Signed in as {user.email}</p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <a
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2.5 border border-white/20 text-xs font-medium text-white hover:border-[#C6A15B] hover:text-[#DFC48E] transition-colors whitespace-nowrap"
            >
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              <span>View Storefront</span>
            </a>
            <button
              type="button"
              onClick={() => {
                onRefreshPublicData();
                loadAdminRecords();
                notify('Synced latest data from Firestore.');
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 border border-[#C6A15B]/40 text-xs font-medium text-[#DFC48E] hover:border-[#C6A15B] cursor-pointer whitespace-nowrap"
            >
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Sync Database</span>
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-white/10 text-xs font-medium text-white hover:bg-white/20 cursor-pointer whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>

        {/* Starter Catalog Import Notice when Firestore catalog is empty */}
        {!hasFirestoreCatalog && (
          <div className="bg-[#121215] border border-[#C6A15B] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl font-semibold text-[#DFC48E]">
                Initialize Persistent Firestore Catalog
              </h2>
              <p className="text-sm text-white/75 mt-1">
                Your Firestore database is currently empty. Import the 4 ZevoraTech categories, 5
                flagship products, and default store settings in one click so you can customize,
                edit prices, or add products permanently.
              </p>
            </div>
            <button
              type="button"
              disabled={busyAction}
              onClick={handleImportStarter}
              className="px-6 py-3 bg-[#C6A15B] text-[#0A0A0B] text-xs font-semibold tracking-wide hover:bg-[#DFC48E] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              {busyAction ? 'Importing...' : 'Publish Starter Catalog to Database'}
            </button>
          </div>
        )}

        {/* Status / Error Feedback */}
        {statusBanner && (
          <div className="bg-[#141418] border border-[#C6A15B] px-5 py-3 text-sm font-medium text-[#DFC48E] flex items-center gap-2">
            <Check className="w-4 h-4 shrink-0" />
            <span>{statusBanner}</span>
          </div>
        )}
        {errorBanner && (
          <div className="bg-red-950/60 border border-red-500/50 px-5 py-3 text-sm font-medium text-red-200">
            {errorBanner}
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-1 p-1 bg-[#141418] border border-[#C6A15B]/20">
          {(
            [
              { id: 'products', label: `Products (${products.length})` },
              { id: 'categories', label: `Categories (${categories.length})` },
              { id: 'orders', label: `Orders (${orders.length})` },
              { id: 'feedback', label: `Messages & Reviews (${messages.length + reviews.length})` },
              { id: 'settings', label: 'Store Settings' },
            ] as { id: AdminTab; label: string }[]
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-[#C6A15B] text-[#0A0A0B]'
                  : 'text-white/70 hover:text-[#DFC48E]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* TAB 1: PRODUCTS */}
        {activeTab === 'products' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Add / Edit Product Form */}
            <form
              onSubmit={handleSaveProduct}
              className="lg:col-span-5 bg-[#121215] border border-white/10 p-6 space-y-4"
            >
              <div className="flex items-center justify-between pb-3 border-b border-white/10">
                <h2 className="font-display text-2xl font-semibold text-[#DFC48E] flex items-center gap-2">
                  <PackagePlus className="w-5 h-5 text-[#DFC48E]" aria-hidden="true" />
                  <span>{editingProductId ? 'Edit Product' : 'Add New Product'}</span>
                </h2>
                {editingProductId && (
                  <button
                    type="button"
                    onClick={resetProductForm}
                    className="text-xs font-medium text-[#DFC48E] hover:underline cursor-pointer"
                  >
                    Cancel Edit
                  </button>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-white/70 mb-1">
                  Product Name *
                </label>
                <input
                  type="text"
                  required
                  maxLength={120}
                  value={prodName}
                  onChange={(e) => setProdName(e.target.value)}
                  placeholder="e.g., ZevoraPods Studio ANC"
                  className="w-full px-3.5 py-2 bg-[#0A0A0B] border border-white/15 text-sm text-white placeholder:text-white/35 focus:border-[#C6A15B] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-white/70 mb-1">
                  Category *
                </label>
                <select
                  value={prodCategoryId}
                  onChange={(e) => setProdCategoryId(e.target.value)}
                  className="w-full px-3.5 py-2 bg-[#0A0A0B] border border-white/15 text-sm text-white focus:border-[#C6A15B] focus:outline-none"
                >
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-white/70 mb-1">
                    Price ({settings.currencySymbol}) *
                  </label>
                  <input
                    type="number"
                    required
                    min="0"
                    step="0.01"
                    value={prodPrice}
                    onChange={(e) => setProdPrice(e.target.value)}
                    className="w-full px-3 py-2 bg-[#0A0A0B] border border-white/15 text-sm text-white tabular-nums focus:border-[#C6A15B] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-white/70 mb-1">
                    Original Price
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={prodComparePrice}
                    onChange={(e) => setProdComparePrice(e.target.value)}
                    placeholder="Optional"
                    className="w-full px-3 py-2 bg-[#0A0A0B] border border-white/15 text-sm text-white placeholder:text-white/35 tabular-nums focus:border-[#C6A15B] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-white/70 mb-1">
                    Stock Qty *
                  </label>
                  <input
                    type="number"
                    required
                    min="0"
                    step="1"
                    value={prodStock}
                    onChange={(e) => setProdStock(e.target.value)}
                    className="w-full px-3 py-2 bg-[#0A0A0B] border border-white/15 text-sm text-white tabular-nums focus:border-[#C6A15B] focus:outline-none"
                  />
                </div>
              </div>

              {/* Multi-Image Upload & URL */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="block text-xs font-medium text-white/70">
                    Product Photos (Up to 6) *
                  </label>
                  <span className="text-[11px] text-[#DFC48E] tabular-nums">
                    {prodImages.length} / 6 added
                  </span>
                </div>
                <div>
                  <label className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#C6A15B] text-[#0A0A0B] text-xs font-semibold hover:bg-[#DFC48E] cursor-pointer">
                    <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{uploadingImage ? 'Processing HD Photos...' : 'Upload HD Photos'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={handleProductImageUpload}
                      className="sr-only"
                    />
                  </label>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={prodImageUrlInput}
                    onChange={(e) => setProdImageUrlInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddImageUrl();
                      }
                    }}
                    placeholder="Paste image URL & click Add..."
                    className="flex-1 px-3 py-2 bg-[#0A0A0B] border border-white/15 text-xs text-white placeholder:text-white/35 focus:border-[#C6A15B] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleAddImageUrl}
                    className="inline-flex items-center gap-1 px-3 py-2 border border-[#C6A15B]/50 text-xs font-medium text-[#DFC48E] hover:bg-[#C6A15B] hover:text-[#0A0A0B] transition-colors cursor-pointer shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Add</span>
                  </button>
                </div>

                {prodImages.length > 0 && (
                  <div className="grid grid-cols-3 gap-2 pt-1">
                    {prodImages.map((imgUrl, idx) => (
                      <div
                        key={`${idx}-${imgUrl.slice(0, 32)}`}
                        className={`relative bg-[#18181C] border overflow-hidden group ${
                          idx === 0 ? 'border-[#C6A15B]' : 'border-white/15'
                        }`}
                      >
                        <img
                          src={imgUrl}
                          alt={`Product photo ${idx + 1}`}
                          referrerPolicy="no-referrer"
                          className="w-full h-20 object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => handleRemoveImage(idx)}
                          aria-label={`Remove photo ${idx + 1}`}
                          className="absolute top-1 right-1 w-5 h-5 bg-[#0A0A0B]/85 border border-white/25 text-white hover:text-red-400 flex items-center justify-center cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                        {idx === 0 ? (
                          <span className="block w-full text-center py-0.5 bg-[#C6A15B] text-[#0A0A0B] text-[10px] font-semibold uppercase tracking-wide">
                            Cover
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleSetCoverImage(idx)}
                            className="block w-full text-center py-0.5 bg-[#0A0A0B]/90 text-[10px] font-medium text-[#DFC48E] hover:bg-[#C6A15B] hover:text-[#0A0A0B] transition-colors cursor-pointer"
                          >
                            Set Cover
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-white/70 mb-1">
                  Description *
                </label>
                <textarea
                  required
                  rows={3}
                  maxLength={3000}
                  value={prodDescription}
                  onChange={(e) => setProdDescription(e.target.value)}
                  placeholder="Describe acoustic quality, charging speed, materials..."
                  className="w-full px-3.5 py-2 bg-[#0A0A0B] border border-white/15 text-sm text-white placeholder:text-white/35 focus:border-[#C6A15B] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-white/70 mb-1">
                  Specifications (one &quot;Label: Value&quot; per line)
                </label>
                <textarea
                  rows={3}
                  value={prodSpecsText}
                  onChange={(e) => setProdSpecsText(e.target.value)}
                  placeholder={'Driver: 11mm Dynamic\nBattery: 32 Hours Total\nPort: USB-C Fast Charge'}
                  className="w-full px-3.5 py-2 bg-[#0A0A0B] border border-white/15 text-xs font-mono text-white placeholder:text-white/35 focus:border-[#C6A15B] focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap gap-4 pt-1 text-xs font-medium text-white/85">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={prodFeatured}
                    onChange={(e) => setProdFeatured(e.target.checked)}
                    className="accent-[#C6A15B]"
                  />
                  <span>Featured</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={prodBestSeller}
                    onChange={(e) => setProdBestSeller(e.target.checked)}
                    className="accent-[#C6A15B]"
                  />
                  <span>Best Seller</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={prodNewArrival}
                    onChange={(e) => setProdNewArrival(e.target.checked)}
                    className="accent-[#C6A15B]"
                  />
                  <span>New Arrival</span>
                </label>
              </div>

              {statusBanner && (
                <div className="bg-[#141418] border border-[#C6A15B] px-4 py-2.5 text-xs font-medium text-[#DFC48E] flex items-center gap-2">
                  <Check className="w-4 h-4 shrink-0" />
                  <span>{statusBanner}</span>
                </div>
              )}
              {errorBanner && (
                <div className="bg-red-950/60 border border-red-500/50 px-4 py-2.5 text-xs font-medium text-red-200">
                  {errorBanner}
                </div>
              )}

              <button
                type="submit"
                disabled={busyAction || uploadingImage}
                className="w-full py-3 bg-[#C6A15B] text-[#0A0A0B] text-sm font-semibold hover:bg-[#DFC48E] transition-colors cursor-pointer disabled:opacity-50"
              >
                {busyAction
                  ? 'Saving...'
                  : editingProductId
                    ? 'Update Product'
                    : 'Publish Product'}
              </button>
            </form>

            {/* Product Inventory List */}
            <div className="lg:col-span-7 space-y-4">
              <div className="bg-[#121215] border border-[#C6A15B]/25 px-4 py-3 flex items-center justify-between gap-3 text-xs">
                {hasLiveProducts ? (
                  <span className="text-[#DFC48E] font-medium">
                    Live Customer Store Products ({products.length}) — visible on storefront
                  </span>
                ) : (
                  <span className="text-white/75">
                    Demo Preview Products ({products.length}) — add a product on the left to publish
                    your live catalog
                  </span>
                )}
              </div>
              {products.map((product) => (
                <div
                  key={product.id}
                  className="bg-[#121215] border border-white/10 p-4 sm:p-5 flex flex-col sm:flex-row gap-4 sm:items-center justify-between"
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <img
                      src={product.imageUrl}
                      alt={product.name}
                      referrerPolicy="no-referrer"
                      className="w-20 h-16 object-cover bg-[#18181C] shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-xs text-[#DFC48E] font-medium truncate">
                        {product.categoryName}
                      </p>
                      <h3 className="text-sm font-semibold text-white truncate">{product.name}</h3>
                      <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-white/65 tabular-nums">
                        <span>{formatCurrency(product.price, settings.currencySymbol)}</span>
                        <span aria-hidden="true">·</span>
                        <span>Stock: {product.stock}</span>
                        {(product.photoCount || product.images?.length || 1) > 1 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-[#DFC48E]">
                              {product.photoCount || product.images?.length} Photos
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  {hasFirestoreCatalog && (
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          handleQuickStockPriceAdjust(product, product.stock + 5, product.price)
                        }
                        className="px-2.5 py-1.5 border border-white/15 text-xs font-medium text-white hover:border-[#C6A15B] hover:text-[#DFC48E] cursor-pointer"
                        title="Add 5 units to stock"
                      >
                        +5 Stock
                      </button>
                      <button
                        type="button"
                        onClick={() => startEditProduct(product)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 border border-[#C6A15B]/50 text-xs font-medium text-[#DFC48E] hover:bg-[#C6A15B] hover:text-[#0A0A0B] transition-colors cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Edit</span>
                      </button>

                      {confirmDeleteId === product.id ? (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleDeleteProduct(product.id)}
                            className="px-2.5 py-1.5 bg-red-700 text-white text-xs font-medium cursor-pointer"
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-2 py-1.5 text-xs text-white/60 cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(product.id)}
                          className="p-1.5 text-white/50 hover:text-red-400 cursor-pointer"
                          aria-label={`Delete ${product.name}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 2: CATEGORIES */}
        {activeTab === 'categories' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <form
              onSubmit={handleSaveCategory}
              className="lg:col-span-5 bg-[#121215] border border-white/10 p-6 space-y-4"
            >
              <div className="flex items-center justify-between pb-3 border-b border-white/10">
                <h2 className="font-display text-2xl font-semibold text-[#DFC48E] flex items-center gap-2">
                  <FolderPlus className="w-5 h-5 text-[#DFC48E]" aria-hidden="true" />
                  <span>{editingCategoryId ? 'Edit Category' : 'Add Category'}</span>
                </h2>
                {editingCategoryId && (
                  <button
                    type="button"
                    onClick={resetCategoryForm}
                    className="text-xs font-medium text-[#DFC48E] hover:underline cursor-pointer"
                  >
                    Cancel Edit
                  </button>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-white/70 mb-1">
                  Category Name *
                </label>
                <input
                  type="text"
                  required
                  maxLength={80}
                  value={catName}
                  onChange={(e) => setCatName(e.target.value)}
                  placeholder="e.g., Power Banks"
                  className="w-full px-3.5 py-2 bg-[#0A0A0B] border border-white/15 text-sm text-white placeholder:text-white/35 focus:border-[#C6A15B] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-white/70 mb-1">
                  Display Order
                </label>
                <input
                  type="number"
                  min="1"
                  max="1000"
                  value={catOrder}
                  onChange={(e) => setCatOrder(e.target.value)}
                  className="w-full px-3.5 py-2 bg-[#0A0A0B] border border-white/15 text-sm text-white tabular-nums focus:border-[#C6A15B] focus:outline-none"
                />
              </div>

              {/* Category Cover Photo */}
              <div className="space-y-2.5">
                <label className="block text-xs font-medium text-white/70">
                  Category Cover Photo (Optional)
                </label>
                <label className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#C6A15B] text-[#0A0A0B] text-xs font-semibold hover:bg-[#DFC48E] cursor-pointer">
                  <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>
                    {uploadingCatImage ? 'Processing Photo...' : 'Upload Category Photo'}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleCategoryImageUpload}
                    className="sr-only"
                  />
                </label>

                <input
                  type="text"
                  value={catImageUrl.startsWith('data:') ? '' : catImageUrl}
                  onChange={(e) => setCatImageUrl(e.target.value)}
                  placeholder="Or paste category image URL..."
                  className="w-full px-3 py-2 bg-[#0A0A0B] border border-white/15 text-xs text-white placeholder:text-white/35 focus:border-[#C6A15B] focus:outline-none"
                />

                {catImageUrl && (
                  <div className="relative bg-[#18181C] border border-[#C6A15B]/50 overflow-hidden">
                    <img
                      src={catImageUrl}
                      alt="Category preview"
                      referrerPolicy="no-referrer"
                      className="w-full h-32 object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => setCatImageUrl('')}
                      aria-label="Remove category photo"
                      className="absolute top-2 right-2 w-6 h-6 bg-[#0A0A0B]/85 border border-white/25 text-white hover:text-red-400 flex items-center justify-center cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-white/70 mb-1">Description</label>
                <textarea
                  rows={3}
                  maxLength={400}
                  value={catDescription}
                  onChange={(e) => setCatDescription(e.target.value)}
                  className="w-full px-3.5 py-2 bg-[#0A0A0B] border border-white/15 text-sm text-white focus:border-[#C6A15B] focus:outline-none"
                />
              </div>

              {statusBanner && (
                <div className="bg-[#141418] border border-[#C6A15B] px-4 py-2.5 text-xs font-medium text-[#DFC48E] flex items-center gap-2">
                  <Check className="w-4 h-4 shrink-0" />
                  <span>{statusBanner}</span>
                </div>
              )}
              {errorBanner && (
                <div className="bg-red-950/60 border border-red-500/50 px-4 py-2.5 text-xs font-medium text-red-200">
                  {errorBanner}
                </div>
              )}

              <button
                type="submit"
                disabled={busyAction || uploadingCatImage}
                className="w-full py-3 bg-[#C6A15B] text-[#0A0A0B] text-sm font-semibold hover:bg-[#DFC48E] transition-colors cursor-pointer disabled:opacity-50"
              >
                {busyAction
                  ? 'Saving...'
                  : editingCategoryId
                    ? 'Update Category'
                    : 'Create Category'}
              </button>
            </form>

            <div className="lg:col-span-7 space-y-4">
              {categories.map((cat) => (
                <div
                  key={cat.id}
                  className="bg-[#121215] border border-white/10 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-4 min-w-0">
                    {cat.imageUrl ? (
                      <img
                        src={cat.imageUrl}
                        alt={cat.name}
                        referrerPolicy="no-referrer"
                        className="w-20 h-16 object-cover bg-[#18181C] border border-[#C6A15B]/30 shrink-0"
                      />
                    ) : (
                      <div className="w-20 h-16 bg-[#18181C] border border-white/10 flex items-center justify-center text-[10px] uppercase tracking-wider text-white/35 shrink-0">
                        No Photo
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="text-xs font-mono text-[#DFC48E] tabular-nums">
                        Order #{cat.displayOrder}
                      </p>
                      <h3 className="text-base font-semibold text-white mt-0.5 truncate">
                        {cat.name}
                      </h3>
                      {cat.description && (
                        <p className="text-xs text-white/60 mt-1 line-clamp-2">{cat.description}</p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingCategoryId(cat.id);
                        setCatName(cat.name);
                        setCatDescription(cat.description || '');
                        setCatImageUrl(cat.imageUrl || '');
                        setCatOrder(String(cat.displayOrder ?? 1));
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1.5 border border-[#C6A15B]/50 text-xs font-medium text-[#DFC48E] hover:bg-[#C6A15B] hover:text-[#0A0A0B] transition-colors cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Edit</span>
                    </button>
                    {hasFirestoreCatalog && (
                      <>
                        {confirmDeleteId === cat.id ? (
                          <button
                            type="button"
                            onClick={() => handleDeleteCategory(cat.id)}
                            className="px-2.5 py-1.5 bg-red-700 text-white text-xs font-medium cursor-pointer"
                          >
                            Confirm
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(cat.id)}
                            className="p-1.5 text-white/50 hover:text-red-400 cursor-pointer"
                            aria-label={`Delete ${cat.name}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 3: ORDERS */}
        {activeTab === 'orders' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap gap-2">
                {['All', ...ORDER_STATUSES].map((status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setOrderStatusFilter(status)}
                    className={`px-3.5 py-2 text-xs font-semibold border cursor-pointer ${
                      orderStatusFilter === status
                        ? 'bg-[#C6A15B] text-[#0A0A0B] border-[#C6A15B]'
                        : 'bg-[#121215] text-white/75 border-white/15 hover:border-[#C6A15B]/60'
                    }`}
                  >
                    {status}
                  </button>
                ))}
              </div>
            </div>

            {filteredOrders.length === 0 ? (
              <div className="bg-[#121215] border border-white/10 p-10 text-center">
                <p className="font-display text-2xl font-semibold text-white">
                  No Customer Orders Yet
                </p>
                <p className="text-sm text-white/60 mt-2">
                  Customer orders submitted via WhatsApp Checkout appear here automatically.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredOrders.map((order) => {
                  const customerDigits = order.phone.replace(/\D/g, '');
                  const replyHref = customerDigits
                    ? `https://wa.me/${customerDigits}?text=${encodeURIComponent(
                        `Hello ${order.customerName}, regarding your ZevoraTech order ${order.orderNumber} (Status: ${order.status}):`
                      )}`
                    : '';

                  return (
                    <div
                      key={order.id}
                      className="bg-[#121215] border border-white/10 p-6 space-y-4"
                    >
                      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-white/10">
                        <div>
                          <div className="flex items-center gap-3">
                            <span className="font-mono text-sm font-semibold text-[#DFC48E]">
                              {order.orderNumber}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="text-sm font-medium text-white">
                              {order.customerName}
                            </span>
                          </div>
                          <p className="text-xs text-white/60 mt-1">
                            Phone: {order.phone} · City: {order.city}
                            {order.userEmail ? ` · Account: ${order.userEmail}` : ''}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-3">
                          <span className="font-mono text-base font-semibold text-[#DFC48E] tabular-nums">
                            {formatCurrency(order.total, settings.currencySymbol)}
                          </span>

                          <select
                            value={order.status}
                            onChange={(e) =>
                              handleOrderStatusChange(order.id, e.target.value as OrderStatus)
                            }
                            aria-label={`Update status for ${order.orderNumber}`}
                            className="px-3 py-2 bg-[#0A0A0B] border border-white/20 text-xs font-semibold text-white focus:border-[#C6A15B] focus:outline-none cursor-pointer"
                          >
                            {ORDER_STATUSES.map((st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            ))}
                          </select>

                          {replyHref && (
                            <a
                              href={replyHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 px-3 py-2 bg-[#C6A15B] text-[#0A0A0B] text-xs font-semibold hover:bg-[#DFC48E] transition-colors"
                            >
                              <span>WhatsApp</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          )}

                          {confirmDeleteId === order.id ? (
                            <button
                              type="button"
                              onClick={() => handleDeleteOrder(order.id)}
                              className="px-2.5 py-1.5 bg-red-700 text-white text-xs font-medium cursor-pointer"
                            >
                              Confirm Delete
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(order.id)}
                              className="p-2 text-white/50 hover:text-red-400 cursor-pointer"
                              aria-label={`Delete order ${order.orderNumber}`}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                        <div>
                          <p className="font-semibold text-white/55 uppercase tracking-wider mb-1.5">
                            Delivery Address
                          </p>
                          <p className="text-sm text-white/85">{order.address}</p>
                          {order.notes && (
                            <p className="mt-1 text-[#DFC48E]">Notes: {order.notes}</p>
                          )}
                        </div>
                        <div>
                          <p className="font-semibold text-white/55 uppercase tracking-wider mb-1.5">
                            Ordered Items
                          </p>
                          <ul className="space-y-1 text-sm text-white/85">
                            {order.itemsSummary.map((line, i) => (
                              <li key={i}>{line}</li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 4: MESSAGES, REVIEWS & SUBSCRIBERS */}
        {activeTab === 'feedback' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Contact Inquiries */}
            <div className="space-y-4">
              <h2 className="font-display text-2xl font-semibold text-[#DFC48E]">
                Contact Inquiries ({messages.length})
              </h2>
              {messages.length === 0 ? (
                <p className="bg-[#121215] border border-white/10 p-6 text-sm text-white/60">
                  No contact messages yet.
                </p>
              ) : (
                messages.map((msg) => (
                  <div
                    key={msg.id}
                    className="bg-[#121215] border border-white/10 p-5 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-white">{msg.subject}</span>
                      <button
                        type="button"
                        onClick={async () => {
                          const next = msg.status === 'New' ? 'Replied' : 'New';
                          await updateContactMessageStatus(msg.id, next);
                          setMessages((prev) =>
                            prev.map((m) => (m.id === msg.id ? { ...m, status: next } : m))
                          );
                        }}
                        className="px-2.5 py-1 border border-[#C6A15B]/50 text-[#DFC48E] text-xs font-medium cursor-pointer"
                      >
                        {msg.status}
                      </button>
                    </div>
                    <p className="text-xs text-[#DFC48E]">
                      {msg.name} · {msg.email}
                    </p>
                    <p className="text-sm text-white/75">{msg.message}</p>
                  </div>
                ))
              )}

              <div className="pt-4 space-y-3">
                <h2 className="font-display text-2xl font-semibold text-[#DFC48E]">
                  Newsletter Subscribers ({subscribers.length})
                </h2>
                <div className="bg-[#121215] border border-white/10 p-5">
                  {subscribers.length === 0 ? (
                    <p className="text-sm text-white/60">No newsletter subscribers yet.</p>
                  ) : (
                    <ul className="divide-y divide-white/10 text-sm">
                      {subscribers.map((s) => (
                        <li key={s.id} className="py-2 text-white/85">
                          {s.email}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </div>

            {/* Customer Reviews Moderation */}
            <div className="space-y-4">
              <h2 className="font-display text-2xl font-semibold text-[#DFC48E]">
                Product Reviews ({reviews.length})
              </h2>
              {reviews.length === 0 ? (
                <p className="bg-[#121215] border border-white/10 p-6 text-sm text-white/60">
                  No customer reviews submitted yet.
                </p>
              ) : (
                reviews.map((rev) => (
                  <div
                    key={rev.id}
                    className="bg-[#121215] border border-white/10 p-5 flex items-start justify-between gap-4"
                  >
                    <div>
                      <p className="text-xs text-[#DFC48E] font-medium">
                        {rev.productName} · {rev.rating}/5 Stars
                      </p>
                      <p className="text-sm font-semibold text-white mt-1">{rev.authorName}</p>
                      <p className="text-sm text-white/75 mt-1">{rev.comment}</p>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await deleteReviewAdmin(rev.id);
                        await onRefreshPublicData();
                        notify('Review removed.');
                      }}
                      className="p-1.5 text-white/50 hover:text-red-400 cursor-pointer shrink-0"
                      aria-label="Delete review"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* TAB 5: STORE SETTINGS */}
        {activeTab === 'settings' && (
          <form
            onSubmit={handleSaveSettings}
            className="max-w-2xl bg-[#121215] border border-white/10 p-7 space-y-5"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-2xl font-semibold text-[#DFC48E]">
                  Storefront &amp; WhatsApp Configuration
                </h2>
                <p className="text-xs text-white/60 mt-1">
                  Configure your Pakistan WhatsApp order number, Rs. shipping rates, and social
                  links.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSettingsDirty(true);
                  setSettingsForm((prev) => ({
                    ...prev,
                    currencySymbol: DEFAULT_STORE_SETTINGS.currencySymbol,
                    freeShippingThreshold: DEFAULT_STORE_SETTINGS.freeShippingThreshold,
                    flatShippingFee: DEFAULT_STORE_SETTINGS.flatShippingFee,
                    businessAddress: DEFAULT_STORE_SETTINGS.businessAddress,
                  }));
                }}
                className="px-3.5 py-2 border border-[#C6A15B] text-xs font-semibold text-[#DFC48E] hover:bg-[#C6A15B] hover:text-[#0A0A0B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Apply Pakistan Rs. Defaults
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-white/70 mb-1">
                  WhatsApp Business Number (with 92 country code)
                </label>
                <input
                  type="text"
                  maxLength={30}
                  value={settingsForm.whatsappNumber}
                  onChange={(e) => updateSettingsField('whatsappNumber', e.target.value)}
                  placeholder="e.g., 923001234567"
                  className="w-full px-3.5 py-2.5 bg-[#0A0A0B] border border-white/15 text-sm text-white placeholder:text-white/35 tabular-nums focus:border-[#C6A15B] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-white/70 mb-1">
                  Support Email
                </label>
                <input
                  type="email"
                  maxLength={160}
                  value={settingsForm.supportEmail}
                  onChange={(e) => updateSettingsField('supportEmail', e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#0A0A0B] border border-white/15 text-sm text-white focus:border-[#C6A15B] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-white/70 mb-1">
                Store Dispatch City / Business Address
              </label>
              <input
                type="text"
                maxLength={300}
                value={settingsForm.businessAddress}
                onChange={(e) => updateSettingsField('businessAddress', e.target.value)}
                className="w-full px-3.5 py-2.5 bg-[#0A0A0B] border border-white/15 text-sm text-white focus:border-[#C6A15B] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-white/70 mb-1">
                  Currency Symbol
                </label>
                <input
                  type="text"
                  required
                  maxLength={10}
                  value={settingsForm.currencySymbol}
                  onChange={(e) => updateSettingsField('currencySymbol', e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#0A0A0B] border border-white/15 text-sm text-white focus:border-[#C6A15B] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-white/70 mb-1">
                  Free Shipping Threshold
                </label>
                <input
                  type="number"
                  min="0"
                  max="100000"
                  value={settingsForm.freeShippingThreshold}
                  onChange={(e) =>
                    updateSettingsField('freeShippingThreshold', Number(e.target.value) || 0)
                  }
                  className="w-full px-3.5 py-2.5 bg-[#0A0A0B] border border-white/15 text-sm text-white tabular-nums focus:border-[#C6A15B] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-white/70 mb-1">
                  Flat Shipping Fee
                </label>
                <input
                  type="number"
                  min="0"
                  max="10000"
                  value={settingsForm.flatShippingFee}
                  onChange={(e) =>
                    updateSettingsField('flatShippingFee', Number(e.target.value) || 0)
                  }
                  className="w-full px-3.5 py-2.5 bg-[#0A0A0B] border border-white/15 text-sm text-white tabular-nums focus:border-[#C6A15B] focus:outline-none"
                />
              </div>
            </div>

            <div className="pt-3 border-t border-white/10 space-y-3">
              <div>
                <h3 className="text-sm font-semibold text-[#DFC48E]">
                  Connect Footer Social Accounts (Instagram &amp; Facebook)
                </h3>
                <p className="text-xs text-white/60 mt-0.5">
                  Paste your full page link or just your username (e.g. @zevoratech). These update
                  the Instagram and Facebook links in your website footer automatically.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-white/70 mb-1">
                    Instagram Handle or Link
                  </label>
                  <input
                    type="text"
                    maxLength={300}
                    value={settingsForm.instagramUrl}
                    onChange={(e) => updateSettingsField('instagramUrl', e.target.value)}
                    placeholder="@zevoratech or https://instagram.com/..."
                    className="w-full px-3.5 py-2.5 bg-[#0A0A0B] border border-white/15 text-sm text-white placeholder:text-white/35 focus:border-[#C6A15B] focus:outline-none"
                  />
                  {settingsForm.instagramUrl.trim() && (
                    <p className="mt-1 text-[11px] text-[#DFC48E]/80 truncate">
                      Link: {normalizeSocialUrl(settingsForm.instagramUrl, 'instagram')}
                    </p>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-medium text-white/70 mb-1">
                    Facebook Page or Link
                  </label>
                  <input
                    type="text"
                    maxLength={300}
                    value={settingsForm.facebookUrl}
                    onChange={(e) => updateSettingsField('facebookUrl', e.target.value)}
                    placeholder="@zevoratech or https://facebook.com/..."
                    className="w-full px-3.5 py-2.5 bg-[#0A0A0B] border border-white/15 text-sm text-white placeholder:text-white/35 focus:border-[#C6A15B] focus:outline-none"
                  />
                  {settingsForm.facebookUrl.trim() && (
                    <p className="mt-1 text-[11px] text-[#DFC48E]/80 truncate">
                      Link: {normalizeSocialUrl(settingsForm.facebookUrl, 'facebook')}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {statusBanner && (
              <div className="bg-[#141418] border border-[#C6A15B] px-4 py-2.5 text-xs font-medium text-[#DFC48E] flex items-center gap-2">
                <Check className="w-4 h-4 shrink-0" />
                <span>{statusBanner}</span>
              </div>
            )}
            {errorBanner && (
              <div className="bg-red-950/60 border border-red-500/50 px-4 py-2.5 text-xs font-medium text-red-200">
                {errorBanner}
              </div>
            )}

            <button
              type="submit"
              disabled={busyAction}
              className="px-7 py-3 bg-[#C6A15B] text-[#0A0A0B] text-sm font-semibold hover:bg-[#DFC48E] transition-colors cursor-pointer disabled:opacity-50"
            >
              {busyAction ? 'Saving Settings...' : 'Save Settings & Social Links'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
