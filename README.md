# Carisma House — E-Commerce (COD)

متجر إلكتروني لإكسسوارات رجالية فاخرة (ساعات، أحزمة، محافظ) مع الدفع عند الاستلام.

## المميزات
- واجهة عربية RTL أنيقة مستوحاة من هوية Carisma House
- سلة تسوق + نموذج طلب COD
- قواعد Firestore جاهزة للطلبات والمنتجات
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
1. أنشئ مشروع Firebase وأضف تطبيق ويب.
2. انسخ إعدادات Firebase إلى `.env`.
3. انشر قواعد Firestore: `firebase deploy --only firestore:rules`

## الدفع
حالياً: الدفع عند الاستلام (Cash on Delivery) فقط.
