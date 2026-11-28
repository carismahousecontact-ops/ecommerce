# Carisma House — E-Commerce (COD)

متجر إلكتروني لإكسسوارات رجالية فاخرة (ساعات، أحزمة، محافظ) مع الدفع عند الاستلام.

## المميزات
- واجهة عربية RTL أنيقة مستوحاة من هوية Carisma House
- تسجيل الدخول وإنشاء الحساب عبر Firebase Authentication (Email/Password)
- سلة تسوق + حفظ الطلبات في Cloud Firestore + عرض طلباتي
- قواعد وفهارس Firestore مهيأة في المشروع (`carisma-house`)
- Vite + React + TypeScript

## التشغيل المحلي
```bash
npm install
npm run dev
```

## البناء
```bash
npm run build
npm run preview
```

## Firebase
المشروع مربوط بمشروع Firebase `carisma-house` (ملفات `.firebaserc` و `firebase.json` و `firestore.rules` و `firestore.indexes.json`).
1. انسخ `.env.example` إلى `.env` وضع قيم Web App الخاصة بك عند الحاجة.
2. لنشر إعدادات المصادقة وقواعد وفهارس Firestore:
   ```bash
   npx -y firebase-tools@latest deploy --only auth,firestore --project carisma-house
   ```

## الدفع
حالياً: الدفع عند الاستلام (Cash on Delivery) فقط.
