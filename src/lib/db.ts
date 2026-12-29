import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  limit,
  serverTimestamp,
  writeBatch,
  increment,
} from 'firebase/firestore';
import { db, auth, handleFirestoreError, OperationType } from './firebase';
import { sanitizeImageSrc } from './validation';
import type {
  AppNotification,
  Category,
  DeliveryMethod,
  Favorite,
  FeaturedAd,
  Inquiry,
  ListingStatus,
  Order,
  OrderStatus,
  PlatformSettings,
  Product,
  Profile,
  Report,
  ReportTargetType,
  Review,
  Service,
  Store,
  TargetType,
  UserRole,
} from '../types/market';
import { DEFAULT_CATEGORIES_SEED, ADMIN_EMAIL } from '../types/market';

function genId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}-${Date.now().toString(36)}-${rand}`;
}

function safeListFromSnap<T extends { id: string }>(
  docs: Array<{ id: string; data: () => Record<string, unknown> }>,
): T[] {
  return docs.map((d) => ({ id: d.id, ...(d.data() as Omit<T, 'id'>) } as T));
}

function sortByCreatedDesc<T extends { createdAt?: { seconds?: number } }>(items: T[]): T[] {
  return [...items].sort((a, b) => (b.createdAt?.seconds ?? 0) - (a.createdAt?.seconds ?? 0));
}

// ---------------------------------------------------------------------------
// 1. Settings
// ---------------------------------------------------------------------------
export const DEFAULT_SETTINGS: PlatformSettings = {
  siteNameAr: 'سوق سيدي الزوين',
  siteNameEn: 'Sidi Zouine Market',
  description:
    'سوق محلي رقمي يجمع سكان سيدي الزوين والتجار وأصحاب المشاريع ومقدمي الخدمات في منصة واحدة سهلة وآمنة.',
  supportPhone: '+212 600 000 000',
  supportWhatsapp: '+212 600 000 000',
  requireListingApproval: false,
};

export async function getPlatformSettings(): Promise<PlatformSettings> {
  const path = 'settings/platform';
  try {
    const snap = await getDoc(doc(db, 'settings', 'platform'));
    if (!snap.exists()) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...(snap.data() as Partial<PlatformSettings>) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export async function savePlatformSettings(data: Omit<PlatformSettings, 'updatedAt'>): Promise<void> {
  const path = 'settings/platform';
  try {
    await setDoc(doc(db, 'settings', 'platform'), {
      ...data,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// ---------------------------------------------------------------------------
// 2. Profiles & Admin Verification
// ---------------------------------------------------------------------------
export async function checkIsAdmin(uid: string, email?: string | null, emailVerified?: boolean): Promise<boolean> {
  if (emailVerified && email === ADMIN_EMAIL) return true;
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function getOrCreateProfile(
  uid: string,
  email: string,
  displayName: string,
  photoURL: string,
): Promise<Profile> {
  const path = `profiles/${uid}`;
  try {
    const ref = doc(db, 'profiles', uid);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return { id: snap.id, ...(snap.data() as Omit<Profile, 'id'>) };
    }
    const newProfile = {
      uid,
      email: email || 'user@sidizouine.local',
      fullName: (displayName || email.split('@')[0] || 'مستخدم جديد').slice(0, 120),
      phone: '',
      city: 'مركز سيدي الزوين',
      photoURL: sanitizeImageSrc(photoURL),
      role: 'buyer' as UserRole,
      isBanned: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(ref, newProfile);
    const created = await getDoc(ref);
    return { id: created.id, ...(created.data() as Omit<Profile, 'id'>) };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateMyProfile(
  uid: string,
  updates: Partial<Pick<Profile, 'fullName' | 'phone' | 'city' | 'photoURL' | 'role'>>,
): Promise<void> {
  const path = `profiles/${uid}`;
  try {
    const safeRole = updates.role === 'seller' || updates.role === 'buyer' ? updates.role : undefined;
    const payload: Record<string, unknown> = {
      updatedAt: serverTimestamp(),
    };
    if (updates.fullName !== undefined) payload.fullName = updates.fullName.trim().slice(0, 120);
    if (updates.phone !== undefined) payload.phone = updates.phone.trim().slice(0, 30);
    if (updates.city !== undefined) payload.city = updates.city.trim().slice(0, 100);
    if (updates.photoURL !== undefined) payload.photoURL = sanitizeImageSrc(updates.photoURL.trim());
    if (safeRole) payload.role = safeRole;
    await updateDoc(doc(db, 'profiles', uid), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminListProfiles(): Promise<Profile[]> {
  const path = 'profiles';
  try {
    const snap = await getDocs(query(collection(db, path), limit(150)));
    return sortByCreatedDesc(safeListFromSnap<Profile>(snap.docs));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function adminUpdateProfile(
  uid: string,
  updates: { role?: UserRole; isBanned?: boolean },
): Promise<void> {
  const path = `profiles/${uid}`;
  try {
    await updateDoc(doc(db, 'profiles', uid), {
      ...updates,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// ---------------------------------------------------------------------------
// 3. Categories
// ---------------------------------------------------------------------------
export async function listActiveCategories(): Promise<Category[]> {
  const path = 'categories';
  try {
    const q = query(collection(db, path), where('isActive', '==', true), limit(50));
    const snap = await getDocs(q);
    const items = safeListFromSnap<Category>(snap.docs);
    return items.sort((a, b) => a.sortOrder - b.sortOrder);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function adminListAllCategories(): Promise<Category[]> {
  const path = 'categories';
  try {
    const snap = await getDocs(query(collection(db, path), limit(100)));
    return safeListFromSnap<Category>(snap.docs).sort((a, b) => a.sortOrder - b.sortOrder);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function adminSaveCategory(
  data: { nameAr: string; nameEn: string; slug: string; icon: string; sortOrder: number; isActive: boolean },
  existingId?: string,
): Promise<string> {
  const id = existingId || genId('cat');
  const path = `categories/${id}`;
  try {
    if (existingId) {
      await updateDoc(doc(db, 'categories', id), {
        nameAr: data.nameAr.trim(),
        nameEn: data.nameEn.trim(),
        slug: data.slug.trim(),
        icon: data.icon.trim(),
        sortOrder: data.sortOrder,
        isActive: data.isActive,
      });
    } else {
      await setDoc(doc(db, 'categories', id), {
        nameAr: data.nameAr.trim(),
        nameEn: data.nameEn.trim(),
        slug: data.slug.trim(),
        icon: data.icon.trim(),
        sortOrder: data.sortOrder,
        isActive: data.isActive,
        createdAt: serverTimestamp(),
      });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function adminDeleteCategory(id: string): Promise<void> {
  const path = `categories/${id}`;
  try {
    await deleteDoc(doc(db, 'categories', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function adminSeedDefaultCategories(): Promise<number> {
  try {
    const batch = writeBatch(db);
    let count = 0;
    for (const cat of DEFAULT_CATEGORIES_SEED.slice(0, 10)) {
      batch.set(doc(db, 'categories', cat.id), {
        nameAr: cat.nameAr,
        nameEn: cat.nameEn,
        slug: cat.slug,
        icon: cat.icon,
        sortOrder: cat.sortOrder,
        isActive: true,
        createdAt: serverTimestamp(),
      });
      count += 1;
    }
    await batch.commit();
    // Second small batch for remaining categories
    const batch2 = writeBatch(db);
    for (const cat of DEFAULT_CATEGORIES_SEED.slice(10)) {
      batch2.set(doc(db, 'categories', cat.id), {
        nameAr: cat.nameAr,
        nameEn: cat.nameEn,
        slug: cat.slug,
        icon: cat.icon,
        sortOrder: cat.sortOrder,
        isActive: true,
        createdAt: serverTimestamp(),
      });
      count += 1;
    }
    await batch2.commit();
    return count;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'categories');
  }
}

// ---------------------------------------------------------------------------
// 4. Stores
// ---------------------------------------------------------------------------
export async function listActiveStores(): Promise<Store[]> {
  const path = 'stores';
  try {
    const q = query(collection(db, path), where('isActive', '==', true), limit(60));
    const snap = await getDocs(q);
    return sortByCreatedDesc(safeListFromSnap<Store>(snap.docs));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function adminListAllStores(): Promise<Store[]> {
  const path = 'stores';
  try {
    const snap = await getDocs(query(collection(db, path), limit(100)));
    return sortByCreatedDesc(safeListFromSnap<Store>(snap.docs));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function getStoreById(id: string): Promise<Store | null> {
  const path = `stores/${id}`;
  try {
    const snap = await getDoc(doc(db, 'stores', id));
    if (!snap.exists()) return null;
    return { id: snap.id, ...(snap.data() as Omit<Store, 'id'>) };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function getMyStore(ownerId: string): Promise<Store | null> {
  const path = 'stores';
  try {
    const q = query(collection(db, path), where('ownerId', '==', ownerId), limit(1));
    const snap = await getDocs(q);
    if (snap.empty) return null;
    const d = snap.docs[0];
    return { id: d.id, ...(d.data() as Omit<Store, 'id'>) };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveStore(
  data: {
    name: string;
    description: string;
    coverUrl: string;
    logoUrl: string;
    ownerName: string;
    contactPhone: string;
    whatsappNumber: string;
    area: string;
  },
  existingStoreId?: string,
): Promise<string> {
  const user = auth.currentUser;
  if (!user) throw new Error('يرجى تسجيل الدخول أولاً.');
  const id = existingStoreId || genId('store');
  const path = `stores/${id}`;
  try {
    if (existingStoreId) {
      await updateDoc(doc(db, 'stores', id), {
        ...data,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'stores', id), {
        ownerId: user.uid,
        ...data,
        isVerified: false,
        isActive: true,
        ratingAvg: 0,
        ratingCount: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await updateMyProfile(user.uid, { role: 'seller' });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function adminUpdateStore(
  id: string,
  updates: { isVerified?: boolean; isActive?: boolean },
): Promise<void> {
  const path = `stores/${id}`;
  try {
    await updateDoc(doc(db, 'stores', id), {
      ...updates,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteStore(id: string): Promise<void> {
  const path = `stores/${id}`;
  try {
    await deleteDoc(doc(db, 'stores', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---------------------------------------------------------------------------
// 5. Products
// ---------------------------------------------------------------------------
export async function listPublishedProducts(max = 80): Promise<Product[]> {
  const path = 'products';
  try {
    const q = query(collection(db, path), where('status', '==', 'published'), limit(max));
    const snap = await getDocs(q);
    return sortByCreatedDesc(safeListFromSnap<Product>(snap.docs));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function listMyProducts(ownerId: string): Promise<Product[]> {
  const path = 'products';
  try {
    const q = query(collection(db, path), where('ownerId', '==', ownerId), limit(80));
    const snap = await getDocs(q);
    return sortByCreatedDesc(safeListFromSnap<Product>(snap.docs));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function adminListAllProducts(): Promise<Product[]> {
  const path = 'products';
  try {
    const snap = await getDocs(query(collection(db, path), limit(150)));
    return sortByCreatedDesc(safeListFromSnap<Product>(snap.docs));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function getProductById(id: string): Promise<Product | null> {
  const path = `products/${id}`;
  try {
    const snap = await getDoc(doc(db, 'products', id));
    if (!snap.exists()) return null;
    return { id: snap.id, ...(snap.data() as Omit<Product, 'id'>) };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function createProduct(
  input: Omit<
    Product,
    'id' | 'ownerId' | 'status' | 'isFeatured' | 'viewsCount' | 'ratingAvg' | 'ratingCount' | 'createdAt' | 'updatedAt'
  >,
  requireApproval: boolean,
): Promise<string> {
  const user = auth.currentUser;
  if (!user) throw new Error('يرجى تسجيل الدخول أولاً.');
  const id = genId('prod');
  const path = `products/${id}`;
  try {
    await setDoc(doc(db, 'products', id), {
      ...input,
      priceMad: Math.round(input.priceMad),
      compareAtPriceMad: Math.round(input.compareAtPriceMad),
      ownerId: user.uid,
      status: requireApproval ? 'pending' : 'published',
      isFeatured: false,
      viewsCount: 0,
      ratingAvg: 0,
      ratingCount: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateProduct(
  id: string,
  updates: Partial<
    Pick<
      Product,
      | 'storeId'
      | 'storeName'
      | 'title'
      | 'description'
      | 'priceMad'
      | 'compareAtPriceMad'
      | 'images'
      | 'categoryId'
      | 'condition'
      | 'quantity'
      | 'area'
      | 'contactPhone'
      | 'whatsappNumber'
      | 'status'
    >
  >,
): Promise<void> {
  const path = `products/${id}`;
  try {
    const payload: Record<string, unknown> = { ...updates, updatedAt: serverTimestamp() };
    if (typeof updates.priceMad === 'number') payload.priceMad = Math.round(updates.priceMad);
    if (typeof updates.compareAtPriceMad === 'number') {
      payload.compareAtPriceMad = Math.round(updates.compareAtPriceMad);
    }
    await updateDoc(doc(db, 'products', id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminModerateProduct(
  id: string,
  updates: { status?: ListingStatus; isFeatured?: boolean },
): Promise<void> {
  const path = `products/${id}`;
  try {
    await updateDoc(doc(db, 'products', id), { ...updates, updatedAt: serverTimestamp() });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteProduct(id: string): Promise<void> {
  const path = `products/${id}`;
  try {
    await deleteDoc(doc(db, 'products', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function incrementListingViews(kind: 'products' | 'services', id: string): Promise<void> {
  if (!auth.currentUser?.emailVerified) return;
  try {
    await updateDoc(doc(db, kind, id), { viewsCount: increment(1) });
  } catch {
    // Silent non-critical analytics increment
  }
}

// ---------------------------------------------------------------------------
// 6. Services
// ---------------------------------------------------------------------------
export async function listPublishedServices(max = 80): Promise<Service[]> {
  const path = 'services';
  try {
    const q = query(collection(db, path), where('status', '==', 'published'), limit(max));
    const snap = await getDocs(q);
    return sortByCreatedDesc(safeListFromSnap<Service>(snap.docs));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function listMyServices(ownerId: string): Promise<Service[]> {
  const path = 'services';
  try {
    const q = query(collection(db, path), where('ownerId', '==', ownerId), limit(80));
    const snap = await getDocs(q);
    return sortByCreatedDesc(safeListFromSnap<Service>(snap.docs));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function adminListAllServices(): Promise<Service[]> {
  const path = 'services';
  try {
    const snap = await getDocs(query(collection(db, path), limit(150)));
    return sortByCreatedDesc(safeListFromSnap<Service>(snap.docs));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function getServiceById(id: string): Promise<Service | null> {
  const path = `services/${id}`;
  try {
    const snap = await getDoc(doc(db, 'services', id));
    if (!snap.exists()) return null;
    return { id: snap.id, ...(snap.data() as Omit<Service, 'id'>) };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function createService(
  input: Omit<
    Service,
    'id' | 'ownerId' | 'status' | 'isFeatured' | 'viewsCount' | 'ratingAvg' | 'ratingCount' | 'createdAt' | 'updatedAt'
  >,
  requireApproval: boolean,
): Promise<string> {
  const user = auth.currentUser;
  if (!user) throw new Error('يرجى تسجيل الدخول أولاً.');
  const id = genId('srv');
  const path = `services/${id}`;
  try {
    await setDoc(doc(db, 'services', id), {
      ...input,
      priceMad: Math.round(input.priceMad),
      ownerId: user.uid,
      status: requireApproval ? 'pending' : 'published',
      isFeatured: false,
      viewsCount: 0,
      ratingAvg: 0,
      ratingCount: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateService(
  id: string,
  updates: Partial<
    Pick<
      Service,
      | 'storeId'
      | 'title'
      | 'description'
      | 'priceType'
      | 'priceMad'
      | 'images'
      | 'categoryId'
      | 'providerName'
      | 'contactPhone'
      | 'whatsappNumber'
      | 'area'
      | 'workingHours'
      | 'status'
    >
  >,
): Promise<void> {
  const path = `services/${id}`;
  try {
    const payload: Record<string, unknown> = { ...updates, updatedAt: serverTimestamp() };
    if (typeof updates.priceMad === 'number') payload.priceMad = Math.round(updates.priceMad);
    await updateDoc(doc(db, 'services', id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminModerateService(
  id: string,
  updates: { status?: ListingStatus; isFeatured?: boolean },
): Promise<void> {
  const path = `services/${id}`;
  try {
    await updateDoc(doc(db, 'services', id), { ...updates, updatedAt: serverTimestamp() });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteService(id: string): Promise<void> {
  const path = `services/${id}`;
  try {
    await deleteDoc(doc(db, 'services', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---------------------------------------------------------------------------
// 7. Orders & Order Items (atomic batch + seller notification)
// ---------------------------------------------------------------------------
export async function createOrder(params: {
  product: Product;
  quantity: number;
  customerName: string;
  customerPhone: string;
  customerArea: string;
  deliveryMethod: DeliveryMethod;
  notes: string;
}): Promise<string> {
  const user = auth.currentUser;
  if (!user) throw new Error('يرجى تسجيل الدخول لإتمام الطلب.');
  const orderId = genId('ord');
  const itemId = genId('item');
  const notifId = genId('ntf');
  const unitPriceMad = Math.round(params.product.priceMad);
  const totalMad = unitPriceMad * params.quantity;

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'orders', orderId), {
      buyerId: user.uid,
      sellerId: params.product.ownerId,
      storeId: params.product.storeId || '',
      productId: params.product.id,
      productTitle: params.product.title.slice(0, 140),
      productImage: sanitizeImageSrc(params.product.images[0]),
      unitPriceMad,
      quantity: params.quantity,
      totalMad,
      customerName: params.customerName.trim().slice(0, 120),
      customerPhone: params.customerPhone.trim().slice(0, 30),
      customerArea: params.customerArea.trim().slice(0, 120),
      deliveryMethod: params.deliveryMethod,
      notes: params.notes.trim().slice(0, 800),
      status: 'new',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.set(doc(db, 'orders', orderId, 'items', itemId), {
      orderId,
      productId: params.product.id,
      title: params.product.title.slice(0, 140),
      quantity: params.quantity,
      unitPriceMad,
      subtotalMad: totalMad,
    });

    batch.set(doc(db, 'notifications', notifId), {
      recipientId: params.product.ownerId,
      senderId: user.uid,
      type: 'new_order',
      title: 'طلب شراء جديد',
      message: `طلب ${params.customerName} (${params.quantity}×) من "${params.product.title}"`.slice(0, 500),
      linkType: 'seller_orders',
      linkId: orderId,
      isRead: false,
      createdAt: serverTimestamp(),
    });

    await batch.commit();
    return orderId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `orders/${orderId}`);
  }
}

export async function listBuyerOrders(buyerId: string): Promise<Order[]> {
  const path = 'orders';
  try {
    const q = query(collection(db, path), where('buyerId', '==', buyerId), limit(60));
    const snap = await getDocs(q);
    return sortByCreatedDesc(safeListFromSnap<Order>(snap.docs));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function listSellerOrders(sellerId: string): Promise<Order[]> {
  const path = 'orders';
  try {
    const q = query(collection(db, path), where('sellerId', '==', sellerId), limit(80));
    const snap = await getDocs(q);
    return sortByCreatedDesc(safeListFromSnap<Order>(snap.docs));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function adminListAllOrders(): Promise<Order[]> {
  const path = 'orders';
  try {
    const snap = await getDocs(query(collection(db, path), limit(150)));
    return sortByCreatedDesc(safeListFromSnap<Order>(snap.docs));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateOrderStatus(
  order: Order,
  nextStatus: OrderStatus,
  statusLabelAr: string,
): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw new Error('يرجى تسجيل الدخول أولاً.');
  const path = `orders/${order.id}`;
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'orders', order.id), {
      status: nextStatus,
      updatedAt: serverTimestamp(),
    });

    const recipientId = user.uid === order.sellerId ? order.buyerId : order.sellerId;
    const notifId = genId('ntf');
    batch.set(doc(db, 'notifications', notifId), {
      recipientId,
      senderId: user.uid,
      type: 'order_status',
      title: 'تحديث حالة الطلب',
      message: `تم تحديث طلب "${order.productTitle}" إلى: ${statusLabelAr}`.slice(0, 500),
      linkType: recipientId === order.buyerId ? 'account_orders' : 'seller_orders',
      linkId: order.id,
      isRead: false,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// ---------------------------------------------------------------------------
// 8. Favorites (deterministic ID prevents duplicates)
// ---------------------------------------------------------------------------
export async function listMyFavorites(userId: string): Promise<Favorite[]> {
  const path = 'favorites';
  try {
    const q = query(collection(db, path), where('userId', '==', userId), limit(100));
    const snap = await getDocs(q);
    return sortByCreatedDesc(safeListFromSnap<Favorite>(snap.docs));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function toggleFavorite(params: {
  targetType: TargetType;
  targetId: string;
  title: string;
  imageUrl: string;
  priceMad: number;
  isCurrentlyFavorited: boolean;
}): Promise<boolean> {
  const user = auth.currentUser;
  if (!user) throw new Error('يرجى تسجيل الدخول لحفظ المفضلة.');
  const favId = `${user.uid}_${params.targetType}_${params.targetId}`;
  const path = `favorites/${favId}`;
  try {
    if (params.isCurrentlyFavorited) {
      await deleteDoc(doc(db, 'favorites', favId));
      return false;
    }
    await setDoc(doc(db, 'favorites', favId), {
      userId: user.uid,
      targetType: params.targetType,
      targetId: params.targetId,
      title: params.title.slice(0, 140),
      imageUrl: sanitizeImageSrc(params.imageUrl),
      priceMad: Math.max(0, Math.round(params.priceMad)),
      createdAt: serverTimestamp(),
    });
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// ---------------------------------------------------------------------------
// 9. Reviews (deterministic ID prevents duplicates)
// ---------------------------------------------------------------------------
export async function listReviewsForTarget(
  targetType: TargetType,
  targetId: string,
): Promise<Review[]> {
  const path = 'reviews';
  try {
    const q = query(
      collection(db, path),
      where('rating', '>=', 1),
      where('rating', '<=', 5),
      limit(150),
    );
    const snap = await getDocs(q);
    const filtered = safeListFromSnap<Review>(snap.docs).filter(
      (r) => r.targetType === targetType && r.targetId === targetId,
    );
    return sortByCreatedDesc(filtered);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function submitReview(params: {
  targetType: TargetType;
  targetId: string;
  targetOwnerId?: string;
  targetTitle: string;
  rating: number;
  comment: string;
  authorName: string;
}): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw new Error('يرجى تسجيل الدخول لإضافة تقييم.');
  const reviewId = `${user.uid}_${params.targetType}_${params.targetId}`;
  const path = `reviews/${reviewId}`;
  try {
    const existing = await getDoc(doc(db, 'reviews', reviewId));
    if (existing.exists()) {
      await updateDoc(doc(db, 'reviews', reviewId), {
        rating: Math.min(5, Math.max(1, Math.round(params.rating))),
        comment: params.comment.trim().slice(0, 1000),
        authorName: params.authorName.trim().slice(0, 100),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'reviews', reviewId), {
        userId: user.uid,
        authorName: params.authorName.trim().slice(0, 100),
        targetType: params.targetType,
        targetId: params.targetId,
        rating: Math.min(5, Math.max(1, Math.round(params.rating))),
        comment: params.comment.trim().slice(0, 1000),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      if (params.targetOwnerId && params.targetOwnerId !== user.uid) {
        await setDoc(doc(db, 'notifications', genId('ntf')), {
          recipientId: params.targetOwnerId,
          senderId: user.uid,
          type: 'new_review',
          title: 'تقييم جديد',
          message: `أضاف ${params.authorName} تقييماً (${params.rating}/5) على "${params.targetTitle}"`.slice(0, 500),
          linkType: params.targetType,
          linkId: params.targetId,
          isRead: false,
          createdAt: serverTimestamp(),
        });
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteReview(reviewId: string): Promise<void> {
  const path = `reviews/${reviewId}`;
  try {
    await deleteDoc(doc(db, 'reviews', reviewId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---------------------------------------------------------------------------
// 10. Notifications
// ---------------------------------------------------------------------------
export async function listMyNotifications(uid: string): Promise<AppNotification[]> {
  const path = 'notifications';
  try {
    const q = query(collection(db, path), where('recipientId', '==', uid), limit(50));
    const snap = await getDocs(q);
    return sortByCreatedDesc(safeListFromSnap<AppNotification>(snap.docs));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function markNotificationRead(id: string): Promise<void> {
  const path = `notifications/${id}`;
  try {
    await updateDoc(doc(db, 'notifications', id), { isRead: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// ---------------------------------------------------------------------------
// 11. Reports
// ---------------------------------------------------------------------------
export async function createReport(params: {
  targetType: ReportTargetType;
  targetId: string;
  targetTitle: string;
  reason: string;
  details: string;
}): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw new Error('يرجى تسجيل الدخول لإرسال بلاغ.');
  const id = genId('rep');
  const path = `reports/${id}`;
  try {
    await setDoc(doc(db, 'reports', id), {
      reporterId: user.uid,
      targetType: params.targetType,
      targetId: params.targetId,
      targetTitle: params.targetTitle.slice(0, 140),
      reason: params.reason.trim().slice(0, 200),
      details: params.details.trim().slice(0, 1000),
      status: 'open',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function adminListReports(): Promise<Report[]> {
  const path = 'reports';
  try {
    const snap = await getDocs(query(collection(db, path), limit(100)));
    return sortByCreatedDesc(safeListFromSnap<Report>(snap.docs));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function adminUpdateReportStatus(
  id: string,
  status: Report['status'],
): Promise<void> {
  const path = `reports/${id}`;
  try {
    await updateDoc(doc(db, 'reports', id), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// ---------------------------------------------------------------------------
// 12. Featured Ads
// ---------------------------------------------------------------------------
export async function listActiveFeaturedAds(): Promise<FeaturedAd[]> {
  const path = 'featured_ads';
  try {
    const q = query(collection(db, path), where('isActive', '==', true), limit(10));
    const snap = await getDocs(q);
    return safeListFromSnap<FeaturedAd>(snap.docs).sort((a, b) => a.sortOrder - b.sortOrder);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function adminListAllFeaturedAds(): Promise<FeaturedAd[]> {
  const path = 'featured_ads';
  try {
    const snap = await getDocs(query(collection(db, path), limit(50)));
    return safeListFromSnap<FeaturedAd>(snap.docs).sort((a, b) => a.sortOrder - b.sortOrder);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function adminSaveFeaturedAd(
  data: Omit<FeaturedAd, 'id' | 'createdAt' | 'updatedAt'>,
  existingId?: string,
): Promise<string> {
  const id = existingId || genId('ad');
  const path = `featured_ads/${id}`;
  try {
    if (existingId) {
      await updateDoc(doc(db, 'featured_ads', id), { ...data, updatedAt: serverTimestamp() });
    } else {
      await setDoc(doc(db, 'featured_ads', id), {
        ...data,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function adminDeleteFeaturedAd(id: string): Promise<void> {
  const path = `featured_ads/${id}`;
  try {
    await deleteDoc(doc(db, 'featured_ads', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---------------------------------------------------------------------------
// 13. Inquiries
// ---------------------------------------------------------------------------
export async function createInquiry(params: {
  sellerId: string;
  senderName: string;
  senderPhone: string;
  targetType: TargetType;
  targetId: string;
  targetTitle: string;
  message: string;
}): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw new Error('يرجى تسجيل الدخول لإرسال استفسار.');
  const id = genId('inq');
  const path = `inquiries/${id}`;
  try {
    await setDoc(doc(db, 'inquiries', id), {
      senderId: user.uid,
      senderName: params.senderName.trim().slice(0, 100),
      senderPhone: params.senderPhone.trim().slice(0, 30),
      sellerId: params.sellerId,
      targetType: params.targetType,
      targetId: params.targetId,
      targetTitle: params.targetTitle.slice(0, 140),
      message: params.message.trim().slice(0, 1000),
      reply: '',
      status: 'open',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function listMySentInquiries(uid: string): Promise<Inquiry[]> {
  const path = 'inquiries';
  try {
    const q = query(collection(db, path), where('senderId', '==', uid), limit(50));
    const snap = await getDocs(q);
    return sortByCreatedDesc(safeListFromSnap<Inquiry>(snap.docs));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function listSellerInquiries(sellerId: string): Promise<Inquiry[]> {
  const path = 'inquiries';
  try {
    const q = query(collection(db, path), where('sellerId', '==', sellerId), limit(50));
    const snap = await getDocs(q);
    return sortByCreatedDesc(safeListFromSnap<Inquiry>(snap.docs));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function replyToInquiry(id: string, reply: string): Promise<void> {
  const path = `inquiries/${id}`;
  try {
    await updateDoc(doc(db, 'inquiries', id), {
      reply: reply.trim().slice(0, 1000),
      status: 'replied',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// ---------------------------------------------------------------------------
// 14. Explicit Admin Starter Marketplace Seeder (Optional, <= 10 docs)
// ---------------------------------------------------------------------------
export async function adminSeedSampleShowcase(
  ownerName: string,
  phone: string,
  images: {
    oliveOil: string;
    smartphone: string;
    leatherCraft: string;
    repairService: string;
    moroccanRug: string;
  },
): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw new Error('يجب تسجيل الدخول كمدير أولاً.');
  const batch = writeBatch(db);
  const storeId = 'store-sidi-zouine-souk';
  batch.set(doc(db, 'stores', storeId), {
    ownerId: user.uid,
    name: 'دار الأصالة سيدي الزوين',
    description: 'منتجات محلية مختارة من خيرات سيدي الزوين، زيت الزيتون الحر، الصناعة التقليدية والأجهزة الإلكترونية المضمونة.',
    coverUrl: images.moroccanRug,
    logoUrl: images.oliveOil,
    ownerName: ownerName || 'إدارة السوق',
    contactPhone: phone || '+212600000000',
    whatsappNumber: phone || '+212600000000',
    area: 'مركز سيدي الزوين',
    isVerified: true,
    isActive: true,
    ratingAvg: 4.8,
    ratingCount: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  const products = [
    {
      id: 'prod-olive-oil-1',
      title: 'زيت زيتون بكر ممتاز - عصرة أولى سيدي الزوين (1 لتر)',
      description: 'زيت زيتون طبيعي 100% معصور على البارد من ضيعات سيدي الزوين، جودة عالية ونكهة أصيلة مضمونة.',
      priceMad: 85,
      compareAtPriceMad: 100,
      images: [images.oliveOil],
      categoryId: 'cat-food',
      condition: 'new',
      quantity: 25,
    },
    {
      id: 'prod-phone-1',
      title: 'هاتف ذكي مستعمل بحالة ممتازة - 256GB',
      description: 'هاتف نظيف جداً بدون خدوش، بطارية قوية، مع العلبة والشاحن الأصلي. إمكانية المعاينة في مركز سيدي الزوين.',
      priceMad: 3200,
      compareAtPriceMad: 3600,
      images: [images.smartphone],
      categoryId: 'cat-electronics',
      condition: 'used',
      quantity: 1,
    },
    {
      id: 'prod-babouche-1',
      title: 'بلغة جلد طبيعي مع قفة تقليدية مغربية',
      description: 'صناعة يدوية متقنة من الجلد الطبيعي المريح للاستعمال اليومي والمناسبات، متوفرة بمقاسات مختلفة.',
      priceMad: 180,
      compareAtPriceMad: 0,
      images: [images.leatherCraft],
      categoryId: 'cat-fashion',
      condition: 'new',
      quantity: 12,
    },
    {
      id: 'prod-rug-1',
      title: 'زربية أمازيغية منسوجة بالصوف الطبيعي',
      description: 'زربية تقليدية دافئة بألوان الكريمي والذهبي تناسب الصالون المغربي والعصري، منسوجة يدوياً بإتقان.',
      priceMad: 950,
      compareAtPriceMad: 1150,
      images: [images.moroccanRug],
      categoryId: 'cat-home',
      condition: 'new',
      quantity: 3,
    },
  ];

  for (const p of products) {
    batch.set(doc(db, 'products', p.id), {
      ownerId: user.uid,
      storeId,
      storeName: 'دار الأصالة سيدي الزوين',
      title: p.title,
      description: p.description,
      priceMad: p.priceMad,
      compareAtPriceMad: p.compareAtPriceMad,
      images: p.images,
      categoryId: p.categoryId,
      condition: p.condition,
      quantity: p.quantity,
      area: 'مركز سيدي الزوين',
      contactPhone: phone || '+212600000000',
      whatsappNumber: phone || '+212600000000',
      status: 'published',
      isFeatured: true,
      viewsCount: 0,
      ratingAvg: 0,
      ratingCount: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  batch.set(doc(db, 'services', 'srv-phone-repair-1'), {
    ownerId: user.uid,
    storeId,
    title: 'إصلاح الهواتف الذكية وتغيير الشاشات والبطاريات',
    description: 'خدمة صيانة سريعة ومضمونة لجميع أنواع الهواتف: تغيير الشاشة، البطارية، مدخل الشحن، وفك المشاكل البرمجية بأسعار مناسبة.',
    priceType: 'negotiable',
    priceMad: 0,
    images: [images.repairService],
    categoryId: 'cat-repair',
    providerName: 'ورشة النور للصيانة',
    contactPhone: phone || '+212600000000',
    whatsappNumber: phone || '+212600000000',
    area: 'مركز سيدي الزوين',
    workingHours: 'من الاثنين إلى السبت، 09:00 - 20:00',
    status: 'published',
    isFeatured: true,
    viewsCount: 0,
    ratingAvg: 0,
    ratingCount: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  await batch.commit();
}
