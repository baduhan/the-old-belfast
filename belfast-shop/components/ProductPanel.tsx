"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";
import { formatTRY, ZONES, type Product } from "@/lib/catalog";
import ProductArt from "./ProductArt";

const ease = [0.22, 1, 0.36, 1] as const;

export default function ProductPanel({
  product,
  onClose,
  onAdd,
}: {
  product: Product | null;
  onClose: () => void;
  onAdd: (p: Product, qty: number) => void;
}) {
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);

  useEffect(() => {
    setQty(1);
    setAdded(false);
  }, [product?.id]);

  return (
    <AnimatePresence>
      {product && (
          <motion.div
            key="scrim"
            className="fixed inset-0 z-30 bg-black/40 md:bg-gradient-to-l md:from-black/60 md:via-black/10 md:to-transparent"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
      )}
      {product && (
          <motion.aside
            key="panel"
            role="dialog"
            aria-modal="true"
            aria-label={product.name}
            className="fixed inset-y-0 right-0 z-40 flex w-full max-w-[440px] flex-col overflow-hidden border-l border-brass/25 bg-[#120c08] pb-[env(safe-area-inset-bottom)] shadow-[-40px_0_80px_-20px_rgba(0,0,0,.8)] md:bg-[#120c08]/85 md:backdrop-blur-2xl"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ duration: 0.6, ease }}
          >
            <div className="flex items-center justify-between px-7 pt-6">
              <span className="text-[11px] font-medium uppercase tracking-[.28em] text-brass">
                {ZONES[product.zone].label}
              </span>
              <button
                onClick={onClose}
                aria-label="Paneli kapat"
                className="grid h-10 w-10 place-items-center rounded-full border border-brass/25 text-cream/80 transition hover:border-brass hover:text-cream"
              >
                ✕
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-7 pb-6">
              <motion.div
                key={product.id + "-art"}
                className="relative mt-4 aspect-square overflow-hidden rounded-3xl border border-brass/15 bg-[radial-gradient(circle_at_50%_35%,#3a2410_0%,#160d07_65%)]"
                initial={{ opacity: 0, scale: 0.94 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.7, ease, delay: 0.15 }}
              >
                <div className="absolute inset-x-0 top-0 h-1/2 bg-[radial-gradient(ellipse_at_top,rgba(255,211,138,.25),transparent_70%)]" />
                <ProductArt art={product.art} className="relative h-full w-full p-8" />
                {/* Gerçek ürün fotoğrafı gelene kadar görselin çizim olduğu açıkça belirtilir */}
                <span className="absolute bottom-3 left-3 border border-brass/30 bg-black/60 px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-[.18em] text-cream/70">
                  Temsili çizim
                </span>
              </motion.div>

              <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease, delay: 0.25 }}>
                <h2 className="mt-7 font-serif text-[2.6rem] font-semibold leading-none text-cream">{product.name}</h2>
                <p className="mt-2 text-sm text-brass-light/80">{product.tagline}</p>
                <p className="mt-4 border-l-2 border-brass/50 pl-3 text-xs leading-relaxed text-cream/55">
                  Örnek ürün — Shop prototipi. Ürün, fiyat ve stok bilgisi işletme tarafından onaylandığında güncellenecektir.
                </p>
                <p className="mt-5 text-[15px] leading-relaxed text-cream/75">{product.description}</p>
                <ul className="mt-6 space-y-2.5 border-t border-brass/15 pt-5">
                  {product.details.map((d) => (
                    <li key={d} className="flex items-center gap-3 text-sm text-cream/80">
                      <span className="text-[10px] text-brass">✦</span>
                      {d}
                    </li>
                  ))}
                </ul>
              </motion.div>
            </div>

            <div className="border-t border-brass/15 bg-black/30 px-7 py-5">
              <div className="mb-4 flex items-end justify-between">
                <div>
                  <span className="text-[11px] uppercase tracking-[.2em] text-cream/50">Fiyat</span>
                  <div className="font-serif text-4xl font-semibold leading-none text-brass-light">{formatTRY(product.price * qty)}</div>
                </div>
                <div className="flex h-11 items-center rounded-full border border-brass/30">
                  <button aria-label="Azalt" onClick={() => setQty((q) => Math.max(1, q - 1))} className="h-full w-10 text-lg text-brass-light transition hover:text-cream">−</button>
                  <span className="w-6 text-center text-sm font-semibold tabular-nums">{qty}</span>
                  <button aria-label="Arttır" onClick={() => setQty((q) => q + 1)} className="h-full w-10 text-lg text-brass-light transition hover:text-cream">+</button>
                </div>
              </div>
              <motion.button
                whileTap={{ scale: 0.97 }}
                onClick={() => {
                  onAdd(product, qty);
                  setAdded(true);
                  setTimeout(() => setAdded(false), 1800);
                }}
                className={`relative h-14 w-full overflow-hidden rounded-full text-[15px] font-semibold tracking-wide transition-colors ${
                  added ? "bg-moss text-white" : "bg-gradient-to-br from-brass-light to-brass text-ink shadow-[0_12px_40px_-12px_rgba(201,162,90,.7)]"
                }`}
              >
                <AnimatePresence mode="wait" initial={false}>
                  <motion.span
                    key={added ? "ok" : "add"}
                    className="absolute inset-0 grid place-items-center"
                    initial={{ y: 20, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    exit={{ y: -20, opacity: 0 }}
                    transition={{ duration: 0.25 }}
                  >
                    {added ? "✓ Sepete eklendi" : "Sepete Ekle"}
                  </motion.span>
                </AnimatePresence>
              </motion.button>
            </div>
          </motion.aside>
      )}
    </AnimatePresence>
  );
}
