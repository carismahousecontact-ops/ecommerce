import { PerfumeProduct } from '../types/ontology';
import sauvageElixirImg from '../assets/images/perfume_sauvage_elixir_1795898513874.jpg';
import oudAmberImg from '../assets/images/perfume_oud_amber_reserve_1795898514121.jpg';
import aventusSmokedImg from '../assets/images/perfume_aventus_smoked_1795907622270.jpg';
import baccaratCrimsonImg from '../assets/images/perfume_baccarat_crimson_1795907621991.jpg';
import irisNoirImg from '../assets/images/perfume_iris_noir_unisex_1795898514970.jpg';
import acquaMarineImg from '../assets/images/perfume_acqua_marine_1795907621205.jpg';

export const PERFUME_PRODUCTS: PerfumeProduct[] = [
  {
    id: 'dior-sauvage-elixir',
    name: 'Dior Sauvage Elixir',
    brand: 'DIOR',
    description_ar:
      'تركيز أسطوري فواح جداً للسهرات والمناسبات، يجمع بين التوابل الدافئة والخزامى والأخشاب الداكنة بثبات يتجاوز 12 ساعة.',
    description_fr:
      'Extrait ultra-concentré aux épices nobles, lavande AOP et bois liquoreux — sillage puissant et tenue exceptionnelle.',
    gender: 'MEN',
    season: 'WINTER',
    notes: {
      top: ['القرفة', 'جوزة الطيب', 'الهيل', 'الجريب فروت'],
      heart: ['الخزامى الفرنسي'],
      base: ['العرقسوس', 'خشب الصندل', 'العنبر', 'الباتشولي'],
    },
    variants: [
      { volume_ml: 10, is_decant: true, price_dzd: 4400, stock: 24 },
      { volume_ml: 30, is_decant: true, price_dzd: 11900, stock: 11 },
      { volume_ml: 60, is_decant: false, price_dzd: 31500, stock: 5 },
      { volume_ml: 100, is_decant: false, price_dzd: 44800, stock: 3 },
    ],
    image_url: sauvageElixirImg,
  },
  {
    id: 'tom-ford-oud-wood',
    name: 'Oud Wood Reserve',
    brand: 'TOM FORD',
    description_ar:
      'عود ناعم مهذّب ومخملي مع الهيل وخشب الورد، عطر النخبة والمجالس الرسمية بلا صخب.',
    description_fr:
      'Bois de oud rare adouci par la cardamome, le bois de rose et la fève tonka. Élégance discrète et raffinée.',
    gender: 'UNISEX',
    season: 'WINTER',
    notes: {
      top: ['الهيل', 'خشب الورد البرازيلي', 'الفلفل الصيني'],
      heart: ['العود المدخن', 'خشب الصندل', 'الفيتيفر'],
      base: ['التونكا', 'العنبر', 'الفانيليا'],
    },
    variants: [
      { volume_ml: 10, is_decant: true, price_dzd: 5200, stock: 18 },
      { volume_ml: 30, is_decant: true, price_dzd: 14200, stock: 9 },
      { volume_ml: 50, is_decant: false, price_dzd: 43500, stock: 4 },
      { volume_ml: 100, is_decant: false, price_dzd: 62000, stock: 2 },
    ],
    image_url: oudAmberImg,
  },
  {
    id: 'creed-aventus-edp',
    name: 'Creed Aventus',
    brand: 'CREED',
    description_ar:
      'الافتتاحية الفاكهية المدخنة بالأناناس والبتولا، توقيع يومي صيفي وربيعي يفرض حضوره في العمل واللقاءات.',
    description_fr:
      'L’icône fraîche et boisée : ananas fumé, bergamote de Calabre et bouleau blanc pour un charisme quotidien.',
    gender: 'MEN',
    season: 'ALL_YEAR',
    notes: {
      top: ['الأناناس', 'البرغموت', 'الكشمش الأسود', 'التفاح'],
      heart: ['خشب البتولا', 'الباتشولي', 'الياسمين المغربي'],
      base: ['المسك', 'طحلب البلوط', 'العنبر الرمادي'],
    },
    variants: [
      { volume_ml: 10, is_decant: true, price_dzd: 4900, stock: 22 },
      { volume_ml: 30, is_decant: true, price_dzd: 13500, stock: 10 },
      { volume_ml: 50, is_decant: false, price_dzd: 41000, stock: 4 },
      { volume_ml: 100, is_decant: false, price_dzd: 59500, stock: 3 },
    ],
    image_url: aventusSmokedImg,
  },
  {
    id: 'mfk-baccarat-rouge-extrait',
    name: 'Baccarat Rouge 540 Extrait',
    brand: 'MAISON FRANCIS KURKDJIAN',
    description_ar:
      'نغمة الزعفران واللوز المر مع العنبر المضيء في نسخة الإكستريت الأعلى ثباتاً وإشراقاً طوال السنة.',
    description_fr:
      'Extrait de parfum solaire et ambré : safran, amande amère du Maroc et bois de cèdre cristallin.',
    gender: 'UNISEX',
    season: 'ALL_YEAR',
    notes: {
      top: ['اللوز المر', 'الزعفران'],
      heart: ['ياسمين مصر', 'خشب الأرز'],
      base: ['العنبر الرمادي', 'الأخشاب المسكية'],
    },
    variants: [
      { volume_ml: 10, is_decant: true, price_dzd: 5800, stock: 16 },
      { volume_ml: 30, is_decant: true, price_dzd: 15900, stock: 7 },
      { volume_ml: 70, is_decant: false, price_dzd: 64500, stock: 3 },
    ],
    image_url: baccaratCrimsonImg,
  },
  {
    id: 'ysl-libre-intense',
    name: 'Libre Le Parfum',
    brand: 'YVES SAINT LAURENT',
    description_ar:
      'توليفة نسائية جريئة ودافئة تمزج زهر البرتقال بالزعفران والعسل الفاخر لحضور مسائي لا يُنسى.',
    description_fr:
      'Floral épicé audacieux : fleur d’oranger du Maroc, safran ardent, lavande et accord miel vanillé.',
    gender: 'WOMEN',
    season: 'WINTER',
    notes: {
      top: ['الزعفران', 'الزنجبيل', 'اليوسفي'],
      heart: ['زهر البرتقال', 'الخزامى'],
      base: ['فانيليا مدغشقر', 'العسل', 'نجيل الهند'],
    },
    variants: [
      { volume_ml: 10, is_decant: true, price_dzd: 3600, stock: 19 },
      { volume_ml: 30, is_decant: true, price_dzd: 9600, stock: 8 },
      { volume_ml: 50, is_decant: false, price_dzd: 26800, stock: 6 },
      { volume_ml: 90, is_decant: false, price_dzd: 34900, stock: 4 },
    ],
    image_url: irisNoirImg,
  },
  {
    id: 'acqua-di-gio-profondo',
    name: 'Acqua di Giò Parfum',
    brand: 'GIORGIO ARMANI',
    description_ar:
      'انتعاش بحري معدني نقي مع لمسة البخور وإكليل الجبل، مثالي لأجواء الصيف والسواحل الجزائرية.',
    description_fr:
      'Fraîcheur marine intense relevée de romarin aromatique et d’encens minéral, idéale pour l’été.',
    gender: 'MEN',
    season: 'SUMMER',
    notes: {
      top: ['البرغموت البحري', 'النفحات المائية'],
      heart: ['إكليل الجبل', 'الميرمية', 'إبرة الراعي'],
      base: ['البخور', 'الباتشولي'],
    },
    variants: [
      { volume_ml: 10, is_decant: true, price_dzd: 3400, stock: 26 },
      { volume_ml: 30, is_decant: true, price_dzd: 8900, stock: 14 },
      { volume_ml: 75, is_decant: false, price_dzd: 25500, stock: 5 },
      { volume_ml: 100, is_decant: false, price_dzd: 31800, stock: 4 },
    ],
    image_url: acquaMarineImg,
  },
];
