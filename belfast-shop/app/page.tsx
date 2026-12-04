"use client";

import { AnimatePresence, motion, useMotionValue, useSpring } from "framer-motion";
import { useCallback, useEffect, useMemo, useState } from "react";
import Hotspot from "@/components/Hotspot";
import ProductPanel from "@/components/ProductPanel";
import CartDrawer from "@/components/CartDrawer";
import ProductArt from "@/components/ProductArt";
import { formatTRY, OVERVIEW, PRODUCTS, ZONES, type Product, type Shot, type ZoneId } from "@/lib/catalog";

const CAMERA = { duration: 1.5, ease: [0.65, 0, 0.25, 1] as const };
/** Ana tanıtım sitesi — yayında gerçek alan adıyla değiştirin (.env: NEXT_PUBLIC_SITE_URL) */
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "/";
const ui = { duration: 0.6, ease: [0.22, 1, 0.36, 1] as const };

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

/** Fotoğrafı ekranı tamamen dolduracak boyuta getirir (object-fit: cover gibi). */
function cover(vp: Vp, shot: Shot) {
  const cw = Math.max(vp.w, (vp.h * shot.w) / shot.h);
  return { cw, ch: (cw * shot.h) / shot.w };
}

/** Fotoğraf üstü atmosfer: sıcak ton + vinyet + hafif ışık hüzmesi */
function Atmosphere({ strong = false }: { strong?: boolean }) {
  return (
    <>
      {/* Sıcak ton — mix-blend yerine düz katman (mobilde çok daha hızlı) */}
      <div className="pointer-events-none absolute inset-0 bg-[#2a1405]" style={{ opacity: strong ? 0.22 : 0.16 }} />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_70%_60%_at_50%_45%,transparent_35%,rgba(5,3,2,.78)_100%)]" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-1/3 bg-gradient-to-b from-black/55 to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-black/80 to-transparent" />
    </>
  );
}

function CloseUp({
  zone,
  vp,
  selectedId,
  onSelect,
}: {
  zone: ZoneId;
  vp: Vp;
  selectedId?: string;
  onSelect: (p: Product) => void;
}) {
  const z = ZONES[zone];
  const { cw, ch } = cover(vp, z.shot);
  const items = PRODUCTS.filter((p) => p.zone === zone);
  const limit = Math.max(0, (cw - vp.w) / 2);
  // Dar ekranlarda başlangıçta ürünlerin ortasına hizala; sürükleyerek gezilebilir.
  const cx = items.reduce((s, p) => s + p.at.x, 0) / items.length;
  const startX = Math.max(-limit, Math.min(limit, -(cx / z.shot.w - 0.5) * cw));
  const x = useMotionValue(startX);

  return (
    <motion.div
      className="absolute inset-0 z-[5] overflow-clip"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1, transition: { delay: 0.8, duration: 0.9 } }}
      exit={{ opacity: 0, transition: { duration: 0.6 } }}
    >
      <motion.div
        className={`absolute will-change-transform ${limit > 0 ? "cursor-grab touch-pan-y active:cursor-grabbing" : ""}`}
        style={{ width: cw, height: ch, left: (vp.w - cw) / 2, top: (vp.h - ch) / 2, x }}
        drag={limit > 0 ? "x" : false}
        dragConstraints={{ left: -limit, right: limit }}
        dragElastic={0.08}
        dragMomentum={false}
        initial={{ scale: 1.15 }}
        animate={{ scale: 1, transition: { delay: 0.8, duration: 1.3, ease: [0.22, 1, 0.36, 1] } }}
        exit={{ scale: 1.05, transition: { duration: 0.6 } }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={z.shot.src} alt={`${z.label} yakın plan`} draggable={false} className="h-full w-full select-none object-cover" />
        <Atmosphere strong />
        {items.map((p, i) => (
          <Hotspot key={p.id} product={p} shot={z.shot} index={i} active={selectedId === p.id} onSelect={onSelect} />
        ))}
      </motion.div>
    </motion.div>
  );
}

export default function Home() {
  const vp = useViewport();
  const [zone, setZone] = useState<ZoneId | null>(null);
  const [selected, setSelected] = useState<Product | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [cart, setCart] = useState<Record<string, number>>({});
  const [bump, setBump] = useState(0);
  const [hoverZone, setHoverZone] = useState<ZoneId | null>(null);
  const [loaded, setLoaded] = useState(false);

  const stage = useMemo(() => (vp ? cover(vp, OVERVIEW) : null), [vp]);

  /* Kamera: genel fotoğrafta seçili bölgeye ölçek + öteleme */
  const camera = useMemo(() => {
    if (!vp || !stage || !zone) return { x: 0, y: 0, scale: 1 };
    const z = ZONES[zone];
    const s = Math.max(1, (vp.w / stage.cw) * z.zoom);
    const clamp = (v: number, lim: number) => Math.max(-lim, Math.min(lim, v));
    const x = clamp(-s * (z.focus.x / OVERVIEW.w - 0.5) * stage.cw, (s * stage.cw - vp.w) / 2);
    const y = clamp(-s * (z.focus.y / OVERVIEW.h - 0.5) * stage.ch, (s * stage.ch - vp.h) / 2);
    return { x, y, scale: s };
  }, [vp, stage, zone]);

  /* Genel görünümde hafif fare paralaksı */
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const px = useSpring(mx, { stiffness: 40, damping: 18 });
  const py = useSpring(my, { stiffness: 40, damping: 18 });
  useEffect(() => {
    const on = (e: PointerEvent) => {
      if (zone || e.pointerType !== "mouse") return;
      mx.set((e.clientX / window.innerWidth - 0.5) * -18);
      my.set((e.clientY / window.innerHeight - 0.5) * -10);
    };
    window.addEventListener("pointermove", on);
    return () => window.removeEventListener("pointermove", on);
  }, [zone, mx, my]);
  useEffect(() => {
    if (zone) { mx.set(0); my.set(0); }
  }, [zone, mx, my]);

  /* Yakın plan fotoğrafları önceden yükle */
  useEffect(() => {
    Object.values(ZONES).forEach((z) => { const i = new Image(); i.src = z.shot.src; });
  }, []);

  const goBack = useCallback(() => {
    setSelected(null);
    setZone(null);
  }, []);

  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (cartOpen) setCartOpen(false);
      else if (selected) setSelected(null);
      else if (zone) goBack();
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, [cartOpen, selected, zone, goBack]);

  const addToCart = (p: Product, qty: number) => {
    setCart((c) => ({ ...c, [p.id]: (c[p.id] || 0) + qty }));
    setBump((b) => b + 1);
  };
  const setQty = (id: string, q: number) =>
    setCart((c) => {
      const n = { ...c };
      if (q <= 0) delete n[id];
      else n[id] = q;
      return n;
    });
  const count = Object.values(cart).reduce((a, b) => a + b, 0);
  const zoneProducts = zone ? PRODUCTS.filter((p) => p.zone === zone) : [];

  return (
    <main className="relative h-[100svh] w-full overflow-clip bg-ink">
      {/* ===== GENEL SAHNE (salon fotoğrafı) ===== */}
      {vp && stage && (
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
              src={OVERVIEW.src}
              alt="The Old Belfast ana salon"
              className="h-full w-full object-cover"
              onLoad={() => setLoaded(true)}
              ref={(el) => { if (el?.complete) setLoaded(true); }}
            />
            <Atmosphere />

            {/* Bölge seçiciler */}
            <AnimatePresence>
              {!zone &&
                (Object.keys(ZONES) as ZoneId[]).map((id) => {
                  const z = ZONES[id];
                  return (
                    <motion.button
                      key={id}
                      onClick={() => setZone(id)}
                      onHoverStart={() => setHoverZone(id)}
                      onHoverEnd={() => setHoverZone(null)}
                      onFocus={() => setHoverZone(id)}
                      onBlur={() => setHoverZone(null)}
                      aria-label={`${z.label} bölgesine yakınlaş`}
                      className="group absolute hidden rounded-[28px] outline-none md:block"
                      style={{
                        left: `${(z.rect.x / OVERVIEW.w) * 100}%`,
                        top: `${(z.rect.y / OVERVIEW.h) * 100}%`,
                        width: `${(z.rect.w / OVERVIEW.w) * 100}%`,
                        height: `${(z.rect.h / OVERVIEW.h) * 100}%`,
                      }}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0, transition: { duration: 0.3 } }}
                      transition={{ delay: 0.8, duration: 0.8 }}
                    >
                      <span className="absolute inset-0 rounded-[28px] border border-brass-light/0 transition duration-500 group-hover:border-brass-light/50 group-hover:bg-brass-light/[.06] group-hover:shadow-[0_0_80px_-10px_rgba(236,210,154,.45),inset_0_0_80px_-20px_rgba(236,210,154,.35)] group-focus-visible:border-brass-light/60" />
                      <span className="absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center gap-2.5 whitespace-nowrap rounded-full border border-brass/40 bg-black/65 py-2 pl-2 pr-4 text-sm font-medium text-cream backdrop-blur-md transition duration-500 group-hover:scale-105 group-hover:border-brass-light group-hover:bg-black/85">
                        <span className="relative grid h-6 w-6 place-items-center">
                          <span className="ring absolute inset-0 rounded-full border border-brass-light/70" />
                          <span className="h-2.5 w-2.5 rounded-full bg-brass-light shadow-glow" />
                        </span>
                        {z.label}
                        <span className="text-brass-light transition group-hover:translate-x-0.5">→</span>
                      </span>
                    </motion.button>
                  );
                })}
            </AnimatePresence>
          </motion.div>
        </motion.div>
      )}

      {/* Hover'da sahneyi hafif karart */}
      <motion.div className="pointer-events-none absolute inset-0 bg-black" animate={{ opacity: hoverZone && !zone ? 0.15 : 0 }} transition={{ duration: 0.5 }} />

      {/* ===== YAKIN PLAN ===== */}
      <AnimatePresence>
        {vp && zone && <CloseUp key={zone} zone={zone} vp={vp} selectedId={selected?.id} onSelect={setSelected} />}
      </AnimatePresence>

      {/* ===== ÜST ÇUBUK ===== */}
      <header className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-start justify-between gap-4 p-5 pt-[max(1.25rem,env(safe-area-inset-top))] md:p-7">
        <div className="pointer-events-auto min-w-[48px]">
          <AnimatePresence mode="wait">
            {zone ? (
              <motion.button
                key="back"
                onClick={goBack}
                initial={{ opacity: 0, x: -16 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -16 }}
                transition={ui}
                className="group flex h-12 items-center gap-3 rounded-full border border-brass/35 bg-black/55 pl-2 pr-5 text-sm font-medium text-cream backdrop-blur-md transition hover:border-brass-light hover:bg-black/75"
              >
                <span className="grid h-8 w-8 place-items-center rounded-full bg-brass-light/15 text-brass-light transition group-hover:-translate-x-0.5">←</span>
                Mekâna Geri Dön
              </motion.button>
            ) : (
              <motion.a
                key="brand"
                href={SITE_URL}
                title="Ana siteye dön"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={ui}
                className="group block leading-none"
              >
                <p className="mb-1.5 text-[10px] uppercase tracking-[.3em] text-cream/50 transition group-hover:text-brass-light">← Ana site</p>
                <p className="font-serif text-2xl font-semibold text-cream md:text-[28px]">The Old Belfast</p>
                <p className="mt-1.5 text-[10px] uppercase tracking-[.3em] text-brass">Irish Pub · Shop</p>
              </motion.a>
            )}
          </AnimatePresence>
        </div>

        <motion.button
          key={bump}
          onClick={() => setCartOpen(true)}
          aria-label={`Sepet, ${count} ürün`}
          animate={bump ? { scale: [1, 1.18, 1] } : undefined}
          transition={{ duration: 0.45 }}
          className="pointer-events-auto relative grid h-12 w-12 place-items-center rounded-full border border-brass/35 bg-black/55 backdrop-blur-md transition hover:border-brass-light"
        >
          <svg viewBox="0 0 24 24" className="h-5 w-5 fill-none stroke-cream" strokeWidth={1.6}>
            <path d="M6 7h12l-1 13H7L6 7Z" />
            <path d="M9 7V5a3 3 0 0 1 6 0v2" />
          </svg>
          <AnimatePresence>
            {count > 0 && (
              <motion.span
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                exit={{ scale: 0 }}
                className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-brass-light px-1 text-[11px] font-bold text-ink"
              >
                {count}
              </motion.span>
            )}
          </AnimatePresence>
        </motion.button>
      </header>

      {/* ===== ALT METİN ===== */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-black/70 via-black/30 to-transparent px-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] pt-16 md:bg-none md:p-10">
        <AnimatePresence mode="wait">
          {!zone ? (
            <motion.div
              key="intro"
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0, transition: { ...ui, delay: 0.9 } }}
              exit={{ opacity: 0, y: 24, transition: { duration: 0.35 } }}
              className="flex flex-col items-start gap-5 md:flex-row md:items-end md:justify-between"
            >
              <div>
                <p className="mb-3 flex items-center gap-3 text-[11px] font-medium uppercase tracking-[.3em] text-brass">
                  <span className="h-px w-7 bg-brass" /> Mekânı keşfedin
                </p>
                <h1 className="font-serif text-[2.6rem] font-semibold leading-[.95] text-cream sm:text-5xl md:text-7xl">
                  Bir masaya <em className="text-brass-light">yaklaşın.</em>
                </h1>
                <p className="mt-3 max-w-md text-sm text-cream/70 md:text-base">
                  Işıklı bölgelere dokunun; masadaki her şey satın alınabilir.
                </p>
              </div>
              <div className="pointer-events-auto grid w-full grid-cols-2 gap-3 md:flex md:w-auto">
                {(Object.keys(ZONES) as ZoneId[]).map((id) => (
                  <button
                    key={id}
                    onClick={() => setZone(id)}
                    onMouseEnter={() => setHoverZone(id)}
                    onMouseLeave={() => setHoverZone(null)}
                    className="rounded-full border border-brass/40 bg-black/50 px-5 py-3 text-sm font-medium text-cream backdrop-blur-md transition hover:border-brass-light hover:bg-brass-light hover:text-ink"
                  >
                    {ZONES[id].label}
                  </button>
                ))}
              </div>
            </motion.div>
          ) : (
            <motion.div
              key={zone}
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0, transition: { ...ui, delay: 1.4 } }}
              exit={{ opacity: 0, y: 24, transition: { duration: 0.3 } }}
            >
              <p className="mb-2 text-[11px] font-medium uppercase tracking-[.3em] text-brass">{ZONES[zone].subtitle}</p>
              <h2 className="font-serif text-4xl font-semibold leading-none text-cream md:text-6xl">{ZONES[zone].label}</h2>
              <p className="mt-3 flex items-center gap-2 text-sm text-cream/70">
                <span className="inline-block h-2 w-2 shrink-0 rounded-full bg-brass-light shadow-glow" />
                <span className="hidden md:inline">{zoneProducts.length} ürün · parlayan noktalara dokunun</span>
                <span className="md:hidden">{zoneProducts.length} ürün · dokunun ya da fotoğrafı kaydırın</span>
              </p>
              {/* Telefon: bölgedeki tüm ürünler tek bakışta (noktalar ekran dışında kalabiliyor) */}
              <div className="pointer-events-auto -mx-5 mt-4 flex snap-x snap-mandatory scroll-px-5 gap-3 overflow-x-auto px-5 pb-1 [scrollbar-width:none] md:hidden [&::-webkit-scrollbar]:hidden">
                {zoneProducts.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => setSelected(p)}
                    className={`flex w-[72%] max-w-[260px] shrink-0 snap-start items-center gap-3 rounded-2xl border bg-black/70 p-2 pr-4 text-left transition active:scale-[.98] ${
                      selected?.id === p.id ? "border-brass-light" : "border-brass/30"
                    }`}
                  >
                    <span className="h-14 w-14 shrink-0 rounded-xl bg-[#24160c]">
                      <ProductArt art={p.art} className="h-full w-full p-1" />
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate font-serif text-lg font-semibold leading-tight text-cream">{p.name}</span>
                      <span className="text-sm text-brass-light">{formatTRY(p.price)}</span>
                    </span>
                  </button>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Açılış perdesi */}
      <motion.div
        className="pointer-events-none absolute inset-0 z-50 bg-ink"
        initial={{ opacity: 1 }}
        animate={{ opacity: vp && loaded ? 0 : 1 }}
        transition={{ duration: 1.2, delay: 0.1 }}
      />

      <ProductPanel product={selected} onClose={() => setSelected(null)} onAdd={addToCart} />
      <CartDrawer open={cartOpen} cart={cart} onClose={() => setCartOpen(false)} setQty={setQty} />
    </main>
  );
}
