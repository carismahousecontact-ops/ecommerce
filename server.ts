import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { type Request, type Response } from 'express';
import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ADMIN_EMAIL =
  process.env.ADMIN_EMAIL?.trim().toLowerCase() ||
  'carismahouse.contact@gmail.com';
const PORT = Number(process.env.PORT) || 3000;

interface FirebaseAppletConfig {
  projectId?: string;
}

interface GeneratedVariant {
  volume_ml: number;
  is_decant: boolean;
  price_dzd: number;
  stock: number;
}

interface GeneratedProduct {
  id: string;
  name: string;
  brand: string;
  description_ar: string;
  description_fr: string;
  gender: 'MEN' | 'WOMEN' | 'UNISEX';
  season: 'SUMMER' | 'WINTER' | 'ALL_YEAR';
  notes: {
    top: string[];
    heart: string[];
    base: string[];
  };
  variants: GeneratedVariant[];
  image_url: string;
}

interface GeneratedWilaya {
  code: string;
  name_ar: string;
  name_fr: string;
  home_delivery_dzd: number;
  desk_delivery_dzd: number;
  is_active: boolean;
}

function loadFirebaseProjectId(): string {
  try {
    const raw = fs.readFileSync(
      path.resolve(__dirname, 'firebase-applet-config.json'),
      'utf8'
    );
    const parsed = JSON.parse(raw) as FirebaseAppletConfig;
    const id = String(parsed.projectId || '').trim();
    if (id && id !== 'remixed-project-id') {
      return id;
    }
  } catch {
    // Fallback to environment variable if config file is unavailable
  }
  return String(process.env.VITE_FIREBASE_PROJECT_ID || '').trim();
}

const projectId = loadFirebaseProjectId();
const adminApp = getApps().length
  ? getApp()
  : projectId
    ? initializeApp({ projectId })
    : initializeApp();
const adminAuth = getAuth(adminApp);

function createGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error('MISSING_GEMINI_API_KEY');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function sanitizeProductId(raw: string, fallbackIndex: number): string {
  const cleaned = raw
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
  return cleaned || `fragrance-${fallbackIndex + 1}`;
}

function sanitizeImagePath(raw: string): string {
  const trimmed = raw.trim().slice(0, 480);
  if (trimmed.startsWith('https://') || trimmed.startsWith('/')) {
    return trimmed;
  }
  return '/assets/aistudio/Copper_monogram_on_black_background_2K_20261012011913_6d993721.jpg';
}

function sanitizeProducts(rawList: unknown): GeneratedProduct[] {
  if (!Array.isArray(rawList)) return [];
  const validGenders = new Set(['MEN', 'WOMEN', 'UNISEX']);
  const validSeasons = new Set(['SUMMER', 'WINTER', 'ALL_YEAR']);

  return rawList.slice(0, 12).map((entry, idx) => {
    const item = (entry || {}) as Record<string, unknown>;
    const rawGender = String(item.gender || 'UNISEX').toUpperCase();
    const rawSeason = String(item.season || 'ALL_YEAR').toUpperCase();
    const notesObj = (item.notes || {}) as Record<string, unknown>;
    const rawVariants = Array.isArray(item.variants) ? item.variants : [];

    const variants: GeneratedVariant[] =
      rawVariants.length > 0
        ? rawVariants.slice(0, 6).map((v) => {
            const vObj = (v || {}) as Record<string, unknown>;
            return {
              volume_ml: Math.min(500, Math.max(1, Math.round(Number(vObj.volume_ml) || 10))),
              is_decant: Boolean(vObj.is_decant),
              price_dzd: Math.min(
                5000000,
                Math.max(500, Math.round(Number(vObj.price_dzd) || 3500))
              ),
              stock: Math.min(10000, Math.max(0, Math.round(Number(vObj.stock) || 10))),
            };
          })
        : [
            { volume_ml: 10, is_decant: true, price_dzd: 3500, stock: 25 },
            { volume_ml: 30, is_decant: true, price_dzd: 9200, stock: 12 },
            { volume_ml: 100, is_decant: false, price_dzd: 34000, stock: 5 },
          ];

    return {
      id: sanitizeProductId(String(item.id || item.name || ''), idx),
      name: String(item.name || `Parfum ${idx + 1}`).trim().slice(0, 140),
      brand: String(item.brand || 'CARISMA HOUSE').trim().slice(0, 100),
      description_ar: String(
        item.description_ar || 'عطر فاخر بثبات عالٍ وفوحان مميز.'
      )
        .trim()
        .slice(0, 1000),
      description_fr: String(
        item.description_fr || 'Extrait de parfum haute tenue et sillage raffiné.'
      )
        .trim()
        .slice(0, 1000),
      gender: (validGenders.has(rawGender) ? rawGender : 'UNISEX') as
        | 'MEN'
        | 'WOMEN'
        | 'UNISEX',
      season: (validSeasons.has(rawSeason) ? rawSeason : 'ALL_YEAR') as
        | 'SUMMER'
        | 'WINTER'
        | 'ALL_YEAR',
      notes: {
        top: Array.isArray(notesObj.top) && notesObj.top.length > 0
          ? notesObj.top.slice(0, 6).map((n) => String(n).slice(0, 50))
          : ['Bergamot'],
        heart: Array.isArray(notesObj.heart) && notesObj.heart.length > 0
          ? notesObj.heart.slice(0, 6).map((n) => String(n).slice(0, 50))
          : ['Lavender'],
        base: Array.isArray(notesObj.base) && notesObj.base.length > 0
          ? notesObj.base.slice(0, 6).map((n) => String(n).slice(0, 50))
          : ['Amber'],
      },
      variants,
      image_url: sanitizeImagePath(String(item.image_url || '')),
    };
  });
}

function sanitizeWilayas(rawList: unknown): GeneratedWilaya[] {
  if (!Array.isArray(rawList)) return [];
  const seen = new Set<string>();
  const sanitized: GeneratedWilaya[] = [];

  for (const entry of rawList) {
    const item = (entry || {}) as Record<string, unknown>;
    const numeric = Number(String(item.code || '').replace(/\D/g, ''));
    if (!Number.isInteger(numeric) || numeric < 1 || numeric > 58) continue;
    const code = String(numeric).padStart(2, '0');
    if (seen.has(code)) continue;
    seen.add(code);

    sanitized.push({
      code,
      name_ar: String(item.name_ar || `ولاية ${code}`).trim().slice(0, 100),
      name_fr: String(item.name_fr || `Wilaya ${code}`).trim().slice(0, 100),
      home_delivery_dzd: Math.min(
        20000,
        Math.max(0, Math.round(Number(item.home_delivery_dzd) || 700))
      ),
      desk_delivery_dzd: Math.min(
        20000,
        Math.max(0, Math.round(Number(item.desk_delivery_dzd) || 450))
      ),
      is_active: item.is_active !== false,
    });
  }

  return sanitized.sort((a, b) => a.code.localeCompare(b.code));
}

async function runLogisticsAgent(
  ai: GoogleGenAI,
  promptFocus: string
): Promise<GeneratedWilaya[]> {
  const focusClause = promptFocus ? `\nتوجيه إضافي: ${promptFocus}` : '';
  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `أنشئ قائمة كاملة لجميع الولايات الجزائرية الـ 58 (من 01 أدرار إلى 58 المنيعة).
اجعل أسعار التوصيل واقعية بالدينار الجزائري لشركات Yalidine و ZR Express انطلاقاً من الجزائر العاصمة:
- الولايات الشمالية: المنزل 500-800 دج، المكتب (Stop Desk) 350-500 دج.
- ولايات الهضاب: المنزل 700-950 دج، المكتب 500-650 دج.
- الولايات الجنوبية: المنزل 1000-1500 دج، المكتب 700-1000 دج.
اجعل is_active = true للجميع.${focusClause}`,
    config: {
      systemInstruction:
        'أنت مدير عمليات لوجستية لشركات التوصيل في الجزائر (Yalidine / ZR Express). تعرف بدقة أسماء ورموز الولايات الـ 58 من 01 إلى 58 وأسعار التوصيل المتداولة بالدينار الجزائري.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          wilayas: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                code: { type: Type.STRING },
                name_ar: { type: Type.STRING },
                name_fr: { type: Type.STRING },
                home_delivery_dzd: { type: Type.INTEGER },
                desk_delivery_dzd: { type: Type.INTEGER },
                is_active: { type: Type.BOOLEAN },
              },
              required: [
                'code',
                'name_ar',
                'name_fr',
                'home_delivery_dzd',
                'desk_delivery_dzd',
                'is_active',
              ],
            },
          },
        },
        required: ['wilayas'],
      },
    },
  });

  const parsed = JSON.parse((response.text ?? '{}').trim()) as {
    wilayas?: unknown;
  };
  return sanitizeWilayas(parsed.wilayas);
}

async function runPerfumeryAgent(
  ai: GoogleGenAI,
  promptFocus: string
): Promise<GeneratedProduct[]> {
  const focusClause = promptFocus ? `\nتوجيه إضافي: ${promptFocus}` : '';
  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `أنشئ كتالوجاً لـ 4 عطور مطلوبة جداً في الجزائر (مثل Dior Sauvage Elixir, Creed Aventus, Parfums de Marly Layton, Baccarat Rouge 540 أو عطور نيش فاخرة).
لكل عطر أضف 3 أحجام في variants:
- 10ml (is_decant: true) بسعر بين 2500 و 4500 دج.
- 30ml (is_decant: true) بسعر بين 7000 و 12000 دج.
- 100ml (is_decant: false) بسعر السوق الجزائري الحقيقي بالدينار.
اجعل id بالإنجليزية بحروف صغيرة وشرطات فقط (مثل pdm-layton) و image_url مساراً افتراضياً /assets/aistudio/Copper_monogram_on_black_background_2K_20261012011913_6d993721.jpg.${focusClause}`,
    config: {
      systemInstruction:
        'أنت خبير عطور ومسوق إلكتروني في الجزائر. تكتب أوصافاً احترافية بالفرنسية وأوصافاً جذابة بالعربية تركز على الثبات والفوحان، وتحدد أسعاراً منطقية بالسوق الجزائري للتقسيم (Decants) والزجاجات الأصلية.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          products: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.STRING },
                name: { type: Type.STRING },
                brand: { type: Type.STRING },
                description_ar: { type: Type.STRING },
                description_fr: { type: Type.STRING },
                gender: { type: Type.STRING },
                season: { type: Type.STRING },
                notes: {
                  type: Type.OBJECT,
                  properties: {
                    top: { type: Type.ARRAY, items: { type: Type.STRING } },
                    heart: { type: Type.ARRAY, items: { type: Type.STRING } },
                    base: { type: Type.ARRAY, items: { type: Type.STRING } },
                  },
                  required: ['top', 'heart', 'base'],
                },
                variants: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      volume_ml: { type: Type.INTEGER },
                      is_decant: { type: Type.BOOLEAN },
                      price_dzd: { type: Type.INTEGER },
                      stock: { type: Type.INTEGER },
                    },
                    required: ['volume_ml', 'is_decant', 'price_dzd', 'stock'],
                  },
                },
                image_url: { type: Type.STRING },
              },
              required: [
                'id',
                'name',
                'brand',
                'description_ar',
                'description_fr',
                'gender',
                'season',
                'notes',
                'variants',
                'image_url',
              ],
            },
          },
        },
        required: ['products'],
      },
    },
  });

  const parsed = JSON.parse((response.text ?? '{}').trim()) as {
    products?: unknown;
  };
  return sanitizeProducts(parsed.products);
}

async function verifyAdminRequest(req: Request): Promise<string | null> {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) return null;
  const idToken = authHeader.slice(7).trim();
  if (!idToken) return null;

  try {
    const decoded = await adminAuth.verifyIdToken(idToken);
    if (!decoded.email_verified) return null;
    if (decoded.email?.toLowerCase() !== ADMIN_EMAIL) return null;
    return decoded.uid;
  } catch {
    return null;
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '256kb' }));

  app.post('/api/admin/generate-seed', async (req: Request, res: Response) => {
    const adminUid = await verifyAdminRequest(req);
    if (!adminUid) {
      res.status(403).json({
        error: 'غير مصرح: يتطلب تسجيل الدخول بحساب الأدمن الموثّق.',
      });
      return;
    }

    const body = (req.body || {}) as { mode?: unknown; promptFocus?: unknown };
    const mode =
      body.mode === 'logistics' || body.mode === 'perfumery'
        ? body.mode
        : 'all';
    const promptFocus =
      typeof body.promptFocus === 'string'
        ? body.promptFocus.trim().slice(0, 300)
        : '';

    try {
      const ai = createGeminiClient();
      const [wilayas, products] = await Promise.all([
        mode === 'all' || mode === 'logistics'
          ? runLogisticsAgent(ai, promptFocus)
          : Promise.resolve([] as GeneratedWilaya[]),
        mode === 'all' || mode === 'perfumery'
          ? runPerfumeryAgent(ai, promptFocus)
          : Promise.resolve([] as GeneratedProduct[]),
      ]);

      res.json({
        wilayas,
        products,
        generatedAt: Date.now(),
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      if (message === 'MISSING_GEMINI_API_KEY') {
        res.status(500).json({
          error:
            'مفتاح Gemini API غير مهيأ على الخادم. يرجى التحقق من Settings > Secrets.',
        });
        return;
      }
      console.error('Gemini swarm error:', message);
      res.status(502).json({
        error: 'تعذر توليد البيانات عبر سرب الوكلاء. يرجى المحاولة لاحقاً.',
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/{*path}', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CARISMA HOUSE server running on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
