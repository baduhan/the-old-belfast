/* Masaüstü\belfast fotoğraflarını seçer, kırpar ve kalitesini yükseltir.
   Kullanım: node tools/enhance-photos.js
   Gerekli: belfast-shop/node_modules/sharp (Next.js ile birlikte geliyor) */
const path = require("path");
const fs = require("fs");
const sharp = require(path.join(__dirname, "..", "belfast-shop", "node_modules", "sharp"));

const SRC = "C:\\Users\\Ns_Fc\\Desktop\\belfast";
const OUT_SITE = path.join(__dirname, "..", "belfast", "img");
const OUT_SHOP = path.join(__dirname, "..", "belfast-shop", "public", "photos");
const f = (t) => path.join(SRC, `WhatsApp Image 2026-12-04 at ${t}.jpeg`);

/* crop: [left, top, width, height] kaynak (1024×576) pikselinde; scale: büyütme */
const JOBS = [
  // --- Tanıtım sitesi ---
  { src: f("12.17.10 (2)"), out: [OUT_SITE, "hero.webp"], scale: 2 },                                  // kupalar, musluklar, kadehler
  { src: f("12.17.10 (1)"), out: [OUT_SITE, "story-glasses.webp"], crop: [215, 0, 470, 576], scale: 2.4 }, // asılı kadehler + ampul
  { src: f("12.17.11 (1)"), out: [OUT_SITE, "story-mugs.webp"], crop: [0, 0, 360, 470], scale: 2.4 },  // seramik kupalar
  { src: f("12.19.33"), out: [OUT_SITE, "g-salon.webp"], crop: [0, 0, 1024, 455], scale: 2 },          // salon geneli
  { src: f("12.19.36 (1)"), out: [OUT_SITE, "g-booths.webp"], scale: 2 },                              // chesterfield localar
  { src: f("12.17.08 (2)"), out: [OUT_SITE, "g-taps.webp"], crop: [0, 90, 1024, 420], scale: 2 },      // bira kuleleri
  { src: f("12.19.59"), out: [OUT_SITE, "g-bar.webp"], scale: 2 },                                     // yeşil bar + tabureler
  { src: f("12.17.07 (2)"), out: [OUT_SITE, "g-counter.webp"], crop: [0, 0, 1024, 420], scale: 2 },    // tezgah detayı
  { src: f("12.19.35"), out: [OUT_SITE, "g-jersey.webp"], scale: 2 },                                  // forma + localar
  // --- Shoppable prototip ---
  { src: f("12.19.33"), out: [OUT_SHOP, "overview.webp"], crop: [0, 0, 1024, 455], scale: 2, mood: true },
  { src: f("12.17.07 (2)"), out: [OUT_SHOP, "bar.webp"], crop: [60, 0, 890, 470], scale: 2, mood: true },
  { src: f("12.19.36 (1)"), out: [OUT_SHOP, "vip.webp"], crop: [300, 150, 724, 426], scale: 2.6, mood: true },
  // --- Shop: telefon (dikey) ---
  { src: f("12.20.00"), out: [OUT_SHOP, "m-overview.webp"], scale: 2, mood: true },       // bar boyunca salon
  { src: f("12.19.33 (2)"), out: [OUT_SHOP, "m-vip.webp"], scale: 2, mood: true },    // loca + masa
  { src: f("12.20.00 (1)"), out: [OUT_SHOP, "m-bar.webp"], scale: 2, mood: true },    // bar köşesi
];

async function run() {
  for (const dir of [OUT_SITE, OUT_SHOP]) fs.mkdirSync(dir, { recursive: true });
  for (const j of JOBS) {
    let img = sharp(j.src).rotate();
    const meta = await sharp(j.src).metadata();
    const [l, t, w, h] = j.crop || [0, 0, meta.width, meta.height];
    if (j.crop) img = img.extract({ left: l, top: t, width: w, height: h });

    img = img
      // 1) JPEG blok izlerini hafifçe yumuşat (büyütmeden önce)
      .blur(0.45)
      // 2) Lanczos3 ile büyüt
      .resize(Math.round(w * j.scale), Math.round(h * j.scale), { kernel: "lanczos3" })
      // 3) Detayı geri kazan: kenar odaklı keskinleştirme
      .sharpen({ sigma: 1.1, m1: 0.6, m2: 2.2, x1: 2, y2: 12 })
      // 4) Ton: hafif kontrast + sıcaklık + doygunluk
      .linear(1.07, -6)
      .modulate({ saturation: j.mood ? 0.98 : 1.08, brightness: j.mood ? 0.86 : 0.96 })
      .recomb([
        [1.03, 0.01, 0],
        [0, 1.0, 0],
        [0, 0, j.mood ? 0.96 : 0.95],
      ]);
    if (j.mood) img = img.gamma(2.3, 2.2); // gölgeleri derinleştir — loş pub tonu

    const file = path.join(...j.out);
    const info = await img.webp({ quality: 84, effort: 5, smartSubsample: true }).toFile(file);
    console.log(`${path.basename(file).padEnd(20)} ${info.width}x${info.height}  ${(info.size / 1024).toFixed(0)} KB`);
  }
}
run().catch((e) => { console.error(e); process.exit(1); });
