/* ============================================================
   Perfume — Curated Fragrance Catalog & Checkout Configuration
   ============================================================ */

const PERFUME_CATALOG = [
  {
    id: 'velours-noir',
    number: 'No. 01',
    name: 'Velours Noir',
    concentration: 'Eau de Parfum',
    family: 'Woody',
    badge: 'Bestseller',
    image: 'assets/velours-noir.jpg',
    description:
      'A nocturnal study in smoked sandalwood and black pepper. Opens bright with crushed bergamot before settling into velvet iris and warm resinous oud.',
    notes: {
      top: ['Bergamot', 'Black Pepper', 'Elemi'],
      heart: ['Florentine Iris', 'Labdanum', 'Incense'],
      base: ['Mysore Sandalwood', 'Smoked Oud', 'Amber']
    },
    longevity: 92,
    sillage: 78,
    sizes: [
      { ml: 30, price: 145, sku: 'VN-030' },
      { ml: 50, price: 195, sku: 'VN-050' },
      { ml: 100, price: 275, sku: 'VN-100' }
    ],
    stock: 18
  },
  {
    id: 'rose-de-minuit',
    number: 'No. 02',
    name: 'Rose de Minuit',
    concentration: 'Eau de Parfum',
    family: 'Floral',
    badge: 'Limited',
    image: 'assets/rose-de-minuit.jpg',
    description:
      'Dewy Damask rose gathered before dawn, lifted by crisp pink pepper and grounded in skin-warm white musk and pale cashmere wood.',
    notes: {
      top: ['Pink Pepper', 'Lychee', 'Mandarin'],
      heart: ['Damask Rose', 'White Peony', 'Geranium'],
      base: ['White Musk', 'Cashmere Wood', 'Cedar']
    },
    longevity: 84,
    sillage: 68,
    sizes: [
      { ml: 30, price: 135, sku: 'RM-030' },
      { ml: 50, price: 185, sku: 'RM-050' },
      { ml: 100, price: 260, sku: 'RM-100' }
    ],
    stock: 12
  },
  {
    id: 'cedre-blanc',
    number: 'No. 03',
    name: 'Cèdre Blanc',
    concentration: 'Eau de Toilette',
    family: 'Citrus',
    badge: 'New',
    image: 'assets/cedre-blanc.jpg',
    description:
      'Crisp yuzu peel and neroli petals cast across dry white cedarwood. Effortless, architectural, and tailored for bright sunlit mornings.',
    notes: {
      top: ['Yuzu', 'Neroli', 'Petitgrain'],
      heart: ['White Cedar', 'Cypress', 'Green Tea'],
      base: ['Vetiver', 'Clean Ambergris', 'Musk']
    },
    longevity: 72,
    sillage: 58,
    sizes: [
      { ml: 30, price: 115, sku: 'CB-030' },
      { ml: 50, price: 160, sku: 'CB-050' },
      { ml: 100, price: 225, sku: 'CB-100' }
    ],
    stock: 24
  },
  {
    id: 'figuier-dore',
    number: 'No. 04',
    name: 'Figuier Doré',
    concentration: 'Eau de Parfum',
    family: 'Woody',
    badge: '',
    image: 'assets/figuier-dore.jpg',
    description:
      'Sun-warmed fig leaf crushed between fingers, softened with creamy fig milk, jasmine sambac, and a whisper of toasted tonka bean.',
    notes: {
      top: ['Green Fig Leaf', 'Bergamot', 'Mandarin'],
      heart: ['Fig Milk', 'Jasmine', 'Clary Sage'],
      base: ['Tonka Bean', 'Blonde Woods', 'Vetiver']
    },
    longevity: 80,
    sillage: 65,
    sizes: [
      { ml: 30, price: 130, sku: 'FD-030' },
      { ml: 50, price: 175, sku: 'FD-050' },
      { ml: 100, price: 245, sku: 'FD-100' }
    ],
    stock: 15
  },
  {
    id: 'ambre-solaire',
    number: 'No. 05',
    name: 'Ambre Solaire',
    concentration: 'Extrait de Parfum',
    family: 'Amber',
    badge: 'Signature',
    image: 'assets/ambre-solaire.jpg',
    description:
      'Our richest concentration. Golden saffron threads glow above molten benzoin resin, Madagascar vanilla pod, and aged dark patchouli.',
    notes: {
      top: ['Saffron', 'Bitter Orange', 'Cardamom'],
      heart: ['Benzoin', 'Cinnamon Bark', 'Myrrh'],
      base: ['Madagascar Vanilla', 'Patchouli', 'Amber']
    },
    longevity: 96,
    sillage: 86,
    sizes: [
      { ml: 30, price: 175, sku: 'AS-030' },
      { ml: 50, price: 235, sku: 'AS-050' },
      { ml: 100, price: 325, sku: 'AS-100' }
    ],
    stock: 9
  },
  {
    id: 'brume-marine',
    number: 'No. 06',
    name: 'Brume Marine',
    concentration: 'Eau de Parfum',
    family: 'Aquatic',
    badge: '',
    image: 'assets/brume-marine.jpg',
    description:
      'Salt-sprayed cliffs and cool morning mist. Transparent sea salt, lemon zest, and coastal sage drift calmly over weathered driftwood.',
    notes: {
      top: ['Sea Salt', 'Lemon Zest', 'Juniper'],
      heart: ['Coastal Sage', 'Driftwood', 'Violet Leaf'],
      base: ['Mineral Amber', 'Cedarwood', 'White Musk']
    },
    longevity: 78,
    sillage: 62,
    sizes: [
      { ml: 30, price: 125, sku: 'BM-030' },
      { ml: 50, price: 170, sku: 'BM-050' },
      { ml: 100, price: 235, sku: 'BM-100' }
    ],
    stock: 20
  }
];

const SHIPPING_METHODS = [
  {
    id: 'standard',
    title: 'Standard Courier',
    desc: 'Delivered in 3–5 business days (Free over $200)',
    cost: 12,
    freeThreshold: 200
  },
  {
    id: 'express',
    title: 'Express Air',
    desc: 'Priority delivery in 1–2 business days',
    cost: 22,
    freeThreshold: Infinity
  },
  {
    id: 'same-day',
    title: 'Atelier Same-Day Courier',
    desc: 'Hand-delivered before 8 PM for local metro orders',
    cost: 35,
    freeThreshold: Infinity
  }
];

const PROMO_CODES = {
  PERFUME10: { percent: 10, label: '10% off first order' },
  WELCOME15: { percent: 15, label: '15% welcome offer' }
};

const BANK_OPTIONS = [
  { id: 'maybank', name: 'Maybank2u', desc: 'Instant FPX' },
  { id: 'cimb', name: 'CIMB Clicks', desc: 'Instant FPX' },
  { id: 'public', name: 'Public Bank', desc: 'Instant FPX' },
  { id: 'chase', name: 'Chase / ACH', desc: 'Instant Bank Pay' },
  { id: 'hsbc', name: 'HSBC Online', desc: 'Direct Transfer' },
  { id: 'rhb', name: 'RHB Now', desc: 'Instant FPX' }
];

const WALLET_OPTIONS = [
  { id: 'applepay', name: 'Apple Pay', desc: 'Touch ID / Face ID Express Checkout' },
  { id: 'tng', name: "Touch 'n Go eWallet", desc: 'Instant mobile QR authorization' },
  { id: 'grabpay', name: 'GrabPay', desc: 'Earn rewards on your fragrance order' },
  { id: 'paypal', name: 'PayPal', desc: 'Fast buyer-protected checkout' }
];

const FREE_SHIPPING_THRESHOLD = 200;
const TAX_RATE = 0.06;
