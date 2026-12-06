import { Category, Product, StoreSettings } from '../types/store';

export const HERO_BANNER_IMAGE = '/src/assets/images/hero_zevora_audio_banner_1796512012081.jpg';

export const STUDIO_IMAGE_PRESETS = [
  {
    label: 'Obsidian AirPods Studio',
    url: '/src/assets/images/product_airpods_pro_obsidian_1796512012303.jpg',
  },
  {
    label: 'Champagne Pearl Earbuds',
    url: '/src/assets/images/product_earbuds_champagne_1796512012715.jpg',
  },
  {
    label: '65W GaN Fast Charger',
    url: '/src/assets/images/product_gan_charger_65w_1796512013374.jpg',
  },
  {
    label: '100W Braided USB-C Cable',
    url: '/src/assets/images/product_braided_usbc_cable_1796512013042.jpg',
  },
  {
    label: '3-in-1 MagSafe Stand',
    url: '/src/assets/images/product_magsafe_stand_gold_1796512014355.jpg',
  },
];

export const DEFAULT_STORE_SETTINGS: StoreSettings = {
  whatsappNumber: '',
  supportEmail: 'zevoratech14@gmail.com',
  businessAddress: 'Nationwide Delivery across Pakistan (Advance Payment)',
  instagramUrl: '',
  facebookUrl: '',
  currencySymbol: 'Rs. ',
  freeShippingThreshold: 5000,
  flatShippingFee: 250,
};

export const STARTER_CATEGORIES: Category[] = [
  {
    id: 'cat-airpods-earbuds',
    name: 'AirPods & Wireless Earbuds',
    slug: 'airpods-wireless-earbuds',
    description: 'Precision-tuned acoustic wireless earbuds and active noise-cancelling AirPods engineered for daily clarity.',
    displayOrder: 1,
  },
  {
    id: 'cat-chargers-adapters',
    name: 'Chargers & Adapters',
    slug: 'chargers-adapters',
    description: 'Compact Gallium Nitride (GaN) wall adapters and high-efficiency fast power bricks.',
    displayOrder: 2,
  },
  {
    id: 'cat-charging-cables',
    name: 'Charging Cables',
    slug: 'charging-cables',
    description: 'Double-braided nylon and anodized alloy cables built for 100W Power Delivery and lasting bend resilience.',
    displayOrder: 3,
  },
  {
    id: 'cat-accessories',
    name: 'Accessories',
    slug: 'accessories',
    description: 'Sculpted magnetic wireless charging stands, desk docks, and protective travel essentials.',
    displayOrder: 4,
  },
];

export const STARTER_PRODUCTS: Product[] = [
  {
    id: 'prod-zevora-pods-obsidian',
    name: 'ZevoraPods Pro Obsidian ANC',
    slug: 'zevorapods-pro-obsidian-anc',
    categoryId: 'cat-airpods-earbuds',
    categoryName: 'AirPods & Wireless Earbuds',
    price: 8999,
    compareAtPrice: 11500,
    stock: 24,
    description:
      'Flagship matte obsidian wireless AirPods engineered with hybrid active noise cancellation, spatial vocal clarity, and a brushed champagne-gold precision hinge case. Designed for uninterrupted studio-grade listening from commute to late-night focus.',
    imageUrl: '/src/assets/images/product_airpods_pro_obsidian_1796512012303.jpg',
    specs: [
      'Driver: 11mm Custom Low-Distortion Dynamic',
      'Noise Control: Hybrid ANC + Transparency Mode',
      'Battery Life: Up to 32 Hours Total with Case',
      'Connectivity: Bluetooth 5.3 Multipoint',
      'Charging: USB-C & Qi Wireless Case',
      'Water Resistance: IPX5 Sweat & Splash Rated',
    ],
    isFeatured: true,
    isBestSeller: true,
    isNewArrival: false,
  },
  {
    id: 'prod-aurapearl-wireless-earbuds',
    name: 'AuraPearl Champagne Earbuds',
    slug: 'aurapearl-champagne-earbuds',
    categoryId: 'cat-airpods-earbuds',
    categoryName: 'AirPods & Wireless Earbuds',
    price: 6499,
    compareAtPrice: 7999,
    stock: 18,
    description:
      'Featherweight pearl-white wireless earbuds housed in a sculpted champagne metallic charging pebble. Balanced acoustic signature with dual-mic environmental call isolation for crisp voice calls anywhere.',
    imageUrl: '/src/assets/images/product_earbuds_champagne_1796512012715.jpg',
    specs: [
      'Acoustic Profile: Balanced Warm Studio Tuning',
      'Microphones: Dual-Beamforming ENC Call Array',
      'Playback: 7 Hours Buds + 28 Hours Metallic Case',
      'Fast Charge: 10 Min Charge for 2 Hours Play',
      'Weight: 4.1g per Earbud',
    ],
    isFeatured: true,
    isBestSeller: false,
    isNewArrival: true,
  },
  {
    id: 'prod-voltgan-65w-adapter',
    name: 'VoltGaN 65W Dual USB-C Adapter',
    slug: 'voltgan-65w-dual-usbc-adapter',
    categoryId: 'cat-chargers-adapters',
    categoryName: 'Chargers & Adapters',
    price: 4499,
    compareAtPrice: 5499,
    stock: 35,
    description:
      'Ultra-compact Gallium Nitride (GaN) 65W wall charger finished in matte obsidian with brushed gold bezel trim. Intelligently distributes Power Delivery across laptops, tablets, and phones while running cool under load.',
    imageUrl: '/src/assets/images/product_gan_charger_65w_1796512013374.jpg',
    specs: [
      'Max Output: 65W USB-C Power Delivery 3.0 & PPS',
      'Ports: 2x High-Speed USB-C Ports',
      'Architecture: Next-Gen GaN Thermal Core',
      'Protection: Over-Voltage, Surge & Thermal Guard',
      'Compatibility: iPhone, Android, iPad, MacBook Air/Pro',
    ],
    isFeatured: true,
    isBestSeller: true,
    isNewArrival: false,
  },
  {
    id: 'prod-goldweave-100w-usbc-cable',
    name: 'GoldWeave 100W Braided USB-C Cable',
    slug: 'goldweave-100w-braided-usbc-cable',
    categoryId: 'cat-charging-cables',
    categoryName: 'Charging Cables',
    price: 1699,
    compareAtPrice: 2199,
    stock: 60,
    description:
      'Precision-woven black and champagne-gold double-braided nylon USB-C to USB-C cable rated for 100W E-Marker fast charging. Reinforced anodized alloy housings prevent fraying across 25,000+ bends.',
    imageUrl: '/src/assets/images/product_braided_usbc_cable_1796512013042.jpg',
    specs: [
      'Power Rating: Up to 100W (20V / 5A) with E-Marker Chip',
      'Length: 2.0 Meters (6.6 ft)',
      'Sheath: Double-Braided Nylon Black & Gold Weave',
      'Connectors: Anodized Aluminum USB-C to USB-C',
      'Durability: Tested to 25,000+ Bend Cycles',
    ],
    isFeatured: false,
    isBestSeller: true,
    isNewArrival: true,
  },
  {
    id: 'prod-magdock-3in1-stand',
    name: 'MagDock 3-in-1 Wireless Stand',
    slug: 'magdock-3in1-wireless-stand',
    categoryId: 'cat-accessories',
    categoryName: 'Accessories',
    price: 12499,
    compareAtPrice: 14999,
    stock: 14,
    description:
      'Architectural nightstand and desk dock machined in matte black aluminum with a brushed champagne-gold magnetic arm. Charges your smartphone, smartwatch, and wireless earbuds simultaneously with zero cable clutter.',
    imageUrl: '/src/assets/images/product_magsafe_stand_gold_1796512014355.jpg',
    specs: [
      'Phone Output: 15W Magnetic Qi2 / MagSafe Alignment',
      'Earbuds Pad: 5W Integrated Base Charger',
      'Watch Mount: Integrated Fast Watch Puck',
      'Materials: Weighted Zinc Base & Brushed Alloy Stem',
      'Included: 1.5m Braided USB-C Power Cable',
    ],
    isFeatured: true,
    isBestSeller: false,
    isNewArrival: true,
  },
];
