import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { onAuthStateChanged, User } from 'firebase/auth';
import { auth } from './firebase';
import {
  checkIsAdminUser,
  ensureUserProfileExists,
  generateSwarmSeedAsAdmin,
  PersistedBagItem,
  PersistedOrder,
  placeOrderInFirestore,
  removeBagItemFromFirestore,
  saveBagItemToFirestore,
  saveNewsletterSubscription,
  saveProductAsAdmin,
  saveShippingRateAsAdmin,
  seedStoreDataAsAdmin,
  signInWithGoogleAndSyncProfile,
  signOutAccount,
  subscribeToAllOrdersAsAdmin,
  subscribeToCatalogProducts,
  subscribeToShippingRates,
  subscribeToUserBag,
  subscribeToUserOrders,
  SwarmSeedResult,
  updateOrderStatusAsAdmin,
} from './services/firebaseStore';
import {
  DeliveryMethod,
  FragranceGender,
  FragranceSeason,
  OrderStatus,
  PerfumeProduct,
  PerfumeVariant,
  WilayaShipping,
} from './types/ontology';
import { ALGERIA_WILAYAS, getCommunesForWilaya } from './data/algeriaWilayas';
import { PERFUME_PRODUCTS } from './data/perfumes';
import { initHeroCanvas } from './webgl/heroCanvas';
import { initSpecsCanvas } from './webgl/specsCanvas';

import sauvageElixirImg from './assets/images/perfume_sauvage_elixir_1795898513874.jpg';
import oudAmberImg from './assets/images/perfume_oud_amber_reserve_1795898514121.jpg';
import decantsImg from './assets/images/perfume_decant_atomizers_1795898514688.jpg';
import atelierCollectionImg from './assets/images/perfume_atelier_collection_1795907622414.jpg';

gsap.registerPlugin(ScrollTrigger);

const LOGO_SRC =
  '/assets/aistudio/Copper_monogram_on_black_background_2K_20261012011913_6d993721.jpg';
const LOGO_ICON_SRC = '/assets/aistudio/carisma_house_logo_00a8f650.jpeg';
const BLACK_SAND_CAMPAIGN_IMG =
  '/assets/aistudio/Man_standing_on_black_sand_2K_20261012052143.jpg_2K_20261026001904_a0dc4479.jpg';
const GIFT_EDITION_IMG =
  '/assets/aistudio/Businessman_standing_on_black_beach_2K_20261012030031_52669272.jpg';
const SUITE_ROBE_IMG =
  '/assets/aistudio/Businessman_standing_on_black_beach_2K_20261012035324_92c412c7.jpg';

type CollectionFilter =
  | 'ALL'
  | 'MEN'
  | 'WOMEN'
  | 'UNISEX'
  | 'WINTER'
  | 'SUMMER'
  | 'DECANT';
type PolicyKey = 'privacy' | 'shipping' | 'authenticity';

const FILTER_LABELS: { id: CollectionFilter; label: string }[] = [
  { id: 'ALL', label: 'الكل' },
  { id: 'MEN', label: 'رجالي' },
  { id: 'WOMEN', label: 'نسائي' },
  { id: 'UNISEX', label: 'للجنسين' },
  { id: 'WINTER', label: 'شتوي' },
  { id: 'SUMMER', label: 'صيفي' },
  { id: 'DECANT', label: 'تقسيمات Decants' },
];

const GENDER_AR: Record<FragranceGender, string> = {
  MEN: 'رجالي',
  WOMEN: 'نسائي',
  UNISEX: 'للجنسين',
};

const SEASON_AR: Record<FragranceSeason, string> = {
  WINTER: 'شتوي',
  SUMMER: 'صيفي',
  ALL_YEAR: 'لكل الفصول',
};

const ORDER_STATUS_AR: Record<OrderStatus, string> = {
  PENDING: 'قيد التأكيد',
  CONFIRMED: 'مؤكد',
  SHIPPED: 'في الشحن',
  DELIVERED: 'تم التسليم',
  RETURNED: 'روتور (مرتجع)',
};

const HERO_SPOTLIGHTS = [
  {
    id: 'elixir',
    label: 'عطور مركزة',
    dot: '#C98E72',
    image: sauvageElixirImg,
    title: 'Dior Sauvage Elixir',
    sub: 'ثبات فائق لأكثر من 12 ساعة · متوفر بالتقسيم والعلبة الأصلية',
  },
  {
    id: 'decants',
    label: 'تقسيمات Decants',
    dot: '#A66E56',
    image: decantsImg,
    title: 'تقسيمات أصلية 10ml و 30ml',
    sub: 'سحب مباشر من الزجاجات الأصلية داخل قوارير زجاجية برأس نحاسي',
  },
  {
    id: 'oud',
    label: 'عطور النيش',
    dot: '#2D2A27',
    image: oudAmberImg,
    title: 'Oud Wood Reserve',
    sub: 'توليفة العود والهيل والعنبر الدافئ للمناسبات الرسمية',
  },
];

const SHOWCASE_STAGES = [
  {
    src: BLACK_SAND_CAMPAIGN_IMG,
    alt: 'حملة CARISMA HOUSE لثقافة الإهداء والتقدير',
    title: 'في التهادي.. أثرٌ لا يزول.',
    sub: 'تُصاغُ الهدايا والعطور لتكون لغةَ تقديرٍ صادقة؛ نفحةٌ تُقدَّم بحبٍّ وترافق لحظاتهم.',
  },
  {
    src: GIFT_EDITION_IMG,
    alt: 'تغليف هدايا CARISMA HOUSE الفاخر مع بطاقة نحاسية وشال كشمير عاجي على الرمال السوداء',
    title: 'أصالة مضمونة وتغليف موقّع',
    sub: 'عطور أصلية 100% بتغليف CARISMA HOUSE الملكي تصل إلى باب منزلك في 58 ولاية.',
  },
  {
    src: SUITE_ROBE_IMG,
    alt: 'روب استحمام فاخر من CARISMA HOUSE باللون الكحلي مع صندوق هدايا ومناشف قطنية في جناح مشمس',
    title: 'تقسيمات Decants قبل الاقتناء الكامل',
    sub: 'جرّب أفخم عطور النيش والديزاينر في أحجام 10ml و 30ml المسحوبة من العبوة الأصلية.',
  },
  {
    src: atelierCollectionImg,
    alt: 'مجموعة CARISMA HOUSE للعطور الأصلية والتقسيمات على الرخام الداكن',
    title: 'توقيع السهرة الرسمية',
    sub: 'توصيل سريع عبر Yalidine و ZR Express إلى المنزل أو مكتب Stop Desk.',
  },
];

const TESTIMONIALS = [
  {
    quote:
      'طلبت تقسيم 30ml من Dior Sauvage Elixir إلى باتنة، وصلني في يومين عبر Yalidine Stop Desk بتغليف أنيق وثبات خيالي يطابق العلبة الأصلية تماماً.',
    author: 'أمين بوزيدي',
    role: 'الجزائر · باتنة (05)',
  },
  {
    quote:
      'فكرة التقسيمات 10ml ممتازة لتجربة عطور النيش قبل شراء الزجاجة الكبيرة. Baccarat Rouge 540 و Oud Wood أصليان 100% والدفع عند الاستلام مريح جداً.',
    author: 'ياسين بن علي',
    role: 'الجزائر · وهران (31)',
  },
  {
    quote:
      'سرعة الرد والتوصيل إلى باب المنزل في الجزائر العاصمة مع تقديم احترافي يليق بالهدايا الراقية. تعامل راقٍ في أدق التفاصيل.',
    author: 'سفيان منصوري',
    role: 'الجزائر · الجزائر (16)',
  },
];

const POLICIES: Record<PolicyKey, { title: string; body: string }> = {
  privacy: {
    title: 'سياسة الخصوصية',
    body: 'تحترم دار CARISMA HOUSE خصوصية عملائها في الجزائر وتستخدم رقم الهاتف ومعلومات الولاية والبلدية حصرياً لتأكيد الطلبية وتوصيلها عبر شركات الشحن المعتمدة دون مشاركة بياناتك مع أي جهة غير مخوّلة.',
  },
  shipping: {
    title: 'التوصيل لـ 58 ولاية والروتور',
    body: 'نوفّر التوصيل إلى 58 ولاية عبر Yalidine و ZR Express خلال 24 إلى 72 ساعة سواء إلى المنزل (HOME) أو إلى أقرب مكتب توصيل (STOP DESK)، مع الدفع نقداً عند الاستلام بعد فحص الطرد.',
  },
  authenticity: {
    title: 'ضمان الأصالة 100%',
    body: 'جميع الزجاجات المغلفة وتقسيمات الـ Decants (10ml و 30ml) في CARISMA HOUSE مسحوبة ومضمونة 100% من عطور أصلية برمز الدفعة (Batch Code) دون أي تخفيف أو إضافات.',
  },
};

function formatDzd(value: number): string {
  return `${Math.round(value).toLocaleString('en-US')} د.ج`;
}

export default function App() {
  const [heroIdx, setHeroIdx] = useState<number>(0);
  const [activeFilter, setActiveFilter] = useState<CollectionFilter>('ALL');
  const [selectedVariants, setSelectedVariants] = useState<Record<string, number>>(() => {
    const initial: Record<string, number> = {};
    for (const item of PERFUME_PRODUCTS) {
      initial[item.id] = 0;
    }
    return initial;
  });

  // Interactive Lab / Featured Configurator State (#order)
  const [labProductId, setLabProductId] = useState<string>(PERFUME_PRODUCTS[0].id);
  const [labVariantIdx, setLabVariantIdx] = useState<number>(1);

  const [activeStage, setActiveStage] = useState<number>(0);
  const [captionBlur, setCaptionBlur] = useState<boolean>(false);
  const [splitPct, setSplitPct] = useState<number>(50);
  const [splitAnimate, setSplitAnimate] = useState<boolean>(false);

  const [bag, setBag] = useState<PersistedBagItem[]>([]);
  const [drawerOpen, setDrawerOpen] = useState<boolean>(false);
  const [orderReference, setOrderReference] = useState<string | null>(null);
  const [email, setEmail] = useState<string>('');
  const [newsletterMsg, setNewsletterMsg] = useState<string>('');
  const [activePolicy, setActivePolicy] = useState<PolicyKey | null>(null);

  // Live Firestore Catalog & Shipping Rates (with local defaults)
  const [catalogProducts, setCatalogProducts] =
    useState<PerfumeProduct[]>(PERFUME_PRODUCTS);
  const [shippingRates, setShippingRates] =
    useState<WilayaShipping[]>(ALGERIA_WILAYAS);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

  // Firebase Auth & Orders
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [authBusy, setAuthBusy] = useState<boolean>(false);
  const [authNotice, setAuthNotice] = useState<string>('');
  const [pastOrders, setPastOrders] = useState<PersistedOrder[]>([]);
  const [submittingOrder, setSubmittingOrder] = useState<boolean>(false);

  // Admin Console State (Only active for verified admin)
  const [isAdmin, setIsAdmin] = useState<boolean>(false);
  const [adminOpen, setAdminOpen] = useState<boolean>(false);
  const [adminTab, setAdminTab] = useState<
    'orders' | 'products' | 'shipping' | 'swarm'
  >('orders');
  const [adminOrders, setAdminOrders] = useState<PersistedOrder[]>([]);
  const [adminBusy, setAdminBusy] = useState<boolean>(false);
  const [adminMessage, setAdminMessage] = useState<string>('');
  const [swarmMode, setSwarmMode] = useState<'all' | 'perfumery' | 'logistics'>(
    'all'
  );
  const [swarmFocus, setSwarmFocus] = useState<string>('');
  const [swarmResult, setSwarmResult] = useState<SwarmSeedResult | null>(null);

  // Algerian COD Checkout Form State (CustomerOrder)
  const [customerName, setCustomerName] = useState<string>('');
  const [phoneNumber, setPhoneNumber] = useState<string>('');
  const [wilayaCode, setWilayaCode] = useState<string>('16');
  const [commune, setCommune] = useState<string>('الجزائر الوسطى');
  const [deliveryMethod, setDeliveryMethod] = useState<DeliveryMethod>('HOME');
  const [codError, setCodError] = useState<string>('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);

  const localBagRef = useRef<PersistedBagItem[]>([]);
  const heroCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const specsCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const heroStageRef = useRef<HTMLDivElement | null>(null);
  const tiltWrapRef = useRef<HTMLDivElement | null>(null);
  const shadowRef = useRef<HTMLDivElement | null>(null);
  const showcaseRef = useRef<HTMLElement | null>(null);
  const frameRefs = useRef<(HTMLElement | null)[]>([]);
  const bentoGridRef = useRef<HTMLDivElement | null>(null);
  const compWrapRef = useRef<HTMLDivElement | null>(null);
  const isDraggingRef = useRef<boolean>(false);
  const stageIdxRef = useRef<number>(0);
  const stageTimerRef = useRef<number | null>(null);
  const checkoutTimerRef = useRef<number | null>(null);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', 'dark');
  }, []);

  useEffect(() => {
    const prefersReduced = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    const cleanupHeroGl = initHeroCanvas(heroCanvasRef.current);
    const cleanupSpecsGl = initSpecsCanvas(specsCanvasRef.current);

    let lenis: Lenis | null = null;
    let lenisTicker: ((time: number) => void) | null = null;
    if (!prefersReduced) {
      lenis = new Lenis({
        duration: 1.15,
        easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        smoothWheel: true,
      });
      lenis.on('scroll', ScrollTrigger.update);
      lenisTicker = (time: number) => {
        lenis?.raf(time * 1000);
      };
      gsap.ticker.add(lenisTicker);
      gsap.ticker.lagSmoothing(0);
    }

    const heroStage = heroStageRef.current;
    let targetRotX = 0;
    let targetRotY = 0;
    let curRotX = 0;
    let curRotY = 0;
    let velX = 0;
    let velY = 0;
    let tiltTicker: (() => void) | null = null;

    const onHeroMove = (e: PointerEvent) => {
      if (!heroStage) return;
      const rect = heroStage.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / rect.width - 0.5;
      const ny = (e.clientY - rect.top) / rect.height - 0.5;
      targetRotY = nx * 12;
      targetRotX = -ny * 10;
    };
    const onHeroLeave = () => {
      targetRotX = 0;
      targetRotY = 0;
    };

    if (heroStage && tiltWrapRef.current && !prefersReduced) {
      heroStage.addEventListener('pointermove', onHeroMove);
      heroStage.addEventListener('pointerleave', onHeroLeave);
      tiltTicker = () => {
        const ax = (targetRotX - curRotX) * 0.08;
        const ay = (targetRotY - curRotY) * 0.08;
        velX = (velX + ax) * 0.82;
        velY = (velY + ay) * 0.82;
        curRotX += velX;
        curRotY += velY;
        if (tiltWrapRef.current) {
          tiltWrapRef.current.style.transform = `rotateX(${curRotX.toFixed(2)}deg) rotateY(${curRotY.toFixed(2)}deg)`;
        }
        if (shadowRef.current) {
          shadowRef.current.style.transform = `translateX(${(-curRotY * 1.4).toFixed(1)}px) scale(${1 - Math.abs(curRotX) * 0.01})`;
        }
      };
      gsap.ticker.add(tiltTicker);
    }

    const gsapCtx = gsap.context(() => {
      if (prefersReduced) return;

      const frames = frameRefs.current.filter(
        (el): el is HTMLElement => el !== null
      );
      if (showcaseRef.current && frames.length === 4) {
        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: showcaseRef.current,
            start: 'top top',
            end: '+=240%',
            pin: true,
            scrub: 0.65,
            onUpdate: (self: { progress: number }) => {
              const t = self.progress * 3.5;
              let nextIdx = 0;
              if (t >= 3.05) nextIdx = 3;
              else if (t >= 2.0) nextIdx = 2;
              else if (t >= 0.95) nextIdx = 1;

              if (nextIdx !== stageIdxRef.current) {
                stageIdxRef.current = nextIdx;
                setCaptionBlur(true);
                if (stageTimerRef.current !== null) {
                  window.clearTimeout(stageTimerRef.current);
                }
                stageTimerRef.current = window.setTimeout(() => {
                  stageTimerRef.current = null;
                  setActiveStage(nextIdx);
                  setCaptionBlur(false);
                }, 100);
              }
            },
          },
        });

        const wipeStarts = [0.25, 1.3, 2.35];
        frames.forEach((frame, i) => {
          if (i === 0) return;
          tl.fromTo(
            frame,
            { clipPath: 'inset(0 0 0 100%)' },
            { clipPath: 'inset(0 0 0 0%)', ease: 'none', duration: 0.8 },
            wipeStarts[i - 1]
          );
        });
        tl.set({}, {}, 3.5);
      }

      if (bentoGridRef.current) {
        gsap.from('.reveal-tile', {
          y: 28,
          scale: 0.97,
          opacity: 0,
          duration: 0.65,
          stagger: 0.09,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: bentoGridRef.current,
            start: 'top 82%',
            once: true,
          },
        });
      }
    });

    return () => {
      if (stageTimerRef.current !== null) {
        window.clearTimeout(stageTimerRef.current);
      }
      if (checkoutTimerRef.current !== null) {
        window.clearTimeout(checkoutTimerRef.current);
      }
      cleanupHeroGl();
      cleanupSpecsGl();
      gsapCtx.revert();
      if (tiltTicker) gsap.ticker.remove(tiltTicker);
      if (lenisTicker) gsap.ticker.remove(lenisTicker);
      lenis?.destroy();
      heroStage?.removeEventListener('pointermove', onHeroMove);
      heroStage?.removeEventListener('pointerleave', onHeroLeave);
    };
  }, []);

  useEffect(() => {
    localBagRef.current = bag;
  }, [bag]);

  useEffect(() => {
    const unsubProducts = subscribeToCatalogProducts((remoteProducts) => {
      if (remoteProducts.length > 0) {
        setCatalogProducts(remoteProducts);
      }
    });
    const unsubRates = subscribeToShippingRates((remoteRates) => {
      if (remoteRates.length > 0) {
        setShippingRates(remoteRates);
      }
    });
    return () => {
      unsubProducts();
      unsubRates();
    };
  }, []);

  useEffect(() => {
    let active = true;
    let unsubBag: (() => void) | null = null;
    let unsubOrders: (() => void) | null = null;
    let unsubAdminOrders: (() => void) | null = null;

    const unsubAuth = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      setAuthReady(true);

      if (unsubBag) {
        unsubBag();
        unsubBag = null;
      }
      if (unsubOrders) {
        unsubOrders();
        unsubOrders = null;
      }
      if (unsubAdminOrders) {
        unsubAdminOrders();
        unsubAdminOrders = null;
      }

      if (user) {
        if (user.email && !email) {
          setEmail(user.email);
        }
        if (user.displayName && !customerName) {
          setCustomerName(user.displayName);
        }
        void (async () => {
          try {
            await ensureUserProfileExists(user);
            if (!active) return;

            const adminStatus = await checkIsAdminUser(user);
            if (!active) return;
            setIsAdmin(adminStatus);

            if (adminStatus) {
              unsubAdminOrders = subscribeToAllOrdersAsAdmin((allOrders) => {
                setAdminOrders(allOrders);
              });
            } else {
              setAdminOrders([]);
              setAdminOpen(false);
            }

            const pendingLocal = localBagRef.current;
            if (pendingLocal.length > 0) {
              await Promise.all(
                pendingLocal.map((item) => saveBagItemToFirestore(user.uid, item))
              );
            }
            if (!active) return;

            unsubBag = subscribeToUserBag(user.uid, (remoteItems) => {
              setBag(remoteItems);
            });

            unsubOrders = subscribeToUserOrders(user.uid, (orders) => {
              setPastOrders(orders);
            });
          } catch {
            if (active) {
              setAuthNotice('تعذر مزامنة السلة مع قاعدة البيانات. يرجى المحاولة مجدداً.');
            }
          }
        })();
      } else {
        setPastOrders([]);
        setIsAdmin(false);
        setAdminOrders([]);
        setAdminOpen(false);
      }
    });

    return () => {
      active = false;
      unsubAuth();
      if (unsubBag) unsubBag();
      if (unsubOrders) unsubOrders();
      if (unsubAdminOrders) unsubAdminOrders();
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (drawerOpen) setDrawerOpen(false);
        if (activePolicy) setActivePolicy(null);
        if (adminOpen) setAdminOpen(false);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [drawerOpen, activePolicy, adminOpen]);

  const selectStage = (idx: number) => {
    stageIdxRef.current = idx;
    setCaptionBlur(true);
    if (stageTimerRef.current !== null) {
      window.clearTimeout(stageTimerRef.current);
    }
    stageTimerRef.current = window.setTimeout(() => {
      stageTimerRef.current = null;
      setActiveStage(idx);
      setCaptionBlur(false);
    }, 100);
    frameRefs.current.forEach((frame, i) => {
      if (!frame) return;
      frame.style.clipPath =
        i <= idx ? 'inset(0 0 0 0%)' : 'inset(0 0 0 100%)';
    });
  };

  const updateSplit = (pct: number, animate: boolean) => {
    const clamped = Math.max(0, Math.min(100, pct));
    setSplitAnimate(animate);
    setSplitPct(clamped);
  };

  const handleCompPointerDown = (e: {
    currentTarget: HTMLDivElement;
    pointerId: number;
    clientX: number;
  }) => {
    isDraggingRef.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    const rect = e.currentTarget.getBoundingClientRect();
    updateSplit(((e.clientX - rect.left) / rect.width) * 100, false);
  };

  const handleCompPointerMove = (e: {
    currentTarget: HTMLDivElement;
    clientX: number;
  }) => {
    if (!isDraggingRef.current) return;
    const rect = e.currentTarget.getBoundingClientRect();
    updateSplit(((e.clientX - rect.left) / rect.width) * 100, false);
  };

  const handleCompPointerUp = () => {
    isDraggingRef.current = false;
  };

  const handleGoogleSignIn = async (): Promise<User | null> => {
    setAuthBusy(true);
    setAuthNotice('');
    try {
      const signedInUser = await signInWithGoogleAndSyncProfile();
      return signedInUser;
    } catch {
      setAuthNotice('تعذر إتمام تسجيل الدخول عبر Google. يرجى المحاولة مرة أخرى.');
      return null;
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    setAuthBusy(true);
    setAuthNotice('');
    try {
      await signOutAccount();
      setBag([]);
      setOrderReference(null);
    } finally {
      setAuthBusy(false);
    }
  };

  const addPerfumeVariantToBag = (
    product: PerfumeProduct,
    variant: PerfumeVariant
  ) => {
    if (variant.stock <= 0) return;
    setOrderReference(null);
    setAuthNotice('');
    setCodError('');

    const itemKey = `${product.id}-${variant.volume_ml}ml-${variant.is_decant ? 'decant' : 'orig'}`;
    const variantLabel = `${variant.volume_ml}ml · ${
      variant.is_decant ? 'تقسيم Decant' : 'علبة أصلية مغلفة'
    }`;

    const existing = bag.find((item) => item.id === itemKey);
    const nextItem: PersistedBagItem = existing
      ? {
          ...existing,
          qty: Math.min(Math.min(50, variant.stock), existing.qty + 1),
        }
      : {
          id: itemKey,
          product_id: product.id,
          name: product.name,
          variant: variantLabel,
          volume_ml: variant.volume_ml,
          is_decant: variant.is_decant,
          price: variant.price_dzd,
          image: product.image_url,
          qty: 1,
        };

    if (currentUser) {
      void saveBagItemToFirestore(currentUser.uid, nextItem);
    } else {
      setBag((prev) => {
        const idx = prev.findIndex((item) => item.id === itemKey);
        if (idx >= 0) {
          const next = [...prev];
          next[idx] = nextItem;
          return next;
        }
        return [...prev, nextItem];
      });
    }
    setDrawerOpen(true);
  };

  const updateBagQty = (idx: number, delta: number) => {
    setOrderReference(null);
    const target = bag[idx];
    if (!target) return;
    const updatedQty = target.qty + delta;

    if (currentUser) {
      if (updatedQty <= 0) {
        void removeBagItemFromFirestore(currentUser.uid, target.id);
      } else {
        void saveBagItemToFirestore(currentUser.uid, {
          ...target,
          qty: Math.min(50, updatedQty),
        });
      }
      return;
    }

    setBag((prev) => {
      const next = [...prev];
      if (updatedQty <= 0) {
        next.splice(idx, 1);
      } else {
        next[idx] = { ...next[idx], qty: Math.min(50, updatedQty) };
      }
      return next;
    });
  };

  const activeWilayas = useMemo(() => {
    const enabled = shippingRates.filter((w) => w.is_active);
    return enabled.length > 0 ? enabled : shippingRates;
  }, [shippingRates]);

  const selectedWilaya = useMemo(
    () =>
      activeWilayas.find((w) => w.code === wilayaCode) ||
      activeWilayas[15] ||
      activeWilayas[0],
    [activeWilayas, wilayaCode]
  );

  const suggestedCommunes = useMemo(
    () => getCommunesForWilaya(selectedWilaya.code),
    [selectedWilaya.code]
  );

  const shippingCostDzd =
    deliveryMethod === 'HOME'
      ? selectedWilaya.home_delivery_dzd
      : selectedWilaya.desk_delivery_dzd;

  const subtotalDzd = bag.reduce((sum, item) => sum + item.price * item.qty, 0);
  const totalCodDzd = subtotalDzd > 0 ? subtotalDzd + shippingCostDzd : 0;
  const totalQty = bag.reduce((sum, item) => sum + item.qty, 0);

  const handleWilayaChange = (nextCode: string) => {
    setWilayaCode(nextCode);
    const nextCommunes = getCommunesForWilaya(nextCode);
    if (nextCommunes.length > 0) {
      setCommune(nextCommunes[0]);
    }
  };

  const handleCheckoutSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (orderReference || submittingOrder || bag.length === 0) return;

    setCodError('');
    setAuthNotice('');

    const cleanName = customerName.trim();
    const cleanPhone = phoneNumber.replace(/\s+/g, '').trim();
    const cleanCommune = commune.trim();

    if (cleanName.length < 3) {
      setCodError('يرجى إدخال الاسم الكامل للمستلم.');
      return;
    }
    if (!/^(05|06|07)[0-9]{8}$/.test(cleanPhone)) {
      setCodError(
        'رقم الهاتف الجزائري غير صحيح؛ يجب أن يبدأ بـ 05 أو 06 أو 07 ويتكوّن من 10 أرقام.'
      );
      return;
    }
    if (!cleanCommune) {
      setCodError('يرجى تحديد البلدية لإتمام التوصيل.');
      return;
    }

    let activeUser = currentUser;
    if (!activeUser) {
      activeUser = await handleGoogleSignIn();
      if (!activeUser) return;
    }

    setSubmittingOrder(true);
    try {
      const refNumber = await placeOrderInFirestore(activeUser, bag, {
        customer_name: cleanName,
        phone_number: cleanPhone,
        wilaya_code: selectedWilaya.code,
        commune: cleanCommune,
        delivery_method: deliveryMethod,
        subtotal_dzd: subtotalDzd,
        shipping_cost_dzd: shippingCostDzd,
        total_cod_dzd: totalCodDzd,
      });
      setOrderReference(refNumber);
      setBag([]);
    } catch {
      setAuthNotice('تعذر حفظ الطلب في قاعدة البيانات. يرجى المحاولة مجدداً.');
    } finally {
      setSubmittingOrder(false);
    }
  };

  const handleNewsletterSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed || !trimmed.includes('@')) {
      setNewsletterMsg('يرجى إدخال بريد إلكتروني صحيح.');
      return;
    }

    let activeUser = currentUser;
    if (!activeUser) {
      activeUser = await handleGoogleSignIn();
      if (!activeUser) {
        setNewsletterMsg('يرجى تسجيل الدخول بحساب Google لتأكيد الاشتراك.');
        return;
      }
    }

    try {
      await saveNewsletterSubscription(activeUser, trimmed);
      setNewsletterMsg(
        'تم تسجيل اشتراكك في القائمة الخاصة لـ CARISMA HOUSE وحفظه في حسابك.'
      );
      setEmail('');
    } catch {
      setNewsletterMsg('تعذر حفظ الاشتراك حالياً، يرجى المحاولة لاحقاً.');
    }
  };

  const handleAdminSeedStore = async () => {
    if (!isAdmin || adminBusy) return;
    setAdminBusy(true);
    setAdminMessage('');
    try {
      await seedStoreDataAsAdmin(catalogProducts, shippingRates);
      setAdminMessage('تمت مزامنة العطور وأسعار التوصيل الـ 58 ولاية في Firestore بنجاح.');
    } catch {
      setAdminMessage('تعذر مزامنة البيانات؛ تأكد من صلاحية حساب الأدمن.');
    } finally {
      setAdminBusy(false);
    }
  };

  const handleAdminUpdateOrderStatus = async (
    orderId: string,
    nextStatus: OrderStatus
  ) => {
    if (!isAdmin) return;
    setAdminMessage('');
    try {
      await updateOrderStatusAsAdmin(orderId, nextStatus);
      setAdminMessage(`تم تحديث حالة الطلبية إلى ${ORDER_STATUS_AR[nextStatus]}.`);
    } catch {
      setAdminMessage('تعذر تحديث حالة الطلبية.');
    }
  };

  const handleAdminSaveProduct = async (product: PerfumeProduct) => {
    if (!isAdmin || adminBusy) return;
    setAdminBusy(true);
    setAdminMessage('');
    try {
      await saveProductAsAdmin(product);
      setAdminMessage(`تم حفظ ${product.name} في Firestore بنجاح.`);
    } catch {
      setAdminMessage('تعذر حفظ تعديلات العطر.');
    } finally {
      setAdminBusy(false);
    }
  };

  const handleAdminSaveShippingRate = async (rate: WilayaShipping) => {
    if (!isAdmin || adminBusy) return;
    setAdminBusy(true);
    setAdminMessage('');
    try {
      await saveShippingRateAsAdmin(rate);
      setAdminMessage(`تم تحديث تسعيرة ولاية ${rate.name_ar} (${rate.code}).`);
    } catch {
      setAdminMessage('تعذر تحديث تسعيرة الولاية.');
    } finally {
      setAdminBusy(false);
    }
  };

  const handleRunSwarmAgents = async () => {
    if (!isAdmin || !currentUser || adminBusy) return;
    setAdminBusy(true);
    setAdminMessage('');
    try {
      const result = await generateSwarmSeedAsAdmin(
        currentUser,
        swarmMode,
        swarmFocus
      );
      setSwarmResult(result);
      setAdminMessage(
        `تم التوليد بنجاح عبر سرب الوكلاء: ${result.wilayas.length} ولاية و ${result.products.length} عطور.`
      );
    } catch (error) {
      setAdminMessage(
        error instanceof Error
          ? error.message
          : 'تعذر تشغيل سرب التوليد بالذكاء الاصطناعي.'
      );
    } finally {
      setAdminBusy(false);
    }
  };

  const handleApplySwarmToFirestore = async () => {
    if (!isAdmin || !swarmResult || adminBusy) return;
    setAdminBusy(true);
    setAdminMessage('');
    try {
      const nextProducts =
        swarmResult.products.length > 0 ? swarmResult.products : catalogProducts;
      const nextRates =
        swarmResult.wilayas.length > 0 ? swarmResult.wilayas : shippingRates;
      await seedStoreDataAsAdmin(swarmResult.products, swarmResult.wilayas);
      if (swarmResult.products.length > 0) setCatalogProducts(nextProducts);
      if (swarmResult.wilayas.length > 0) setShippingRates(nextRates);
      setAdminMessage('تم اعتماد بيانات السرب وحفظها في Firestore بنجاح.');
    } catch {
      setAdminMessage('تعذر حفظ البيانات المولّدة في Firestore.');
    } finally {
      setAdminBusy(false);
    }
  };

  const handleDownloadSeedJson = () => {
    const sourceProducts =
      swarmResult && swarmResult.products.length > 0
        ? swarmResult.products
        : catalogProducts;
    const sourceWilayas =
      swarmResult && swarmResult.wilayas.length > 0
        ? swarmResult.wilayas
        : shippingRates;

    const finalDatabase = {
      shipping_rates: {
        algeria_58: sourceWilayas,
      },
      products: Object.fromEntries(sourceProducts.map((p) => [p.id, p])),
    };

    const blob = new Blob([JSON.stringify(finalDatabase, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'seed_data.json';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const filteredProducts = useMemo(() => {
    switch (activeFilter) {
      case 'MEN':
      case 'WOMEN':
      case 'UNISEX':
        return catalogProducts.filter((p) => p.gender === activeFilter);
      case 'WINTER':
      case 'SUMMER':
        return catalogProducts.filter(
          (p) => p.season === activeFilter || p.season === 'ALL_YEAR'
        );
      case 'DECANT':
        return catalogProducts.filter((p) =>
          p.variants.some((v) => v.is_decant && v.stock > 0)
        );
      default:
        return catalogProducts;
    }
  }, [activeFilter, catalogProducts]);

  const activeLabProduct =
    catalogProducts.find((p) => p.id === labProductId) || catalogProducts[0];
  const safeLabVariantIdx = Math.min(
    labVariantIdx,
    activeLabProduct.variants.length - 1
  );
  const activeLabVariant = activeLabProduct.variants[safeLabVariantIdx];
  const activeHeroSpotlight = HERO_SPOTLIGHTS[heroIdx];

  return (
    <>
      <div className="grain-overlay" aria-hidden="true" />
      <canvas
        ref={heroCanvasRef}
        id="hero-gl-canvas"
        className="hero-canvas"
        aria-hidden="true"
      />

      {/* Top Navigation Bar (Strict 3-Zone Contract) */}
      <header className="site-header" id="site-header">
        <div className="container header-inner">
          <a href="#hero" className="brand-lockup" aria-label="CARISMA HOUSE الرئيسية">
            <span className="brand-monogram-frame">
              <img
                src={LOGO_ICON_SRC}
                alt="شعار CH — CARISMA HOUSE"
                className="brand-monogram-thumb"
                referrerPolicy="no-referrer"
              />
            </span>
            <span className="brand-wordmark">CARISMA HOUSE</span>
          </a>

          <nav className="header-nav" aria-label="التنقل الرئيسي">
            <a href="#collection" className="nav-link">
              العطور والتقسيمات
            </a>
            <a href="#showcase" className="nav-link">
              الاستعراض
            </a>
            <a href="#order" className="nav-link">
              اختر حجمك
            </a>
            <a href="#story" className="nav-link">
              فلسفتنا
            </a>
          </nav>

          <div className="header-actions">
            {isAdmin && (
              <button
                type="button"
                className="admin-trigger-btn"
                onClick={() => setAdminOpen(true)}
              >
                لوحة الإدارة
              </button>
            )}
            <button
              type="button"
              className="bag-trigger"
              id="bag-trigger"
              aria-label="فتح سلة التسوق"
              onClick={() => setDrawerOpen(true)}
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 256 256"
                fill="none"
                aria-hidden="true"
              >
                <rect
                  x="32"
                  y="72"
                  width="192"
                  height="144"
                  rx="16"
                  stroke="currentColor"
                  strokeWidth="18"
                />
                <path
                  d="M88 72V64a40 40 0 0 1 80 0v8"
                  stroke="currentColor"
                  strokeWidth="18"
                  strokeLinecap="round"
                />
              </svg>
              <span>السلة</span>
              <span className="bag-count" id="bag-count">
                {totalQty}
              </span>
            </button>
            <button
              type="button"
              className={`mobile-menu-toggle ${mobileMenuOpen ? 'is-active' : ''}`}
              aria-label={mobileMenuOpen ? 'إغلاق القائمة' : 'فتح القائمة الرئيسية'}
              aria-expanded={mobileMenuOpen}
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            >
              <span className="hamburger-line" />
              <span className="hamburger-line" />
              <span className="hamburger-line" />
            </button>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        <div
          className={`mobile-nav-backdrop ${mobileMenuOpen ? 'is-open' : ''}`}
          aria-hidden="true"
          onClick={() => setMobileMenuOpen(false)}
        />
        <nav
          className={`mobile-nav-panel ${mobileMenuOpen ? 'is-open' : ''}`}
          aria-label="القائمة المتنقلة"
        >
          <div className="mobile-nav-header">
            <span className="mobile-nav-title">أقسام المتجر</span>
            <button
              type="button"
              className="mobile-nav-close"
              aria-label="إغلاق القائمة"
              onClick={() => setMobileMenuOpen(false)}
            >
              ✕
            </button>
          </div>
          <div className="mobile-nav-links">
            <a
              href="#collection"
              className="mobile-nav-item"
              onClick={() => setMobileMenuOpen(false)}
            >
              <span className="mobile-nav-bullet">✦</span>
              <span>العطور والتقسيمات (Decants)</span>
            </a>
            <a
              href="#showcase"
              className="mobile-nav-item"
              onClick={() => setMobileMenuOpen(false)}
            >
              <span className="mobile-nav-bullet">✦</span>
              <span>الاستعراض المقارن</span>
            </a>
            <a
              href="#order"
              className="mobile-nav-item"
              onClick={() => setMobileMenuOpen(false)}
            >
              <span className="mobile-nav-bullet">✦</span>
              <span>حاسبة الطلب والتوصيل</span>
            </a>
            <a
              href="#story"
              className="mobile-nav-item"
              onClick={() => setMobileMenuOpen(false)}
            >
              <span className="mobile-nav-bullet">✦</span>
              <span>فلسفة الدار</span>
            </a>
          </div>
          <div className="mobile-nav-footer">
            <button
              type="button"
              className="btn btn-primary mobile-nav-btn"
              onClick={() => {
                setMobileMenuOpen(false);
                setDrawerOpen(true);
              }}
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 256 256"
                fill="none"
                aria-hidden="true"
              >
                <rect
                  x="32"
                  y="72"
                  width="192"
                  height="144"
                  rx="16"
                  stroke="currentColor"
                  strokeWidth="18"
                />
                <path
                  d="M88 72V64a40 40 0 0 1 80 0v8"
                  stroke="currentColor"
                  strokeWidth="18"
                  strokeLinecap="round"
                />
              </svg>
              <span>فتح السلة ({totalQty})</span>
            </button>
            {isAdmin && (
              <button
                type="button"
                className="btn btn-ghost mobile-nav-btn"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setAdminOpen(true);
                }}
              >
                لوحة الإدارة
              </button>
            )}
            <div className="mobile-nav-badge">
              توصيل لـ 58 ولاية جزائرية • الدفع عند الاستلام
            </div>
          </div>
        </nav>
      </header>

      <main>
        {/* SECTION 1: Asymmetric Split Hero */}
        <section id="hero" className="hero">
          <div className="container hero-grid">
            <div className="hero-copy">
              <span className="eyebrow-brand">CARISMA HOUSE ALGERIA</span>
              <h1 className="hero-title">حضورٌ يتجاوز الحدود في كل رشة.</h1>
              <p className="hero-sub">
                دار العطور الأصلية والتقسيمات الفاخرة (Decants) في الجزائر. اقتنِ
                عبوات نيش وديزاينر مغلفة أو جرّب أحجام 10ml و 30ml مع توصيل
                سريع لـ 58 ولاية والدفع نقداً عند الاستلام.
              </p>

              <div className="hero-actions">
                <a href="#collection" className="btn btn-primary">
                  تصفح العطور والتقسيمات
                </a>
                <a href="#order" className="btn btn-ghost">
                  صمّم طلبك الآن
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 256 256"
                    fill="none"
                    aria-hidden="true"
                  >
                    <line
                      x1="192"
                      y1="128"
                      x2="64"
                      y2="128"
                      stroke="currentColor"
                      strokeWidth="20"
                      strokeLinecap="round"
                    />
                    <polyline
                      points="112 80 64 128 112 176"
                      stroke="currentColor"
                      strokeWidth="20"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </a>
              </div>

              <div className="hero-meta-strip">
                <span>عطور أصلية 100%</span>
                <span aria-hidden="true">·</span>
                <span>تقسيمات 10ml / 30ml</span>
                <span aria-hidden="true">·</span>
                <span>توصيل 58 ولاية · الدفع عند الاستلام</span>
              </div>
            </div>

            <div className="hero-stage" ref={heroStageRef} id="hero-stage">
              <div
                className="flask-tilt-wrap"
                ref={tiltWrapRef}
                id="flask-tilt-wrap"
              >
                <img
                  src={activeHeroSpotlight.image}
                  alt={activeHeroSpotlight.title}
                  className="hero-portrait-img"
                  referrerPolicy="no-referrer"
                />
                <div className="hero-portrait-scrim" aria-hidden="true" />
                <div className="hero-portrait-caption">
                  <div>
                    <div className="hero-portrait-title">
                      {activeHeroSpotlight.title}
                    </div>
                    <div className="hero-portrait-sub">
                      {activeHeroSpotlight.sub}
                    </div>
                  </div>
                </div>
              </div>
              <div className="flask-shadow" ref={shadowRef} aria-hidden="true" />

              <div
                className="hero-swatches"
                role="radiogroup"
                aria-label="استعراض تفاصيل المجموعة"
              >
                {HERO_SPOTLIGHTS.map((item, idx) => {
                  const isActive = heroIdx === idx;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="radio"
                      className={`swatch-btn${isActive ? ' is-active' : ''}`}
                      aria-checked={isActive}
                      onClick={() => setHeroIdx(idx)}
                    >
                      <span
                        className="swatch-dot"
                        style={{ background: item.dot }}
                      />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 2: Pinned 4-Angle Environmental Showcase */}
        <section id="showcase" ref={showcaseRef} className="showcase-pin">
          <div className="showcase-viewport" id="showcase-viewport">
            <div className="showcase-frames" id="showcase-frames">
              {SHOWCASE_STAGES.map((stage, i) => (
                <figure
                  key={stage.title}
                  ref={(el: HTMLElement | null) => {
                    frameRefs.current[i] = el;
                  }}
                  className={`showcase-frame${i === 0 ? ' is-active' : ''}`}
                  data-index={i}
                >
                  <img
                    src={stage.src}
                    alt={stage.alt}
                    className="showcase-img"
                    referrerPolicy="no-referrer"
                  />
                </figure>
              ))}
            </div>

            <div className="showcase-hud">
              <div
                className={`showcase-caption${captionBlur ? ' is-blurring' : ''}`}
                id="showcase-caption"
              >
                <h2 className="caption-title" id="caption-title">
                  {SHOWCASE_STAGES[activeStage].title}
                </h2>
                <p className="caption-sub" id="caption-sub">
                  {SHOWCASE_STAGES[activeStage].sub}
                </p>
              </div>

              <div
                className="showcase-dots"
                role="tablist"
                aria-label="محاور العرض"
              >
                {SHOWCASE_STAGES.map((stage, i) => (
                  <button
                    key={stage.title}
                    type="button"
                    role="tab"
                    aria-selected={activeStage === i}
                    className={`stage-dot${activeStage === i ? ' is-active' : ''}`}
                    aria-label={stage.title}
                    onClick={() => selectStage(i)}
                  />
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 3: Perfumes & Decants Collection */}
        <section id="collection" className="collection-section">
          <div className="container">
            <div className="collection-header">
              <div>
                <span className="eyebrow-brand">HAUTE PARFUMERIE & DECANTS</span>
                <h2 className="section-title">العطور الأصلية والتقسيمات</h2>
                <p className="section-sub">
                  اختر الحجم المناسب لكل عطر بين التقسيم العملي (10ml / 30ml)
                  والزجاجة الأصلية المغلفة بأسعار الدينار الجزائري.
                </p>
              </div>

              <div
                className="filter-tabs"
                role="tablist"
                aria-label="تصفية العطور"
              >
                {FILTER_LABELS.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={activeFilter === tab.id}
                    className={`filter-tab${activeFilter === tab.id ? ' is-active' : ''}`}
                    onClick={() => setActiveFilter(tab.id)}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="products-grid">
              {filteredProducts.map((product) => {
                const selectedIdx = Math.min(
                  selectedVariants[product.id] ?? 0,
                  product.variants.length - 1
                );
                const activeVariant = product.variants[selectedIdx];

                return (
                  <article key={product.id} className="product-card">
                    <div className="product-media">
                      {brokenImages[product.id] ? (
                        <div className="media-fallback" aria-label={product.name}>
                          <span className="media-fallback-brand">{product.brand}</span>
                          <span className="media-fallback-title" dir="ltr">
                            {product.name}
                          </span>
                        </div>
                      ) : (
                        <img
                          src={product.image_url}
                          alt={`${product.brand} ${product.name}`}
                          className="product-img"
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setBrokenImages((prev) => ({
                              ...prev,
                              [product.id]: true,
                            }))
                          }
                        />
                      )}
                    </div>
                    <div className="product-body">
                      <div className="product-meta">
                        <span>{product.brand}</span>
                        <span aria-hidden="true">·</span>
                        <span>{GENDER_AR[product.gender]}</span>
                        <span aria-hidden="true">·</span>
                        <span>{SEASON_AR[product.season]}</span>
                      </div>

                      <h3 className="product-title" dir="ltr">
                        {product.name}
                      </h3>

                      <p className="product-desc">{product.description_ar}</p>
                      <p className="product-fr-desc">{product.description_fr}</p>

                      <div className="perfume-notes-row">
                        <div className="perfume-note-line">
                          <span className="perfume-note-label">الافتتاحية</span>
                          <span>{product.notes.top.join(' · ')}</span>
                        </div>
                        <div className="perfume-note-line">
                          <span className="perfume-note-label">القلب</span>
                          <span>{product.notes.heart.join(' · ')}</span>
                        </div>
                        <div className="perfume-note-line">
                          <span className="perfume-note-label">القاعدة</span>
                          <span>{product.notes.base.join(' · ')}</span>
                        </div>
                      </div>

                      <div
                        className="variant-selector-row"
                        role="group"
                        aria-label={`أحجام ${product.name}`}
                      >
                        {product.variants.map((variant, vIdx) => (
                          <button
                            key={`${product.id}-${variant.volume_ml}-${variant.is_decant}`}
                            type="button"
                            disabled={variant.stock <= 0}
                            className={`variant-btn${
                              selectedIdx === vIdx ? ' is-active' : ''
                            }`}
                            onClick={() =>
                              setSelectedVariants((prev) => ({
                                ...prev,
                                [product.id]: vIdx,
                              }))
                            }
                          >
                            <span>
                              {variant.volume_ml}ml{' '}
                              {variant.is_decant ? 'تقسيم' : 'أصلي'}
                            </span>
                            <span className="variant-btn-price">
                              {variant.price_dzd.toLocaleString('en-US')} د.ج
                            </span>
                          </button>
                        ))}
                      </div>

                      <div className="variant-status-line">
                        <span>
                          {activeVariant.is_decant
                            ? 'تقسيم مسحوب من الزجاجة الأصلية (Decant)'
                            : 'علبة أصلية مغلفة بالكامل'}
                        </span>
                        <span className="tabular-nums">
                          متوفر: {activeVariant.stock}
                        </span>
                      </div>

                      <div className="product-footer">
                        <div className="product-price">
                          {activeVariant.price_dzd.toLocaleString('en-US')}
                          <span className="product-currency">د.ج</span>
                        </div>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          disabled={activeVariant.stock <= 0}
                          onClick={() =>
                            addPerfumeVariantToBag(product, activeVariant)
                          }
                        >
                          أضف إلى السلة
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* SECTION 4: Interactive Comparison Slider */}
        <section id="craft-compare" className="thermal-section">
          <div className="container thermal-grid">
            <div
              className="comparison-wrap"
              dir="ltr"
              ref={compWrapRef}
              id="comparison-wrap"
              onPointerDown={handleCompPointerDown}
              onPointerMove={handleCompPointerMove}
              onPointerUp={handleCompPointerUp}
              onPointerCancel={handleCompPointerUp}
            >
              <div className="comparison-layer">
                <img
                  src={SUITE_ROBE_IMG}
                  alt="جناح الإقامة الصباحي مع صندوق هدايا CARISMA HOUSE"
                  className="comparison-img"
                  referrerPolicy="no-referrer"
                />
              </div>

              <div
                className="comparison-layer comparison-cold"
                id="comparison-cold"
                style={{
                  clipPath: `inset(0 ${100 - splitPct}% 0 0)`,
                  transition: splitAnimate
                    ? 'clip-path 380ms var(--ease-out)'
                    : 'none',
                }}
              >
                <img
                  src={GIFT_EDITION_IMG}
                  alt="تغليف CARISMA HOUSE على الرمال البركانية السوداء"
                  className="comparison-img"
                  referrerPolicy="no-referrer"
                />
              </div>

              <div
                className={`comparison-handle${
                  splitPct <= 2 || splitPct >= 98 ? ' is-edge' : ''
                }`}
                id="comparison-handle"
                role="slider"
                tabIndex={0}
                aria-label="مقارنة بين إصدار الرمال السوداء وإشراقة الجناح الصباحي"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(splitPct)}
                style={{
                  left: `clamp(22px, ${splitPct}%, calc(100% - 22px))`,
                  transition: splitAnimate
                    ? 'left 380ms var(--ease-out)'
                    : 'none',
                }}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowLeft') updateSplit(splitPct - 8, true);
                  if (e.key === 'ArrowRight') updateSplit(splitPct + 8, true);
                }}
              >
                <div className="handle-line" />
                <div className="handle-knob">
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 256 256"
                    fill="none"
                    aria-hidden="true"
                  >
                    <polyline
                      points="176 144 208 176 176 208"
                      stroke="currentColor"
                      strokeWidth="20"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <line
                      x1="48"
                      y1="176"
                      x2="208"
                      y2="176"
                      stroke="currentColor"
                      strokeWidth="20"
                      strokeLinecap="round"
                    />
                    <polyline
                      points="80 112 48 80 80 48"
                      stroke="currentColor"
                      strokeWidth="20"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <line
                      x1="208"
                      y1="80"
                      x2="48"
                      y2="80"
                      stroke="currentColor"
                      strokeWidth="20"
                      strokeLinecap="round"
                    />
                  </svg>
                </div>
              </div>
            </div>

            <div className="thermal-copy">
              <span className="eyebrow-brand">CURATED EXPERIENCE</span>
              <h2 className="section-title">بين غموض الساحل ودفء الجناح.</h2>
              <p className="section-sub">
                تصل طلبيات CARISMA HOUSE إلى جميع ولايات الجزائر الـ 58 بتغليف
                مبطّن يحفظ العطور الأصلية والتقسيمات الزجاجية من الحرارة والصدمات،
                مع خدمة التوصيل عبر Yalidine و ZR Express.
              </p>

              <div
                className="segmented-control"
                role="tablist"
                aria-label="عرض المقارنة"
              >
                <button
                  type="button"
                  role="tab"
                  className={`seg-btn${splitPct >= 98 ? ' is-active' : ''}`}
                  aria-selected={splitPct >= 98}
                  onClick={() => updateSplit(100, true)}
                >
                  إصدار الرمال السوداء
                </button>
                <button
                  type="button"
                  role="tab"
                  className={`seg-btn${splitPct <= 2 ? ' is-active' : ''}`}
                  aria-selected={splitPct <= 2}
                  onClick={() => updateSplit(0, true)}
                >
                  جناح الصباح الدافئ
                </button>
              </div>

              <div className="thermal-metrics">
                <div className="metric-item">
                  <span className="metric-value">58</span>
                  <span className="metric-label">ولاية جزائرية للتوصيل</span>
                </div>
                <div className="metric-item">
                  <span className="metric-value">100%</span>
                  <span className="metric-label">أصالة مضمونة ودفع عند الاستلام</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 5: Brand Story & Asymmetric 3-Tile Craft Bento */}
        <section id="story" className="bento-section">
          <div className="container">
            <div className="story-intro-grid">
              <div>
                <span className="eyebrow-brand">CARISMA HOUSE PHILOSOPHY</span>
                <h2 className="section-title">فلسفة العطر والأثر الباقي.</h2>
                <p className="section-sub">
                  ننتقي في CARISMA HOUSE عطور النيش والديزاينر الأصلية مع توفير
                  تقسيمات Decants (10ml و 30ml) في قوارير زجاجية معقّمة وبخاخات
                  نحاسية دقيقة لتمنحك حرية الاكتشاف قبل اقتناء العلبة الكاملة.
                </p>
              </div>

              <div className="story-monogram-card">
                <img
                  src={LOGO_SRC}
                  alt="شعار CARISMA HOUSE النحاسي المحفور على خلفية فحمية"
                  className="story-monogram-img"
                  referrerPolicy="no-referrer"
                />
              </div>
            </div>

            <div className="bento-grid" ref={bentoGridRef}>
              <article className="bento-tile bento-tall reveal-tile">
                <img
                  src={BLACK_SAND_CAMPAIGN_IMG}
                  alt="رسالة الإهداء من CARISMA HOUSE"
                  className="bento-img"
                  referrerPolicy="no-referrer"
                />
                <div className="bento-footer">
                  <h3 className="bento-title">تهادوا.. فالتقديرُ أسلوب.</h3>
                  <p className="bento-sub">
                    كل حقيبةٍ من CARISMA HOUSE تحمل رسالةَ ودٍّ وتفاصيل صُممت
                    لتُسعد من تحب
                  </p>
                </div>
              </article>

              <article className="bento-tile bento-top reveal-tile">
                <img
                  src={decantsImg}
                  alt="تقسيمات Decants من CARISMA HOUSE في قوارير زجاجية برؤوس نحاسية"
                  className="bento-img"
                  referrerPolicy="no-referrer"
                />
                <div className="bento-footer">
                  <h3 className="bento-title">تقسيمات Decants بأدق معايير السحب</h3>
                  <p className="bento-sub">
                    قوارير زجاجية معقمة تحافظ على نقاء النوتات العطرية وثباتها
                  </p>
                </div>
              </article>

              <article className="bento-tile bento-bottom reveal-tile">
                <canvas
                  ref={specsCanvasRef}
                  id="specs-gl-canvas"
                  className="specs-canvas"
                  aria-hidden="true"
                />
                <div className="bento-footer bento-footer-specs">
                  <div>
                    <h3 className="bento-title">بنية الهرم العطري الثلاثي</h3>
                    <p className="bento-sub">
                      الافتتاحية · القلب · القاعدة الثابتة (Base Notes)
                    </p>
                  </div>
                  <span className="spec-code-tag">EXTRAIT CH-01</span>
                </div>
              </article>
            </div>
          </div>
        </section>

        {/* SECTION 6: Interactive Fragrance & Decant Configurator */}
        <section id="order" className="order-section">
          <div className="container order-grid">
            <div className="order-preview" id="order-preview">
              <div className="order-plinth" aria-hidden="true" />
              <img
                src={activeLabProduct.image_url}
                alt={activeLabProduct.name}
                className="order-watch-img"
                id="order-watch-img"
                style={{
                  transform: `scale(${
                    activeLabVariant.is_decant ? 0.98 : 1.03
                  })`,
                }}
                referrerPolicy="no-referrer"
              />
            </div>

            <div className="order-panel">
              <span className="eyebrow-brand">FRAGRANCE & DECANT LAB</span>
              <h2 className="section-title" dir="ltr">
                {activeLabProduct.name}
              </h2>
              <p className="order-price" id="order-price">
                {formatDzd(activeLabVariant.price_dzd)}
              </p>

              <div className="config-group">
                <span className="config-label">اختر العطر</span>
                <div className="option-row" id="order-finish-row">
                  {catalogProducts.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      className={`pill-option${
                        labProductId === item.id ? ' is-active' : ''
                      }`}
                      onClick={() => {
                        setLabProductId(item.id);
                        setLabVariantIdx(0);
                      }}
                    >
                      {item.name}
                    </button>
                  ))}
                </div>
              </div>

              <div className="config-group">
                <span className="config-label">الحجم والتعبئة (أصلي أو Decant)</span>
                <div className="option-row" id="order-size-row">
                  {activeLabProduct.variants.map((variant, idx) => (
                    <button
                      key={`${activeLabProduct.id}-${variant.volume_ml}-${variant.is_decant}`}
                      type="button"
                      disabled={variant.stock <= 0}
                      className={`pill-option${
                        safeLabVariantIdx === idx ? ' is-active' : ''
                      }`}
                      onClick={() => setLabVariantIdx(idx)}
                    >
                      {variant.volume_ml}ml ·{' '}
                      {variant.is_decant ? 'تقسيم Decant' : 'علبة أصلية'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="spec-list">
                <div className="spec-row">
                  <span className="spec-key">الدار والفئة</span>
                  <span className="spec-val">
                    {activeLabProduct.brand} · {GENDER_AR[activeLabProduct.gender]} (
                    {SEASON_AR[activeLabProduct.season]})
                  </span>
                </div>
                <div className="spec-row">
                  <span className="spec-key">نوتات الثبات (القاعدة)</span>
                  <span className="spec-val">
                    {activeLabProduct.notes.base.join(' · ')}
                  </span>
                </div>
                <div className="spec-row">
                  <span className="spec-key">التوفر والدفع</span>
                  <span className="spec-val tabular-nums">
                    متوفر {activeLabVariant.stock} قطعة · الدفع عند الاستلام (COD)
                  </span>
                </div>
              </div>

              <button
                type="button"
                className="btn btn-primary btn-full"
                id="add-to-bag-btn"
                disabled={activeLabVariant.stock <= 0}
                onClick={() =>
                  addPerfumeVariantToBag(activeLabProduct, activeLabVariant)
                }
              >
                أضف إلى السلة — {formatDzd(activeLabVariant.price_dzd)}
              </button>
            </div>
          </div>
        </section>

        {/* SECTION 7: Testimonials */}
        <section id="testimonials" className="testimonials-section">
          <div className="container">
            <span className="eyebrow-brand">CLIENTELE ALGERIA</span>
            <h2 className="section-title">انطباعات عملائنا عبر الولايات</h2>

            <div className="testimonials-grid">
              {TESTIMONIALS.map((item) => (
                <article key={item.author} className="testimonial-card">
                  <p className="testimonial-quote">«{item.quote}»</p>
                  <div className="testimonial-author">
                    <span className="author-name">{item.author}</span>
                    <span className="author-role">{item.role}</span>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* SECTION 8: Newsletter CTA */}
        <section id="newsletter" className="newsletter-section">
          <div className="container">
            <div className="newsletter-box">
              <div>
                <span className="eyebrow-brand">PRIVATE INVITATION</span>
                <h2 className="section-title">القائمة الخاصة لـ CARISMA HOUSE</h2>
                <p className="section-sub">
                  كن أول من يعلم بوصول دفعات عطور النيش الجديدة والتقسيمات
                  المحدودة في الجزائر.
                </p>
              </div>

              <form className="newsletter-form" onSubmit={handleNewsletterSubmit} noValidate>
                <label htmlFor="newsletter-email" className="config-label">
                  البريد الإلكتروني
                </label>
                <div className="newsletter-input-row">
                  <input
                    id="newsletter-email"
                    type="email"
                    className="newsletter-input"
                    placeholder="name@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    dir="ltr"
                  />
                  <button type="submit" className="btn btn-primary">
                    اشترك الآن
                  </button>
                </div>
                {newsletterMsg && (
                  <p className="newsletter-feedback" role="status">
                    {newsletterMsg}
                  </p>
                )}
              </form>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="site-footer">
        <div className="container footer-inner">
          <span className="footer-brand">CARISMA HOUSE</span>

          <div className="footer-links">
            <button
              type="button"
              className="footer-policy-btn"
              onClick={() => setActivePolicy('shipping')}
            >
              التوصيل 58 ولاية
            </button>
            <button
              type="button"
              className="footer-policy-btn"
              onClick={() => setActivePolicy('authenticity')}
            >
              ضمان الأصالة
            </button>
            <button
              type="button"
              className="footer-policy-btn"
              onClick={() => setActivePolicy('privacy')}
            >
              سياسة الخصوصية
            </button>
          </div>

          <span className="tabular-nums">© 2026 CARISMA HOUSE</span>
        </div>
      </footer>

      {/* Backdrop for Drawer & Policy / Admin Modals */}
      <div
        className="drawer-backdrop"
        id="drawer-backdrop"
        hidden={!drawerOpen && !activePolicy && !adminOpen}
        onClick={() => {
          setDrawerOpen(false);
          setActivePolicy(null);
          setAdminOpen(false);
        }}
      />

      {/* Slide-Over Shopping Bag & Algerian COD Checkout Drawer */}
      <aside
        className="bag-drawer"
        id="bag-drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="drawer-title"
        hidden={!drawerOpen}
      >
        <div className="drawer-header">
          <h2 id="drawer-title" className="drawer-title">
            حقيبة المشتريات والدفع عند الاستلام
          </h2>
          <button
            type="button"
            className="icon-btn"
            id="drawer-close"
            aria-label="إغلاق السلة"
            onClick={() => setDrawerOpen(false)}
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 256 256"
              fill="none"
              aria-hidden="true"
            >
              <line
                x1="200"
                y1="56"
                x2="56"
                y2="200"
                stroke="currentColor"
                strokeWidth="20"
                strokeLinecap="round"
              />
              <line
                x1="200"
                y1="200"
                x2="56"
                y2="56"
                stroke="currentColor"
                strokeWidth="20"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </div>

        <div className="drawer-body" id="drawer-body">
          {/* Firebase Account Bar */}
          <div className="drawer-account-box">
            {currentUser ? (
              <div className="drawer-account-signed">
                <div className="drawer-account-info">
                  <span className="drawer-account-name">
                    {currentUser.displayName || 'عضو CARISMA HOUSE'}
                  </span>
                  <span className="drawer-account-email">{currentUser.email}</span>
                </div>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  disabled={authBusy}
                  onClick={handleSignOut}
                >
                  خروج
                </button>
              </div>
            ) : (
              <div className="drawer-account-guest">
                <span className="drawer-account-hint">
                  {authReady
                    ? 'سجّل الدخول بحساب Google لحفظ السلة ومتابعة طلبياتك'
                    : 'جارٍ التحقق من الجلسة...'}
                </span>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  disabled={!authReady || authBusy}
                  onClick={() => {
                    void handleGoogleSignIn();
                  }}
                >
                  {authBusy ? 'جارٍ الاتصال...' : 'دخول بحساب Google'}
                </button>
              </div>
            )}
            {authNotice && <p className="drawer-auth-notice">{authNotice}</p>}
          </div>

          {orderReference && (
            <div className="order-confirmation-note" role="status">
              تم تسجيل طلبيتك للدفع عند الاستلام بنجاح — رقم المرجع #
              {orderReference}
            </div>
          )}

          <div className="drawer-empty" id="drawer-empty" hidden={bag.length > 0}>
            <p>سلة المشتريات فارغة حالياً.</p>
            <a
              href="#collection"
              className="btn btn-primary btn-sm"
              onClick={() => setDrawerOpen(false)}
            >
              تصفح العطور والتقسيمات
            </a>
          </div>

          <div className="drawer-items" id="drawer-items" hidden={bag.length === 0}>
            {bag.map((item, idx) => (
              <div key={item.id} className="bag-item">
                <img
                  src={item.image}
                  alt={item.name}
                  className="bag-item-thumb"
                  referrerPolicy="no-referrer"
                />
                <div className="bag-item-info">
                  <div className="bag-item-name" dir="ltr">
                    {item.name}
                  </div>
                  <div className="bag-item-meta">
                    {item.variant} ·{' '}
                    <span className="tabular-nums">{formatDzd(item.price)}</span>
                  </div>
                  <div className="bag-qty-row">
                    <button
                      type="button"
                      className="qty-btn"
                      aria-label="إنقاص الكمية"
                      onClick={() => updateBagQty(idx, -1)}
                    >
                      -
                    </button>
                    <span className="bag-qty">{item.qty}</span>
                    <button
                      type="button"
                      className="qty-btn"
                      aria-label="زيادة الكمية"
                      onClick={() => updateBagQty(idx, 1)}
                    >
                      +
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Cash On Delivery Form (58 Wilayas) */}
          {bag.length > 0 && (
            <form
              id="cod-checkout-form"
              className="cod-form"
              onSubmit={handleCheckoutSubmit}
              noValidate
            >
              <h3 className="cod-form-title">بيانات التوصيل (الدفع عند الاستلام)</h3>

              <div className="cod-field">
                <label htmlFor="cod-name" className="cod-label">
                  الاسم واللقب
                </label>
                <input
                  id="cod-name"
                  type="text"
                  className="cod-input"
                  placeholder="مثال: أمين بوزيدي"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  required
                />
              </div>

              <div className="cod-field">
                <label htmlFor="cod-phone" className="cod-label">
                  رقم الهاتف (05 / 06 / 07)
                </label>
                <input
                  id="cod-phone"
                  type="tel"
                  className="cod-input tabular-nums"
                  placeholder="0550123456"
                  maxLength={10}
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  dir="ltr"
                  required
                />
              </div>

              <div className="cod-grid-2">
                <div className="cod-field">
                  <label htmlFor="cod-wilaya" className="cod-label">
                    الولاية (58 ولاية)
                  </label>
                  <select
                    id="cod-wilaya"
                    className="cod-select"
                    value={selectedWilaya.code}
                    onChange={(e) => handleWilayaChange(e.target.value)}
                  >
                    {activeWilayas.map((w) => (
                      <option key={w.code} value={w.code}>
                        {w.code} — {w.name_ar} ({w.name_fr})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="cod-field">
                  <label htmlFor="cod-commune" className="cod-label">
                    البلدية
                  </label>
                  <input
                    id="cod-commune"
                    type="text"
                    list="wilaya-communes-list"
                    className="cod-input"
                    placeholder="اكتب أو اختر البلدية"
                    value={commune}
                    onChange={(e) => setCommune(e.target.value)}
                    required
                  />
                  <datalist id="wilaya-communes-list">
                    {suggestedCommunes.map((c) => (
                      <option key={c} value={c} />
                    ))}
                  </datalist>
                </div>
              </div>

              <div className="cod-field">
                <span className="cod-label">طريقة التوصيل (Yalidine / ZR Express)</span>
                <div className="cod-delivery-toggle" role="radiogroup">
                  <button
                    type="button"
                    role="radio"
                    aria-checked={deliveryMethod === 'HOME'}
                    className={`cod-delivery-btn${
                      deliveryMethod === 'HOME' ? ' is-active' : ''
                    }`}
                    onClick={() => setDeliveryMethod('HOME')}
                  >
                    <span className="cod-delivery-name">توصيل للمنزل (HOME)</span>
                    <span className="cod-delivery-price">
                      {formatDzd(selectedWilaya.home_delivery_dzd)}
                    </span>
                  </button>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={deliveryMethod === 'STOP_DESK'}
                    className={`cod-delivery-btn${
                      deliveryMethod === 'STOP_DESK' ? ' is-active' : ''
                    }`}
                    onClick={() => setDeliveryMethod('STOP_DESK')}
                  >
                    <span className="cod-delivery-name">مكتب التوصيل (Stop Desk)</span>
                    <span className="cod-delivery-price">
                      {formatDzd(selectedWilaya.desk_delivery_dzd)}
                    </span>
                  </button>
                </div>
              </div>

              {codError && (
                <p className="cod-error-msg" role="alert">
                  {codError}
                </p>
              )}
            </form>
          )}

          {currentUser && pastOrders.length > 0 && (
            <div className="drawer-orders-section">
              <h3 className="drawer-orders-heading">طلبياتك المسجلة</h3>
              <div className="drawer-orders-list">
                {pastOrders.slice(0, 5).map((ord) => {
                  const ordWilaya = shippingRates.find(
                    (w) => w.code === ord.wilaya_code
                  );
                  return (
                    <div key={ord.id} className="drawer-order-row">
                      <div className="drawer-order-top">
                        <span className="tabular-nums drawer-order-num">
                          #{ord.orderNumber} · {ORDER_STATUS_AR[ord.status]}
                        </span>
                        <span className="tabular-nums drawer-order-total">
                          {formatDzd(ord.total_cod_dzd)}
                        </span>
                      </div>
                      <p className="drawer-order-summary">{ord.itemsSummary}</p>
                      <p className="drawer-order-meta-line">
                        {ordWilaya ? `${ordWilaya.code} ${ordWilaya.name_ar}` : ord.wilaya_code}
                        {ord.commune ? ` · ${ord.commune}` : ''} ·{' '}
                        {ord.delivery_method === 'STOP_DESK'
                          ? 'مكتب Stop Desk'
                          : 'توصيل للمنزل'}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <div className="drawer-footer" id="drawer-footer" hidden={bag.length === 0}>
          <div className="drawer-summary-breakdown">
            <div className="drawer-summary-line">
              <span>المجموع الفرعي</span>
              <span className="tabular-nums">{formatDzd(subtotalDzd)}</span>
            </div>
            <div className="drawer-summary-line">
              <span>
                التوصيل ({selectedWilaya.name_ar} ·{' '}
                {deliveryMethod === 'HOME' ? 'للمنزل' : 'Stop Desk'})
              </span>
              <span className="tabular-nums">{formatDzd(shippingCostDzd)}</span>
            </div>
          </div>

          <div className="drawer-total-row">
            <span>الإجمالي عند الاستلام</span>
            <span className="drawer-total" id="drawer-total">
              {formatDzd(totalCodDzd)}
            </span>
          </div>

          <button
            type="submit"
            form="cod-checkout-form"
            className="btn btn-primary btn-full"
            id="checkout-btn"
            disabled={Boolean(orderReference) || submittingOrder}
          >
            {submittingOrder
              ? 'جارٍ تسجيل الطلبية...'
              : orderReference
                ? 'تم تأكيد الطلبية'
                : currentUser
                  ? `تأكيد الطلب (${formatDzd(totalCodDzd)})`
                  : 'دخول بـ Google وتأكيد الطلب (COD)'}
          </button>
        </div>
      </aside>

      {/* Store Policy Modal */}
      {activePolicy && (
        <div
          className="policy-modal"
          role="dialog"
          aria-modal="true"
          aria-labelledby="policy-modal-title"
        >
          <div className="policy-modal-header">
            <h3 id="policy-modal-title" className="policy-modal-title">
              {POLICIES[activePolicy].title}
            </h3>
            <button
              type="button"
              className="icon-btn"
              aria-label="إغلاق"
              onClick={() => setActivePolicy(null)}
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 256 256"
                fill="none"
                aria-hidden="true"
              >
                <line
                  x1="200"
                  y1="56"
                  x2="56"
                  y2="200"
                  stroke="currentColor"
                  strokeWidth="20"
                  strokeLinecap="round"
                />
                <line
                  x1="200"
                  y1="200"
                  x2="56"
                  y2="56"
                  stroke="currentColor"
                  strokeWidth="20"
                  strokeLinecap="round"
                />
              </svg>
            </button>
          </div>
          <p className="policy-modal-body">{POLICIES[activePolicy].body}</p>
        </div>
      )}

      {/* Admin Console Modal (Verified Admin Only) */}
      {isAdmin && adminOpen && (
        <div
          className="admin-modal"
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-modal-title"
        >
          <div className="admin-modal-header">
            <h3 id="admin-modal-title" className="policy-modal-title">
              لوحة إدارة CARISMA HOUSE
            </h3>
            <button
              type="button"
              className="icon-btn"
              aria-label="إغلاق لوحة الإدارة"
              onClick={() => setAdminOpen(false)}
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 256 256"
                fill="none"
                aria-hidden="true"
              >
                <line
                  x1="200"
                  y1="56"
                  x2="56"
                  y2="200"
                  stroke="currentColor"
                  strokeWidth="20"
                  strokeLinecap="round"
                />
                <line
                  x1="200"
                  y1="200"
                  x2="56"
                  y2="56"
                  stroke="currentColor"
                  strokeWidth="20"
                  strokeLinecap="round"
                />
              </svg>
            </button>
          </div>

          <div className="admin-modal-toolbar">
            <div className="admin-tabs" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={adminTab === 'orders'}
                className={`filter-tab${adminTab === 'orders' ? ' is-active' : ''}`}
                onClick={() => setAdminTab('orders')}
              >
                الطلبيات ({adminOrders.length})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={adminTab === 'products'}
                className={`filter-tab${adminTab === 'products' ? ' is-active' : ''}`}
                onClick={() => setAdminTab('products')}
              >
                الكتالوج ({catalogProducts.length})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={adminTab === 'shipping'}
                className={`filter-tab${adminTab === 'shipping' ? ' is-active' : ''}`}
                onClick={() => setAdminTab('shipping')}
              >
                الولايات والتوصيل ({shippingRates.length})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={adminTab === 'swarm'}
                className={`filter-tab${adminTab === 'swarm' ? ' is-active' : ''}`}
                onClick={() => setAdminTab('swarm')}
              >
                توليد AI Swarm
              </button>
            </div>

            <button
              type="button"
              className="btn btn-primary btn-sm"
              disabled={adminBusy}
              onClick={() => {
                void handleAdminSeedStore();
              }}
            >
              {adminBusy
                ? 'جارٍ المزامنة...'
                : 'مزامنة الكتالوج والولايات في Firestore'}
            </button>
          </div>

          <div className="admin-modal-body">
            {adminMessage && (
              <div className="admin-status-note" role="status">
                {adminMessage}
              </div>
            )}

            {adminTab === 'orders' && (
              <>
                {adminOrders.length === 0 ? (
                  <p className="policy-modal-body">لا توجد طلبيات مسجلة حالياً.</p>
                ) : (
                  adminOrders.map((ord) => (
                    <div key={ord.id} className="admin-card">
                      <div className="admin-card-head">
                        <strong className="tabular-nums">
                          #{ord.orderNumber} · {ord.customer_name}
                        </strong>
                        <div className="admin-inline-controls">
                          <span className="tabular-nums drawer-order-total">
                            {formatDzd(ord.total_cod_dzd)}
                          </span>
                          <select
                            className="admin-select"
                            aria-label={`حالة الطلبية ${ord.orderNumber}`}
                            value={ord.status}
                            onChange={(e) => {
                              void handleAdminUpdateOrderStatus(
                                ord.id,
                                e.target.value as OrderStatus
                              );
                            }}
                          >
                            {(
                              [
                                'PENDING',
                                'CONFIRMED',
                                'SHIPPED',
                                'DELIVERED',
                                'RETURNED',
                              ] as OrderStatus[]
                            ).map((st) => (
                              <option key={st} value={st}>
                                {ORDER_STATUS_AR[st]}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                      <p className="drawer-order-summary">{ord.itemsSummary}</p>
                      <p className="drawer-order-meta-line tabular-nums">
                        الهاتف: {ord.phone_number} · الولاية: {ord.wilaya_code} (
                        {ord.commune}) ·{' '}
                        {ord.delivery_method === 'STOP_DESK'
                          ? 'Stop Desk'
                          : 'توصيل للمنزل'}
                      </p>
                    </div>
                  ))
                )}
              </>
            )}

            {adminTab === 'products' &&
              catalogProducts.map((prod) => (
                <div key={prod.id} className="admin-card">
                  <div className="admin-card-head">
                    <strong dir="ltr">{prod.name}</strong>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      disabled={adminBusy}
                      onClick={() => {
                        void handleAdminSaveProduct(prod);
                      }}
                    >
                      حفظ في Firestore
                    </button>
                  </div>
                  {prod.variants.map((variant, vIdx) => (
                    <div
                      key={`${prod.id}-${variant.volume_ml}-${variant.is_decant}`}
                      className="admin-inline-controls"
                    >
                      <span className="tabular-nums">
                        {variant.volume_ml}ml{' '}
                        {variant.is_decant ? '(تقسيم)' : '(أصلي)'}:
                      </span>
                      <label className="cod-label">
                        السعر (د.ج)
                        <input
                          type="number"
                          className="admin-mini-input"
                          value={variant.price_dzd}
                          onChange={(e) => {
                            const nextPrice = Math.max(1, Number(e.target.value) || 0);
                            setCatalogProducts((prev) =>
                              prev.map((item) =>
                                item.id === prod.id
                                  ? {
                                      ...item,
                                      variants: item.variants.map((v, idx) =>
                                        idx === vIdx
                                          ? { ...v, price_dzd: nextPrice }
                                          : v
                                      ),
                                    }
                                  : item
                              )
                            );
                          }}
                        />
                      </label>
                      <label className="cod-label">
                        المخزون
                        <input
                          type="number"
                          className="admin-mini-input"
                          value={variant.stock}
                          onChange={(e) => {
                            const nextStock = Math.max(0, Number(e.target.value) || 0);
                            setCatalogProducts((prev) =>
                              prev.map((item) =>
                                item.id === prod.id
                                  ? {
                                      ...item,
                                      variants: item.variants.map((v, idx) =>
                                        idx === vIdx
                                          ? { ...v, stock: nextStock }
                                          : v
                                      ),
                                    }
                                  : item
                              )
                            );
                          }}
                        />
                      </label>
                    </div>
                  ))}
                </div>
              ))}

            {adminTab === 'shipping' &&
              shippingRates.map((rate) => (
                <div key={rate.code} className="admin-card">
                  <div className="admin-card-head">
                    <strong className="tabular-nums">
                      {rate.code} — {rate.name_ar} ({rate.name_fr})
                    </strong>
                    <div className="admin-inline-controls">
                      <label className="cod-label">
                        للمنزل
                        <input
                          type="number"
                          className="admin-mini-input"
                          value={rate.home_delivery_dzd}
                          onChange={(e) => {
                            const nextHome = Math.max(0, Number(e.target.value) || 0);
                            setShippingRates((prev) =>
                              prev.map((r) =>
                                r.code === rate.code
                                  ? { ...r, home_delivery_dzd: nextHome }
                                  : r
                              )
                            );
                          }}
                        />
                      </label>
                      <label className="cod-label">
                        Stop Desk
                        <input
                          type="number"
                          className="admin-mini-input"
                          value={rate.desk_delivery_dzd}
                          onChange={(e) => {
                            const nextDesk = Math.max(0, Number(e.target.value) || 0);
                            setShippingRates((prev) =>
                              prev.map((r) =>
                                r.code === rate.code
                                  ? { ...r, desk_delivery_dzd: nextDesk }
                                  : r
                              )
                            );
                          }}
                        />
                      </label>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() =>
                          setShippingRates((prev) =>
                            prev.map((r) =>
                              r.code === rate.code
                                ? { ...r, is_active: !r.is_active }
                                : r
                            )
                          )
                        }
                      >
                        {rate.is_active ? 'مفعّل' : 'موقوف'}
                      </button>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        disabled={adminBusy}
                        onClick={() => {
                          void handleAdminSaveShippingRate(rate);
                        }}
                      >
                        حفظ
                      </button>
                    </div>
                  </div>
                </div>
              ))}

            {adminTab === 'swarm' && (
              <div className="admin-card">
                <div className="admin-card-head">
                  <strong>سرب الوكلاء المتخصص (Logistics + Perfumery)</strong>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={handleDownloadSeedJson}
                  >
                    تصدير seed_data.json
                  </button>
                </div>

                <p className="drawer-order-summary">
                  تشغيل وكيلي اللوجستيك (58 ولاية جزائرية) والعطور والتقسيمات
                  بالتوازي عبر Gemini لتحديث الكتالوج وأسعار التوصيل.
                </p>

                <div className="admin-inline-controls">
                  <select
                    className="admin-select"
                    aria-label="نطاق التوليد"
                    value={swarmMode}
                    onChange={(e) =>
                      setSwarmMode(
                        e.target.value as 'all' | 'perfumery' | 'logistics'
                      )
                    }
                  >
                    <option value="all">الكتالوج + الـ 58 ولاية معاً</option>
                    <option value="perfumery">وكيل العطور والتقسيمات فقط</option>
                    <option value="logistics">وكيل التوصيل لـ 58 ولاية فقط</option>
                  </select>

                  <input
                    type="text"
                    className="cod-input"
                    placeholder="توجيه اختياري (مثال: عطور شتوية فاخرة وتقسيات 10ml)"
                    value={swarmFocus}
                    maxLength={300}
                    onChange={(e) => setSwarmFocus(e.target.value)}
                  />
                </div>

                <div className="admin-inline-controls">
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    disabled={adminBusy}
                    onClick={() => {
                      void handleRunSwarmAgents();
                    }}
                  >
                    {adminBusy
                      ? 'جارٍ تشغيل الوكلاء بالتوازي...'
                      : 'تشغيل سرب الوكلاء بالذكاء الاصطناعي'}
                  </button>

                  {swarmResult && (
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      disabled={adminBusy}
                      onClick={() => {
                        void handleApplySwarmToFirestore();
                      }}
                    >
                      اعتماد وحفظ في Firestore ({swarmResult.products.length}{' '}
                      عطور · {swarmResult.wilayas.length} ولاية)
                    </button>
                  )}
                </div>

                {swarmResult && swarmResult.products.length > 0 && (
                  <div className="drawer-orders-list">
                    {swarmResult.products.map((prod) => (
                      <div key={prod.id} className="drawer-order-row">
                        <div className="drawer-order-top">
                          <span dir="ltr" className="drawer-order-num">
                            {prod.name}
                          </span>
                          <span className="tabular-nums drawer-order-total">
                            {prod.variants.length} أحجام
                          </span>
                        </div>
                        <p className="drawer-order-summary">
                          {prod.description_ar}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
