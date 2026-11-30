const PRIORITY_IMAGES = [
  '/assets/aistudio/uec_logo_official_d32b3238.png',
  '/assets/images/uec_dome_clean_1794724375967.jpg',
  '/assets/aistudio/hero-2_2b4723cb.webp',
  '/assets/aistudio/IMG_357a61b9-4c94-46a2-a998-b9a5eb030ccb_41aee01e.png',
  '/assets/images/avatar_ahmed.jpg',
  '/assets/images/campus_concert.jpg',
  '/assets/aistudio/1796052416120_f832bb34.jpg',
  '/assets/aistudio/1796060283708_c8c55c50.jpg',
  '/assets/aistudio/1796060336715_3c5fb35b.jpg',
  '/assets/aistudio/1796060547340_0e557417.jpg',
  '/assets/aistudio/1796060597527_b61410fe.jpg',
  '/assets/aistudio/IMG_20261117_114423_3fa6e5da.jpg',
  '/assets/aistudio/IMG-20261117-WA0055_df7f5822.jpg',
];

const SECONDARY_IMAGES = [
  '/assets/images/assorted_juice_1794862335863.jpg',
  '/assets/images/cheese_sandwich_1794862333634.jpg',
  '/assets/images/chipsy_packs_1794862332432.jpg',
  '/assets/images/choc_biscuits_1794862332086.jpg',
  '/assets/images/french_fries_1794862334360.jpg',
  '/assets/images/iced_latte_1794862334543.jpg',
  '/assets/images/iced_matcha_1794862335477.jpg',
  '/assets/images/iced_mocha_1794862334171.jpg',
  '/assets/images/mineral_water_1794862335819.jpg',
  '/assets/images/plain_biscuits_1794862333033.jpg',
  '/assets/images/redbull_can_1794862335103.jpg',
  '/assets/images/savory_crepe_1794862333220.jpg',
  '/assets/images/twist_soda_1794862334562.jpg',
];

// Keep references alive so browser keeps decoded bitmaps warm in memory across page switches
const retainedImages = new Map<string, HTMLImageElement>();
let started = false;

function warmImage(src: string) {
  if (retainedImages.has(src)) return;
  const img = new Image();
  img.decoding = 'async';
  img.src = src;
  retainedImages.set(src, img);
  if (typeof img.decode === 'function') {
    img.decode().catch(() => {
      // Ignore decode rejections for images not yet ready
    });
  }
}

export function preloadAllAppImages() {
  if (started || typeof window === 'undefined') return;
  started = true;

  // 1. Preload hero, course banners, maps, and logos right away during splash/login
  PRIORITY_IMAGES.forEach(warmImage);

  // 2. Warm cafeteria item thumbnails shortly after so they don't compete with initial paint
  window.setTimeout(() => {
    SECONDARY_IMAGES.forEach(warmImage);
  }, 400);
}
