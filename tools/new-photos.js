/* 2026-12-08 profesyonel çekimler → shop sahneleri ve site görselleri.
   Fotoğraflar zaten düzenlenmiş olduğu için renk işleme yapılmaz; yalnızca kırpma, en çok 1,5× büyütme ve ince keskinleştirme.
   Kaynak: Desktop\belfast\2026-12-08 yeni (orijinaller değiştirilmez)
   Kullanım: node tools/new-photos.js */
const path = require("path");
const fs = require("fs");
const sharp = require(path.join(__dirname, "..", "belfast-shop", "node_modules", "sharp"));

const SRC = "C:\\Users\\Ns_Fc\\Desktop\\belfast\\2026-12-08 yeni";
const OUT_SHOP = path.join(__dirname, "..", "belfast-shop", "public", "photos", "v2");
const OUT_SITE = path.join(__dirname, "..", "belfast", "img", "v2");
const f = (n) => path.join(SRC, n);
const MAX_UPSCALE = 1.5;

/* Shop sahneleri (masaüstü yatay · mobil dikey, ayrı kareler). crop: [x, y, w, h] orijinal pikselde */
const SHOP = [
  { name: "ov-hall", src: f("salon-bar-genis.webp"), crop: null, width: 2048 },                    // ana mekân (masaüstü)
  { name: "m-ov-bar", src: f("salon-bar-genis.webp"), crop: [765, 0, 753, 941], width: 1130 },     // ana mekân (mobil 4:5: pencere önü loca, bar, forma, kupalar)
  { name: "vip-booths", src: f("salon-bar-genis.webp"), crop: [0, 380, 1000, 561], width: 1500 },  // VIP masa (masaüstü 16:9: yeşil deri localar + masalar)
  { name: "m-vip-booths", src: f("salon-bar-genis.webp"), crop: [0, 0, 753, 941], width: 1130 },   // VIP masa (mobil 4:5: localar, masalar, pencereler)
  { name: "bar-front", src: f("bar-tezgahi-on.webp"), crop: [0, 50, 1774, 837], width: 2048 },      // bar tezgâhı (üstteki arayüz izleri kırpıldı)
  { name: "m-bar-tez", src: f("bar-tezgahi-on.webp"), crop: [620, 50, 620, 837], width: 930 },   // bar tezgâhı (mobil 4:5: kristal bardak → shaker)
  { name: "jersey-wide", src: f("forma-duvari-dikey.webp"), crop: [0, 170, 1024, 683], width: 1536 }, // giyim (masaüstü 3:2: forma + kafes)
  { name: "m-jersey", src: f("forma-duvari-dikey.webp"), crop: null, width: 1152 },               // giyim (mobil)
  { name: "mugs-wide", src: f("kupalar-musluklar-dikey.webp"), crop: [0, 150, 1024, 683], width: 1536 }, // aksesuar (masaüstü 3:2: kupalar + kadehler)
  { name: "m-mugs", src: f("kupalar-musluklar-dikey.webp"), crop: null, width: 1152 },            // aksesuar & hediyelik (mobil)
];
/* Site: AVIF + WebP, 640/1024/1536 */
const SITE = [
  { name: "hall-pano", src: f("salon-bar-genis.webp"), crop: [0, 120, 1672, 743] },        // Mekân panoraması (2,25:1)
  { name: "mugs-taps", src: f("kupalar-musluklar-dikey.webp"), crop: [0, 80, 1024, 1280] }, // Hikâye / marka (4:5)
  { name: "jersey-wall", src: f("forma-duvari-dikey.webp"), crop: [0, 60, 1024, 1365] },   // Galeri (3:4)
  { name: "bar-front", src: f("bar-tezgahi-on.webp"), crop: [0, 50, 1774, 837] },          // Franchise bölümü (geniş)
];

async function prep(job, width) {
  let img = sharp(job.src).rotate();
  const m = await img.metadata();
  const [x, y, w, h] = job.crop || [0, 0, m.width, m.height];
  const tw = Math.min(width, Math.round(w * MAX_UPSCALE));
  const buf = await sharp(job.src).rotate().extract({ left: x, top: y, width: w, height: h }).png().toBuffer();
  return sharp(buf).resize(tw, Math.round((tw * h) / w), { kernel: "lanczos3" }).sharpen({ sigma: 0.6, m1: 0.3, m2: 1.2 });
}

(async () => {
  fs.mkdirSync(OUT_SHOP, { recursive: true });
  for (const job of SHOP) {
    const img = await prep(job, job.width);
    const info = await img.webp({ quality: 84, effort: 5 }).toFile(path.join(OUT_SHOP, `${job.name}.webp`));
    console.log("shop", job.name, `${info.width}x${info.height}`);
  }
  for (const job of SITE) {
    for (const t of [640, 1024, 1536]) {
      const img = await prep(job, t);
      const base = path.join(OUT_SITE, `${job.name}-${t}`);
      await img.clone().webp({ quality: 82, effort: 5 }).toFile(base + ".webp");
      await img.clone().avif({ quality: 56, effort: 4 }).toFile(base + ".avif");
    }
    console.log("site", job.name);
  }
})().catch((e) => { console.error(e); process.exit(1); });
