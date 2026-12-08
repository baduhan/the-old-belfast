"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";
import { formatPrice, tx, txList, type Lang, type Product } from "@/lib/shop";
import type { TFn } from "@/lib/i18n";
import ProductImage from "./ProductImage";

const ease = [0.22, 1, 0.36, 1] as const;

export default function ProductPanel({
  product,
  zoneTitle,
  lang,
  t,
  onClose,
  onAdd,
}: {
  product: Product | null;
  zoneTitle: string;
  lang: Lang;
  t: TFn;
  onClose: () => void;
  onAdd: (p: Product, qty: number) => void;
}) {
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);

  useEffect(() => {
    setQty(1);
    setAdded(false);
  }, [product?.id]);

  const name = product ? tx(product.name, lang) : "";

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
          aria-label={name}
          data-panel={product.id}
          className="fixed inset-y-0 right-0 z-40 flex w-full max-w-[440px] flex-col overflow-hidden border-l border-brass/25 bg-[#120c08] pb-[env(safe-area-inset-bottom)] shadow-[-40px_0_80px_-20px_rgba(0,0,0,.8)] md:bg-[#120c08]/85 md:backdrop-blur-2xl"
          initial={{ x: "100%" }}
          animate={{ x: 0 }}
          exit={{ x: "100%" }}
          transition={{ duration: 0.6, ease }}
        >
          <div className="flex items-center justify-between px-7 pt-[max(1.5rem,env(safe-area-inset-top))]">
            <span className="text-[11px] font-medium uppercase tracking-[.28em] text-brass">{zoneTitle}</span>
            <button
              onClick={onClose}
              aria-label={t("close")}
              className="grid h-11 w-11 place-items-center rounded-full border border-brass/25 text-cream/80 transition hover:border-brass hover:text-cream"
            >
              ✕
            </button>
          </div>

          <div className="flex-1 overflow-y-auto px-7 pb-6">
            <motion.div
              key={product.id + "-img"}
              className="relative mt-4 aspect-square overflow-hidden rounded-3xl border border-brass/15 bg-[radial-gradient(circle_at_50%_35%,#3a2410_0%,#160d07_65%)]"
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.7, ease, delay: 0.15 }}
            >
              {!product.image && <div className="absolute inset-x-0 top-0 h-1/2 bg-[radial-gradient(ellipse_at_top,rgba(255,211,138,.25),transparent_70%)]" />}
              <ProductImage product={product} t={t} alt={name} />
            </motion.div>

            <motion.div key={product.id + lang} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease, delay: 0.25 }}>
              <h2 className="mt-7 font-serif text-[2.4rem] font-semibold leading-none text-cream">{name}</h2>
              {tx(product.subtitle, lang) && <p className="mt-2 text-sm text-brass-light/80">{tx(product.subtitle, lang)}</p>}
              {tx(product.description, lang) && <p className="mt-5 text-[15px] leading-relaxed text-cream/75">{tx(product.description, lang)}</p>}
              {txList(product.details, lang).length > 0 && (
                <ul className="mt-6 space-y-2.5 border-t border-brass/15 pt-5">
                  {txList(product.details, lang).map((d, i) => (
                    <li key={i} className="flex items-center gap-3 text-sm text-cream/80">
                      <span className="text-[10px] text-brass">✦</span>
                      {d}
                    </li>
                  ))}
                </ul>
              )}
            </motion.div>
          </div>

          <div className="border-t border-brass/15 bg-black/30 px-7 py-5">
            <div className="mb-4 flex items-end justify-between gap-4">
              <div>
                <span className="text-[11px] uppercase tracking-[.2em] text-cream/50">{t("price")}</span>
                <div className="font-serif text-4xl font-semibold leading-none text-brass-light">{formatPrice(product.price * qty, lang)}</div>
              </div>
              <div className="flex h-11 items-center rounded-full border border-brass/30" role="group" aria-label={t("qty")}>
                <button aria-label={t("dec")} onClick={() => setQty((q) => Math.max(1, q - 1))} className="h-full w-11 text-lg text-brass-light transition hover:text-cream">−</button>
                <span className="w-6 text-center text-sm font-semibold tabular-nums" aria-live="polite">{qty}</span>
                <button aria-label={t("inc")} onClick={() => setQty((q) => Math.min(99, q + 1))} className="h-full w-11 text-lg text-brass-light transition hover:text-cream">+</button>
              </div>
            </div>
            <motion.button
              whileTap={{ scale: 0.97 }}
              data-add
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
                  {added ? t("added") : t("add")}
                </motion.span>
              </AnimatePresence>
            </motion.button>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
