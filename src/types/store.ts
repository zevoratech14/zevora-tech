export type PageView =
  | 'home'
  | 'shop'
  | 'product'
  | 'about'
  | 'faq'
  | 'orders'
  | 'contact'
  | 'shipping'
  | 'returns'
  | 'privacy';

export type OrderStatus = 'Pending' | 'Confirmed' | 'Shipped' | 'Delivered' | 'Cancelled';

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  imageUrl?: string;
  displayOrder: number;
  createdAt?: unknown;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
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
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface Order {
  id: string;
  userId?: string;
  userEmail?: string;
  orderNumber: string;
  customerName: string;
  phone: string;
  city: string;
  address: string;
  notes?: string;
  itemsSummary: string[];
  subtotal: number;
  shippingFee: number;
  total: number;
  status: OrderStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Review {
  id: string;
  productId: string;
  productName: string;
  authorName: string;
  rating: number;
  comment: string;
  createdAt?: unknown;
}

export interface Subscriber {
  id: string;
  email: string;
  createdAt?: unknown;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: 'New' | 'Replied';
  createdAt?: unknown;
}

export interface StoreSettings {
  whatsappNumber: string;
  supportEmail: string;
  businessAddress: string;
  instagramUrl: string;
  facebookUrl: string;
  currencySymbol: string;
  freeShippingThreshold: number;
  flatShippingFee: number;
  updatedAt?: unknown;
}
