import type { Timestamp } from 'firebase/firestore';

export type UserRole = 'buyer' | 'seller' | 'admin';
export type ItemCondition = 'new' | 'used';
export type ListingStatus = 'pending' | 'published' | 'hidden' | 'paused' | 'rejected';
export type OrderStatus = 'new' | 'processing' | 'accepted' | 'ready' | 'completed' | 'cancelled';
export type DeliveryMethod = 'cod' | 'pickup' | 'whatsapp';
export type TargetType = 'product' | 'service' | 'store';
export type ReportTargetType = 'product' | 'service' | 'store' | 'review';
export type PriceType = 'fixed' | 'negotiable';
export type NotificationType = 'new_order' | 'order_status' | 'new_review' | 'admin_alert';

export interface Profile {
  id: string;
  uid: string;
  email: string;
  fullName: string;
  phone: string;
  city: string;
  photoURL: string;
  role: UserRole;
  isBanned: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface Category {
  id: string;
  nameAr: string;
  nameEn: string;
  slug: string;
  icon: string;
  sortOrder: number;
  isActive: boolean;
  createdAt?: Timestamp;
}

export interface Store {
  id: string;
  ownerId: string;
  name: string;
  description: string;
  coverUrl: string;
  logoUrl: string;
  ownerName: string;
  contactPhone: string;
  whatsappNumber: string;
  area: string;
  isVerified: boolean;
  isActive: boolean;
  ratingAvg: number;
  ratingCount: number;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface Product {
  id: string;
  ownerId: string;
  storeId: string;
  storeName: string;
  title: string;
  description: string;
  priceMad: number;
  compareAtPriceMad: number;
  images: string[];
  categoryId: string;
  condition: ItemCondition;
  quantity: number;
  area: string;
  contactPhone: string;
  whatsappNumber: string;
  status: ListingStatus;
  isFeatured: boolean;
  viewsCount: number;
  ratingAvg: number;
  ratingCount: number;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface Service {
  id: string;
  ownerId: string;
  storeId: string;
  title: string;
  description: string;
  priceType: PriceType;
  priceMad: number;
  images: string[];
  categoryId: string;
  providerName: string;
  contactPhone: string;
  whatsappNumber: string;
  area: string;
  workingHours: string;
  status: ListingStatus;
  isFeatured: boolean;
  viewsCount: number;
  ratingAvg: number;
  ratingCount: number;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface Order {
  id: string;
  buyerId: string;
  sellerId: string;
  storeId: string;
  productId: string;
  productTitle: string;
  productImage: string;
  unitPriceMad: number;
  quantity: number;
  totalMad: number;
  customerName: string;
  customerPhone: string;
  customerArea: string;
  deliveryMethod: DeliveryMethod;
  notes: string;
  status: OrderStatus;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface Favorite {
  id: string;
  userId: string;
  targetType: TargetType;
  targetId: string;
  title: string;
  imageUrl: string;
  priceMad: number;
  createdAt?: Timestamp;
}

export interface Review {
  id: string;
  userId: string;
  authorName: string;
  targetType: TargetType;
  targetId: string;
  rating: number;
  comment: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface AppNotification {
  id: string;
  recipientId: string;
  senderId: string;
  type: NotificationType;
  title: string;
  message: string;
  linkType: string;
  linkId: string;
  isRead: boolean;
  createdAt?: Timestamp;
}

export interface Report {
  id: string;
  reporterId: string;
  targetType: ReportTargetType;
  targetId: string;
  targetTitle: string;
  reason: string;
  details: string;
  status: 'open' | 'reviewed' | 'resolved' | 'dismissed';
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface FeaturedAd {
  id: string;
  title: string;
  subtitle: string;
  targetType: TargetType;
  targetId: string;
  imageUrl: string;
  isActive: boolean;
  sortOrder: number;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface PlatformSettings {
  siteNameAr: string;
  siteNameEn: string;
  description: string;
  supportPhone: string;
  supportWhatsapp: string;
  requireListingApproval: boolean;
  updatedAt?: Timestamp;
}

export interface Inquiry {
  id: string;
  senderId: string;
  senderName: string;
  senderPhone: string;
  sellerId: string;
  targetType: TargetType;
  targetId: string;
  targetTitle: string;
  message: string;
  reply: string;
  status: 'open' | 'replied';
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export type RouteState =
  | { page: 'home' }
  | { page: 'explore'; query?: string; categoryId?: string; kind?: 'all' | 'products' | 'services'; condition?: 'all' | 'new' | 'used'; deals?: boolean }
  | { page: 'stores' }
  | { page: 'store'; id: string }
  | { page: 'product'; id: string }
  | { page: 'service'; id: string }
  | { page: 'seller'; tab?: string }
  | { page: 'account'; tab?: string }
  | { page: 'admin'; tab?: string }
  | { page: 'publish'; kind?: 'product' | 'service'; editId?: string }
  | { page: 'notfound' };

export const GENERATED_IMAGES = {
  hero: '/src/assets/images/hero_souk_sidi_zouine_1798489298117.jpg',
  oliveOil: '/src/assets/images/product_olive_oil_1798489298732.jpg',
  smartphone: '/src/assets/images/product_smartphone_tech_1798489298551.jpg',
  leatherCraft: '/src/assets/images/product_leather_craft_1798489298854.jpg',
  repairService: '/src/assets/images/service_repair_workshop_1798489300023.jpg',
  moroccanRug: '/src/assets/images/product_moroccan_rug_1798489299992.jpg',
} as const;

export const SIDI_ZOUINE_AREAS = [
  'مركز سيدي الزوين',
  'حي المسيرة',
  'الحي الإداري',
  'حي النور',
  'طريق مراكش',
  'طريق شيشاوة',
  'دوار أولاد موسى',
  'دوار أيت علي',
  'منطقة السوق الأسبوعي',
  'نواحي سيدي الزوين',
];

export const ORDER_STATUS_LABELS: Record<OrderStatus, { label: string; colorClass: string }> = {
  new: { label: 'جديد', colorClass: 'text-[#63451F]' },
  processing: { label: 'قيد المعالجة', colorClass: 'text-[#9A6700]' },
  accepted: { label: 'تم القبول', colorClass: 'text-[#1D5E3A]' },
  ready: { label: 'جاهز للاستلام', colorClass: 'text-[#1E4B8F]' },
  completed: { label: 'مكتمل', colorClass: 'text-[#1D5E3A]' },
  cancelled: { label: 'ملغى', colorClass: 'text-[#9B2C2C]' },
};

export const DELIVERY_METHOD_LABELS: Record<DeliveryMethod, string> = {
  cod: 'الدفع عند الاستلام',
  pickup: 'الاستلام المباشر من البائع',
  whatsapp: 'التنسيق عبر WhatsApp',
};

export const LISTING_STATUS_LABELS: Record<ListingStatus, { label: string; colorClass: string }> = {
  pending: { label: 'قيد المراجعة', colorClass: 'text-[#9A6700]' },
  published: { label: 'منشور', colorClass: 'text-[#1D5E3A]' },
  hidden: { label: 'مخفي', colorClass: 'text-[#555555]' },
  paused: { label: 'موقوف مؤقتاً', colorClass: 'text-[#7E5B2D]' },
  rejected: { label: 'مرفوض', colorClass: 'text-[#9B2C2C]' },
};

export const DEFAULT_CATEGORIES_SEED: Array<{
  id: string;
  nameAr: string;
  nameEn: string;
  slug: string;
  icon: string;
  sortOrder: number;
}> = [
  { id: 'cat-electronics', nameAr: 'الهواتف والإلكترونيات', nameEn: 'Phones & Electronics', slug: 'phones-electronics', icon: 'Smartphone', sortOrder: 1 },
  { id: 'cat-fashion', nameAr: 'الملابس والأحذية', nameEn: 'Clothing & Shoes', slug: 'clothing-shoes', icon: 'Shirt', sortOrder: 2 },
  { id: 'cat-home', nameAr: 'الأثاث والمنزل', nameEn: 'Home & Furniture', slug: 'home-furniture', icon: 'Armchair', sortOrder: 3 },
  { id: 'cat-auto', nameAr: 'السيارات وقطع الغيار', nameEn: 'Cars & Parts', slug: 'cars-parts', icon: 'Car', sortOrder: 4 },
  { id: 'cat-food', nameAr: 'المواد الغذائية', nameEn: 'Groceries & Food', slug: 'food-groceries', icon: 'ShoppingBasket', sortOrder: 5 },
  { id: 'cat-appliances', nameAr: 'الأدوات المنزلية', nameEn: 'Home Appliances', slug: 'home-appliances', icon: 'Lamp', sortOrder: 6 },
  { id: 'cat-kids', nameAr: 'مستلزمات الأطفال', nameEn: 'Kids & Baby', slug: 'kids-baby', icon: 'Baby', sortOrder: 7 },
  { id: 'cat-tech-services', nameAr: 'الخدمات التقنية', nameEn: 'Tech Services', slug: 'tech-services', icon: 'Laptop', sortOrder: 8 },
  { id: 'cat-repair', nameAr: 'خدمات الصيانة والإصلاح', nameEn: 'Repair & Maintenance', slug: 'repair-maintenance', icon: 'Wrench', sortOrder: 9 },
  { id: 'cat-crafts', nameAr: 'الحرف والمهن', nameEn: 'Crafts & Trades', slug: 'crafts-trades', icon: 'Hammer', sortOrder: 10 },
  { id: 'cat-education', nameAr: 'التعليم والدروس', nameEn: 'Education & Tutoring', slug: 'education-tutoring', icon: 'BookOpen', sortOrder: 11 },
  { id: 'cat-delivery', nameAr: 'خدمات التوصيل', nameEn: 'Delivery Services', slug: 'delivery-services', icon: 'Truck', sortOrder: 12 },
  { id: 'cat-other', nameAr: 'أخرى', nameEn: 'Other', slug: 'other', icon: 'LayoutGrid', sortOrder: 13 },
];

export const ADMIN_EMAIL = 'ediymoha@gmail.com';
