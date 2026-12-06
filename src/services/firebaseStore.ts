import { signInWithPopup, signOut, User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../firebase';
import {
  CustomerOrder,
  DeliveryMethod,
  FragranceGender,
  FragranceSeason,
  OrderStatus,
  PerfumeProduct,
  WilayaShipping,
} from '../types/ontology';

export const ADMIN_EMAIL = 'carismahouse.contact@gmail.com';

export interface PersistedBagItem {
  id: string;
  product_id: string;
  name: string;
  variant: string;
  volume_ml: number;
  is_decant: boolean;
  price: number;
  image: string;
  qty: number;
}

export interface PersistedOrder extends CustomerOrder {
  id: string;
  orderNumber: string;
  itemsSummary: string;
}

export interface CodCheckoutPayload {
  customer_name: string;
  phone_number: string;
  wilaya_code: string;
  commune: string;
  delivery_method: DeliveryMethod;
  subtotal_dzd: number;
  shipping_cost_dzd: number;
  total_cod_dzd: number;
}

function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 120);
  return cleaned || 'item';
}

export async function checkIsAdminUser(user: User | null): Promise<boolean> {
  if (!user || !user.emailVerified) return false;
  if (user.email?.toLowerCase() === ADMIN_EMAIL) return true;
  try {
    const adminSnap = await getDoc(doc(db, 'admins', user.uid));
    return adminSnap.exists();
  } catch {
    return false;
  }
}

export async function ensureUserProfileExists(user: User): Promise<void> {
  const userPath = `users/${user.uid}`;
  const userRef = doc(db, 'users', user.uid);
  const displayName = (
    user.displayName ||
    user.email?.split('@')[0] ||
    'عميل CARISMA HOUSE'
  ).slice(0, 120);
  const email = (user.email || '').slice(0, 160);

  try {
    const existingSnap = await getDoc(userRef);
    if (!existingSnap.exists()) {
      await setDoc(userRef, {
        uid: user.uid,
        displayName,
        email,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(userRef, {
        displayName,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }
}

export async function signInWithGoogleAndSyncProfile(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  const user = result.user;
  await ensureUserProfileExists(user);
  return user;
}

export async function signOutAccount(): Promise<void> {
  await signOut(auth);
}

export function subscribeToCatalogProducts(
  onProducts: (products: PerfumeProduct[]) => void
): () => void {
  const productsPath = 'products';
  return onSnapshot(
    collection(db, 'products'),
    (snapshot) => {
      if (snapshot.empty) {
        onProducts([]);
        return;
      }
      const next: PerfumeProduct[] = snapshot.docs.map((d) => {
        const data = d.data();
        const rawGender = String(data.gender || 'UNISEX').toUpperCase();
        const gender: FragranceGender =
          rawGender === 'MEN' || rawGender === 'WOMEN' ? rawGender : 'UNISEX';
        const rawSeason = String(data.season || 'ALL_YEAR').toUpperCase();
        const season: FragranceSeason =
          rawSeason === 'SUMMER' || rawSeason === 'WINTER'
            ? rawSeason
            : 'ALL_YEAR';

        const notesObj = (data.notes || {}) as Record<string, unknown>;
        return {
          id: String(data.id || d.id),
          name: String(data.name || ''),
          brand: String(data.brand || ''),
          description_ar: String(data.description_ar || ''),
          description_fr: String(data.description_fr || ''),
          gender,
          season,
          notes: {
            top: Array.isArray(notesObj.top)
              ? notesObj.top.map(String)
              : ['Bergamot'],
            heart: Array.isArray(notesObj.heart)
              ? notesObj.heart.map(String)
              : ['Lavender'],
            base: Array.isArray(notesObj.base)
              ? notesObj.base.map(String)
              : ['Amber'],
          },
          variants: Array.isArray(data.variants)
            ? data.variants.map((v: Record<string, unknown>) => ({
                volume_ml: Number(v.volume_ml || 10),
                is_decant: Boolean(v.is_decant),
                price_dzd: Number(v.price_dzd || 0),
                stock: Number(v.stock || 0),
              }))
            : [],
          image_url: String(data.image_url || ''),
        };
      });
      onProducts(next);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, productsPath);
    }
  );
}

export function subscribeToShippingRates(
  onRates: (rates: WilayaShipping[]) => void
): () => void {
  const ratesPath = 'shipping_rates';
  return onSnapshot(
    collection(db, 'shipping_rates'),
    (snapshot) => {
      if (snapshot.empty) {
        onRates([]);
        return;
      }
      const next: WilayaShipping[] = snapshot.docs
        .map((d) => {
          const data = d.data();
          return {
            code: String(data.code || d.id),
            name_ar: String(data.name_ar || ''),
            name_fr: String(data.name_fr || ''),
            home_delivery_dzd: Number(data.home_delivery_dzd || 0),
            desk_delivery_dzd: Number(data.desk_delivery_dzd || 0),
            is_active: data.is_active !== false,
          };
        })
        .sort((a, b) => a.code.localeCompare(b.code));
      onRates(next);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, ratesPath);
    }
  );
}

export async function saveProductAsAdmin(product: PerfumeProduct): Promise<void> {
  const productId = sanitizeId(product.id);
  const path = `products/${productId}`;
  const docRef = doc(db, 'products', productId);

  const payload = {
    id: productId,
    name: product.name.trim().slice(0, 160),
    brand: product.brand.trim().slice(0, 120),
    description_ar: product.description_ar.trim().slice(0, 1200),
    description_fr: product.description_fr.trim().slice(0, 1200),
    gender: product.gender,
    season: product.season,
    notes: {
      top: product.notes.top.slice(0, 12).map((n) => n.slice(0, 60)),
      heart: product.notes.heart.slice(0, 12).map((n) => n.slice(0, 60)),
      base: product.notes.base.slice(0, 12).map((n) => n.slice(0, 60)),
    },
    variants: product.variants.slice(0, 12).map((v) => ({
      volume_ml: Math.min(500, Math.max(1, Math.round(v.volume_ml))),
      is_decant: Boolean(v.is_decant),
      price_dzd: Math.min(5000000, Math.max(1, Math.round(v.price_dzd))),
      stock: Math.min(10000, Math.max(0, Math.round(v.stock))),
    })),
    image_url: product.image_url.trim().slice(0, 500),
    updatedAt: serverTimestamp(),
  };

  try {
    const snap = await getDoc(docRef);
    if (snap.exists()) {
      await updateDoc(docRef, {
        name: payload.name,
        brand: payload.brand,
        description_ar: payload.description_ar,
        description_fr: payload.description_fr,
        gender: payload.gender,
        season: payload.season,
        notes: payload.notes,
        variants: payload.variants,
        image_url: payload.image_url,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(docRef, payload);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveShippingRateAsAdmin(
  rate: WilayaShipping
): Promise<void> {
  const docId = rate.code.trim().padStart(2, '0').slice(0, 2);
  const path = `shipping_rates/${docId}`;
  const docRef = doc(db, 'shipping_rates', docId);

  const payload = {
    code: docId,
    name_ar: rate.name_ar.trim().slice(0, 120),
    name_fr: rate.name_fr.trim().slice(0, 120),
    home_delivery_dzd: Math.min(
      20000,
      Math.max(0, Math.round(rate.home_delivery_dzd))
    ),
    desk_delivery_dzd: Math.min(
      20000,
      Math.max(0, Math.round(rate.desk_delivery_dzd))
    ),
    is_active: Boolean(rate.is_active),
    updatedAt: serverTimestamp(),
  };

  try {
    const snap = await getDoc(docRef);
    if (snap.exists()) {
      await updateDoc(docRef, {
        name_ar: payload.name_ar,
        name_fr: payload.name_fr,
        home_delivery_dzd: payload.home_delivery_dzd,
        desk_delivery_dzd: payload.desk_delivery_dzd,
        is_active: payload.is_active,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(docRef, payload);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function seedStoreDataAsAdmin(
  products: PerfumeProduct[],
  rates: WilayaShipping[]
): Promise<void> {
  await Promise.all([
    ...products.map((p) => saveProductAsAdmin(p)),
    ...rates.map((r) => saveShippingRateAsAdmin(r)),
  ]);
}

export interface SwarmSeedResult {
  products: PerfumeProduct[];
  wilayas: WilayaShipping[];
  generatedAt: number;
}

export async function generateSwarmSeedAsAdmin(
  user: User,
  mode: 'all' | 'logistics' | 'perfumery',
  promptFocus: string
): Promise<SwarmSeedResult> {
  const idToken = await user.getIdToken();
  const response = await fetch('/api/admin/generate-seed', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify({
      mode,
      promptFocus: promptFocus.trim().slice(0, 300),
    }),
  });

  const payload = (await response.json()) as {
    error?: string;
    products?: PerfumeProduct[];
    wilayas?: WilayaShipping[];
    generatedAt?: number;
  };

  if (!response.ok) {
    throw new Error(
      payload.error || 'تعذر تشغيل سرب التوليد بالذكاء الاصطناعي.'
    );
  }

  return {
    products: Array.isArray(payload.products) ? payload.products : [],
    wilayas: Array.isArray(payload.wilayas) ? payload.wilayas : [],
    generatedAt: Number(payload.generatedAt || Date.now()),
  };
}

export function subscribeToUserBag(
  uid: string,
  onItems: (items: PersistedBagItem[]) => void
): () => void {
  const bagPath = `users/${uid}/bag`;
  const q = query(collection(db, 'users', uid, 'bag'), where('userId', '==', uid));

  return onSnapshot(
    q,
    (snapshot) => {
      const next: PersistedBagItem[] = snapshot.docs.map((d) => {
        const data = d.data();
        const productId = String(data.productId || d.id);
        return {
          id: productId,
          product_id: productId,
          name: String(data.name || ''),
          variant: String(data.variant || ''),
          volume_ml: Number(data.volume_ml || 100),
          is_decant: Boolean(data.is_decant),
          price: Number(data.price || 0),
          image: String(data.image || ''),
          qty: Number(data.qty || 1),
        };
      });
      onItems(next);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, bagPath);
    }
  );
}

export async function saveBagItemToFirestore(
  uid: string,
  item: PersistedBagItem
): Promise<void> {
  const docId = sanitizeId(item.id);
  const itemPath = `users/${uid}/bag/${docId}`;
  const itemRef = doc(db, 'users', uid, 'bag', docId);
  const safeVolume = Math.min(500, Math.max(1, Number(item.volume_ml) || 100));
  const safePrice = Math.min(5000000, Math.max(1, Number(item.price) || 1));
  const safeQty = Math.min(50, Math.max(1, Number(item.qty) || 1));

  try {
    const snap = await getDoc(itemRef);
    if (snap.exists()) {
      await updateDoc(itemRef, {
        qty: safeQty,
        variant: item.variant.slice(0, 160),
        volume_ml: safeVolume,
        is_decant: Boolean(item.is_decant),
        price: safePrice,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(itemRef, {
        userId: uid,
        productId: docId,
        name: item.name.slice(0, 160),
        variant: item.variant.slice(0, 160),
        volume_ml: safeVolume,
        is_decant: Boolean(item.is_decant),
        price: safePrice,
        qty: safeQty,
        image: item.image.slice(0, 300),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, itemPath);
  }
}

export async function removeBagItemFromFirestore(
  uid: string,
  productId: string
): Promise<void> {
  const docId = sanitizeId(productId);
  const itemPath = `users/${uid}/bag/${docId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'bag', docId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, itemPath);
  }
}

function mapOrderSnapshotDoc(
  docId: string,
  data: Record<string, unknown>
): PersistedOrder {
  const rawStatus = String(data.status || 'PENDING').toUpperCase();
  const status: OrderStatus =
    rawStatus === 'CONFIRMED' ||
    rawStatus === 'SHIPPED' ||
    rawStatus === 'DELIVERED' ||
    rawStatus === 'RETURNED'
      ? rawStatus
      : 'PENDING';

  const deliveryMethod: DeliveryMethod =
    data.delivery_method === 'STOP_DESK' ? 'STOP_DESK' : 'HOME';

  return {
    id: docId,
    orderNumber: String(data.orderNumber || docId),
    customer_name: String(
      data.customer_name || data.customerName || 'عميل CARISMA HOUSE'
    ),
    phone_number: String(data.phone_number || ''),
    wilaya_code: String(data.wilaya_code || '16'),
    commune: String(data.commune || ''),
    delivery_method: deliveryMethod,
    items: Array.isArray(data.items)
      ? (data.items as CustomerOrder['items'])
      : [],
    itemsSummary: String(data.itemsSummary || ''),
    subtotal_dzd: Number(data.subtotal_dzd ?? data.totalAmount ?? 0),
    shipping_cost_dzd: Number(data.shipping_cost_dzd ?? 0),
    total_cod_dzd: Number(data.total_cod_dzd ?? data.totalAmount ?? 0),
    status,
    created_at: Number(data.created_at || 0),
  };
}

export function subscribeToUserOrders(
  uid: string,
  onOrders: (orders: PersistedOrder[]) => void
): () => void {
  const ordersPath = 'orders';
  const q = query(collection(db, 'orders'), where('userId', '==', uid));

  return onSnapshot(
    q,
    (snapshot) => {
      const next: PersistedOrder[] = snapshot.docs
        .map((d) => mapOrderSnapshotDoc(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => b.created_at - a.created_at);
      onOrders(next);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, ordersPath);
    }
  );
}

export function subscribeToAllOrdersAsAdmin(
  onOrders: (orders: PersistedOrder[]) => void
): () => void {
  const ordersPath = 'orders';
  return onSnapshot(
    collection(db, 'orders'),
    (snapshot) => {
      const next: PersistedOrder[] = snapshot.docs
        .map((d) => mapOrderSnapshotDoc(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => b.created_at - a.created_at);
      onOrders(next);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, ordersPath);
    }
  );
}

export async function updateOrderStatusAsAdmin(
  orderId: string,
  status: OrderStatus
): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    await updateDoc(doc(db, 'orders', orderId), { status });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function placeOrderInFirestore(
  user: User,
  items: PersistedBagItem[],
  checkout: CodCheckoutPayload
): Promise<string> {
  const orderNumber = `CH-${Math.floor(1000 + Math.random() * 8999)}`;
  const orderId = `${orderNumber}-${Date.now()}`;
  const orderPath = `orders/${orderId}`;

  const sanitizedItems = items.slice(0, 50).map((item) => ({
    product_id: sanitizeId(item.product_id || item.id),
    product_name: item.name.slice(0, 160),
    volume_ml: Math.min(500, Math.max(1, Number(item.volume_ml) || 100)),
    quantity: Math.min(50, Math.max(1, Number(item.qty) || 1)),
    unit_price_dzd: Math.min(5000000, Math.max(1, Number(item.price) || 1)),
  }));

  const itemsSummary = sanitizedItems
    .map(
      (item) =>
        `${item.product_name} · ${item.volume_ml}ml (${item.quantity}x)`
    )
    .join(' · ')
    .slice(0, 1200);

  const customerName = checkout.customer_name.trim().slice(0, 120);
  const customerEmail = (user.email || '').slice(0, 160);
  const subtotal = Math.max(1, Math.round(checkout.subtotal_dzd));
  const shippingCost = Math.max(0, Math.round(checkout.shipping_cost_dzd));
  const totalCod = subtotal + shippingCost;

  try {
    await setDoc(doc(db, 'orders', orderId), {
      orderNumber,
      userId: user.uid,
      customer_name: customerName,
      customerEmail,
      phone_number: checkout.phone_number.trim(),
      wilaya_code: checkout.wilaya_code.trim(),
      commune: checkout.commune.trim().slice(0, 120),
      delivery_method: checkout.delivery_method,
      items: sanitizedItems,
      itemsSummary,
      subtotal_dzd: subtotal,
      shipping_cost_dzd: shippingCost,
      total_cod_dzd: totalCod,
      status: 'PENDING' as OrderStatus,
      created_at: Date.now(),
      createdAt: serverTimestamp(),
    });

    await Promise.all(
      items.map((item) => removeBagItemFromFirestore(user.uid, item.id))
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, orderPath);
  }

  return orderNumber;
}

export async function saveNewsletterSubscription(
  user: User,
  email: string
): Promise<void> {
  const subPath = `newsletter_subscribers/${user.uid}`;
  const subRef = doc(db, 'newsletter_subscribers', user.uid);
  const cleanEmail = email.trim().slice(0, 160);

  try {
    const snap = await getDoc(subRef);
    if (!snap.exists()) {
      await setDoc(subRef, {
        userId: user.uid,
        email: cleanEmail,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(subRef, {
        email: cleanEmail,
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, subPath);
  }
}
