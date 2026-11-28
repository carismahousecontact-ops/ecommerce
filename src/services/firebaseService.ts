import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth'
import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Timestamp,
} from 'firebase/firestore'
import { auth, db } from '../firebase'

export interface Product {
  id: string
  nameAr: string
  price: number
  description: string
  image: string
  inStock?: boolean
  sortOrder?: number
}

export interface CartItem {
  id: string
  nameAr: string
  price: number
  qty: number
}

export interface CheckoutForm {
  name: string
  phone: string
  address: string
}

export interface OrderRecord {
  id: string
  uid: string
  customerName: string
  phone: string
  address: string
  items: CartItem[]
  total: number
  paymentMethod: 'COD'
  status: string
  createdAt?: Timestamp | null
}

export interface UserProfile {
  uid: string
  email: string
  displayName?: string
  phone?: string
  address?: string
  role: 'customer' | 'admin'
}

export const DEFAULT_PRODUCTS: Product[] = [
  {
    id: '1',
    nameAr: 'الساعة الكلاسيكية',
    price: 899,
    description: 'تصميم خالد',
    image: 'https://images.unsplash.com/photo-1524592094714-0f0654e20314?w=400',
    inStock: true,
    sortOrder: 1,
  },
  {
    id: '2',
    nameAr: 'الحزام الجلدي',
    price: 249,
    description: 'جلد طبيعي فاخر',
    image: 'https://images.unsplash.com/photo-1624222247344-550fb605bf28?w=400',
    inStock: true,
    sortOrder: 2,
  },
  {
    id: '3',
    nameAr: 'المحفظة اليومية',
    price: 199,
    description: 'رفيعة وعملية',
    image: 'https://images.unsplash.com/photo-1627123424574-724758594e93?w=400',
    inStock: true,
    sortOrder: 3,
  },
]

const AUTH_ERROR_MESSAGES: Record<string, string> = {
  'auth/email-already-in-use': 'هذا البريد الإلكتروني مسجل مسبقاً. يمكنك تسجيل الدخول بدلاً من ذلك.',
  'auth/invalid-credential': 'البريد الإلكتروني أو كلمة المرور غير صحيحة.',
  'auth/wrong-password': 'كلمة المرور غير صحيحة.',
  'auth/user-not-found': 'لا يوجد حساب مرتبط بهذا البريد الإلكتروني.',
  'auth/weak-password': 'كلمة المرور ضعيفة، يجب أن تكون 6 أحرف على الأقل.',
  'auth/invalid-email': 'صيغة البريد الإلكتروني غير صالحة.',
  'auth/too-many-requests': 'محاولات كثيرة متكررة، يرجى الانتظار قليلاً ثم إعادة المحاولة.',
  'auth/network-request-failed': 'تعذر الاتصال بالشبكة، تحقق من اتصالك بالإنترنت.',
}

/** Converts a Firebase error into a user-friendly Arabic message. */
export function getFirebaseErrorMessage(error: unknown, fallback = 'حدث خطأ غير متوقع، يرجى المحاولة لاحقاً.'): string {
  if (typeof error === 'object' && error !== null && 'code' in error) {
    const code = String((error as { code: unknown }).code)
    if (AUTH_ERROR_MESSAGES[code]) {
      return AUTH_ERROR_MESSAGES[code]
    }
    if (code === 'permission-denied') {
      return 'ليس لديك صلاحية لتنفيذ هذه العملية.'
    }
  }
  return fallback
}

/** Ensures a Firestore user document exists for the signed-in user. */
export async function ensureUserProfile(user: User, displayNameOverride?: string): Promise<void> {
  const userRef = doc(db, 'users', user.uid)
  const snap = await getDoc(userRef)
  if (snap.exists()) return

  const email = user.email?.trim()
  if (!email) return

  const cleanName = (displayNameOverride ?? user.displayName ?? '').trim().slice(0, 80)
  const payload: Record<string, unknown> = {
    uid: user.uid,
    email,
    role: 'customer',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  }
  if (cleanName.length >= 1) {
    payload.displayName = cleanName
  }

  await setDoc(userRef, payload)
}

/** Registers a new user with email and password and initializes their Firestore profile. */
export async function registerWithEmail(
  email: string,
  password: string,
  displayName?: string,
): Promise<User> {
  const credential = await createUserWithEmailAndPassword(auth, email.trim(), password)
  const cleanName = displayName?.trim().slice(0, 80) ?? ''
  if (cleanName.length > 0) {
    await updateProfile(credential.user, { displayName: cleanName })
  }
  await ensureUserProfile(credential.user, cleanName)
  return credential.user
}

/** Signs in an existing user with email and password. */
export async function loginWithEmail(email: string, password: string): Promise<User> {
  const credential = await signInWithEmailAndPassword(auth, email.trim(), password)
  await ensureUserProfile(credential.user)
  return credential.user
}

/** Signs out the current user. */
export async function logoutUser(): Promise<void> {
  await signOut(auth)
}

/** Subscribes to Firebase Authentication state changes. */
export function subscribeToAuth(callback: (user: User | null) => void): () => void {
  return onAuthStateChanged(auth, callback)
}

/** Fetches the current user's Firestore profile if available. */
export async function fetchUserProfile(uid: string): Promise<UserProfile | null> {
  const snap = await getDoc(doc(db, 'users', uid))
  if (!snap.exists()) return null
  return snap.data() as UserProfile
}

/** Fetches products from Firestore; returns DEFAULT_PRODUCTS if the collection is empty. */
export async function fetchProductsFromFirestore(): Promise<Product[]> {
  const snapshot = await getDocs(collection(db, 'products'))
  if (snapshot.empty) {
    return DEFAULT_PRODUCTS
  }
  const items = snapshot.docs.map((d) => ({
    id: d.id,
    ...(d.data() as Omit<Product, 'id'>),
  }))
  return items.sort((a, b) => (a.sortOrder ?? 999) - (b.sortOrder ?? 999))
}

/** Creates a new COD order in Firestore and updates saved customer contact fields. */
export async function submitOrder(
  uid: string,
  form: CheckoutForm,
  items: CartItem[],
  total: number,
): Promise<string> {
  const customerName = form.name.trim()
  const phone = form.phone.trim()
  const address = form.address.trim()

  const orderDoc = await addDoc(collection(db, 'orders'), {
    uid,
    customerName,
    phone,
    address,
    items,
    total,
    paymentMethod: 'COD',
    status: 'pending',
    createdAt: serverTimestamp(),
  })

  const userRef = doc(db, 'users', uid)
  const userSnap = await getDoc(userRef)
  if (userSnap.exists()) {
    const updates: Record<string, unknown> = {
      updatedAt: serverTimestamp(),
    }
    if (customerName.length >= 1 && customerName.length <= 80) updates.displayName = customerName
    if (phone.length >= 6 && phone.length <= 25) updates.phone = phone
    if (address.length >= 5 && address.length <= 300) updates.address = address
    await updateDoc(userRef, updates)
  }

  return orderDoc.id
}

/** Fetches all orders belonging to the signed-in user, newest first. */
export async function fetchUserOrders(uid: string): Promise<OrderRecord[]> {
  const q = query(
    collection(db, 'orders'),
    where('uid', '==', uid),
    orderBy('createdAt', 'desc'),
  )
  const snapshot = await getDocs(q)
  return snapshot.docs.map((d) => ({
    id: d.id,
    ...(d.data() as Omit<OrderRecord, 'id'>),
  }))
}
