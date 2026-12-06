# CARISMA HOUSE

واجهة متجر **CARISMA HOUSE** لمستلزمات الأناقة الرجالية الفاخرة (ساعات ميكانيكية، جلود إيطالية، ربطات عنق حريرية، أطقم هدايا، ومستحضرات عناية)، مبنية بـ **React + TypeScript + Vite** مع خلفيات **WebGL2** وتأثيرات **GSAP ScrollTrigger**.

---

## التشغيل المحلي (Local Development)

```bash
npm install
npm run dev
```

لإنشاء نسخة الإنتاج (Production Build):

```bash
npm run build
```

المخرجات تُبنى في المجلد `dist/`.

---

## متغيرات البيئة وإعداد Firebase

يعتمد المشروع على متغيرات بيئة Vite البادئة بـ `VITE_` لتمرير إعدادات تطبيق الويب من Firebase بشكل آمن دون تضمين أي مفاتيح أو أسرار داخل الشيفرة المصدرية. يقرأ الملف [`src/config/firebase.ts`](src/config/firebase.ts) هذه القيم من `import.meta.env`.

### 1. المتغيرات المطلوبة
راجع الملف المرجعي [`.env.example`](.env.example):

| المتغير | الوصف |
| :--- | :--- |
| `VITE_FIREBASE_API_KEY` | مفتاح تطبيق الويب (Web API Key) من إعدادات مشروع Firebase |
| `VITE_FIREBASE_AUTH_DOMAIN` | نطاق المصادقة (`<project-id>.firebaseapp.com`) |
| `VITE_FIREBASE_PROJECT_ID` | معرّف مشروع Firebase |
| `VITE_FIREBASE_STORAGE_BUCKET` | نطاق التخزين (`<project-id>.firebasestorage.app`) |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | معرّف مرسل الإشعارات |
| `VITE_FIREBASE_APP_ID` | معرّف تطبيق الويب في Firebase |
| `VITE_FIREBASE_DATABASE_ID` | معرّف قاعدة بيانات Firestore المرتبطة بالمتجر |
| `VITE_FIREBASE_MEASUREMENT_ID` | معرّف القياس لـ Analytics (اختياري) |

> **ملاحظة أمنية:** لا تضع أبداً مفاتيح Firebase Admin SDK الخاصة (`*-firebase-adminsdk-*.json` أو `serviceAccountKey.json`) أو أي ملفات `.env` داخل مستودع GitHub. جميعها مستثناة تلقائياً في `.gitignore`.

### 2. الضبط محلياً
1. انسخ `.env.example` إلى `.env.local`:
   ```bash
   cp .env.example .env.local
   ```
2. أدخل القيم الحقيقية لمشروع Firebase الخاص بك داخل `.env.local`.
3. أعد تشغيل خادم التطوير (`npm run dev`).

### 3. الضبط والنشر على Vercel
المشروع مهيّأ للنشر المباشر على **Vercel** عبر [`vercel.json`](vercel.json) (`framework: "vite"`, `outputDirectory: "dist"`).

1. اربط المستودع `carismahousecontact-ops/ecommerce` في لوحة تحكم Vercel.
2. انتقل إلى **Project Settings → Environment Variables**.
3. أضف جميع متغيرات `VITE_FIREBASE_*` المطلوبة لكل بيئة (`Production` / `Preview` / `Development`).
4. تأكد من أن أمر البناء هو `npm run build` ومجلد الإخراج هو `dist`.
5. أضف نطاق Vercel النهائي (`carisma-house.vercel.app`) ضمن **Authentication → Settings → Authorized Domains** في Firebase Console لتفعيل تسجيل الدخول عبر Google.
