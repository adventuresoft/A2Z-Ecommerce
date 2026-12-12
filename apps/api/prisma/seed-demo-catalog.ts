import 'reflect-metadata';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import { PrismaPg } from '@prisma/adapter-pg';
import {
  PrismaClient,
  AttributeType,
  StockMovementType,
  ReviewStatus,
} from '@prisma/client';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
try {
  process.loadEnvFile(path.join(__dirname, '..', '.env'));
} catch {
  // Ignored if .env is not present
}

const connectionString =
  process.env.DATABASE_URL ||
  'postgresql://postgres:62348787@localhost:5432/az_ecommerce?schema=public';

const pool = new pg.Pool({ connectionString });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

const u = (id: string, w = 900) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=85`;

// Curated Unsplash photo IDs (verified HTTP 200 before seeding)
const IMG = {
  // Categories & Banners
  catMoto: u('1558981806-ec527fa84c39', 600),
  catElectronics: u('1498049794561-7780e7231661', 600),
  catPhones: u('1511707171634-5f897ff02aa9', 600),
  catFashion: u('1445205170230-053b83016050', 600),
  catSports: u('1517836357463-d25dfeac3438', 600),
  catAudio: u('1505740420928-5e560c06d30e', 600),
  catComputing: u('1496181133206-80ce9b88a853', 600),
  catHome: u('1556911220-bff31c812dba', 600),

  bannerFlash: u('1607082348824-0a96f2a4b9da', 1400),
  bannerMoto: u('1558981403-c5f9899a28bc', 1400),
  bannerTech: u('1518770660439-4636190af475', 1400),
  bannerLifestyle: u('1441986300917-64674bd600d8', 1400),

  // Motorcycle Parts & Gear
  motoHelmet: u('1558981285-6f0c94958bb6'),
  motoEngineOil: u('1487754180451-c456f719a1fc'),
  motoHeadlight: u('1558981852-426c6c22a060'),
  motoGloves: u('1558981403-c5f9899a28bc'),
  motoChain: u('1568772585407-9361f9bf3a87'),

  // Electronics
  tvOled: u('1593359677879-a4bb92f829d1'),
  powerBank: u('1609091839311-d5365f9ff1c5'),
  cameraMirrorless: u('1516035069371-29a1b244cc32'),
  routerWifi: u('1544197150-b99a580bb7a8'),

  // Smartphones & Gadgets
  iphonePro: u('1592750475338-74b7b21085ab'),
  samsungUltra: u('1598327105666-5b89351aff97'),
  tabletPro: u('1544244015-0df4b3ffc6b0'),
  actionCam: u('1526170375885-4d8ecf77b99f'),

  // Fashion & Apparel
  sneakerWhite: u('1542291026-7eec264c27ff'),
  jacketLeather: u('1551028719-00167b16eac5'),
  backpackUrban: u('1553062407-98eeb64c6a62'),
  sunglassesClassic: u('1572635196237-14b3f281503f'),

  // Sports & Outdoors
  dumbbellsSet: u('1534438327276-14e5300c3a48'),
  runningShoes: u('1460353581641-37baddab0fa2'),
  campingTent: u('1504280390367-361c6d9f38f4'),
  yogaMat: u('1518611012118-696072aa579a'),

  // Audio & Wearables
  headphonesAnc: u('1505740420928-5e560c06d30e'),
  earbudsPro: u('1590658268037-6bf12165a8df'),
  smartwatchPro: u('1523275335684-37898b6baf30'),
  btSpeaker: u('1608043152269-423dbba4e7e1'),

  // Computing & Gaming
  macbookPro: u('1517336714731-489689fd1ca8'),
  gamingLaptop: u('1593642632823-8f785ba67e45'),
  mechKeyboard: u('1587829741301-dc798b83add3'),
  gamingMouse: u('1527814050087-3793815479db'),

  // Home & Living
  espressoMachine: u('1517668808822-9ebb02f2a0e6'),
  airPurifier: u('1585771724684-38269d6639fd'),
  deskLamp: u('1507473885765-e6ed057f782c'),
  vacuumRobot: u('1558317374-067fb5f30001'),
} as const;

const BRANDS = [
  {
    name: 'Yamaha Genuine',
    slug: 'yamaha-genuine',
    description: 'Official Yamaha motorcycle spare parts, lubricants, and performance accessories.',
    website: 'https://www.yamaha-motor.com',
    showOnHome: true,
    sortOrder: 1,
  },
  {
    name: 'Motul',
    slug: 'motul',
    description: 'High-performance synthetic motorcycle engine oils, chain lubes, and maintenance care.',
    website: 'https://www.motul.com',
    showOnHome: true,
    sortOrder: 2,
  },
  {
    name: 'Studds',
    slug: 'studds',
    description: 'DOT & ISI certified full-face helmets and protective riding gear.',
    website: 'https://www.studds.com',
    showOnHome: true,
    sortOrder: 3,
  },
  {
    name: 'Apple',
    slug: 'apple',
    description: 'Official iPhone, MacBook, iPad, AirPods, and Apple Watch lineup.',
    website: 'https://www.apple.com',
    showOnHome: true,
    sortOrder: 4,
  },
  {
    name: 'Samsung',
    slug: 'samsung',
    description: 'Galaxy flagship smartphones, QLED/OLED TVs, and smart home electronics.',
    website: 'https://www.samsung.com',
    showOnHome: true,
    sortOrder: 5,
  },
  {
    name: 'Sony',
    slug: 'sony',
    description: 'Industry-leading noise-cancelling audio, mirrorless cameras, and entertainment.',
    website: 'https://www.sony.com',
    showOnHome: true,
    sortOrder: 6,
  },
  {
    name: 'ASUS ROG',
    slug: 'asus-rog',
    description: 'Republic of Gamers laptops, mechanical keyboards, and pro gaming gear.',
    website: 'https://rog.asus.com',
    showOnHome: true,
    sortOrder: 7,
  },
  {
    name: 'Nike',
    slug: 'nike',
    description: 'Performance running footwear, athletic apparel, and everyday streetwear.',
    website: 'https://www.nike.com',
    showOnHome: true,
    sortOrder: 8,
  },
  {
    name: 'Adidas',
    slug: 'adidas',
    description: 'Iconic sportswear, training gear, and urban lifestyle apparel.',
    website: 'https://www.adidas.com',
    showOnHome: true,
    sortOrder: 9,
  },
  {
    name: 'Decathlon',
    slug: 'decathlon',
    description: 'Durable outdoor camping gear, home gym equipment, and fitness essentials.',
    website: 'https://www.decathlon.com',
    showOnHome: true,
    sortOrder: 10,
  },
  {
    name: 'Philips',
    slug: 'philips',
    description: 'Smart home appliances, air purifiers, lighting, and personal care.',
    website: 'https://www.philips.com',
    showOnHome: true,
    sortOrder: 11,
  },
  {
    name: 'JBL',
    slug: 'jbl',
    description: 'Signature portable Bluetooth speakers, party audio, and wireless earbuds.',
    website: 'https://www.jbl.com',
    showOnHome: true,
    sortOrder: 12,
  },
];

interface CategoryNode {
  name: string;
  slug: string;
  description: string;
  imageUrl: string;
  sortOrder: number;
  children: Array<{
    name: string;
    slug: string;
    description: string;
    imageUrl: string;
    sortOrder: number;
  }>;
}

const CATEGORIES: CategoryNode[] = [
  {
    name: 'Motorcycle Parts',
    slug: 'motorcycle-parts',
    description: 'Certified helmets, synthetic engine oils, LED headlights, brakes, and riding gear.',
    imageUrl: IMG.catMoto,
    sortOrder: 1,
    children: [
      {
        name: 'Helmets & Riding Gear',
        slug: 'helmets-riding-gear',
        description: 'DOT-certified full-face helmets, riding gloves, and protective gear.',
        imageUrl: IMG.motoHelmet,
        sortOrder: 1,
      },
      {
        name: 'Engine Oils & Lubricants',
        slug: 'engine-oils-lubricants',
        description: 'Fully synthetic 4T engine oils, chain lubes, and coolant.',
        imageUrl: IMG.motoEngineOil,
        sortOrder: 2,
      },
      {
        name: 'Lights, Brakes & Spares',
        slug: 'lights-brakes-spares',
        description: 'LED projector headlights, brake pads, and chain sprocket kits.',
        imageUrl: IMG.motoHeadlight,
        sortOrder: 3,
      },
    ],
  },
  {
    name: 'Electronics',
    slug: 'electronics',
    description: '4K Smart TVs, mirrorless cameras, fast power banks, and Wi-Fi 6 networking.',
    imageUrl: IMG.catElectronics,
    sortOrder: 2,
    children: [
      {
        name: 'TVs & Cameras',
        slug: 'tvs-cameras',
        description: '4K OLED/QLED televisions and mirrorless creator cameras.',
        imageUrl: IMG.tvOled,
        sortOrder: 1,
      },
      {
        name: 'Power & Networking',
        slug: 'power-networking',
        description: 'High-wattage PD power banks and dual-band Wi-Fi 6 routers.',
        imageUrl: IMG.powerBank,
        sortOrder: 2,
      },
    ],
  },
  {
    name: 'Smartphones & Gadgets',
    slug: 'smartphones-gadgets',
    description: 'Official flagship smartphones, pro tablets, and pocket action cameras.',
    imageUrl: IMG.catPhones,
    sortOrder: 3,
    children: [
      {
        name: 'Flagship Smartphones',
        slug: 'flagship-smartphones',
        description: 'Official BTRC-approved Apple iPhone and Samsung Galaxy devices.',
        imageUrl: IMG.iphonePro,
        sortOrder: 1,
      },
      {
        name: 'Tablets & Action Cams',
        slug: 'tablets-action-cams',
        description: 'Productivity tablets and waterproof 4K action cameras.',
        imageUrl: IMG.tabletPro,
        sortOrder: 2,
      },
    ],
  },
  {
    name: 'Fashion & Apparel',
    slug: 'fashion-apparel',
    description: 'Premium sneakers, outerwear jackets, urban backpacks, and eyewear.',
    imageUrl: IMG.catFashion,
    sortOrder: 4,
    children: [
      {
        name: 'Sneakers & Footwear',
        slug: 'sneakers-footwear',
        description: 'Authentic lifestyle and running sneakers.',
        imageUrl: IMG.sneakerWhite,
        sortOrder: 1,
      },
      {
        name: 'Jackets & Accessories',
        slug: 'jackets-accessories',
        description: 'All-weather jackets, commuter backpacks, and polarized sunglasses.',
        imageUrl: IMG.jacketLeather,
        sortOrder: 2,
      },
    ],
  },
  {
    name: 'Sports & Outdoors',
    slug: 'sports-outdoors',
    description: 'Home gym weights, marathon running shoes, camping tents, and yoga gear.',
    imageUrl: IMG.catSports,
    sortOrder: 5,
    children: [
      {
        name: 'Gym & Fitness',
        slug: 'gym-fitness',
        description: 'Adjustable dumbbells, resistance bands, and non-slip yoga mats.',
        imageUrl: IMG.dumbbellsSet,
        sortOrder: 1,
      },
      {
        name: 'Outdoor & Camping',
        slug: 'outdoor-camping',
        description: 'Weatherproof camping tents and trail running footwear.',
        imageUrl: IMG.campingTent,
        sortOrder: 2,
      },
    ],
  },
  {
    name: 'Audio & Wearables',
    slug: 'audio-wearables',
    description: 'Active noise-cancelling headphones, TWS earbuds, smartwatches, and speakers.',
    imageUrl: IMG.catAudio,
    sortOrder: 6,
    children: [
      {
        name: 'Headphones & Earbuds',
        slug: 'headphones-earbuds',
        description: 'Studio-grade ANC headphones and wireless earbuds.',
        imageUrl: IMG.headphonesAnc,
        sortOrder: 1,
      },
      {
        name: 'Smartwatches & Speakers',
        slug: 'smartwatches-speakers',
        description: 'GPS fitness smartwatches and waterproof Bluetooth speakers.',
        imageUrl: IMG.smartwatchPro,
        sortOrder: 2,
      },
    ],
  },
  {
    name: 'Computing & Gaming',
    slug: 'computing-gaming',
    description: 'Ultrabooks, RTX gaming laptops, mechanical keyboards, and esports mice.',
    imageUrl: IMG.catComputing,
    sortOrder: 7,
    children: [
      {
        name: 'Laptops & Ultrabooks',
        slug: 'laptops-ultrabooks',
        description: 'Creator MacBooks and high-refresh gaming laptops.',
        imageUrl: IMG.macbookPro,
        sortOrder: 1,
      },
      {
        name: 'Gaming Peripherals',
        slug: 'gaming-peripherals',
        description: 'Hot-swappable mechanical keyboards and ultra-light wireless mice.',
        imageUrl: IMG.mechKeyboard,
        sortOrder: 2,
      },
    ],
  },
  {
    name: 'Home & Living',
    slug: 'home-living',
    description: 'Espresso makers, HEPA air purifiers, smart desk lamps, and robot vacuums.',
    imageUrl: IMG.catHome,
    sortOrder: 8,
    children: [
      {
        name: 'Kitchen & Air Care',
        slug: 'kitchen-air-care',
        description: 'Barista espresso machines and true HEPA air purifiers.',
        imageUrl: IMG.espressoMachine,
        sortOrder: 1,
      },
      {
        name: 'Smart Home & Lighting',
        slug: 'smart-home-lighting',
        description: 'Minimalist LED desk lamps and LiDAR robot vacuums.',
        imageUrl: IMG.deskLamp,
        sortOrder: 2,
      },
    ],
  },
];

interface VariantSeed {
  sku: string;
  regularPrice: number;
  salePrice?: number;
  stock: number;
  weightGrams: number;
  attrs: Array<{ attr: 'Color' | 'Size' | 'Storage' | 'Pack'; value: string }>;
}

interface ProductSeed {
  title: string;
  slug: string;
  categorySlug: string;
  brandSlug: string;
  shortDescription: string;
  description: string;
  warrantyText: string;
  thumbnailUrl: string;
  galleryUrl: string;
  isFeatured: boolean;
  specifications: Record<string, string>;
  variants: VariantSeed[];
  collections: string[];
}

const PRODUCTS: ProductSeed[] = [
  // 1. MOTORCYCLE PARTS (4)
  {
    title: 'Studds Thunder D4 Matte Full-Face DOT Helmet',
    slug: 'studds-thunder-d4-matte-helmet',
    categorySlug: 'helmets-riding-gear',
    brandSlug: 'studds',
    shortDescription: 'Aerodynamic ABS shell with anti-scratch dual visor and quick-release buckle.',
    description:
      'Engineered for city commutes and highway touring in Bangladesh. Features high-impact outer shell, multi-vent airflow channels, removable washable hypoallergenic liner, and UV-resistant polycarbonate visor.',
    warrantyText: '6 Months Official Distributor Warranty',
    thumbnailUrl: IMG.motoHelmet,
    galleryUrl: IMG.motoGloves,
    isFeatured: true,
    specifications: {
      Certification: 'DOT & ISI Certified',
      Shell: 'High-Impact Thermoplastic ABS',
      Visor: 'Dual Visor (Clear + Internal Sun Shield)',
      Weight: '1350g ± 50g',
    },
    variants: [
      {
        sku: 'MOTO-HLM-D4-M',
        regularPrice: 4850,
        salePrice: 4190,
        stock: 32,
        weightGrams: 1400,
        attrs: [{ attr: 'Size', value: 'M' }, { attr: 'Color', value: 'Matte Black' }],
      },
      {
        sku: 'MOTO-HLM-D4-L',
        regularPrice: 4850,
        salePrice: 4190,
        stock: 44,
        weightGrams: 1420,
        attrs: [{ attr: 'Size', value: 'L' }, { attr: 'Color', value: 'Matte Black' }],
      },
      {
        sku: 'MOTO-HLM-D4-XL',
        regularPrice: 4950,
        salePrice: 4290,
        stock: 18,
        weightGrams: 1450,
        attrs: [{ attr: 'Size', value: 'XL' }, { attr: 'Color', value: 'Matte Black' }],
      },
    ],
    collections: ['flash-sale', 'motorcycle-parts-rider-gear'],
  },
  {
    title: 'Motul 7100 4T 10W-40 100% Synthetic Ester Engine Oil',
    slug: 'motul-7100-4t-10w40-synthetic-oil',
    categorySlug: 'engine-oils-lubricants',
    brandSlug: 'motul',
    shortDescription: 'Ester technology 100% synthetic motorcycle oil for smooth shifting and high-RPM protection.',
    description:
      'Formulated for modern 150cc–400cc street, sport, and touring motorcycles. Meets API SP and JASO MA2 standards to prevent wet-clutch slippage and minimize engine wear in Dhaka stop-and-go heat.',
    warrantyText: '100% Sealed Authentic Import',
    thumbnailUrl: IMG.motoEngineOil,
    galleryUrl: IMG.motoChain,
    isFeatured: true,
    specifications: {
      Viscosity: '10W-40 4-Stroke',
      Standard: 'API SP / JASO MA2',
      Base: '100% Synthetic with Ester',
      Origin: 'Imported Sealed Pack',
    },
    variants: [
      {
        sku: 'MOTO-OIL-7100-1L',
        regularPrice: 1650,
        salePrice: 1490,
        stock: 75,
        weightGrams: 1050,
        attrs: [{ attr: 'Pack', value: '1 Litre' }],
      },
      {
        sku: 'MOTO-OIL-7100-2L',
        regularPrice: 3250,
        salePrice: 2890,
        stock: 36,
        weightGrams: 2100,
        attrs: [{ attr: 'Pack', value: '2 Litre Combo' }],
      },
    ],
    collections: ['motorcycle-parts-rider-gear', 'flash-sale'],
  },
  {
    title: 'Yamaha Genuine H4 6000K Bi-LED Projector Motorcycle Headlight',
    slug: 'yamaha-h4-bi-led-projector-headlight',
    categorySlug: 'lights-brakes-spares',
    brandSlug: 'yamaha-genuine',
    shortDescription: 'Plug-and-play 45W crisp cut-off beam LED headlight with aviation aluminum heatsink.',
    description:
      'Upgrade nighttime highway visibility without blinding oncoming traffic. Features IP67 waterproof driver, 6000K pure white low/high beam cut-off, and direct H4 socket fitment for Yamaha, Suzuki, Honda, and Bajaj bikes.',
    warrantyText: '12 Months Replacement Warranty',
    thumbnailUrl: IMG.motoHeadlight,
    galleryUrl: IMG.motoHelmet,
    isFeatured: false,
    specifications: {
      Power: '45W True Output (4800 Lumens)',
      ColorTemp: '6000K Pure White',
      Waterproof: 'IP67 Sealed Housing',
      Socket: 'Universal H4 Plug & Play',
    },
    variants: [
      {
        sku: 'MOTO-LED-H4-6K',
        regularPrice: 2450,
        salePrice: 1990,
        stock: 52,
        weightGrams: 380,
        attrs: [{ attr: 'Color', value: 'Cool White' }],
      },
    ],
    collections: ['motorcycle-parts-rider-gear'],
  },
  {
    title: 'Yamaha Pro Carbon Knuckle Touring Riding Gloves',
    slug: 'yamaha-carbon-knuckle-riding-gloves',
    categorySlug: 'helmets-riding-gear',
    brandSlug: 'yamaha-genuine',
    shortDescription: 'Breathable mesh riding gloves with hard carbon-fiber knuckle armor and touchscreen tips.',
    description:
      'Designed for warm-weather riding across Bangladesh. Combines reinforced palm sliders, carbon-look hard knuckle guards, silicone throttle grip strips, and smartphone touchscreen index fingertips.',
    warrantyText: '7-Day Easy Replacement',
    thumbnailUrl: IMG.motoGloves,
    galleryUrl: IMG.motoChain,
    isFeatured: false,
    specifications: {
      Protection: 'Molded Carbon Knuckle + Palm Slider',
      Touchscreen: 'Index & Thumb Compatible',
      Material: '3D Air Mesh & Microfiber Suede',
    },
    variants: [
      {
        sku: 'MOTO-GLV-BLK-M',
        regularPrice: 1850,
        salePrice: 1550,
        stock: 40,
        weightGrams: 220,
        attrs: [{ attr: 'Size', value: 'M' }, { attr: 'Color', value: 'Matte Black' }],
      },
      {
        sku: 'MOTO-GLV-BLK-L',
        regularPrice: 1850,
        salePrice: 1550,
        stock: 38,
        weightGrams: 230,
        attrs: [{ attr: 'Size', value: 'L' }, { attr: 'Color', value: 'Matte Black' }],
      },
    ],
    collections: ['motorcycle-parts-rider-gear'],
  },

  // 2. ELECTRONICS (4)
  {
    title: 'Samsung 55" Crystal UHD 4K HDR Smart TV (CU8000)',
    slug: 'samsung-55-crystal-uhd-4k-smart-tv',
    categorySlug: 'tvs-cameras',
    brandSlug: 'samsung',
    shortDescription: 'AirSlim 4K panel with Dynamic Crystal Color, HDR10+, and Tizen Smart Hub.',
    description:
      'Bring cinema-grade clarity to your living room with ultra-slim bezels, Crystal Processor 4K upscaling, built-in YouTube/Netflix/Prime apps, and OTS Lite spatial sound.',
    warrantyText: '2 Years Official Samsung Panel Warranty',
    thumbnailUrl: IMG.tvOled,
    galleryUrl: IMG.catElectronics,
    isFeatured: true,
    specifications: {
      Display: '55-inch 4K UHD (3840 × 2160)',
      HDR: 'HDR10+ & Dynamic Crystal Color',
      Ports: '3× HDMI, 2× USB, Optical, Wi-Fi 5',
      OS: 'Tizen Smart TV',
    },
    variants: [
      {
        sku: 'ELEC-TV-SAM55',
        regularPrice: 68500,
        salePrice: 61900,
        stock: 15,
        weightGrams: 16200,
        attrs: [{ attr: 'Color', value: 'Obsidian Black' }],
      },
    ],
    collections: ['trending-electronics-tech', 'flash-sale'],
  },
  {
    title: 'Sony Alpha ZV-E10 Mirrorless Vlogging Camera (16–50mm Kit)',
    slug: 'sony-alpha-zv-e10-mirrorless-camera',
    categorySlug: 'tvs-cameras',
    brandSlug: 'sony',
    shortDescription: '24.2MP APS-C sensor, 4K oversampled video, Real-Time Eye AF, and flip-out screen.',
    description:
      'Built for YouTube creators, product photographers, and filmmakers. Includes directional 3-capsule mic with wind screen, Background Defocus button, and Product Showcase autofocus mode.',
    warrantyText: '2 Years Official Sony Service Warranty',
    thumbnailUrl: IMG.cameraMirrorless,
    galleryUrl: IMG.actionCam,
    isFeatured: true,
    specifications: {
      Sensor: '24.2MP APS-C Exmor CMOS',
      Video: '4K 30p (6K Oversampled), Full HD 120p',
      Lens: 'E PZ 16–50mm f/3.5–5.6 OSS',
      Mount: 'Sony E-Mount',
    },
    variants: [
      {
        sku: 'ELEC-CAM-ZVE10-BLK',
        regularPrice: 84000,
        salePrice: 77500,
        stock: 16,
        weightGrams: 680,
        attrs: [{ attr: 'Color', value: 'Obsidian Black' }],
      },
    ],
    collections: ['trending-electronics-tech'],
  },
  {
    title: 'Samsung 20000mAh 45W Super Fast Charging PD Power Bank',
    slug: 'samsung-20000mah-45w-pd-power-bank',
    categorySlug: 'power-networking',
    brandSlug: 'samsung',
    shortDescription: 'Triple USB-C 45W Power Delivery fast charger for laptops, tablets, and phones.',
    description:
      'Keep your MacBook Air, Galaxy S24 Ultra, and earbuds powered through load-shedding and travel. Supports 45W Super Fast Charging 2.0 with multi-layer surge protection.',
    warrantyText: '12 Months Official Warranty',
    thumbnailUrl: IMG.powerBank,
    galleryUrl: IMG.catElectronics,
    isFeatured: false,
    specifications: {
      Capacity: '20,000mAh Li-Polymer',
      MaxOutput: '45W USB-C PD 3.0 PPS',
      Ports: '3× USB-C Bidirectional',
    },
    variants: [
      {
        sku: 'ELEC-PB-SAM45W-SLV',
        regularPrice: 4900,
        salePrice: 4250,
        stock: 55,
        weightGrams: 402,
        attrs: [{ attr: 'Color', value: 'Silver' }],
      },
    ],
    collections: ['flash-sale', 'trending-electronics-tech', 'motorcycle-parts-rider-gear'],
  },
  {
    title: 'ASUS RT-AX57 AX3000 Dual-Band Wi-Fi 6 Gigabit Router',
    slug: 'asus-rt-ax57-ax3000-wifi6-router',
    categorySlug: 'power-networking',
    brandSlug: 'asus-rog',
    shortDescription: '3000Mbps Wi-Fi 6 speed with AiMesh support, 160MHz channels, and AiProtection.',
    description:
      'Eliminate dead zones in multi-room apartments with OFDMA and MU-MIMO technology. Handles 4K streaming, online gaming, and 40+ smart home devices effortlessly.',
    warrantyText: '2 Years Official ASUS Warranty',
    thumbnailUrl: IMG.routerWifi,
    galleryUrl: IMG.catElectronics,
    isFeatured: false,
    specifications: {
      Standard: 'Wi-Fi 6 (802.11ax) AX3000',
      Ports: '1× Gigabit WAN + 4× Gigabit LAN',
      Mesh: 'ASUS AiMesh Ready',
    },
    variants: [
      {
        sku: 'ELEC-RTR-AX57',
        regularPrice: 9200,
        salePrice: 8350,
        stock: 28,
        weightGrams: 540,
        attrs: [{ attr: 'Color', value: 'Obsidian Black' }],
      },
    ],
    collections: ['trending-electronics-tech'],
  },

  // 3. SMARTPHONES & GADGETS (4)
  {
    title: 'Apple iPhone 16 Pro 5G (Official Titanium Edition)',
    slug: 'apple-iphone-16-pro-titanium',
    categorySlug: 'flagship-smartphones',
    brandSlug: 'apple',
    shortDescription: 'A18 Pro chip, Grade 5 Titanium frame, 48MP Fusion camera, and 120Hz ProMotion.',
    description:
      'Experience flagship mobile performance with 4K 120fps Dolby Vision video, Camera Control button, USB-C 10Gbps transfer, and all-day battery life—100% BTRC verified.',
    warrantyText: '1 Year Official Apple International Warranty',
    thumbnailUrl: IMG.iphonePro,
    galleryUrl: IMG.catPhones,
    isFeatured: true,
    specifications: {
      Chip: 'Apple A18 Pro (3nm)',
      Display: '6.3" Super Retina XDR 120Hz',
      Camera: '48MP Fusion + 48MP Ultra Wide + 5× Telephoto',
      Build: 'Grade 5 Titanium, IP68',
    },
    variants: [
      {
        sku: 'PHN-IP16P-128-TIT',
        regularPrice: 148000,
        salePrice: 139900,
        stock: 20,
        weightGrams: 199,
        attrs: [{ attr: 'Storage', value: '128GB' }, { attr: 'Color', value: 'Natural Titanium' }],
      },
      {
        sku: 'PHN-IP16P-256-TIT',
        regularPrice: 162000,
        salePrice: 153500,
        stock: 18,
        weightGrams: 199,
        attrs: [{ attr: 'Storage', value: '256GB' }, { attr: 'Color', value: 'Natural Titanium' }],
      },
    ],
    collections: ['trending-electronics-tech', 'flash-sale'],
  },
  {
    title: 'Samsung Galaxy S24 Ultra 5G (12GB RAM, S-Pen)',
    slug: 'samsung-galaxy-s24-ultra-5g',
    categorySlug: 'flagship-smartphones',
    brandSlug: 'samsung',
    shortDescription: 'Snapdragon 8 Gen 3, 200MP quad telephoto camera, Titanium frame, and Galaxy AI.',
    description:
      'Built for power users and mobile creators. Features anti-reflective Gorilla Armor display, integrated low-latency S-Pen, 5000mAh battery, and 7 years of OS updates.',
    warrantyText: '1 Year Official Warranty',
    thumbnailUrl: IMG.samsungUltra,
    galleryUrl: IMG.catPhones,
    isFeatured: true,
    specifications: {
      Chip: 'Snapdragon 8 Gen 3 for Galaxy',
      Display: '6.8" QHD+ Dynamic AMOLED 2X 120Hz',
      Camera: '200MP Main + 50MP 5× Periscope',
      Battery: '5000mAh, 45W Fast Charge',
    },
    variants: [
      {
        sku: 'PHN-S24U-256-BLK',
        regularPrice: 132000,
        salePrice: 121500,
        stock: 22,
        weightGrams: 232,
        attrs: [{ attr: 'Storage', value: '256GB' }, { attr: 'Color', value: 'Obsidian Black' }],
      },
      {
        sku: 'PHN-S24U-512-SLV',
        regularPrice: 146000,
        salePrice: 135900,
        stock: 15,
        weightGrams: 232,
        attrs: [{ attr: 'Storage', value: '512GB' }, { attr: 'Color', value: 'Silver' }],
      },
    ],
    collections: ['trending-electronics-tech'],
  },
  {
    title: 'Apple iPad Air 11" M2 Wi-Fi (Liquid Retina)',
    slug: 'apple-ipad-air-11-m2',
    categorySlug: 'tablets-action-cams',
    brandSlug: 'apple',
    shortDescription: 'Apple M2 performance, Apple Pencil Pro support, and landscape 12MP Center Stage.',
    description:
      'Ultra-thin productivity tablet for university notes, digital illustration, and 4K video editing on the go.',
    warrantyText: '1 Year Official Apple Warranty',
    thumbnailUrl: IMG.tabletPro,
    galleryUrl: IMG.catPhones,
    isFeatured: false,
    specifications: {
      Chip: 'Apple M2 8-Core CPU',
      Display: '11" Liquid Retina P3 Wide Color',
      Connectivity: 'Wi-Fi 6E, USB-C',
    },
    variants: [
      {
        sku: 'PHN-IPAD-M2-128',
        regularPrice: 76000,
        salePrice: 71900,
        stock: 24,
        weightGrams: 462,
        attrs: [{ attr: 'Storage', value: '128GB' }, { attr: 'Color', value: 'Silver' }],
      },
      {
        sku: 'PHN-IPAD-M2-256',
        regularPrice: 88000,
        salePrice: 83500,
        stock: 18,
        weightGrams: 462,
        attrs: [{ attr: 'Storage', value: '256GB' }, { attr: 'Color', value: 'Silver' }],
      },
    ],
    collections: ['trending-electronics-tech'],
  },
  {
    title: 'Sony HDR-AS300R 4K Waterproof Helmet & Action Camera',
    slug: 'sony-4k-waterproof-action-camera',
    categorySlug: 'tablets-action-cams',
    brandSlug: 'sony',
    shortDescription: 'Balanced Optical SteadyShot stabilization for motovlogging and outdoor adventures.',
    description:
      'Capture vibration-free motorcycle rides and underwater footage with ZEISS Tessar lens, IPX8 housing, and crisp stereo wind-reduction audio.',
    warrantyText: '1 Year Official Sony Warranty',
    thumbnailUrl: IMG.actionCam,
    galleryUrl: IMG.cameraMirrorless,
    isFeatured: false,
    specifications: {
      Video: '4K UHD + Optical SteadyShot',
      Waterproof: 'Up to 60m with Included Housing',
      Mount: 'Helmet & Handlebar Kit Included',
    },
    variants: [
      {
        sku: 'PHN-ACT-SONY4K',
        regularPrice: 34500,
        salePrice: 29900,
        stock: 19,
        weightGrams: 110,
        attrs: [{ attr: 'Color', value: 'Obsidian Black' }],
      },
    ],
    collections: ['motorcycle-parts-rider-gear', 'trending-electronics-tech'],
  },

  // 4. FASHION & APPAREL (4)
  {
    title: 'Nike Air Max Pulse Lifestyle Sneakers',
    slug: 'nike-air-max-pulse-sneakers',
    categorySlug: 'sneakers-footwear',
    brandSlug: 'nike',
    shortDescription: 'Point-loaded Air cushioning with breathable textile upper and synthetic leather overlays.',
    description:
      'Engineered for all-day urban comfort with responsive heel Air unit, waffle-inspired rubber outsole, and versatile street-ready silhouette.',
    warrantyText: '7-Day Size Exchange Guarantee',
    thumbnailUrl: IMG.sneakerWhite,
    galleryUrl: IMG.runningShoes,
    isFeatured: true,
    specifications: {
      Upper: 'Breathable Mesh & Leather Overlays',
      Sole: 'Point-Loaded Air Unit + Rubber Outsole',
      Fit: 'True to EU Size',
    },
    variants: [
      {
        sku: 'FASH-NIKE-AMP-41',
        regularPrice: 12900,
        salePrice: 10990,
        stock: 26,
        weightGrams: 720,
        attrs: [{ attr: 'Size', value: '41' }, { attr: 'Color', value: 'Crimson Red' }],
      },
      {
        sku: 'FASH-NIKE-AMP-42',
        regularPrice: 12900,
        salePrice: 10990,
        stock: 30,
        weightGrams: 740,
        attrs: [{ attr: 'Size', value: '42' }, { attr: 'Color', value: 'Crimson Red' }],
      },
      {
        sku: 'FASH-NIKE-AMP-43',
        regularPrice: 12900,
        salePrice: 10990,
        stock: 22,
        weightGrams: 760,
        attrs: [{ attr: 'Size', value: '43' }, { attr: 'Color', value: 'Crimson Red' }],
      },
    ],
    collections: ['flash-sale', 'fashion-sports-lifestyle'],
  },
  {
    title: 'Adidas Originals Urban Moto Biker Jacket',
    slug: 'adidas-urban-moto-biker-jacket',
    categorySlug: 'jackets-accessories',
    brandSlug: 'adidas',
    shortDescription: 'Windproof matte faux-leather shell with zippered pockets and breathable satin lining.',
    description:
      'Tailored modern cut suitable for evening rides and casual layering. Features heavy-duty YKK front zipper, stand collar snap button, and inner phone pocket.',
    warrantyText: '7-Day Easy Replacement',
    thumbnailUrl: IMG.jacketLeather,
    galleryUrl: IMG.catFashion,
    isFeatured: true,
    specifications: {
      Material: 'Water-Resistant Matte PU Leather',
      Zippers: 'YKK Heavy-Duty Metal',
      Fit: 'Regular Tailored Fit',
    },
    variants: [
      {
        sku: 'FASH-JKT-M-BLK',
        regularPrice: 6800,
        salePrice: 5490,
        stock: 25,
        weightGrams: 950,
        attrs: [{ attr: 'Size', value: 'M' }, { attr: 'Color', value: 'Obsidian Black' }],
      },
      {
        sku: 'FASH-JKT-L-BLK',
        regularPrice: 6800,
        salePrice: 5490,
        stock: 32,
        weightGrams: 980,
        attrs: [{ attr: 'Size', value: 'L' }, { attr: 'Color', value: 'Obsidian Black' }],
      },
      {
        sku: 'FASH-JKT-XL-BLK',
        regularPrice: 6800,
        salePrice: 5490,
        stock: 19,
        weightGrams: 1020,
        attrs: [{ attr: 'Size', value: 'XL' }, { attr: 'Color', value: 'Obsidian Black' }],
      },
    ],
    collections: ['fashion-sports-lifestyle', 'motorcycle-parts-rider-gear'],
  },
  {
    title: 'Adidas Commuter 26L Water-Repellent Laptop Backpack',
    slug: 'adidas-commuter-26l-laptop-backpack',
    categorySlug: 'jackets-accessories',
    brandSlug: 'adidas',
    shortDescription: 'Fits up to 16-inch laptops with ergonomic air-mesh straps and hidden anti-theft pocket.',
    description:
      'Built for daily Dhaka office commutes and university campuses. Features weather-resistant ballistic nylon, luggage pass-through strap, and padded tech organizer.',
    warrantyText: '6 Months Stitch & Zipper Warranty',
    thumbnailUrl: IMG.backpackUrban,
    galleryUrl: IMG.catFashion,
    isFeatured: false,
    specifications: {
      Capacity: '26 Litres (Fits 16" Laptop)',
      Fabric: 'Water-Repellent 900D Recycled Polyester',
      Weight: '780g',
    },
    variants: [
      {
        sku: 'FASH-BP-AD26-BLK',
        regularPrice: 4400,
        salePrice: 3690,
        stock: 48,
        weightGrams: 780,
        attrs: [{ attr: 'Color', value: 'Obsidian Black' }],
      },
      {
        sku: 'FASH-BP-AD26-NVY',
        regularPrice: 4400,
        salePrice: 3690,
        stock: 34,
        weightGrams: 780,
        attrs: [{ attr: 'Color', value: 'Midnight Navy' }],
      },
    ],
    collections: ['fashion-sports-lifestyle', 'motorcycle-parts-rider-gear'],
  },
  {
    title: 'Polarized UV400 Classic Wayfarer Sunglasses',
    slug: 'polarized-uv400-classic-sunglasses',
    categorySlug: 'jackets-accessories',
    brandSlug: 'nike',
    shortDescription: 'Glare-blocking polarized lenses with lightweight acetate frame and hard case.',
    description:
      'Reduces harsh road glare while riding or driving under bright sun. Blocks 100% UVA/UVB rays with scratch-resistant TAC polarized lenses.',
    warrantyText: '7-Day Easy Replacement',
    thumbnailUrl: IMG.sunglassesClassic,
    galleryUrl: IMG.catFashion,
    isFeatured: false,
    specifications: {
      Lens: 'TAC Polarized UV400',
      Frame: 'Lightweight Matte Acetate',
      Included: 'Hard Case + Microfiber Cloth',
    },
    variants: [
      {
        sku: 'FASH-SUN-UV400-BLK',
        regularPrice: 2200,
        salePrice: 1690,
        stock: 60,
        weightGrams: 95,
        attrs: [{ attr: 'Color', value: 'Obsidian Black' }],
      },
    ],
    collections: ['fashion-sports-lifestyle', 'flash-sale', 'motorcycle-parts-rider-gear'],
  },

  // 5. SPORTS & OUTDOORS (4)
  {
    title: 'Decathlon 20kg Adjustable Cast-Iron Dumbbell & Barbell Set',
    slug: 'decathlon-20kg-adjustable-dumbbell-set',
    categorySlug: 'gym-fitness',
    brandSlug: 'decathlon',
    shortDescription: 'Complete home strength kit with knurled steel handles, spinlock collars, and carry case.',
    description:
      'Transform any room into a home gym. Includes 2 threaded dumbbell bars, connecting rod for barbell workouts, and precision cast-iron weight plates.',
    warrantyText: '2 Years Structural Warranty',
    thumbnailUrl: IMG.dumbbellsSet,
    galleryUrl: IMG.catSports,
    isFeatured: true,
    specifications: {
      TotalWeight: '20kg (2× 10kg Adjustable)',
      Material: 'Powder-Coated Cast Iron & Steel',
      Storage: 'Molded Carry Case Included',
    },
    variants: [
      {
        sku: 'SPRT-DMB-20KG',
        regularPrice: 6900,
        salePrice: 5890,
        stock: 28,
        weightGrams: 20500,
        attrs: [{ attr: 'Pack', value: '20kg Kit' }],
      },
    ],
    collections: ['fashion-sports-lifestyle', 'flash-sale'],
  },
  {
    title: 'Nike Pegasus 41 Breathable Marathon Running Shoes',
    slug: 'nike-pegasus-41-running-shoes',
    categorySlug: 'outdoor-camping',
    brandSlug: 'nike',
    shortDescription: 'ReactX foam midsole with dual Air Zoom units for energized road running.',
    description:
      'Engineered mesh upper reduces weight and boosts airflow on humid morning runs. Dual Air Zoom units deliver snappy heel-to-toe transitions.',
    warrantyText: '7-Day Size Exchange Guarantee',
    thumbnailUrl: IMG.runningShoes,
    galleryUrl: IMG.sneakerWhite,
    isFeatured: true,
    specifications: {
      Midsole: 'ReactX Foam + Dual Air Zoom',
      Drop: '10mm Heel-to-Toe',
      Weight: '297g (EU 42)',
    },
    variants: [
      {
        sku: 'SPRT-PEG41-41',
        regularPrice: 14500,
        salePrice: 12490,
        stock: 22,
        weightGrams: 650,
        attrs: [{ attr: 'Size', value: '41' }, { attr: 'Color', value: 'Midnight Navy' }],
      },
      {
        sku: 'SPRT-PEG41-42',
        regularPrice: 14500,
        salePrice: 12490,
        stock: 26,
        weightGrams: 670,
        attrs: [{ attr: 'Size', value: '42' }, { attr: 'Color', value: 'Midnight Navy' }],
      },
      {
        sku: 'SPRT-PEG41-43',
        regularPrice: 14500,
        salePrice: 12490,
        stock: 20,
        weightGrams: 690,
        attrs: [{ attr: 'Size', value: '43' }, { attr: 'Color', value: 'Midnight Navy' }],
      },
    ],
    collections: ['fashion-sports-lifestyle'],
  },
  {
    title: 'Decathlon Quechua MH100 3-Person Waterproof Camping Tent',
    slug: 'decathlon-quechua-3-person-camping-tent',
    categorySlug: 'outdoor-camping',
    brandSlug: 'decathlon',
    shortDescription: 'Quick dome setup with 2000mm waterproof flysheet for Sajek, Bandarban, and beach trips.',
    description:
      'Tested against heavy rain and 40 km/h winds. Features freestanding fiberglass pole structure, double mosquito-mesh ventilation doors, and compact carry bag.',
    warrantyText: '2 Years Official Decathlon Warranty',
    thumbnailUrl: IMG.campingTent,
    galleryUrl: IMG.catSports,
    isFeatured: false,
    specifications: {
      Capacity: '3 Adults (195 × 210 cm)',
      Waterproof: '2000mm Flysheet / 5000mm Groundsheet',
      Weight: '3.4 kg',
    },
    variants: [
      {
        sku: 'SPRT-TNT-3P',
        regularPrice: 8900,
        salePrice: 7650,
        stock: 21,
        weightGrams: 3400,
        attrs: [{ attr: 'Color', value: 'Forest Green' }],
      },
    ],
    collections: ['fashion-sports-lifestyle'],
  },
  {
    title: 'Decathlon 8mm High-Density Non-Slip TPE Yoga & Exercise Mat',
    slug: 'decathlon-8mm-non-slip-yoga-mat',
    categorySlug: 'gym-fitness',
    brandSlug: 'decathlon',
    shortDescription: 'Eco-friendly dual-texture cushioning with alignment lines and carry strap.',
    description:
      'Extra-thick 8mm joint support for yoga, pilates, and HIIT floor workouts. Moisture-resistant closed-cell TPE wipes clean in seconds.',
    warrantyText: '6 Months Replacement Warranty',
    thumbnailUrl: IMG.yogaMat,
    galleryUrl: IMG.catSports,
    isFeatured: false,
    specifications: {
      Thickness: '8mm High-Density TPE',
      Dimensions: '183 × 61 cm',
      Included: 'Nylon Carry Strap',
    },
    variants: [
      {
        sku: 'SPRT-YOG-8MM-NVY',
        regularPrice: 2150,
        salePrice: 1790,
        stock: 64,
        weightGrams: 1100,
        attrs: [{ attr: 'Color', value: 'Midnight Navy' }],
      },
    ],
    collections: ['fashion-sports-lifestyle'],
  },

  // 6. AUDIO & WEARABLES (4)
  {
    title: 'Sony WH-1000XM5 Wireless Noise-Cancelling Headphones',
    slug: 'sony-wh-1000xm5-anc-headphones',
    categorySlug: 'headphones-earbuds',
    brandSlug: 'sony',
    shortDescription: '8-microphone flagship ANC, LDAC Hi-Res Audio, multipoint Bluetooth, and 30-hr battery.',
    description:
      'Silence traffic and office chatter with Dual Processor V1 + QN1 noise cancellation, crystal-clear beamforming call microphones, and ultra-soft synthetic leather earcups.',
    warrantyText: '1 Year Official Sony Warranty',
    thumbnailUrl: IMG.headphonesAnc,
    galleryUrl: IMG.catAudio,
    isFeatured: true,
    specifications: {
      ANC: 'Auto NC Optimizer with 8 Microphones',
      Battery: '30 Hours (ANC On), 3-min Quick Charge = 3 hrs',
      Codecs: 'LDAC, AAC, SBC',
    },
    variants: [
      {
        sku: 'AUD-XM5-BLK',
        regularPrice: 41500,
        salePrice: 36900,
        stock: 25,
        weightGrams: 250,
        attrs: [{ attr: 'Color', value: 'Obsidian Black' }],
      },
      {
        sku: 'AUD-XM5-SLV',
        regularPrice: 41500,
        salePrice: 36900,
        stock: 19,
        weightGrams: 250,
        attrs: [{ attr: 'Color', value: 'Silver' }],
      },
    ],
    collections: ['trending-electronics-tech', 'flash-sale'],
  },
  {
    title: 'Apple AirPods Pro (2nd Gen, USB-C MagSafe Case)',
    slug: 'apple-airpods-pro-2-usbc',
    categorySlug: 'headphones-earbuds',
    brandSlug: 'apple',
    shortDescription: 'H2 chip, 2× stronger Active Noise Cancellation, Adaptive Audio, and Precision Finding.',
    description:
      'Seamless Apple ecosystem audio with Personalized Spatial Audio, IP54 dust/sweat resistance, and up to 30 hours total listening with the MagSafe USB-C case.',
    warrantyText: '1 Year Official Apple Warranty',
    thumbnailUrl: IMG.earbudsPro,
    galleryUrl: IMG.catAudio,
    isFeatured: true,
    specifications: {
      Chip: 'Apple H2 Headphone Chip',
      Battery: '6 hrs buds / 30 hrs with MagSafe Case',
      Resistance: 'IP54 Dust, Sweat & Water Resistant',
    },
    variants: [
      {
        sku: 'AUD-APP2-USBC',
        regularPrice: 31000,
        salePrice: 27900,
        stock: 34,
        weightGrams: 61,
        attrs: [{ attr: 'Color', value: 'Pearl White' }],
      },
    ],
    collections: ['trending-electronics-tech'],
  },
  {
    title: 'Samsung Galaxy Watch 7 Bluetooth 44mm (Sapphire Glass)',
    slug: 'samsung-galaxy-watch-7-44mm',
    categorySlug: 'smartwatches-speakers',
    brandSlug: 'samsung',
    shortDescription: '3nm 5-core processor, Dual-Frequency GPS, BioActive health sensor, and Wear OS.',
    description:
      'Track sleep apnea signs, body composition, heart rate zones, and outdoor runs with pinpoint L1+L5 GPS accuracy on a bright 2000-nit Sapphire Crystal AMOLED display.',
    warrantyText: '1 Year Official Warranty',
    thumbnailUrl: IMG.smartwatchPro,
    galleryUrl: IMG.catAudio,
    isFeatured: false,
    specifications: {
      Display: '1.5" Super AMOLED Sapphire Crystal',
      GPS: 'Dual-Frequency L1 + L5',
      Waterproof: '5ATM + IP68 + MIL-STD-810H',
    },
    variants: [
      {
        sku: 'AUD-GW7-44-GRN',
        regularPrice: 34500,
        salePrice: 29900,
        stock: 27,
        weightGrams: 34,
        attrs: [{ attr: 'Color', value: 'Forest Green' }],
      },
      {
        sku: 'AUD-GW7-44-SLV',
        regularPrice: 34500,
        salePrice: 29900,
        stock: 21,
        weightGrams: 34,
        attrs: [{ attr: 'Color', value: 'Silver' }],
      },
    ],
    collections: ['trending-electronics-tech'],
  },
  {
    title: 'JBL Charge 5 Waterproof Portable Bluetooth Speaker',
    slug: 'jbl-charge-5-bluetooth-speaker',
    categorySlug: 'smartwatches-speakers',
    brandSlug: 'jbl',
    shortDescription: '40W JBL Original Pro Sound, IP67 dust/waterproof, 20-hr playtime, and built-in powerbank.',
    description:
      'Bring punchy bass to rooftops, picnics, and beach trips. Built with separate tweeter, racetrack driver, dual passive radiators, and PartyBoost stereo pairing.',
    warrantyText: '1 Year Official JBL Warranty',
    thumbnailUrl: IMG.btSpeaker,
    galleryUrl: IMG.catAudio,
    isFeatured: false,
    specifications: {
      Output: '30W Woofer + 10W Tweeter (40W RMS)',
      Battery: '20 Hours + USB Powerbank Out',
      Rating: 'IP67 Waterproof & Dustproof',
    },
    variants: [
      {
        sku: 'AUD-JBL-C5-BLK',
        regularPrice: 18500,
        salePrice: 15900,
        stock: 30,
        weightGrams: 960,
        attrs: [{ attr: 'Color', value: 'Obsidian Black' }],
      },
      {
        sku: 'AUD-JBL-C5-NVY',
        regularPrice: 18500,
        salePrice: 15900,
        stock: 24,
        weightGrams: 960,
        attrs: [{ attr: 'Color', value: 'Midnight Navy' }],
      },
    ],
    collections: ['flash-sale', 'trending-electronics-tech'],
  },

  // 7. COMPUTING & GAMING (4)
  {
    title: 'Apple MacBook Pro 14" M3 Pro (18GB RAM, 512GB SSD)',
    slug: 'apple-macbook-pro-14-m3-pro',
    categorySlug: 'laptops-ultrabooks',
    brandSlug: 'apple',
    shortDescription: 'Liquid Retina XDR 120Hz display, 18-hour battery, and whisper-quiet pro workstation power.',
    description:
      'Built for software engineers, video editors, and UI designers. Features 11-core CPU, 14-core GPU, MagSafe 3, HDMI, SDXC card slot, and 6-speaker Spatial Audio.',
    warrantyText: '1 Year Official Apple International Warranty',
    thumbnailUrl: IMG.macbookPro,
    galleryUrl: IMG.catComputing,
    isFeatured: true,
    specifications: {
      Processor: 'Apple M3 Pro (11-Core CPU, 14-Core GPU)',
      Memory: '18GB Unified Memory, 512GB NVMe SSD',
      Display: '14.2" Liquid Retina XDR ProMotion 120Hz',
    },
    variants: [
      {
        sku: 'CMP-MBP14-512-BLK',
        regularPrice: 245000,
        salePrice: 232000,
        stock: 15,
        weightGrams: 1610,
        attrs: [{ attr: 'Storage', value: '512GB' }, { attr: 'Color', value: 'Obsidian Black' }],
      },
    ],
    collections: ['trending-electronics-tech'],
  },
  {
    title: 'ASUS ROG Strix G16 Gaming Laptop (i7-13650HX, RTX 4060 8GB)',
    slug: 'asus-rog-strix-g16-rtx-4060',
    categorySlug: 'laptops-ultrabooks',
    brandSlug: 'asus-rog',
    shortDescription: '165Hz FHD+ IPS panel, 16GB DDR5, 1TB PCIe 4.0 SSD, and Tri-Fan Liquid Metal cooling.',
    description:
      'Dominate AAA titles and 3D rendering workloads with full-wattage 140W RTX 4060 graphics, MUX Switch with NVIDIA Advanced Optimus, and customizable Aura Sync RGB.',
    warrantyText: '2 Years Official ASUS Global Warranty',
    thumbnailUrl: IMG.gamingLaptop,
    galleryUrl: IMG.catComputing,
    isFeatured: true,
    specifications: {
      CPU: 'Intel Core i7-13650HX (14 Cores)',
      GPU: 'NVIDIA GeForce RTX 4060 8GB (140W)',
      RAM_SSD: '16GB DDR5-4800 / 1TB Gen4 SSD',
      Display: '16" 165Hz 100% sRGB G-Sync',
    },
    variants: [
      {
        sku: 'CMP-ROG-G16-1TB',
        regularPrice: 178000,
        salePrice: 166500,
        stock: 16,
        weightGrams: 2500,
        attrs: [{ attr: 'Storage', value: '1TB' }, { attr: 'Color', value: 'Obsidian Black' }],
      },
    ],
    collections: ['trending-electronics-tech', 'flash-sale'],
  },
  {
    title: 'ASUS ROG Azoth 75% Wireless Hot-Swappable Mechanical Keyboard',
    slug: 'asus-rog-azoth-mechanical-keyboard',
    categorySlug: 'gaming-peripherals',
    brandSlug: 'asus-rog',
    shortDescription: 'Gasket-mount 75% layout with OLED display, pre-lubed NX switches, and tri-mode wireless.',
    description:
      'Custom keyboard feel right out of the box with silicone gasket dampening, PBT doubleshot keycaps, 2.4GHz SpeedNova low-latency wireless, Bluetooth, and USB-C.',
    warrantyText: '1 Year Official ASUS Warranty',
    thumbnailUrl: IMG.mechKeyboard,
    galleryUrl: IMG.catComputing,
    isFeatured: false,
    specifications: {
      Layout: '75% Compact + 2" OLED Control Screen',
      Switches: 'Hot-Swappable Pre-Lubed ROG NX Red',
      Connectivity: '2.4GHz Wireless / Bluetooth 5.1 / USB-C',
    },
    variants: [
      {
        sku: 'CMP-KB-AZOTH-BLK',
        regularPrice: 24500,
        salePrice: 21900,
        stock: 22,
        weightGrams: 1186,
        attrs: [{ attr: 'Color', value: 'Obsidian Black' }],
      },
    ],
    collections: ['trending-electronics-tech'],
  },
  {
    title: 'ASUS ROG Harpe Ace 54g Ultra-Light Wireless Esports Mouse',
    slug: 'asus-rog-harpe-ace-wireless-mouse',
    categorySlug: 'gaming-peripherals',
    brandSlug: 'asus-rog',
    shortDescription: '54-gram bio-nylon shell, 36,000 DPI AimPoint sensor, and 90-hour wireless battery.',
    description:
      'Co-developed with esports pros for effortless flick shots and zero-drag PTFE skates. Supports SpeedNova 2.4GHz, Bluetooth, and ultralight paracord charging.',
    warrantyText: '1 Year Official ASUS Warranty',
    thumbnailUrl: IMG.gamingMouse,
    galleryUrl: IMG.catComputing,
    isFeatured: false,
    specifications: {
      Weight: '54g Ultra-Lightweight',
      Sensor: '36,000 DPI ROG AimPoint Optical',
      Battery: 'Up to 90 Hours',
    },
    variants: [
      {
        sku: 'CMP-MS-HARPE-BLK',
        regularPrice: 12500,
        salePrice: 10900,
        stock: 35,
        weightGrams: 54,
        attrs: [{ attr: 'Color', value: 'Obsidian Black' }],
      },
    ],
    collections: ['trending-electronics-tech'],
  },

  // 8. HOME & LIVING (4)
  {
    title: 'Philips 2200 Series Fully Automatic Espresso Coffee Machine',
    slug: 'philips-2200-automatic-espresso-machine',
    categorySlug: 'kitchen-air-care',
    brandSlug: 'philips',
    shortDescription: '100% ceramic burr grinder, Classic Milk Frother, and one-touch aroma customization.',
    description:
      'Brew fresh bean-to-cup espresso and creamy cappuccinos at home in under a minute. AquaClean filter delivers up to 5,000 cups before descaling.',
    warrantyText: '2 Years Official Philips Warranty',
    thumbnailUrl: IMG.espressoMachine,
    galleryUrl: IMG.catHome,
    isFeatured: true,
    specifications: {
      Pressure: '15 Bar Pump Pressure',
      Grinder: '12-Step 100% Ceramic Burr',
      Tank: '1.8L Removable Water Tank',
    },
    variants: [
      {
        sku: 'HOME-ESP-PH2200',
        regularPrice: 54000,
        salePrice: 48900,
        stock: 16,
        weightGrams: 7500,
        attrs: [{ attr: 'Color', value: 'Obsidian Black' }],
      },
    ],
    collections: ['fashion-sports-lifestyle'],
  },
  {
    title: 'Philips Series 1000i True HEPA Smart Air Purifier (AC1715)',
    slug: 'philips-1000i-hepa-air-purifier',
    categorySlug: 'kitchen-air-care',
    brandSlug: 'philips',
    shortDescription: 'Captures 99.97% of PM2.5 dust, smog, and allergens with whisper-quiet 15dB Sleep Mode.',
    description:
      'Built for Dhaka urban air quality. Cleans rooms up to 78 m² with 300 m³/h CADR, real-time AQI color ring, and mobile app scheduling.',
    warrantyText: '2 Years Official Philips Warranty',
    thumbnailUrl: IMG.airPurifier,
    galleryUrl: IMG.catHome,
    isFeatured: true,
    specifications: {
      Coverage: 'Up to 78 m² (CADR 300 m³/h)',
      Filtration: 'NanoProtect HEPA + Active Carbon',
      Noise: '15 dB Ultra-Quiet Sleep Mode',
    },
    variants: [
      {
        sku: 'HOME-AIR-PH1000I',
        regularPrice: 28500,
        salePrice: 24900,
        stock: 24,
        weightGrams: 4100,
        attrs: [{ attr: 'Color', value: 'Pearl White' }],
      },
    ],
    collections: ['flash-sale', 'fashion-sports-lifestyle'],
  },
  {
    title: 'Philips EyeCare Smart LED Architect Desk Lamp',
    slug: 'philips-eyecare-smart-led-desk-lamp',
    categorySlug: 'smart-home-lighting',
    brandSlug: 'philips',
    shortDescription: 'Flicker-free CRI 95+ illumination with 5 color temperatures and touch dimmer.',
    description:
      'Reduces eye fatigue during late-night coding and study sessions. Precision aluminum arm folds flat and remembers your last brightness level.',
    warrantyText: '1 Year Official Philips Warranty',
    thumbnailUrl: IMG.deskLamp,
    galleryUrl: IMG.catHome,
    isFeatured: false,
    specifications: {
      ColorRendering: 'CRI 95+ Anti-Glare Optics',
      Modes: '2700K Warm to 6500K Daylight',
      Power: '12W Energy-Saving LED',
    },
    variants: [
      {
        sku: 'HOME-LMP-EYE-BLK',
        regularPrice: 4600,
        salePrice: 3890,
        stock: 46,
        weightGrams: 920,
        attrs: [{ attr: 'Color', value: 'Obsidian Black' }],
      },
    ],
    collections: ['fashion-sports-lifestyle'],
  },
  {
    title: 'Philips HomeRun 3000 Aqua LiDAR Robot Vacuum & Mop',
    slug: 'philips-homerun-3000-robot-vacuum',
    categorySlug: 'smart-home-lighting',
    brandSlug: 'philips',
    shortDescription: '4000Pa strong suction, 360° laser room mapping, and simultaneous vacuum + wet mop.',
    description:
      'Automate daily floor cleaning across tile, wood, and low-pile rugs. Automatically boosts suction on carpets and returns to dock to recharge.',
    warrantyText: '2 Years Official Philips Warranty',
    thumbnailUrl: IMG.vacuumRobot,
    galleryUrl: IMG.catHome,
    isFeatured: false,
    specifications: {
      Suction: '4000Pa Ultra-Strong',
      Navigation: '360° LiDAR Multi-Floor Mapping',
      Runtime: 'Up to 200 Minutes',
    },
    variants: [
      {
        sku: 'HOME-VAC-HR3000',
        regularPrice: 44500,
        salePrice: 39900,
        stock: 18,
        weightGrams: 3800,
        attrs: [{ attr: 'Color', value: 'Obsidian Black' }],
      },
    ],
    collections: ['fashion-sports-lifestyle'],
  },
];

const COLLECTIONS = [
  {
    name: 'Flash Sale Deals',
    slug: 'flash-sale',
    description: 'Limited-time price drops across motorcycle gear, flagship electronics, and lifestyle picks.',
    bannerUrl: IMG.bannerFlash,
    badgeText: 'LIMITED TIME',
    showOnHomePage: true,
    designTemplate: 'collection-1',
    sortOrder: 1,
    hasCountdown: true,
  },
  {
    name: 'Motorcycle Parts & Rider Gear',
    slug: 'motorcycle-parts-rider-gear',
    description: 'DOT helmets, synthetic 4T engine oils, Bi-LED headlights, and armored riding gear.',
    bannerUrl: IMG.bannerMoto,
    badgeText: 'RIDER CHOICE',
    showOnHomePage: true,
    designTemplate: 'collection-2',
    sortOrder: 2,
    hasCountdown: false,
  },
  {
    name: 'Trending Electronics & Tech',
    slug: 'trending-electronics-tech',
    description: 'Official smartphones, creator laptops, ANC audio, and 4K displays backed by warranty.',
    bannerUrl: IMG.bannerTech,
    badgeText: 'TOP RATED',
    showOnHomePage: true,
    designTemplate: 'default',
    sortOrder: 3,
    hasCountdown: false,
  },
  {
    name: 'Fashion, Sports & Everyday Lifestyle',
    slug: 'fashion-sports-lifestyle',
    description: 'Authentic sneakers, jackets, home gym equipment, camping gear, and smart living.',
    bannerUrl: IMG.bannerLifestyle,
    badgeText: 'NEW SEASON',
    showOnHomePage: true,
    designTemplate: 'collection-1',
    sortOrder: 4,
    hasCountdown: false,
  },
];

const REVIEW_TEMPLATES = [
  {
    rating: 5,
    title: '100% genuine and super fast Dhaka delivery',
    comment:
      'Received factory-sealed packaging with the printed VAT invoice inside 24 hours in Dhanmondi. Build quality is exactly as described.',
  },
  {
    rating: 5,
    title: 'Best price with official warranty',
    comment:
      'Checked the serial number and warranty card—completely authentic. Packaging was bubble-wrapped very carefully.',
  },
  {
    rating: 4,
    title: 'Great value for money',
    comment:
      'Very happy with the product performance so far. Delivery to Chattogram took 3 days and the rider let me check the outer seal first.',
  },
  {
    rating: 5,
    title: 'Highly recommended!',
    comment:
      'Third order from A to Z Ecommerce and the quality is consistently top notch. Customer support even helped me pick the right variant.',
  },
];

async function verifyAllImages() {
  const uniqueUrls = Array.from(new Set(Object.values(IMG)));
  console.log(`Verifying ${uniqueUrls.length} Unsplash image URLs...`);
  const broken: string[] = [];

  await Promise.all(
    uniqueUrls.map(async (url) => {
      try {
        const res = await fetch(url, { method: 'HEAD' });
        if (!res.ok) {
          broken.push(`${res.status} ${url}`);
        }
      } catch (err) {
        broken.push(`ERR ${url}: ${(err as Error).message}`);
      }
    }),
  );

  if (broken.length > 0) {
    console.error('Broken image URLs detected:\n' + broken.join('\n'));
    throw new Error(`${broken.length} image URLs failed verification`);
  }
  console.log(`All ${uniqueUrls.length} image URLs verified HTTP 200 OK.`);
}

async function clearCatalogTables() {
  console.log('Clearing Collection, Product, Category, Brand, and dependent catalog tables...');
  await prisma.collectionProduct.deleteMany();
  await prisma.collectionCategory.deleteMany();
  await prisma.collectionTag.deleteMany();
  await prisma.collection.deleteMany();
  await prisma.review.deleteMany();
  await prisma.wishlistItem.deleteMany();
  await prisma.cartItem.deleteMany();
  await prisma.productTag.deleteMany();
  await prisma.productVariantAttributeValue.deleteMany();
  await prisma.stockMovement.deleteMany();
  await prisma.inventory.deleteMany();
  await prisma.productVariant.deleteMany();
  await prisma.productImage.deleteMany();
  await prisma.product.deleteMany();
  await prisma.category.updateMany({ data: { parentId: null } });
  await prisma.category.deleteMany();
  await prisma.brand.deleteMany();
  console.log('Catalog tables cleared cleanly.');
}

async function ensureAttributes() {
  const specs: Array<{
    name: 'Color' | 'Size' | 'Storage' | 'Pack';
    slug: string;
    type: AttributeType;
    values: Array<{ value: string; colorCode?: string }>;
  }> = [
    {
      name: 'Color',
      slug: 'color',
      type: AttributeType.COLOR,
      values: [
        { value: 'Obsidian Black', colorCode: '#0F172A' },
        { value: 'Matte Black', colorCode: '#1E293B' },
        { value: 'Silver', colorCode: '#CBD5E1' },
        { value: 'Natural Titanium', colorCode: '#94A3B8' },
        { value: 'Pearl White', colorCode: '#F8FAFC' },
        { value: 'Midnight Navy', colorCode: '#1E3A8A' },
        { value: 'Crimson Red', colorCode: '#DC2626' },
        { value: 'Forest Green', colorCode: '#15803D' },
        { value: 'Cool White', colorCode: '#E0F2FE' },
      ],
    },
    {
      name: 'Size',
      slug: 'size',
      type: AttributeType.BUTTON,
      values: [
        { value: 'M' },
        { value: 'L' },
        { value: 'XL' },
        { value: '41' },
        { value: '42' },
        { value: '43' },
      ],
    },
    {
      name: 'Storage',
      slug: 'storage',
      type: AttributeType.BUTTON,
      values: [
        { value: '128GB' },
        { value: '256GB' },
        { value: '512GB' },
        { value: '1TB' },
      ],
    },
    {
      name: 'Pack',
      slug: 'pack',
      type: AttributeType.BUTTON,
      values: [
        { value: '1 Litre' },
        { value: '2 Litre Combo' },
        { value: '20kg Kit' },
      ],
    },
  ];

  const valueMap = new Map<string, string>();

  for (let i = 0; i < specs.length; i++) {
    const s = specs[i]!;
    const attr = await prisma.attribute.upsert({
      where: { slug: s.slug },
      update: { name: s.name, type: s.type, isActive: true, sortOrder: i + 1 },
      create: { name: s.name, slug: s.slug, type: s.type, isActive: true, sortOrder: i + 1 },
    });

    for (let j = 0; j < s.values.length; j++) {
      const v = s.values[j]!;
      const av = await prisma.attributeValue.upsert({
        where: { attributeId_value: { attributeId: attr.id, value: v.value } },
        update: { label: v.value, colorCode: v.colorCode ?? null, sortOrder: j + 1, isActive: true },
        create: {
          attributeId: attr.id,
          value: v.value,
          label: v.value,
          colorCode: v.colorCode ?? null,
          sortOrder: j + 1,
          isActive: true,
        },
      });
      valueMap.set(`${s.name}:${v.value}`, av.id);
    }
  }

  return valueMap;
}

async function main() {
  const verifyOnly = process.argv.includes('--verify-only');
  await verifyAllImages();
  if (verifyOnly) {
    return;
  }

  await clearCatalogTables();

  // 1. Seed Brands
  const brandMap = new Map<string, string>();
  for (const b of BRANDS) {
    const created = await prisma.brand.create({
      data: {
        name: b.name,
        slug: b.slug,
        description: b.description,
        website: b.website,
        isActive: true,
        showOnHome: b.showOnHome,
        sortOrder: b.sortOrder,
      },
    });
    brandMap.set(b.slug, created.id);
  }
  console.log(`Seeded ${brandMap.size} brands.`);

  // 2. Seed Categories (8 Main + 17 Sub)
  const categoryMap = new Map<string, string>();
  for (const cat of CATEGORIES) {
    const parent = await prisma.category.create({
      data: {
        name: cat.name,
        slug: cat.slug,
        description: cat.description,
        imageUrl: cat.imageUrl,
        isActive: true,
        showInBrowseCatalog: true,
        sortOrder: cat.sortOrder,
      },
    });
    categoryMap.set(cat.slug, parent.id);

    for (const child of cat.children) {
      const sub = await prisma.category.create({
        data: {
          name: child.name,
          slug: child.slug,
          description: child.description,
          imageUrl: child.imageUrl,
          parentId: parent.id,
          isActive: true,
          showInBrowseCatalog: false,
          sortOrder: child.sortOrder,
        },
      });
      categoryMap.set(child.slug, sub.id);
    }
  }
  console.log(`Seeded ${categoryMap.size} categories (8 main + ${categoryMap.size - 8} sub).`);

  // 3. Ensure Attributes
  const attrValueMap = await ensureAttributes();

  // 4. Seed Collections
  const now = new Date();
  const sevenDaysLater = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  const collectionMap = new Map<string, string>();
  for (const col of COLLECTIONS) {
    const created = await prisma.collection.create({
      data: {
        name: col.name,
        slug: col.slug,
        description: col.description,
        bannerUrl: col.bannerUrl,
        badgeText: col.badgeText,
        showOnHomePage: col.showOnHomePage,
        designTemplate: col.designTemplate,
        isActive: true,
        startDate: col.hasCountdown ? now : null,
        endDate: col.hasCountdown ? sevenDaysLater : null,
        sortOrder: col.sortOrder,
      },
    });
    collectionMap.set(col.slug, created.id);
  }
  console.log(`Seeded ${collectionMap.size} homepage collections.`);

  // 5. Fetch existing users for realistic verified reviews
  const users = await prisma.user.findMany({
    select: { id: true },
    take: 10,
    orderBy: { createdAt: 'asc' },
  });

  // 6. Seed Products + Images + Variants + Inventory + Collection links + Reviews
  const collectionCounters = new Map<string, number>();
  let totalVariants = 0;
  let totalReviews = 0;

  for (const p of PRODUCTS) {
    const categoryId = categoryMap.get(p.categorySlug);
    if (!categoryId) throw new Error(`Missing category ${p.categorySlug}`);
    const brandId = brandMap.get(p.brandSlug) ?? null;

    const product = await prisma.product.create({
      data: {
        title: p.title,
        slug: p.slug,
        shortDescription: p.shortDescription,
        description: p.description,
        categoryId,
        brandId,
        thumbnailUrl: p.thumbnailUrl,
        warrantyText: p.warrantyText,
        specifications: p.specifications,
        isFeatured: p.isFeatured,
        isActive: true,
      },
    });

    const primaryImage = await prisma.productImage.create({
      data: {
        productId: product.id,
        imageUrl: p.thumbnailUrl,
        altText: p.title,
        isPrimary: true,
        sortOrder: 0,
      },
    });

    if (p.galleryUrl && p.galleryUrl !== p.thumbnailUrl) {
      await prisma.productImage.create({
        data: {
          productId: product.id,
          imageUrl: p.galleryUrl,
          altText: `${p.title} gallery view`,
          isPrimary: false,
          sortOrder: 1,
        },
      });
    }

    for (const v of p.variants) {
      const salePercentage =
        v.salePrice && v.regularPrice > v.salePrice
          ? Math.round(((v.regularPrice - v.salePrice) / v.regularPrice) * 100)
          : null;

      const variant = await prisma.productVariant.create({
        data: {
          productId: product.id,
          sku: v.sku,
          regularPrice: v.regularPrice,
          salePrice: v.salePrice ?? null,
          salePercentage,
          weightGrams: v.weightGrams,
          imageId: primaryImage.id,
          imageUrl: p.thumbnailUrl,
          isActive: true,
        },
      });

      for (const a of v.attrs) {
        const avId = attrValueMap.get(`${a.attr}:${a.value}`);
        if (avId) {
          await prisma.productVariantAttributeValue.create({
            data: { variantId: variant.id, attributeValueId: avId },
          });
        }
      }

      await prisma.inventory.create({
        data: {
          variantId: variant.id,
          quantity: v.stock,
          reservedQuantity: 0,
          lowStockThreshold: 5,
        },
      });

      await prisma.stockMovement.create({
        data: {
          variantId: variant.id,
          type: StockMovementType.INITIAL,
          quantityChange: v.stock,
          previousQuantity: 0,
          newQuantity: v.stock,
          notes: 'Demo catalog seed',
        },
      });

      totalVariants++;
    }

    for (const colSlug of p.collections) {
      const colId = collectionMap.get(colSlug);
      if (!colId) continue;
      const nextSort = (collectionCounters.get(colSlug) ?? 0) + 1;
      collectionCounters.set(colSlug, nextSort);
      await prisma.collectionProduct.create({
        data: {
          collectionId: colId,
          productId: product.id,
          sortOrder: nextSort,
          isPinned: nextSort <= 2,
        },
      });
    }

    // Add 3–4 realistic approved reviews per product
    if (users.length > 0) {
      const reviewCount = Math.min(REVIEW_TEMPLATES.length, Math.max(3, users.length > 3 ? 4 : users.length));
      for (let r = 0; r < reviewCount; r++) {
        const tpl = REVIEW_TEMPLATES[r]!;
        const reviewer = users[r % users.length]!;
        await prisma.review.create({
          data: {
            productId: product.id,
            userId: reviewer.id,
            rating: tpl.rating,
            title: tpl.title,
            comment: tpl.comment,
            isVerifiedPurchase: true,
            status: ReviewStatus.APPROVED,
          },
        });
        totalReviews++;
      }
    }
  }

  console.log(
    `Done! Seeded ${PRODUCTS.length} products, ${totalVariants} variants, ${totalReviews} approved reviews.`,
  );
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
