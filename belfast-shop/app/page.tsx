"use client";

import { AnimatePresence, motion, useMotionValue, useSpring } from "framer-motion";
import { useCallback, useEffect, useMemo, useState } from "react";
import Hotspot from "@/components/Hotspot";
import ProductPanel from "@/components/ProductPanel";
import CartDrawer from "@/components/CartDrawer";
import ProductImage from "@/components/ProductImage";
import { useLang, type TFn } from "@/lib/i18n";
import { asset, fetchShop, formatPrice, fresh, LANGS, tx, type Lang, type Photo, type Product, type ShopData, type Zone } from "@/lib/shop";

const CAMERA = { duration: 1.5, ease: [0.65, 0, 0.25, 1] as const };
/** Ana tanıtım sitesi (.env: NEXT_PUBLIC_SITE_URL) */
const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "/").replace(/\/$/, "");
const ui = { duration: 0.6, ease: [0.22, 1, 0.36, 1] as const };
const CART_KEY = "belfast_shop_cart";

type Vp = { w: number; h: number };

function useViewport() {
  const [vp, setVp] = useState<Vp | null>(null);
  useEffect(() => {
    const on = () => setVp({ w: window.innerWidth, h: window.innerHeight });
    on();
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
  }, []);
  return vp;
}

/** Fotoğrafı ekranı tamamen dolduracak boyuta getirir (object-fit: cover gibi, oran korunur). */
function cover(vp: Vp, ph: Photo) {
  const cw = Math.max(vp.w, (vp.h * ph.w) / ph.h);
  return { cw, ch: (cw * ph.h) / ph.w };
}

/** Dikey telefon ekranı mı? Dikeyde yalnızca admin'den yüklenen dikey fotoğraflar kullanılır. */
const isPortrait = (vp: Vp) => vp.w < 768 && vp.h > vp.w;

/** Fotoğraf üstü atmosfer: sıcak ton + vinyet */
function Atmosphere({ strong = false }: { strong?: boolean }) {
  return (
    <>
      {/* Hafif sıcak ton + kenar vinyeti; mekân ve ürün detayları net kalsın. Yazı okunurluğu için yalnızca üst/alt kenarda lokal gölge. */}
      <div className="pointer-events-none absolute inset-0 bg-[#2a1405]" style={{ opacity: strong ? 0.08 : 0.06 }} />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_80%_70%_at_50%_45%,transparent_55%,rgba(5,3,2,.42)_100%)]" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-1/4 bg-gradient-to-b from-black/45 to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/70 to-transparent" />
    </>
  );
}

/** Ekranda üst/alt arayüzün kapladığı pay (noktalar bu alanların altında kalmasın) */
const SAFE = (portrait: boolean) => ({ side: portrait ? 30 : 48, top: portrait ? 104 : 120, bottom: portrait ? 240 : 250 });

/** Noktaları birbirinden en az `gap` px uzakta ve sınırlar içinde tutar */
function relax(pts: { id: string; x: number; y: number }[], b: { x0: number; x1: number; y0: number; y1: number }, gap: number) {
  const p = pts.map((q) => ({ ...q }));
  const cl = (q: { x: number; y: number }) => {
    q.x = Math.min(b.x1, Math.max(b.x0, q.x));
    q.y = Math.min(b.y1, Math.max(b.y0, q.y));
  };
  p.forEach(cl);
  for (let it = 0; it < 80; it++) {
    let moved = false;
    for (let i = 0; i < p.length; i++)
      for (let j = i + 1; j < p.length; j++) {
        let dx = p[j].x - p[i].x, dy = p[j].y - p[i].y;
        let d = Math.hypot(dx, dy);
        if (d >= gap) continue;
        if (d < 0.01) { dx = 1; dy = (j - i) * 0.3; d = Math.hypot(dx, dy); }
        const push = (gap - d) / 2 + 0.5;
        p[i].x -= (dx / d) * push; p[i].y -= (dy / d) * push;
        p[j].x += (dx / d) * push; p[j].y += (dy / d) * push;
        moved = true;
      }
    p.forEach(cl);
    if (!moved) break;
  }
  return Object.fromEntries(p.map((q) => [q.id, q]));
}

function CloseUp({
  zone,
  photo,
  products,
  vp,
  selectedId,
  lang,
  t,
  onSelect,
}: {
  zone: Zone;
  photo: Photo;
  products: Product[];
  vp: Vp;
  selectedId?: string;
  lang: Lang;
  t: TFn;
  onSelect: (p: Product) => void;
}) {
  const portrait = isPortrait(vp);
  const safe = SAFE(portrait);
  const key = portrait ? "posM" : "pos";
  const placed = products.filter((p) => fresh(p[key], photo));

  const L = useMemo(() => {
    const base = cover(vp, photo);
    const fx = placed.map((p) => p[key]!.x), fy = placed.map((p) => p[key]!.y);
    const bx0 = fx.length ? Math.min(...fx) : 0.5, bx1 = fx.length ? Math.max(...fx) : 0.5;
    const by0 = fy.length ? Math.min(...fy) : 0.5, by1 = fy.length ? Math.max(...fy) : 0.5;
    const availH = vp.h - safe.top - safe.bottom;
    // Fotoğraf her zaman ekranı tamamen kaplar (siyah boşluk yok, oran korunur); noktaların ortası görünür alana getirilir
    const fit = (k: number) => {
      const cw = base.cw * k, ch = base.ch * k;
      const left = (vp.w - cw) / 2, top = (vp.h - ch) / 2;
      const limX = Math.abs(cw - vp.w) / 2, limY = Math.abs(ch - vp.h) / 2;
      const cx = ((bx0 + bx1) / 2) * cw, cy = ((by0 + by1) / 2) * ch;
      const sx = Math.max(-limX, Math.min(limX, vp.w / 2 - left - cx));
      const sy = Math.max(-limY, Math.min(limY, safe.top + availH / 2 - top - cy));
      const ox = left + sx, oy = top + sy;
      const ok = fx.every((x, i) => {
        const X = ox + x * cw, Y = oy + fy[i] * ch;
        return X >= safe.side && X <= vp.w - safe.side && Y >= safe.top && Y <= vp.h - safe.bottom;
      });
      return { cw, ch, left, top, sx, sy, ox, oy, ok, limX: Math.max(0, (cw - vp.w) / 2) };
    };
    let { cw, ch, left, top, sx, sy, ox, oy, limX } = fit(1);
    /* Dikey telefonda ürünler ekrana sığmıyorsa: fotoğraf ekran genişliğine sığdırılır (oran korunur, kırpılmaz),
       arkasını aynı fotoğrafın bulanık kopyası doldurur — tüm ürünler kaydırmadan görünür */
    let fitWidth = false;
    if (portrait && fx.length && (bx1 - bx0) * cw > vp.w - 2 * safe.side) {
      fitWidth = true;
      cw = vp.w; ch = (vp.w * photo.h) / photo.w;
      left = 0; sx = 0; sy = 0; limX = 0; ox = 0;
      // Noktaların ortası, üst çubuk ile alttaki başlık arasına gelsin
      const cyN = ((by0 + by1) / 2) * ch;
      top = Math.max(safe.top - 20 - (by0 * ch - 40), Math.min(safe.top + availH / 2 - cyN, vp.h - safe.bottom + 60 - ch));
      top = Math.min(Math.max(top, 56), Math.max(56, vp.h - ch));
      oy = top;
    }
    // Noktalar ürünün üstünde kalır; yalnızca ekran kenarından taşmaz ve birbirine çok yaklaşırsa hafifçe ayrılır
    // Kaydırılabilir sahnede (fotoğraf ekrandan genişse) noktalar yatayda fotoğraf sınırında kalır: ürünün üstünden kaymaz
    const pan = limX > 24;
    const b = {
      x0: pan ? 22 : Math.max(22, 22 - ox), x1: pan ? cw - 22 : Math.min(cw - 22, vp.w - 22 - ox),
      y0: Math.max(22, (portrait ? 84 : 96) - oy), y1: Math.min(ch - 22, vp.h - 22 - oy),
    };
    const dots = relax(placed.map((p) => ({ id: p.id, x: p[key]!.x * cw, y: p[key]!.y * ch })), b, portrait ? 48 : 40);
    const offscreen = Object.values(dots).some((q) => ox + q.x < 18 || ox + q.x > vp.w - 18);
    return { cw, ch, left, top, sx, sy, limX, dots, offscreen, fitWidth };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vp.w, vp.h, photo.src, placed.map((p) => p.id + p[key]!.x + p[key]!.y).join()]);

  const x = useMotionValue(L.sx);
  const draggable = L.limX > 24;
  const [swiped, setSwiped] = useState(false);

  return (
    <motion.div
      className="absolute inset-0 z-[5] overflow-clip bg-ink"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1, transition: { delay: 0.8, duration: 0.9 } }}
      exit={{ opacity: 0, transition: { duration: 0.6 } }}
    >
      {L.fitWidth && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={asset(photo.src)} alt="" aria-hidden="true" draggable={false} className="pointer-events-none absolute inset-0 h-full w-full scale-125 select-none object-cover opacity-80 blur-2xl brightness-[.45]" />
      )}
      <motion.div
        className={`absolute will-change-transform ${draggable ? "cursor-grab touch-pan-y active:cursor-grabbing" : ""} ${L.fitWidth ? "shadow-[0_24px_60px_-20px_rgba(0,0,0,.9)]" : ""}`}
        style={{ width: L.cw, height: L.ch, left: L.left, top: L.top, x, y: L.sy }}
        drag={draggable ? "x" : false}
        dragConstraints={{ left: -L.limX, right: L.limX }}
        dragElastic={0.08}
        dragMomentum={false}
        onDragStart={() => setSwiped(true)}
        initial={{ scale: 1.15 }}
        animate={{ scale: 1, transition: { delay: 0.8, duration: 1.3, ease: [0.22, 1, 0.36, 1] } }}
        exit={{ scale: 1.05, transition: { duration: 0.6 } }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={asset(photo.src)} alt={tx(zone.title, lang)} draggable={false} className="h-full w-full select-none object-cover" />
        <Atmosphere strong />
        {placed.map((p, i) => (
          <Hotspot key={p.id} product={p} left={L.dots[p.id].x} top={L.dots[p.id].y} index={i} active={selectedId === p.id} lang={lang} t={t} onSelect={onSelect} />
        ))}
      </motion.div>
      {/* Bazı ürünler ekran dışında kaldıysa: sahneyi yana kaydırma ipucu (ilk kaydırmada kaybolur) */}
      <AnimatePresence>
        {L.offscreen && draggable && !swiped && (
          <motion.p
            key="swipe"
            className="pointer-events-none absolute left-1/2 top-[max(5.5rem,calc(env(safe-area-inset-top)+4.5rem))] z-10 -translate-x-1/2 whitespace-nowrap rounded-full border border-brass/35 bg-black/60 px-4 py-2 text-xs font-medium text-cream backdrop-blur-md"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0, transition: { delay: 2.2, duration: 0.5 } }}
            exit={{ opacity: 0, transition: { duration: 0.3 } }}
          >
            <span aria-hidden="true" className="mr-1.5 text-brass-light">⇆</span>
            {t("swipe")}
          </motion.p>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

/** Fotoğrafı olmayan bölüm: ürünler düzenli bir vitrin olarak listelenir */
function ZoneList({ zone, products, lang, t, onSelect }: { zone: Zone; products: Product[]; lang: Lang; t: TFn; onSelect: (p: Product) => void }) {
  return (
    <motion.div
      className="absolute inset-0 z-[6] overflow-y-auto bg-[radial-gradient(ellipse_at_top,#2a1a0c_0%,#0a0705_70%)]"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1, transition: { delay: 0.5, duration: 0.6 } }}
      exit={{ opacity: 0, transition: { duration: 0.4 } }}
    >
      <div className="mx-auto max-w-6xl px-5 pb-40 pt-28 md:px-10 md:pt-36">
        <p className="mb-2 text-[11px] font-medium uppercase tracking-[.3em] text-brass">{tx(zone.subtitle, lang)}</p>
        <h2 className="font-serif text-4xl font-semibold leading-none text-cream md:text-6xl">{tx(zone.title, lang)}</h2>
        <p className="mt-3 text-sm text-cream/60">{t("count", { n: products.length })}</p>
        {products.length === 0 ? (
          <p className="mt-10 border border-dashed border-brass/25 p-10 text-center text-cream/60">{t("emptyZone")}</p>
        ) : (
          <ul className="mt-8 grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
            {products.map((p) => (
              <li key={p.id}>
                <button onClick={() => onSelect(p)} data-card={p.id} className="group block w-full text-left">
                  <span className="relative block aspect-[4/5] overflow-hidden rounded-2xl border border-brass/15 bg-[radial-gradient(circle_at_50%_35%,#3a2410_0%,#160d07_70%)] transition group-hover:border-brass/50">
                    <ProductImage product={p} t={t} alt={tx(p.name, lang)} />
                  </span>
                  <span className="mt-3 block font-serif text-lg font-semibold leading-tight text-cream md:text-xl">{tx(p.name, lang)}</span>
                  {tx(p.subtitle, lang) && <span className="mt-0.5 block text-xs text-cream/55">{tx(p.subtitle, lang)}</span>}
                  <span className="mt-1.5 block text-sm font-semibold text-brass-light">{formatPrice(p.price, lang)}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </motion.div>
  );
}

function LangSwitch({ lang, setLang, t }: { lang: Lang; setLang: (l: Lang) => void; t: TFn }) {
  return (
    <div role="group" aria-label={t("language")} className="flex h-11 items-center rounded-full border border-brass/35 bg-black/55 p-1 backdrop-blur-md">
      {LANGS.map((l) => (
        <button
          key={l}
          onClick={() => setLang(l)}
          aria-pressed={lang === l}
          lang={l}
          className={`h-9 min-w-9 rounded-full px-2 text-[11px] font-bold uppercase tracking-wider transition ${lang === l ? "bg-brass-light text-ink" : "text-cream/70 hover:text-cream"}`}
        >
          {l}
        </button>
      ))}
    </div>
  );
}

export default function Home() {
  const vp = useViewport();
  const { lang, setLang, t } = useLang();
  const [data, setData] = useState<ShopData | null>(null);
  const [status, setStatus] = useState<"loading" | "error" | "ready">("loading");
  const [zoneId, setZoneId] = useState<string | null>(null);
  const [selected, setSelected] = useState<Product | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [cart, setCart] = useState<Record<string, number>>({});
  const [cartReady, setCartReady] = useState(false);
  const [removed, setRemoved] = useState(0);
  const [bump, setBump] = useState(0);
  const [hoverZone, setHoverZone] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);

  /* Veri: her açılışta sunucudan (eski veri sessizce gösterilmez) */
  const load = useCallback(() => {
    setStatus("loading");
    const ac = new AbortController();
    fetchShop(ac.signal)
      .then((d) => { setData(d); setStatus("ready"); })
      .catch((e) => { if (e?.name !== "AbortError") setStatus("error"); });
    return ac;
  }, []);
  useEffect(() => {
    const ac = load();
    return () => ac.abort();
  }, [load]);

  const zones = useMemo(() => (data ? data.zones.slice().sort((a, b) => a.order - b.order) : []), [data]);
  const products = useMemo(() => (data ? data.products.slice().sort((a, b) => a.order - b.order) : []), [data]);
  const zone = zones.find((z) => z.id === zoneId) || null;
  const zoneProducts = zone ? products.filter((p) => p.zone === zone.id) : [];

  /* Sepet: bu cihazda saklanır; satıştan kalkan ürünler çıkarılır */
  useEffect(() => {
    if (!data || cartReady) return;
    let saved: Record<string, number> = {};
    try { saved = JSON.parse(localStorage.getItem(CART_KEY) || "{}") || {}; } catch {}
    const ids = new Set(data.products.map((p) => p.id));
    const next: Record<string, number> = {};
    let drop = 0;
    for (const [id, q] of Object.entries(saved)) {
      const n = Math.min(99, Math.floor(+q));
      if (!(n > 0)) continue;
      if (ids.has(id)) next[id] = n; else drop++;
    }
    setCart(next);
    setRemoved(drop);
    setCartReady(true);
  }, [data, cartReady]);
  useEffect(() => {
    if (!cartReady) return;
    try { localStorage.setItem(CART_KEY, JSON.stringify(cart)); } catch {}
  }, [cart, cartReady]);

  const portrait = vp ? isPortrait(vp) : false;
  /* Dikey ekranda yalnızca dikey fotoğraf; masaüstü fotoğrafı telefonda zorla kırpılmaz */
  const OV = data ? (portrait ? data.overview.mobile : data.overview.desktop) : null;
  const stage = useMemo(() => (vp && OV ? cover(vp, OV) : null), [vp, OV]);
  const zonePhoto = (z: Zone) => (portrait ? z.mobile : z.desktop);
  const spotOf = (z: Zone) => {
    const s = portrait ? z.spotM : z.spot;
    return fresh(s, OV) ? s : null;
  };

  useEffect(() => { if (data && !OV) setLoaded(true); }, [data, OV]);

  /* Kamera: genel fotoğrafta seçili bölüme yakınlaş */
  const camera = useMemo(() => {
    if (!vp || !stage || !zone || !OV) return { x: 0, y: 0, scale: 1 };
    const s0 = spotOf(zone);
    if (!s0) return { x: 0, y: 0, scale: 1.06 };
    const s = portrait ? 1.8 : Math.max(1, (vp.w / stage.cw) * 2.3);
    const clamp = (v: number, lim: number) => Math.max(-lim, Math.min(lim, v));
    const x = clamp(-s * (s0.x - 0.5) * stage.cw, (s * stage.cw - vp.w) / 2);
    const y = clamp(-s * (s0.y - 0.5) * stage.ch, (s * stage.ch - vp.h) / 2);
    return { x, y, scale: s };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vp, stage, zone, portrait, OV]);

  /* Genel görünümde hafif fare paralaksı */
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const px = useSpring(mx, { stiffness: 40, damping: 18 });
  const py = useSpring(my, { stiffness: 40, damping: 18 });
  useEffect(() => {
    const on = (e: PointerEvent) => {
      if (zoneId || e.pointerType !== "mouse") return;
      mx.set((e.clientX / window.innerWidth - 0.5) * -18);
      my.set((e.clientY / window.innerHeight - 0.5) * -10);
    };
    window.addEventListener("pointermove", on);
    return () => window.removeEventListener("pointermove", on);
  }, [zoneId, mx, my]);
  useEffect(() => {
    if (zoneId) { mx.set(0); my.set(0); }
  }, [zoneId, mx, my]);

  /* Yakın plan fotoğrafları önceden yükle */
  useEffect(() => {
    zones.forEach((z) => { const p = portrait ? z.mobile : z.desktop; if (p) { const i = new Image(); i.src = asset(p.src); } });
  }, [zones, portrait]);

  const goBack = useCallback(() => {
    setSelected(null);
    setZoneId(null);
  }, []);
  const openZone = (id: string) => { setSelected(null); setZoneId(id); };

  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (cartOpen) setCartOpen(false);
      else if (selected) setSelected(null);
      else if (zoneId) goBack();
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, [cartOpen, selected, zoneId, goBack]);

  const addToCart = (p: Product, qty: number) => {
    setCart((c) => ({ ...c, [p.id]: Math.min(99, (c[p.id] || 0) + qty) }));
    setBump((b) => b + 1);
  };
  const setQty = (id: string, q: number) =>
    setCart((c) => {
      const n = { ...c };
      if (q <= 0) delete n[id];
      else n[id] = q;
      return n;
    });
  const count = Object.entries(cart).reduce((a, [id, q]) => a + (products.some((p) => p.id === id) ? q : 0), 0);

  const zPhoto = zone ? zonePhoto(zone) : null;
  const listMode = !!zone && !zPhoto;
  const unplaced = zone && zPhoto ? zoneProducts.filter((p) => !fresh(portrait ? p.posM : p.pos, zPhoto)) : [];
  const placedCount = zoneProducts.length - unplaced.length;
  const selZone = selected ? zones.find((z) => z.id === selected.zone) : null;

  return (
    <main className="relative h-[100svh] w-full overflow-clip bg-ink">
      {/* ===== GENEL SAHNE ===== */}
      {vp && stage && OV && (
        <motion.div className="absolute inset-0 overflow-clip" style={{ x: px, y: py }}>
          <motion.div
            className="absolute origin-center will-change-transform"
            style={{ width: stage.cw, height: stage.ch, left: (vp.w - stage.cw) / 2, top: (vp.h - stage.ch) / 2 }}
            initial={{ scale: 1.12, opacity: 0 }}
            animate={{ ...camera, opacity: loaded ? 1 : 0 }}
            transition={{ ...CAMERA, opacity: { duration: 1.6 } }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              key={OV.src}
              src={asset(OV.src)}
              alt="The Old Belfast"
              className="h-full w-full object-cover"
              onLoad={() => setLoaded(true)}
              onError={() => setLoaded(true)}
              ref={(el) => { if (el?.complete) setLoaded(true); }}
            />
            <Atmosphere />

            {/* Bölüm işaretleri (admin'de ana sahnede yerleştirilen noktalar) */}
            <AnimatePresence>
              {!zoneId &&
                zones.map((z) => {
                  const s = spotOf(z);
                  if (!s) return null;
                  // Kenara yakın noktada etiket içeri doğru açılır (ekran dışına taşmasın); nokta hep işaretin üstünde
                  const anchor = s.x < 0.36 ? "-translate-x-[20px]" : s.x > 0.64 ? "-translate-x-[calc(100%-20px)] flex-row-reverse !pl-4 !pr-2" : "-translate-x-1/2";
                  return (
                    <motion.button
                      key={z.id}
                      data-zone-spot={z.id}
                      onClick={() => openZone(z.id)}
                      onHoverStart={() => setHoverZone(z.id)}
                      onHoverEnd={() => setHoverZone(null)}
                      onFocus={() => setHoverZone(z.id)}
                      onBlur={() => setHoverZone(null)}
                      aria-label={t("zoneAria", { z: tx(z.title, lang) })}
                      className={`group absolute flex -translate-y-1/2 items-center gap-2.5 whitespace-nowrap rounded-full border border-brass/40 bg-black/65 py-2 pl-2 pr-4 text-sm font-medium text-cream outline-none backdrop-blur-md transition-colors duration-500 hover:border-brass-light hover:bg-black/85 focus-visible:border-brass-light ${anchor}`}
                      style={{ left: `${s.x * 100}%`, top: `${s.y * 100}%` }}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0, transition: { duration: 0.3 } }}
                      transition={{ delay: 0.8, duration: 0.8 }}
                    >
                      <span className="relative grid h-6 w-6 place-items-center">
                        <span className="ring absolute inset-0 rounded-full border border-brass-light/70" />
                        <span className="h-2.5 w-2.5 rounded-full bg-brass-light shadow-glow" />
                      </span>
                      {tx(z.title, lang)}
                      {s.x <= 0.64 && <span className="text-brass-light transition group-hover:translate-x-0.5">→</span>}
                    </motion.button>
                  );
                })}
            </AnimatePresence>
          </motion.div>
        </motion.div>
      )}
      {/* Ana sahne fotoğrafı yoksa (ör. mobil dikey fotoğraf henüz yüklenmedi) sade zemin */}
      {data && !OV && <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_30%_20%,#2a1a0c_0%,#0a0705_70%)]" />}

      <motion.div className="pointer-events-none absolute inset-0 bg-black" animate={{ opacity: hoverZone && !zoneId ? 0.15 : 0 }} transition={{ duration: 0.5 }} />

      {/* ===== YAKIN PLAN / VİTRİN ===== */}
      <AnimatePresence>
        {vp && zone && zPhoto && (
          <CloseUp key={zone.id + zPhoto.src + (portrait ? "m" : "d")} zone={zone} photo={zPhoto} products={zoneProducts} vp={vp} selectedId={selected?.id} lang={lang} t={t} onSelect={setSelected} />
        )}
        {zone && listMode && <ZoneList key={zone.id + "-list"} zone={zone} products={zoneProducts} lang={lang} t={t} onSelect={setSelected} />}
      </AnimatePresence>

      {/* ===== ÜST ÇUBUK ===== */}
      <header className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-start justify-between gap-3 p-4 pt-[max(1rem,env(safe-area-inset-top))] md:p-7">
        <div className="pointer-events-auto min-w-0">
          <AnimatePresence mode="wait">
            {zoneId ? (
              <motion.button
                key="back"
                onClick={goBack}
                initial={{ opacity: 0, x: -16 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -16 }}
                transition={ui}
                aria-label={t("back")}
                className="group flex h-11 items-center gap-2.5 whitespace-nowrap rounded-full border border-brass/35 bg-black/55 pl-1.5 pr-1.5 text-sm font-medium text-cream backdrop-blur-md transition hover:border-brass-light hover:bg-black/75 sm:pr-4 md:h-12 md:pr-5"
              >
                <span className="grid h-8 w-8 place-items-center rounded-full bg-brass-light/15 text-brass-light transition group-hover:-translate-x-0.5" aria-hidden="true">←</span>
                {/* Telefonda dil seçici ve sepetle yan yana sığsın diye yalnızca ok */}
                <span className="hidden sm:inline">{t("back")}</span>
              </motion.button>
            ) : (
              <motion.a
                key="brand"
                href={`${SITE_URL}/?lang=${lang}`}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={ui}
                className="group block leading-none"
              >
                <p className="mb-1.5 text-[10px] uppercase tracking-[.3em] text-cream/50 transition group-hover:text-brass-light">{t("siteBack")}</p>
                <p className="whitespace-nowrap font-serif text-[22px] font-semibold text-cream md:text-[28px]">The Old Belfast</p>
                <p className="mt-1.5 text-[10px] uppercase tracking-[.3em] text-brass">{t("shopTag")}</p>
              </motion.a>
            )}
          </AnimatePresence>
        </div>

        <div className="pointer-events-auto flex shrink-0 items-center gap-2">
          <LangSwitch lang={lang} setLang={setLang} t={t} />
          <motion.button
            key={bump}
            onClick={() => setCartOpen(true)}
            aria-label={t("cartAria", { n: count })}
            data-cart-btn
            animate={bump ? { scale: [1, 1.18, 1] } : undefined}
            transition={{ duration: 0.45 }}
            className="relative grid h-11 w-11 place-items-center rounded-full border border-brass/35 bg-black/55 backdrop-blur-md transition hover:border-brass-light md:h-12 md:w-12"
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5 fill-none stroke-cream" strokeWidth={1.6} aria-hidden="true">
              <path d="M6 7h12l-1 13H7L6 7Z" />
              <path d="M9 7V5a3 3 0 0 1 6 0v2" />
            </svg>
            <AnimatePresence>
              {count > 0 && (
                <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-brass-light px-1 text-[11px] font-bold text-ink">
                  {count}
                </motion.span>
              )}
            </AnimatePresence>
          </motion.button>
        </div>
      </header>

      {/* ===== ALT: metin + bölüm sekmeleri ===== */}
      {status === "ready" && (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-black/80 via-black/40 to-transparent pb-[calc(0.9rem+env(safe-area-inset-bottom))] pt-14 md:pb-8">
          <div className="px-5 md:px-10">
            <AnimatePresence mode="wait">
              {!zone ? (
                <motion.div key={"intro" + lang} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0, transition: { ...ui, delay: 0.9 } }} exit={{ opacity: 0, y: 24, transition: { duration: 0.35 } }}>
                  <p className="mb-3 flex items-center gap-3 text-[11px] font-medium uppercase tracking-[.3em] text-brass">
                    <span className="h-px w-7 bg-brass" /> {t("eyebrow")}
                  </p>
                  <h1 className="font-serif text-[2.4rem] font-semibold leading-[.95] text-cream sm:text-5xl md:text-7xl">
                    {t("title1")} <em className="text-brass-light">{t("title2")}</em>
                  </h1>
                  <p className="mt-3 max-w-md text-sm text-cream/70 md:text-base">{t("lead")}</p>
                </motion.div>
              ) : !listMode ? (
                <motion.div key={zone.id + lang} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0, transition: { ...ui, delay: 1.2 } }} exit={{ opacity: 0, y: 24, transition: { duration: 0.3 } }}>
                  <p className="mb-2 text-[11px] font-medium uppercase tracking-[.3em] text-brass">{tx(zone.subtitle, lang)}</p>
                  <h2 className="font-serif text-4xl font-semibold leading-none text-cream md:text-6xl">{tx(zone.title, lang)}</h2>
                  <p className="mt-3 flex items-center gap-2 text-sm text-cream/70">
                    <span className="inline-block h-2 w-2 shrink-0 rounded-full bg-brass-light shadow-glow" />
                    {zoneProducts.length === 0 ? t("emptyZone") : placedCount ? t("tapDots", { n: zoneProducts.length }) : t("count", { n: zoneProducts.length })}
                  </p>
                  {unplaced.length > 0 && (
                    <div className="pointer-events-auto mt-3 flex flex-wrap items-center gap-2">
                      <span className="text-[11px] uppercase tracking-[.2em] text-cream/50">{t("others")}:</span>
                      {unplaced.map((p) => (
                        <button key={p.id} data-other={p.id} onClick={() => setSelected(p)} className="rounded-full border border-brass/35 bg-black/50 px-3 py-1.5 text-xs text-cream backdrop-blur-md transition hover:border-brass-light">
                          {tx(p.name, lang)}
                        </button>
                      ))}
                    </div>
                  )}
                </motion.div>
              ) : null}
            </AnimatePresence>
          </div>

          {/* Bölüm sekmeleri — tüm bölümler hem masaüstünde hem mobilde */}
          <nav aria-label={t("zones")} className="pointer-events-auto mt-4 md:mt-6">
            <ul className="no-scrollbar flex gap-2 overflow-x-auto px-5 md:px-10">
              {zones.map((z) => (
                <li key={z.id} className="shrink-0">
                  <button
                    onClick={() => (zoneId === z.id ? null : openZone(z.id))}
                    onMouseEnter={() => setHoverZone(z.id)}
                    onMouseLeave={() => setHoverZone(null)}
                    aria-current={zoneId === z.id ? "true" : undefined}
                    data-tab={z.id}
                    className={`h-11 rounded-full border px-4 text-sm font-medium backdrop-blur-md transition md:px-5 ${
                      zoneId === z.id ? "border-brass-light bg-brass-light text-ink" : "border-brass/40 bg-black/50 text-cream hover:border-brass-light"
                    }`}
                  >
                    {tx(z.title, lang)}
                  </button>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      )}

      {/* Yükleniyor / hata */}
      <AnimatePresence>
        {status !== "ready" && (
          <motion.div key="state" className="absolute inset-0 z-[60] grid place-items-center bg-ink px-8 text-center" initial={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.6 } }}>
            {status === "loading" ? (
              <div role="status" aria-live="polite">
                <span className="mx-auto block h-9 w-9 animate-spin rounded-full border-2 border-brass/25 border-t-brass-light" />
                <p className="mt-5 text-sm text-cream/70">{t("loading")}</p>
              </div>
            ) : (
              <div role="alert">
                <p className="font-serif text-3xl font-semibold text-cream">The Old Belfast</p>
                <p className="mx-auto mt-3 max-w-sm text-sm text-cream/70">{t("error")}</p>
                <button onClick={() => load()} className="mt-6 h-12 rounded-full bg-gradient-to-br from-brass-light to-brass px-7 font-semibold text-ink">
                  {t("retry")}
                </button>
                <a href={`${SITE_URL}/?lang=${lang}`} className="mt-4 block text-xs text-cream/50 underline-offset-4 hover:underline">{t("siteBack")}</a>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Açılış perdesi (fotoğraf yüklenene kadar) */}
      <motion.div
        className="pointer-events-none absolute inset-0 z-50 bg-ink"
        initial={{ opacity: 1 }}
        animate={{ opacity: vp && loaded && status === "ready" ? 0 : 1 }}
        transition={{ duration: 1.2, delay: 0.1 }}
      />

      <ProductPanel product={selected} zoneTitle={selZone ? tx(selZone.title, lang) : ""} lang={lang} t={t} onClose={() => setSelected(null)} onAdd={addToCart} />
      <CartDrawer open={cartOpen} cart={cart} products={products} removedCount={removed} lang={lang} t={t} onClose={() => setCartOpen(false)} setQty={setQty} />
    </main>
  );
}
