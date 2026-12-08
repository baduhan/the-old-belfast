/* Tüm koordinatlar ilgili fotoğrafın piksel uzayındadır (public/photos/*). */

export type ZoneId = "bar" | "vip";
export type ArtId = "pint" | "straws" | "kit" | "shaker" | "jigger" | "glass";

export interface Shot {
  src: string;
  w: number;
  h: number;
}

/** /shop altında yayınlanınca görsel yollarının başına eklenir */
const BASE = process.env.NEXT_PUBLIC_BASE_PATH || "";

export const OVERVIEW: Shot = { src: `${BASE}/photos/v2/overview.webp`, w: 2048, h: 910 };
/** Telefon (dikey ekran) için ana sahne: bar boyunca çekilmiş dikey kare */
export const OVERVIEW_M: Shot = { src: `${BASE}/photos/v2/m-overview.webp`, w: 1152, h: 2048 };

/** Dikey ekranda kullanılan sahne ayarları (koordinatlar dikey fotoğrafın pikselinde) */
export interface ZoneMobile {
  rect: { x: number; y: number; w: number; h: number };
  /** Bölge etiketinin duracağı nokta (başlıkla çakışmaması için alanın üst kısmı) */
  label: { x: number; y: number };
  focus: { x: number; y: number };
  zoom: number;
  shot: Shot;
}

export interface Zone {
  id: ZoneId;
  label: string;
  subtitle: string;
  /** Genel fotoğrafta tıklanabilir alan */
  rect: { x: number; y: number; w: number; h: number };
  /** Genel fotoğrafta kameranın yaklaşacağı nokta ve oran */
  focus: { x: number; y: number };
  zoom: number;
  /** Yakınlaşma bitince geçilen yakın plan fotoğraf */
  shot: Shot;
  /** Telefon (dikey) karşılığı */
  m: ZoneMobile;
}

export interface Product {
  id: string;
  zone: ZoneId;
  art: ArtId;
  name: string;
  tagline: string;
  price: number;
  description: string;
  details: string[];
  /** Hotspot konumu — yakın plan fotoğrafın pikselinde */
  at: { x: number; y: number };
  /** Telefondaki dikey yakın planda hotspot konumu */
  atM: { x: number; y: number };
}

export const ZONES: Record<ZoneId, Zone> = {
  bar: {
    id: "bar",
    label: "Bar Tezgahı",
    subtitle: "Barmenin aletleri",
    rect: { x: 1120, y: 330, w: 760, h: 560 },
    focus: { x: 1640, y: 610 },
    zoom: 2.2,
    shot: { src: `${BASE}/photos/v2/bar.webp`, w: 1572, h: 830 },
    m: {
      rect: { x: 720, y: 640, w: 432, h: 1340 },
      label: { x: 790, y: 860 },
      focus: { x: 900, y: 1000 },
      zoom: 1.7,
      shot: { src: `${BASE}/photos/v2/m-bar.webp`, w: 1152, h: 2048 },
    },
  },
  vip: {
    id: "vip",
    label: "VIP Masa",
    subtitle: "Chesterfield localar",
    rect: { x: 700, y: 560, w: 470, h: 330 },
    focus: { x: 935, y: 730 },
    zoom: 2.6,
    shot: { src: `${BASE}/photos/v2/vip.webp`, w: 1882, h: 1108 },
    m: {
      rect: { x: 0, y: 560, w: 430, h: 520 },
      label: { x: 340, y: 760 },
      focus: { x: 220, y: 820 },
      zoom: 2.2,
      shot: { src: `${BASE}/photos/v2/m-vip.webp`, w: 1152, h: 2048 },
    },
  },
};

export const PRODUCTS: Product[] = [
  /* ---- VIP Masa ---- */
  {
    id: "pint",
    zone: "vip",
    art: "pint",
    name: "Özel Pub Bardağı",
    tagline: "Kabartma logolu 56 cl nonik pint",
    price: 450,
    description:
      "Belfast Stout'un köpüğünü en iyi taşıyan klasik nonik form. Kalın tabanı ve kabartma logosuyla, pub'ın ruhunu evinizin rafına taşır.",
    details: ["56 cl · kurşunsuz cam", "Kabartma The Old Belfast logosu", "Bulaşık makinesinde yıkanabilir"],
    at: { x: 790, y: 950 },
    atM: { x: 190, y: 1235 },
  },
  {
    id: "kit",
    zone: "vip",
    art: "kit",
    name: "İmza Kokteyl Kiti",
    tagline: "Dark & Skye'ı evde hazırlayın",
    price: 1850,
    description:
      "Barmenlerimizin imza kokteyli Dark & Skye için gereken her şey: Belfast Stout şurubu, kurutulmuş limon, jigger, bar kaşığı ve tarif kartı — meşe kutuda.",
    details: ["Belfast Stout şurubu (200 ml)", "Bakır jigger + bar kaşığı", "Tarif kartı · meşe hediye kutusu", "Alkol içermez"],
    at: { x: 1300, y: 640 },
    atM: { x: 700, y: 1215 },
  },
  {
    id: "straws",
    zone: "vip",
    art: "straws",
    name: "Metal Pipet Seti",
    tagline: "4 pipet · fırça · bez kese",
    price: 290,
    description:
      "Kokteyllerimizde kullandığımız paslanmaz çelik pipetler. İkisi düz, ikisi kıvrık; temizleme fırçası ve logolu keten kesesiyle birlikte.",
    details: ["304 paslanmaz çelik", "2 düz + 2 kıvrık, 21,5 cm", "Temizleme fırçası + keten kese"],
    at: { x: 1600, y: 700 },
    atM: { x: 450, y: 1320 },
  },
  /* ---- Bar Tezgahı (fotoğrafta görünen gerçek ürünler) ---- */
  {
    id: "glass",
    zone: "bar",
    art: "glass",
    name: "Kristal Kokteyl Bardağı",
    tagline: "2'li set · tezgahtaki bardağın aynısı",
    price: 680,
    description:
      "Negroni ve viski bazlı kokteyllerimizin servis edildiği kesme desenli kristal bardaklar. Ağır tabanı elde güzel bir ağırlık bırakır.",
    details: ["2 adet · 330 ml", "Kesme desenli kristal cam", "Elde yıkama önerilir"],
    at: { x: 242, y: 390 },
    atM: { x: 974, y: 735 },
  },
  {
    id: "jigger",
    zone: "bar",
    art: "jigger",
    name: "Japon Jigger Seti",
    tagline: "3'lü · çelik ve bakır",
    price: 540,
    description:
      "Barmenlerimizin her gün kullandığı Japon tipi ölçü kapları. 25/50, 30/60 ve 15/30 ml çift taraflı; iç çizgilerle hassas ölçüm.",
    details: ["3 farklı ölçü", "Paslanmaz çelik + bakır kaplama", "İç ölçü çizgileri"],
    at: { x: 1270, y: 430 },
    atM: { x: 840, y: 890 },
  },
  {
    id: "shaker",
    zone: "bar",
    art: "shaker",
    name: "Boston Shaker",
    tagline: "Tezgahtaki ağırlıklı çelik tin seti",
    price: 890,
    description:
      "Profesyonel barların tercihi iki parçalı ağırlıklı Boston shaker. Sıkı kapanır, hızlı soğutur, kolay açılır.",
    details: ["28 oz + 18 oz tin", "Ağırlıklı paslanmaz çelik", "Hawthorne süzgeçle uyumlu"],
    at: { x: 1480, y: 380 },
    atM: { x: 640, y: 975 },
  },
];

export const formatTRY = (n: number) => "₺" + n.toLocaleString("tr-TR");
