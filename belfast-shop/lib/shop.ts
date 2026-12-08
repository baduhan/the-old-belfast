/* Shop verisi çalışma anında ana sitenin API'sinden gelir (site.json → shop; admin: 🛍️ Shop Yönetimi).
   Bu dosyada ürün içeriği yoktur — yalnızca tipler ve yardımcılar. */

export type Lang = "tr" | "en" | "ru";
export const LANGS: Lang[] = ["tr", "en", "ru"];
export type ML = { tr: string; en?: string; ru?: string };
export type MLList = { tr: string[]; en?: string[]; ru?: string[] };

export interface Photo { src: string; w: number; h: number }
/** 0–1 oranında konum; src: noktanın yerleştirildiği fotoğraf */
export interface Pt { x: number; y: number; src: string }

export interface Zone {
  id: string;
  order: number;
  title: ML;
  subtitle: ML;
  desktop: Photo | null;
  mobile: Photo | null;
  spot: Pt | null;
  spotM: Pt | null;
}

export interface Product {
  id: string;
  zone: string;
  order: number;
  price: number;
  image: string;
  art: string;
  name: ML;
  subtitle: ML;
  description: ML;
  details: MLList;
  pos: Pt | null;
  posM: Pt | null;
}

export interface ShopData {
  version: number;
  overview: { desktop: Photo | null; mobile: Photo | null };
  zones: Zone[];
  products: Product[];
}

/** Geliştirmede ana site ayrı porttadır; /shop/ altında yayınlanınca aynı origin ("") */
export const API_ORIGIN = process.env.NEXT_PUBLIC_API_ORIGIN || "";

/** site köküne göre yol → tam adres (dev ve /shop/ altında aynı çalışır) */
export function asset(src: string) {
  if (!src) return "";
  if (/^(https?:|data:)/.test(src)) return src;
  return `${API_ORIGIN}/${src.replace(/^\/+/, "")}`;
}

export async function fetchShop(signal?: AbortSignal): Promise<ShopData> {
  const r = await fetch(`${API_ORIGIN}/api/shop`, { cache: "no-store", signal });
  if (!r.ok) throw new Error("HTTP " + r.status);
  const d = (await r.json()) as ShopData;
  if (!d || !Array.isArray(d.zones) || !Array.isArray(d.products)) throw new Error("bad data");
  return d;
}

/** Boş çeviride Türkçeye düşer */
export const tx = (o: ML | undefined, l: Lang) => ((o?.[l] || "").trim() ? (o![l] as string) : o?.tr || "");
export const txList = (o: MLList | undefined, l: Lang) => (o?.[l]?.length ? (o[l] as string[]) : o?.tr || []);

/** Nokta bu fotoğrafa mı ait? (Fotoğraf değişince eski koordinatlar kullanılmaz) */
export const fresh = (p: Pt | null | undefined, ph: Photo | null | undefined): p is Pt => !!(p && ph && p.src === ph.src);

const LOCALE: Record<Lang, string> = { tr: "tr-TR", en: "en-GB", ru: "ru-RU" };
export function formatPrice(n: number, l: Lang) {
  try {
    return new Intl.NumberFormat(LOCALE[l], { style: "currency", currency: "TRY", currencyDisplay: "narrowSymbol", maximumFractionDigits: 0, minimumFractionDigits: 0 }).format(n);
  } catch {
    return "₺" + Math.round(n).toLocaleString(LOCALE[l]);
  }
}
