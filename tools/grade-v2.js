/* Cinematic Heritage renk işleme (v2) — docs/foto-envanteri.md §4
   Orijinallerden (Desktop\belfast) baştan üretir; mevcut dosyalara dokunmaz.
   Çıktı: belfast/img/v2/<ad>-<640|1024|1536>.{avif,webp}  ·  belfast-shop/public/photos/v2/<ad>.webp
   Kullanım: node tools/grade-v2.js */
const path = require("path");
const fs = require("fs");
const sharp = require(path.join(__dirname, "..", "belfast-shop", "node_modules", "sharp"));

const SRC = "C:\\Users\\Ns_Fc\\Desktop\\belfast";
const OUT_SITE = path.join(__dirname, "..", "belfast", "img", "v2");
const OUT_SHOP = path.join(__dirname, "..", "belfast-shop", "public", "photos", "v2");
const f = (t) => path.join(SRC, `WhatsApp Image 2026-12-04 at ${t}.jpeg`);
const MAX_UPSCALE = 1.5; // ayrıntı uydurmamak için büyütme sınırı
const TIERS = [640, 1024, 1536];

/* crop: [x, y, w, h] orijinal piksellerinde */
const SITE = [
  { name: "hero-wide", src: f("12.17.10 (2)"), crop: [0, 46, 1024, 439] },          // 21:9 kupalar + kadeh askısı
  { name: "hero-tall", src: f("12.17.10 (2)"), crop: [300, 0, 461, 576] },          // 4:5 mobil
  { name: "story-main", src: f("12.17.10 (1)"), crop: [220, 0, 461, 576] },         // 4:5 kadehler + ampul
  { name: "story-detail", src: f("12.17.11 (1)"), crop: [0, 0, 540, 360] },         // 3:2 kupa sırası
  { name: "venue-pano", src: f("12.19.33"), crop: [0, 0, 1024, 455] },              // ana salon panorama
  { name: "gal-bar", src: f("12.19.59"), crop: [250, 0, 432, 576] },               // 3:4 yeşil bar
  { name: "gal-taps", src: f("12.17.08 (2)"), crop: [0, 100, 1024, 439] },          // 21:9 musluk sırası
  { name: "gal-booths", src: f("12.19.36 (1)"), crop: [356, 150, 568, 426] },       // 4:3 localar
  { name: "gal-jersey", src: f("12.19.35"), crop: [40, 0, 768, 576] },              // 4:3 forma + localar
  { name: "gal-glasses", src: f("12.17.10"), crop: [180, 0, 640, 480] },           // 4:3 bar + kadehler
  { name: "reserve-bar", src: f("12.20.00"), crop: [0, 180, 576, 768] },            // 3:4 bar boyunca
  { name: "counter-tools", src: f("12.17.08"), crop: [150, 170, 640, 300] },        // jigger + tinler
  { name: "fr-bar", src: f("12.17.10"), crop: [130, 0, 894, 503] },                  // franchise: barın tamamı (16:9)
  { name: "fr-hall", src: f("12.19.33 (1)"), crop: [0, 64, 576, 720] },             // franchise: salon koridoru (4:5 dikey)
  { name: "shop-mugs", src: f("12.17.11"), crop: [330, 0, 461, 576] },               // shop tanıtımı: asılı kupalar (4:5)
];
/* Shop: koordinat uzayı (catalog.ts) korunur; yalnızca aynı en-boy oranıyla, en çok 1,5× */
const SHOP = [
  { name: "overview", src: f("12.19.33"), crop: [0, 0, 1024, 455] },
  { name: "bar", src: f("12.17.07 (2)"), crop: [165, 0, 786, 415] }, // oran ≈1,89: masaüstünde üç ürün de ekranda
  { name: "vip", src: f("12.19.36 (1)"), crop: [300, 150, 724, 426] },
  { name: "m-overview", src: f("12.20.00"), crop: [0, 0, 576, 1024] },
  { name: "m-bar", src: f("12.20.00 (1)"), crop: [0, 0, 576, 1024] },
  { name: "m-vip", src: f("12.19.33 (2)"), crop: [0, 0, 576, 1024] },
  // Giyim: forma duvarı + localar (masaüstü yatay, mobil ayrı 4:5 dikey kare — forma ortada)
  { name: "apparel", src: f("12.19.35"), crop: [0, 30, 800, 450] },
  { name: "m-apparel", src: f("12.19.35"), crop: [250, 0, 461, 576] },
  // Aksesuar & Hediyelik: asılı kupa sırası
  { name: "gifts", src: f("12.17.11"), crop: [190, 0, 834, 469] },
  { name: "m-gifts", src: f("12.17.11"), crop: [400, 0, 461, 576] },
];
/* İsteğe bağlı: yalnızca adı verilen işler (ör. node tools/grade-v2.js apparel m-apparel) */
const ONLY = process.argv.slice(2);

/* ---------- Piksel düzeyinde işlem (0–1 aralığında) ---------- */
function rgbToHsv(r, g, b) {
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
  let h = 0;
  if (d) {
    if (mx === r) h = ((g - b) / d) % 6; else if (mx === g) h = (b - r) / d + 2; else h = (r - g) / d + 4;
    h *= 60; if (h < 0) h += 360;
  }
  return [h, mx ? d / mx : 0, mx];
}
const smooth = (x) => x * x * (3 - 2 * x);
/* Ton eğrisi: siyah noktası hafif yukarıda (gömülme yok), orta tonlarda ince S, highlight omuzu */
function curve(x) {
  const s = x * 0.78 + smooth(x) * 0.22;           // ince kontrast
  const lifted = 0.028 + s * 0.955;                  // siyah noktası ≈ 7/255
  return lifted > 0.86 ? 0.86 + (lifted - 0.86) * 0.62 : lifted; // highlight sıkıştırma
}

async function grade(file) {
  const { data, info } = await sharp(file).rotate().removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const n = info.width * info.height;
  // Beyaz dengesi: orta tonlarda kısmi gray-world, sonra hedef sıcaklık
  let sr = 0, sg = 0, sb = 0, c = 0;
  for (let i = 0; i < n * 3; i += 3) {
    const L = (0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]) / 255;
    if (L > 0.18 && L < 0.82) { sr += data[i]; sg += data[i + 1]; sb += data[i + 2]; c++; }
  }
  const mr = sr / c, mg = sg / c, mb = sb / c, m = (mr + mg + mb) / 3;
  const k = 0.5; // ne kadar nötrleşsin
  const wb = [Math.pow(m / mr, k) * 1.07, Math.pow(m / mg, k) * 0.995, Math.pow(m / mb, k) * 0.885];

  const out = Buffer.alloc(data.length);
  for (let i = 0; i < n * 3; i += 3) {
    let r = Math.min(1, (data[i] / 255) * wb[0]);
    let g = Math.min(1, (data[i + 1] / 255) * wb[1]);
    let b = Math.min(1, (data[i + 2] / 255) * wb[2]);
    // Seçici doygunluk: LED yeşili, parlak kırmızı (Coca-Cola), mavi — baskın renkleri yumuşat
    const [h, s, v] = rgbToHsv(r, g, b);
    let sat = 0.95;
    if (h > 95 && h < 175 && s > 0.45 && v > 0.45) sat = 0.62;          // LED / buzdolabı yeşili
    else if ((h < 14 || h > 342) && s > 0.6 && v > 0.4) sat = 0.74;     // canlı kırmızı
    else if (h > 195 && h < 250 && s > 0.35) sat = 0.72;               // mavi
    const L0 = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    r = L0 + (r - L0) * sat; g = L0 + (g - L0) * sat; b = L0 + (b - L0) * sat;
    // Ton eğrisi
    r = curve(r); g = curve(g); b = curve(b);
    // Bölünmüş tonlama: gölgeye koyu yeşil, parlaklara amber (çok ince)
    const L = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    const ws = (1 - L) * (1 - L) * 0.55, wh = L * L * 0.55;
    r += -0.006 * ws + 0.026 * wh;
    g += 0.005 * ws + 0.012 * wh;
    b += 0.002 * ws - 0.022 * wh;
    out[i] = Math.max(0, Math.min(255, Math.round(r * 255)));
    out[i + 1] = Math.max(0, Math.min(255, Math.round(g * 255)));
    out[i + 2] = Math.max(0, Math.min(255, Math.round(b * 255)));
  }
  return sharp(out, { raw: { width: info.width, height: info.height, channels: 3 } });
}

/* İnce film greni (sıkıştırma izlerini gizler, ayrıntı uydurmaz) */
async function addGrain(img, amount = 3.2) {
  const { data, info } = await img.raw().toBuffer({ resolveWithObject: true });
  let seed = 1337;
  const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  for (let i = 0; i < data.length; i += 3) {
    const nz = (rnd() + rnd() - 1) * amount;
    data[i] = Math.max(0, Math.min(255, data[i] + nz));
    data[i + 1] = Math.max(0, Math.min(255, data[i + 1] + nz));
    data[i + 2] = Math.max(0, Math.min(255, data[i + 2] + nz));
  }
  return sharp(data, { raw: { width: info.width, height: info.height, channels: 3 } });
}

async function render(job, width) {
  const graded = await grade(job.src);
  const [x, y, w, h] = job.crop;
  const buf = await graded.extract({ left: x, top: y, width: w, height: h }).png().toBuffer();
  const tw = Math.min(width, Math.round(w * MAX_UPSCALE));
  const resized = sharp(buf).resize(tw, Math.round((tw * h) / w), { kernel: "lanczos3" }).sharpen({ sigma: 0.7, m1: 0.4, m2: 1.4 });
  return addGrain(resized, tw > w ? 3.4 : 2.4);
}

(async () => {
  fs.mkdirSync(OUT_SITE, { recursive: true });
  fs.mkdirSync(OUT_SHOP, { recursive: true });
  for (const job of SITE) {
    if (ONLY.length && !ONLY.includes(job.name)) continue;
    for (const t of TIERS) {
      const img = await render(job, t);
      const base = path.join(OUT_SITE, `${job.name}-${t}`);
      await img.clone().webp({ quality: 80, effort: 5 }).toFile(base + ".webp");
      await img.clone().avif({ quality: 55, effort: 4 }).toFile(base + ".avif");
    }
    console.log("site ", job.name);
  }
  for (const job of SHOP) {
    if (ONLY.length && !ONLY.includes(job.name)) continue;
    const img = await render(job, 2048);
    await img.webp({ quality: 82, effort: 5 }).toFile(path.join(OUT_SHOP, `${job.name}.webp`));
    console.log("shop ", job.name);
  }
})().catch((e) => { console.error(e); process.exit(1); });
