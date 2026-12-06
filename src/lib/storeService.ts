import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  DEFAULT_STORE_SETTINGS,
  STARTER_CATEGORIES,
  STARTER_PRODUCTS,
} from './catalogSeed';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import {
  CartItem,
  Category,
  ContactMessage,
  Order,
  OrderStatus,
  Product,
  Review,
  StoreSettings,
  Subscriber,
} from '../types/store';

export function slugify(value: string): string {
  const cleaned = value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return (cleaned || 'item').slice(0, 80);
}

export function generateDocId(prefix: string): string {
  const random = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now().toString(36)}-${random}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

export function formatCurrency(amount: number, symbol = 'Rs. '): string {
  const formatted = Number.isInteger(amount)
    ? amount.toLocaleString('en-PK')
    : amount.toLocaleString('en-PK', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return `${symbol}${formatted}`;
}

export function normalizeSocialUrl(
  raw: string,
  platform: 'instagram' | 'facebook'
): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed.slice(0, 300);
  if (trimmed.includes('.')) return `https://${trimmed}`.slice(0, 300);
  const handle = trimmed.replace(/^@+/, '').replace(/^\/+/, '');
  const base = platform === 'instagram' ? 'https://instagram.com/' : 'https://facebook.com/';
  return `${base}${handle}`.slice(0, 300);
}

function encodeCanvasImage(
  canvas: HTMLCanvasElement,
  quality: number
): string {
  const webp = canvas.toDataURL('image/webp', quality);
  if (webp.startsWith('data:image/webp')) {
    return webp;
  }
  return canvas.toDataURL('image/jpeg', quality);
}

export async function compressImageToDataUrl(
  file: File,
  options?: { maxDim?: number; maxChars?: number }
): Promise<string> {
  const targetMaxDim = options?.maxDim ?? 1920;
  const maxChars = options?.maxChars ?? 750000;

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read selected image file.'));
    reader.onload = () => {
      const originalDataUrl = String(reader.result);
      const isStandardFormat =
        file.type === 'image/jpeg' || file.type === 'image/png' || file.type === 'image/webp';

      // Preserve exact original HD bytes without re-encoding when already within size limit
      if (isStandardFormat && originalDataUrl.length <= maxChars) {
        resolve(originalDataUrl);
        return;
      }

      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image format.'));
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas rendering context unavailable.'));
          return;
        }

        const dimensionSteps = [targetMaxDim, 1440, 1200, 960].filter(
          (v, idx, arr) => v <= Math.max(img.width, img.height, targetMaxDim) || idx === arr.length - 1
        );
        const qualitySteps = [0.92, 0.86, 0.8, 0.72];
        let dataUrl = '';

        outer: for (const maxDim of dimensionSteps) {
          let { width, height } = img;
          if (width > maxDim || height > maxDim) {
            if (width >= height) {
              height = Math.round((height * maxDim) / width);
              width = maxDim;
            } else {
              width = Math.round((width * maxDim) / height);
              height = maxDim;
            }
          }
          canvas.width = width;
          canvas.height = height;
          ctx.fillStyle = '#141418';
          ctx.fillRect(0, 0, width, height);
          ctx.drawImage(img, 0, 0, width, height);

          for (const q of qualitySteps) {
            dataUrl = encodeCanvasImage(canvas, q);
            if (dataUrl.length <= maxChars) {
              break outer;
            }
          }
        }

        if (!dataUrl || dataUrl.length > 790000) {
          reject(
            new Error(
              'Image is too large even after HD optimization. Please choose a smaller photo or paste an image URL.'
            )
          );
          return;
        }
        resolve(dataUrl);
      };
      img.src = originalDataUrl;
    };
    reader.readAsDataURL(file);
  });
}

async function ensureCoverFitsDoc(sourceUrl: string): Promise<string> {
  const trimmed = sourceUrl.trim();
  if (trimmed.length <= 490000) {
    return trimmed;
  }
  return new Promise((resolve) => {
    const img = new Image();
    img.onerror = () => resolve(trimmed.slice(0, 490000));
    img.onload = () => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(trimmed.slice(0, 490000));
        return;
      }
      for (const maxDim of [1440, 1200, 960]) {
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width >= height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        canvas.width = width;
        canvas.height = height;
        ctx.fillStyle = '#141418';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        for (const q of [0.9, 0.84, 0.76]) {
          const out = encodeCanvasImage(canvas, q);
          if (out.length <= 480000) {
            resolve(out);
            return;
          }
        }
      }
      resolve(encodeCanvasImage(canvas, 0.7).slice(0, 490000));
    };
    img.src = trimmed;
  });
}

function toMillis(ts: unknown): number {
  if (!ts) return Date.now();
  if (
    typeof ts === 'object' &&
    ts !== null &&
    'toMillis' in ts &&
    typeof (ts as { toMillis: () => number }).toMillis === 'function'
  ) {
    return (ts as { toMillis: () => number }).toMillis();
  }
  if (ts instanceof Date) return ts.getTime();
  return 0;
}

// Public Catalog Reads
export async function fetchCategories(): Promise<Category[]> {
  const path = 'categories';
  try {
    const q = query(collection(db, path), limit(50));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<Category, 'id'>) }))
      .sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchProducts(): Promise<Product[]> {
  const path = 'products';
  try {
    const q = query(collection(db, path), limit(100));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<Product, 'id'>) }))
      .sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchProductGallery(productId: string): Promise<string[]> {
  const path = `products/${productId}/gallery`;
  try {
    const q = query(collection(db, 'products', productId, 'gallery'), limit(10));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as { url?: string; sortOrder?: number })
      .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
      .map((d) => d.url || '')
      .filter((u) => u.length > 0);
  } catch {
    return [];
  }
}

export async function fetchReviews(): Promise<Review[]> {
  const path = 'reviews';
  try {
    const q = query(collection(db, path), limit(60));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<Review, 'id'>) }))
      .sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchStoreSettings(): Promise<StoreSettings> {
  const path = 'settings/store';
  try {
    const snap = await getDoc(doc(db, 'settings', 'store'));
    if (!snap.exists()) {
      return DEFAULT_STORE_SETTINGS;
    }
    return { ...DEFAULT_STORE_SETTINGS, ...(snap.data() as Partial<StoreSettings>) };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

// Public Customer Actions
export async function submitOrder(input: {
  customerName: string;
  phone: string;
  city: string;
  address: string;
  notes?: string;
  items: CartItem[];
  subtotal: number;
  shippingFee: number;
  total: number;
  currencySymbol: string;
}): Promise<{ orderId: string; orderNumber: string }> {
  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new Error('Please sign in with your Google account before placing an order.');
  }

  const orderId = generateDocId('ord');
  const orderNumber = `ZVT-${Date.now().toString().slice(-6)}`;
  const path = `orders/${orderId}`;

  const itemsSummary = input.items.slice(0, 30).map(
    (item) =>
      `${item.product.name.slice(0, 100)} x${item.quantity} (${formatCurrency(
        item.product.price * item.quantity,
        input.currencySymbol
      )})`
  );

  const userEmail = (currentUser.email || 'customer@zevoratech.pk').trim().slice(0, 160);

  const payload: Record<string, unknown> = {
    userId: currentUser.uid,
    userEmail: userEmail.length >= 5 ? userEmail : 'customer@zevoratech.pk',
    orderNumber,
    customerName: input.customerName.trim().slice(0, 100),
    phone: input.phone.trim().slice(0, 30),
    city: input.city.trim().slice(0, 80),
    address: input.address.trim().slice(0, 400),
    itemsSummary,
    subtotal: Number(input.subtotal.toFixed(2)),
    shippingFee: Number(input.shippingFee.toFixed(2)),
    total: Number(input.total.toFixed(2)),
    status: 'Pending' as OrderStatus,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (input.notes && input.notes.trim().length > 0) {
    payload.notes = input.notes.trim().slice(0, 400);
  }

  try {
    await setDoc(doc(db, 'orders', orderId), payload);
    return { orderId, orderNumber };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchCustomerOrders(userId: string): Promise<Order[]> {
  const path = 'orders';
  try {
    const q = query(collection(db, path), where('userId', '==', userId), limit(30));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<Order, 'id'>) }))
      .sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export function buildWhatsAppOrderUrl(params: {
  whatsappNumber: string;
  orderNumber: string;
  customerName: string;
  phone: string;
  city: string;
  address: string;
  notes?: string;
  items: CartItem[];
  subtotal: number;
  shippingFee: number;
  total: number;
  currencySymbol: string;
}): { url: string; message: string } {
  const lines = [
    `*New ZevoraTech Order — ${params.orderNumber}*`,
    '',
    '*Items:*',
    ...params.items.map(
      (item, idx) =>
        `${idx + 1}. ${item.product.name} × ${item.quantity} — ${formatCurrency(
          item.product.price * item.quantity,
          params.currencySymbol
        )}`
    ),
    '',
    `Subtotal: ${formatCurrency(params.subtotal, params.currencySymbol)}`,
    `Delivery: ${
      params.shippingFee === 0
        ? 'Free Delivery'
        : formatCurrency(params.shippingFee, params.currencySymbol)
    }`,
    `*Total Payable: ${formatCurrency(params.total, params.currencySymbol)}*`,
    `Payment Method: Advance Payment Only (Account details to be shared on WhatsApp)`,
    '',
    '*Delivery Details (Pakistan):*',
    `Name: ${params.customerName}`,
    `Phone: ${params.phone}`,
    `City: ${params.city}`,
    `Address: ${params.address}`,
  ];

  if (params.notes && params.notes.trim()) {
    lines.push(`Notes: ${params.notes.trim()}`);
  }

  const message = lines.join('\n');
  const digits = params.whatsappNumber.replace(/\D/g, '');
  const encoded = encodeURIComponent(message);
  const url = digits ? `https://wa.me/${digits}?text=${encoded}` : `https://wa.me/?text=${encoded}`;
  return { url, message };
}

export async function submitProductReview(input: {
  productId: string;
  productName: string;
  authorName: string;
  rating: number;
  comment: string;
}): Promise<Review> {
  const reviewId = generateDocId('rev');
  const path = `reviews/${reviewId}`;
  const cleanRating = Math.min(5, Math.max(1, Math.round(input.rating)));
  const payload = {
    productId: input.productId,
    productName: input.productName.trim().slice(0, 120),
    authorName: input.authorName.trim().slice(0, 60),
    rating: cleanRating,
    comment: input.comment.trim().slice(0, 800),
    createdAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'reviews', reviewId), payload);
    return {
      id: reviewId,
      productId: payload.productId,
      productName: payload.productName,
      authorName: payload.authorName,
      rating: payload.rating,
      comment: payload.comment,
      createdAt: new Date(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function subscribeNewsletter(email: string): Promise<void> {
  const subscriberId = generateDocId('sub');
  const path = `subscribers/${subscriberId}`;
  try {
    await setDoc(doc(db, 'subscribers', subscriberId), {
      email: email.trim().toLowerCase().slice(0, 160),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function submitContactMessage(input: {
  name: string;
  email: string;
  subject: string;
  message: string;
}): Promise<void> {
  const messageId = generateDocId('msg');
  const path = `contactMessages/${messageId}`;
  try {
    await setDoc(doc(db, 'contactMessages', messageId), {
      name: input.name.trim().slice(0, 100),
      email: input.email.trim().toLowerCase().slice(0, 160),
      subject: input.subject.trim().slice(0, 140),
      message: input.message.trim().slice(0, 2000),
      status: 'New',
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

// Admin Operations
export async function importStarterCatalogToFirestore(): Promise<void> {
  const path = 'products/starter-batch';
  try {
    // Commit categories & store settings first so Firestore rules `exists(category)` passes for products
    const setupBatch = writeBatch(db);
    for (const cat of STARTER_CATEGORIES) {
      setupBatch.set(doc(db, 'categories', cat.id), {
        name: cat.name,
        slug: cat.slug,
        description: cat.description,
        displayOrder: cat.displayOrder,
        createdAt: serverTimestamp(),
      });
    }
    setupBatch.set(doc(db, 'settings', 'store'), {
      ...DEFAULT_STORE_SETTINGS,
      updatedAt: serverTimestamp(),
    });
    await setupBatch.commit();

    const productsBatch = writeBatch(db);
    for (const prod of STARTER_PRODUCTS) {
      productsBatch.set(doc(db, 'products', prod.id), {
        name: prod.name,
        slug: prod.slug,
        categoryId: prod.categoryId,
        categoryName: prod.categoryName,
        price: prod.price,
        ...(typeof prod.compareAtPrice === 'number' ? { compareAtPrice: prod.compareAtPrice } : {}),
        stock: Math.round(prod.stock),
        description: prod.description,
        imageUrl: prod.imageUrl,
        specs: prod.specs.slice(0, 12),
        isFeatured: prod.isFeatured,
        isBestSeller: prod.isBestSeller,
        isNewArrival: prod.isNewArrival,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await productsBatch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

async function ensureCategoryExistsInFirestore(
  categoryId: string,
  fallbackName: string
): Promise<void> {
  const catRef = doc(db, 'categories', categoryId);
  const existingSnap = await getDoc(catRef);
  if (existingSnap.exists()) return;

  const starterMatch = STARTER_CATEGORIES.find((c) => c.id === categoryId);
  if (starterMatch) {
    // Seed all missing starter categories so the category filter stays complete
    const batch = writeBatch(db);
    for (const cat of STARTER_CATEGORIES) {
      const snap = await getDoc(doc(db, 'categories', cat.id));
      if (!snap.exists()) {
        batch.set(doc(db, 'categories', cat.id), {
          name: cat.name,
          slug: cat.slug,
          description: cat.description,
          displayOrder: cat.displayOrder,
          createdAt: serverTimestamp(),
        });
      }
    }
    const settingsSnap = await getDoc(doc(db, 'settings', 'store'));
    if (!settingsSnap.exists()) {
      batch.set(doc(db, 'settings', 'store'), {
        ...DEFAULT_STORE_SETTINGS,
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
    return;
  }

  const cleanName = fallbackName.trim().slice(0, 80) || 'General';
  await setDoc(catRef, {
    name: cleanName,
    slug: slugify(cleanName),
    description: '',
    displayOrder: 1,
    createdAt: serverTimestamp(),
  });
}

export async function saveCategory(category: {
  id?: string;
  name: string;
  description: string;
  imageUrl?: string;
  displayOrder: number;
}): Promise<string> {
  const id = category.id || generateDocId('cat');
  const path = `categories/${id}`;
  const cleanName = category.name.trim().slice(0, 80);
  const cleanSlug = slugify(cleanName);
  const cleanDesc = category.description.trim().slice(0, 400);
  const orderNum = Math.max(0, Math.min(1000, Math.round(category.displayOrder)));
  const rawImage = (category.imageUrl || '').trim();
  const cleanImage = rawImage ? await ensureCoverFitsDoc(rawImage) : '';

  try {
    const ref = doc(db, 'categories', id);
    const existingSnap = category.id ? await getDoc(ref) : null;
    if (existingSnap?.exists()) {
      const existingData = existingSnap.data();
      const updatePayload: Record<string, unknown> = {
        name: cleanName,
        slug: cleanSlug,
        description: cleanDesc,
        displayOrder: orderNum,
      };
      if (cleanImage) {
        updatePayload.imageUrl = cleanImage;
      } else if ('imageUrl' in existingData) {
        updatePayload.imageUrl = deleteField();
      }
      await updateDoc(ref, updatePayload);

      if (existingData.name !== cleanName) {
        const prodSnap = await getDocs(
          query(collection(db, 'products'), where('categoryId', '==', id), limit(100))
        );
        if (!prodSnap.empty) {
          await Promise.all(
            prodSnap.docs.map((prodDoc) =>
              updateDoc(prodDoc.ref, {
                categoryName: cleanName,
                updatedAt: serverTimestamp(),
              })
            )
          );
        }
      }
    } else {
      const createPayload: Record<string, unknown> = {
        name: cleanName,
        slug: cleanSlug,
        description: cleanDesc,
        displayOrder: orderNum,
        createdAt: serverTimestamp(),
      };
      if (cleanImage) {
        createPayload.imageUrl = cleanImage;
      }
      await setDoc(ref, createPayload);
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, category.id ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteCategory(categoryId: string): Promise<void> {
  const path = `categories/${categoryId}`;
  try {
    await deleteDoc(doc(db, 'categories', categoryId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveProduct(product: {
  id?: string;
  name: string;
  categoryId: string;
  categoryName: string;
  price: number;
  compareAtPrice?: number;
  stock: number;
  description: string;
  imageUrl: string;
  images?: string[];
  photoCount?: number;
  specs: string[];
  isFeatured: boolean;
  isBestSeller: boolean;
  isNewArrival: boolean;
}): Promise<string> {
  const id = product.id || generateDocId('prod');
  const path = `products/${id}`;
  const cleanName = product.name.trim().slice(0, 120);
  const cleanSpecs = product.specs
    .map((s) => s.trim().slice(0, 160))
    .filter((s) => s.length > 0)
    .slice(0, 12);
  const cleanImages = product.images
    ? product.images
        .map((u) => u.trim().slice(0, 800000))
        .filter((u) => u.length > 0)
        .slice(0, 6)
    : undefined;

  const rawCover = (cleanImages && cleanImages[0]) || product.imageUrl.trim();
  const coverImage = await ensureCoverFitsDoc(rawCover);
  const photoCount = cleanImages
    ? Math.max(1, Math.min(6, cleanImages.length))
    : Math.max(1, Math.min(6, product.photoCount || 1));

  const basePayload: Record<string, unknown> = {
    name: cleanName,
    slug: slugify(cleanName).slice(0, 120),
    categoryId: product.categoryId,
    categoryName: product.categoryName.trim().slice(0, 80),
    price: Math.max(0, Number(product.price)),
    stock: Math.max(0, Math.round(Number(product.stock))),
    description: product.description.trim().slice(0, 3000),
    imageUrl: coverImage,
    photoCount,
    specs: cleanSpecs,
    isFeatured: Boolean(product.isFeatured),
    isBestSeller: Boolean(product.isBestSeller),
    isNewArrival: Boolean(product.isNewArrival),
    updatedAt: serverTimestamp(),
  };

  try {
    await ensureCategoryExistsInFirestore(product.categoryId, product.categoryName);

    const ref = doc(db, 'products', id);
    const existingSnap = product.id ? await getDoc(ref) : null;

    if (existingSnap?.exists()) {
      const existingData = existingSnap.data();
      if (typeof product.compareAtPrice === 'number' && product.compareAtPrice > 0) {
        basePayload.compareAtPrice = Number(product.compareAtPrice);
      } else if ('compareAtPrice' in existingData) {
        basePayload.compareAtPrice = deleteField();
      }
      // Clear legacy embedded images array when gallery subcollection manages HD photos
      if (cleanImages && 'images' in existingData) {
        basePayload.images = deleteField();
      }
      await updateDoc(ref, basePayload);
    } else {
      if (typeof product.compareAtPrice === 'number' && product.compareAtPrice > 0) {
        basePayload.compareAtPrice = Number(product.compareAtPrice);
      }
      await setDoc(ref, {
        ...basePayload,
        createdAt: serverTimestamp(),
      });
    }

    if (cleanImages && cleanImages.length > 0) {
      const galleryCol = collection(db, 'products', id, 'gallery');
      const existingGallerySnap = await getDocs(query(galleryCol, limit(10)));
      const newDocIds = new Set(cleanImages.map((_, idx) => `img-${idx}`));

      await Promise.all([
        ...existingGallerySnap.docs
          .filter((d) => !newDocIds.has(d.id))
          .map((d) => deleteDoc(d.ref)),
        ...cleanImages.map((url, idx) =>
          setDoc(doc(db, 'products', id, 'gallery', `img-${idx}`), {
            url,
            sortOrder: idx,
            createdAt: serverTimestamp(),
          })
        ),
      ]);
    }

    return id;
  } catch (error) {
    handleFirestoreError(error, product.id ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteProduct(productId: string): Promise<void> {
  const path = `products/${productId}`;
  try {
    const gallerySnap = await getDocs(
      query(collection(db, 'products', productId, 'gallery'), limit(10))
    );
    await Promise.all(gallerySnap.docs.map((d) => deleteDoc(d.ref)));
    await deleteDoc(doc(db, 'products', productId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchOrdersAdmin(): Promise<Order[]> {
  const path = 'orders';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Order, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateOrderStatus(orderId: string, status: OrderStatus): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    await updateDoc(doc(db, 'orders', orderId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteOrderAdmin(orderId: string): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    await deleteDoc(doc(db, 'orders', orderId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchContactMessagesAdmin(): Promise<ContactMessage[]> {
  const path = 'contactMessages';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(60));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ContactMessage, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateContactMessageStatus(
  messageId: string,
  status: 'New' | 'Replied'
): Promise<void> {
  const path = `contactMessages/${messageId}`;
  try {
    await updateDoc(doc(db, 'contactMessages', messageId), { status });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteReviewAdmin(reviewId: string): Promise<void> {
  const path = `reviews/${reviewId}`;
  try {
    await deleteDoc(doc(db, 'reviews', reviewId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchSubscribersAdmin(): Promise<Subscriber[]> {
  const path = 'subscribers';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Subscriber, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveStoreSettings(settings: StoreSettings): Promise<void> {
  const path = 'settings/store';
  const freeThreshold = Number(settings.freeShippingThreshold);
  const flatFee = Number(settings.flatShippingFee);
  try {
    await setDoc(doc(db, 'settings', 'store'), {
      whatsappNumber: (settings.whatsappNumber || '').trim().slice(0, 30),
      supportEmail: (settings.supportEmail || '').trim().slice(0, 160),
      businessAddress: (settings.businessAddress || '').trim().slice(0, 300),
      instagramUrl: normalizeSocialUrl(settings.instagramUrl || '', 'instagram'),
      facebookUrl: normalizeSocialUrl(settings.facebookUrl || '', 'facebook'),
      currencySymbol: (settings.currencySymbol || '').trim().slice(0, 10) || 'Rs.',
      freeShippingThreshold: Math.max(
        0,
        Math.min(100000, Number.isFinite(freeThreshold) ? freeThreshold : 0)
      ),
      flatShippingFee: Math.max(0, Math.min(10000, Number.isFinite(flatFee) ? flatFee : 0)),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
