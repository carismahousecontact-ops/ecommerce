export type DeliveryMethod = 'HOME' | 'STOP_DESK'; // توصيل للمنزل أو لمكتب شركة التوصيل (Yalidine / ZR)
export type OrderStatus = 'PENDING' | 'CONFIRMED' | 'SHIPPED' | 'DELIVERED' | 'RETURNED'; // الروتور (Retour) أساسي في الجزائر
export type FragranceSeason = 'SUMMER' | 'WINTER' | 'ALL_YEAR';
export type FragranceGender = 'MEN' | 'WOMEN' | 'UNISEX';

// 1. هيكل العطر (يدعم الزجاجة الأصلية والتقسيم Decants)
export interface PerfumeVariant {
  volume_ml: number; // مثال: 10ml, 30ml, 50ml, 100ml
  is_decant: boolean; // هل هو تقسيم (Decant) أم علبة أصلية مغلفة؟
  price_dzd: number; // السعر بالدينار الجزائري
  stock: number; // الكمية المتوفرة
}

export interface PerfumeProduct {
  id: string;
  name: string; // مثال: Dior Sauvage Elixir
  brand: string;
  description_ar: string; // وصف تسويقي بالعربية/الدارجة
  description_fr: string; // وصف بالفرنسية (مهم جداً لزبائن العطور في الجزائر)
  gender: FragranceGender;
  season: FragranceSeason;
  notes: {
    top: string[]; // الافتتاحية
    heart: string[]; // القلب
    base: string[]; // القاعدة (الثبات)
  };
  variants: PerfumeVariant[];
  image_url: string;
}

// 2. هيكل الولايات الـ 58 وأسعار التوصيل
export interface WilayaShipping {
  code: string; // مثال: "05" لباتنة، "16" للجزائر، "31" لوهران
  name_ar: string;
  name_fr: string;
  home_delivery_dzd: number; // سعر التوصيل للمنزل
  desk_delivery_dzd: number; // سعر التوصيل للمكتب (Stop Desk)
  is_active: boolean; // لإيقاف التوصيل لولاية معينة مؤقتاً
}

// 3. هيكل الطلبية (Cash On Delivery)
export interface CustomerOrder {
  id?: string;
  customer_name: string;
  phone_number: string; // يبدأ بـ 05 أو 06 أو 07 (10 أرقام)
  wilaya_code: string;
  commune: string; // البلدية
  delivery_method: DeliveryMethod;
  items: {
    product_id: string;
    product_name: string;
    volume_ml: number;
    quantity: number;
    unit_price_dzd: number;
  }[];
  subtotal_dzd: number;
  shipping_cost_dzd: number;
  total_cod_dzd: number; // المبلغ الإجمالي للدفع عند الاستلام
  status: OrderStatus;
  created_at: number;
}
