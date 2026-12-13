export interface MediaAsset {
  id: string;
  type: 'image' | 'video';
  src: string;
  poster?: string;
  label: string;
  caption: string;
}

export interface PackageItem {
  id: string;
  number: string;
  title: string;
  subtitle: string;
  description: string;
  highlights: string[];
}

export type FeatureCategory = 'all' | 'abilities' | 'health-sport' | 'daily-tools';

export interface WatchFeature {
  id: string;
  name: string;
  category: Exclude<FeatureCategory, 'all'>;
  kind: 'Ability' | 'Smart Tool';
  description: string;
}

export interface CustomerReview {
  id: string;
  name: string;
  location: string;
  purchaseNote: string;
  quote: string;
}

export const PRODUCT_MEDIA: MediaAsset[] = [
  {
    id: 'photo-box-flatlay',
    type: 'image',
    src: '/assets/aistudio/PHOTO-2026-12-05-13-08-01_fa58b0d1.jpg',
    label: 'Box Set Photo',
    caption: 'Complete HainoTeko Germany GP-9 Valued Combo with dual watches, pen, wallet, and belt.',
  },
  {
    id: 'video-unboxing',
    type: 'video',
    src: '/assets/aistudio/VIDEO-2026-12-05-13-07-58_f6f6fcb6.mp4',
    poster: '/assets/aistudio/PHOTO-2026-12-05-13-08-01_fa58b0d1.jpg',
    label: 'Unboxing & UI Demo',
    caption: 'Hands-on unboxing showing both Series and Round smartwatches, straps, pen, wallet, and belt.',
  },
  {
    id: 'photo-tray-layout',
    type: 'image',
    src: '/assets/aistudio/PHOTO-2026-12-05-13-08-27_fc74a53b.jpg',
    label: 'Full Tray View',
    caption: 'Precision-molded presentation tray with dedicated straps and dual magnetic chargers.',
  },
  {
    id: 'video-showcase',
    type: 'video',
    src: '/assets/aistudio/VIDEO-2026-12-05-13-08-21_8dd200f4.mp4',
    poster: '/assets/aistudio/PHOTO-2026-12-05-13-08-27_fc74a53b.jpg',
    label: 'Close-Up Pan',
    caption: '360-degree view of the steel link strap, silicone sport strap, gold buckle, and leather finish.',
  },
];

export const SMART_DEVICES: PackageItem[] = [
  {
    id: 'series-watch',
    number: '01',
    title: 'Upgraded Series Smartwatch',
    subtitle: 'Square Edge-to-Edge Case · Dedicated Black Silicone Strap',
    description:
      'Engineered with a sleek matte-black square bezel and responsive full-touch curved glass. Paired specifically with a smooth matte silicone strap built for daily comfort, calls, and workouts.',
    highlights: ['Dedicated Black Silicone Strap', 'Full-Touch Square Display', 'Bluetooth Call & Alert Ready'],
  },
  {
    id: 'round-watch',
    number: '02',
    title: 'Upgraded Round Chronometer',
    subtitle: 'Crimson-Trim Dial Bezel · Dedicated Stainless Steel Strap',
    description:
      'Classic circular luxury dial accented with a refined crimson ring and rotary crown. Comes specifically with a brushed gunmetal stainless steel link strap for boardroom and evening wear.',
    highlights: ['Dedicated Stainless Steel Link Strap', 'Rotary Crown Navigation', 'Custom Analog & Digital Dials'],
  },
];

export const EXECUTIVE_ACCESSORIES: PackageItem[] = [
  {
    id: 'executive-pen',
    number: '03',
    title: 'Signature Executive Pen',
    subtitle: 'Gloss Black Lacquer & Gold Trim',
    description:
      'Balanced metal-barrel roller pen finished in deep obsidian lacquer with gold clip and ring detailing for effortless desk presence.',
    highlights: ['Weighted Metal Barrel', 'Gold-Plated Clip & Collar'],
  },
  {
    id: 'leather-wallet',
    number: '04',
    title: 'Pebbled Bi-Fold Wallet',
    subtitle: 'Textured Black Leather · Slim Pocket Profile',
    description:
      'Stitched pebbled-grain black wallet featuring full-length note compartments, dedicated card slots, and a zippered coin pocket.',
    highlights: ['Multi-Slot Card Organizer', 'Zippered Inner Compartment'],
  },
  {
    id: 'designer-belt',
    number: '05',
    title: 'Gold-Buckle Dress Belt',
    subtitle: 'Sculpted "H" Hardware · Reversible Textured Strap',
    description:
      'Heavy-gauge gold-tone and black architectural buckle paired with a matching pebbled black strap for formal and smart-casual attire.',
    highlights: ['Polished Gold & Black Buckle', 'Trim-to-Fit Leather Strap'],
  },
];

export const WATCH_FEATURES: WatchFeature[] = [
  {
    id: 'call-responsiveness',
    name: 'Call Responsiveness',
    category: 'abilities',
    kind: 'Ability',
    description: 'Answer, dial, and speak directly from your wrist via crystal-clear Bluetooth calling.',
  },
  {
    id: 'message-notifying',
    name: 'Message Notifying',
    category: 'abilities',
    kind: 'Ability',
    description: 'Instant WhatsApp, SMS, and social alerts surfaced cleanly on both Series and Round screens.',
  },
  {
    id: 'health-tracking',
    name: 'Health Tracking',
    category: 'health-sport',
    kind: 'Ability',
    description: 'Continuous heart rate, blood oxygen, blood pressure, and sleep cycle monitoring.',
  },
  {
    id: 'sport-tracking',
    name: 'Sport Tracking',
    category: 'health-sport',
    kind: 'Smart Tool',
    description: 'Multi-sport step counter, calorie burn, and distance logs tailored to active routines.',
  },
  {
    id: 'menstrual-cycle',
    name: 'Menstrual Cycle',
    category: 'health-sport',
    kind: 'Smart Tool',
    description: 'Discreet built-in cycle calendar and personal wellness reminders.',
  },
  {
    id: 'alarm',
    name: 'Alarm',
    category: 'daily-tools',
    kind: 'Smart Tool',
    description: 'Silent wrist vibration alarms to wake or schedule your day without disturbing others.',
  },
  {
    id: 'stopwatch',
    name: 'Stopwatch',
    category: 'daily-tools',
    kind: 'Smart Tool',
    description: 'Split-second lap timer ready for gym sets, runs, and timed tasks.',
  },
  {
    id: 'music-player',
    name: 'Music Player',
    category: 'daily-tools',
    kind: 'Smart Tool',
    description: 'Play, pause, and skip tracks wirelessly without reaching for your phone.',
  },
  {
    id: 'wallpaper-choice-display',
    name: 'Wallpaper Choice Display',
    category: 'daily-tools',
    kind: 'Smart Tool',
    description: 'Switch between classic chronographs, bold numerals, or your own custom dial artwork.',
  },
  {
    id: 'calendar',
    name: 'Calendar',
    category: 'daily-tools',
    kind: 'Smart Tool',
    description: 'Quick-glance monthly and daily date view directly from the watch face.',
  },
  {
    id: 'weather-update',
    name: 'Weather Update',
    category: 'daily-tools',
    kind: 'Smart Tool',
    description: 'Synced local temperature and forecast snapshots before heading out.',
  },
  {
    id: 'voice-assistant',
    name: 'Voice Assistant',
    category: 'abilities',
    kind: 'Smart Tool',
    description: 'Summon Siri or Google Assistant hands-free straight from the watch microphone.',
  },
  {
    id: 'game',
    name: 'Game',
    category: 'daily-tools',
    kind: 'Smart Tool',
    description: 'Built-in wrist mini-game for quick downtime between meetings or commutes.',
  },
  {
    id: 'camera',
    name: 'Camera',
    category: 'daily-tools',
    kind: 'Smart Tool',
    description: 'Remote smartphone camera shutter control for effortless group shots.',
  },
  {
    id: 'language',
    name: 'Language',
    category: 'daily-tools',
    kind: 'Smart Tool',
    description: 'Multi-language system interface adaptable to your preferred display language.',
  },
  {
    id: 'different-time-zone',
    name: 'Different Time Zone',
    category: 'daily-tools',
    kind: 'Smart Tool',
    description: 'Dual and world time-zone tracking ideal for international travel and remote calls.',
  },
];

export const CUSTOMER_REVIEWS: CustomerReview[] = [
  {
    id: 'rev-1',
    name: 'Tunde Adeyemi',
    location: 'Victoria Island, Lagos',
    purchaseNote: 'Delivered same day · Free Island Shipping',
    quote:
      'I gifted my brother the round watch and kept the Series square one for myself. At ₦45,000 with the belt, wallet, and pen inside that HainoTeko box, it looks way more expensive than ₦60k.',
  },
  {
    id: 'rev-2',
    name: 'Chidinma Okafor',
    location: 'Lekki Phase 1, Lagos',
    purchaseNote: 'Verified GP-9 Combo Buyer',
    quote:
      'Rider brought it to Admiralty Way for free and waited while I checked both watches and tested Bluetooth calls. Clean packaging, solid steel strap, zero regrets.',
  },
  {
    id: 'rev-3',
    name: 'Ibrahim Balogun',
    location: 'Ikoyi, Lagos',
    purchaseNote: 'Ordered 2 Combo Boxes',
    quote:
      'Bought two boxes for client gifting. The gold-buckle belt and pebbled wallet alone already cover half the value, and both watches hold charge really well.',
  },
];
