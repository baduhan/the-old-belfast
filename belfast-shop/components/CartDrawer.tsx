"use client";

import { AnimatePresence, motion } from "framer-motion";
import { formatPrice, tx, type Lang, type Product } from "@/lib/shop";
import type { TFn } from "@/lib/i18n";
import ProductImage from "./ProductImage";

const ease = [0.22, 1, 0.36, 1] as const;

export default function CartDrawer({
  open,
  cart,
  products,
  removedCount,
  lang,
  t,
  onClose,
  setQty,
}: {
  open: boolean;
  cart: Record<string, number>;
  products: Product[];
  /** Artık satışta olmadığı için sepetten çıkarılan ürün sayısı */
  removedCount: number;
  lang: Lang;
  t: TFn;
  onClose: () => void;
  setQty: (id: string, q: number) => void;
}) {
  const lines = products.filter((p) => cart[p.id]);
  const subtotal = lines.reduce((s, p) => s + p.price * cart[p.id], 0);

  return (
    <AnimatePresence>
      {open && (
        <motion.div key="cart-scrim" className="fixed inset-0 z-30 bg-black/50" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
      )}
      {open && (
        <motion.aside
          key="cart-panel"
          role="dialog"
          aria-modal="true"
          aria-label={t("cart")}
          data-cart
          className="fixed inset-y-0 right-0 z-40 flex w-full max-w-[420px] flex-col border-l border-brass/25 bg-[#120c08] pb-[env(safe-area-inset-bottom)] md:bg-[#120c08]/90 md:backdrop-blur-2xl"
          initial={{ x: "100%" }}
          animate={{ x: 0 }}
          exit={{ x: "100%" }}
          transition={{ duration: 0.55, ease }}
        >
          <div className="flex items-center justify-between border-b border-brass/15 px-7 pb-5 pt-[max(1.5rem,env(safe-area-inset-top))]">
            <h2 className="font-serif text-3xl font-semibold">{t("cart")}</h2>
            <button onClick={onClose} aria-label={t("close")} className="grid h-11 w-11 place-items-center rounded-full border border-brass/25 hover:border-brass">✕</button>
          </div>
          {removedCount > 0 && (
            <p role="status" className="mx-7 mt-4 border-l-2 border-brass/60 bg-brass/10 px-3 py-2 text-xs leading-relaxed text-cream/80">
              {t("removed", { n: removedCount })}
            </p>
          )}
          <div className="flex-1 overflow-y-auto px-7">
            {lines.length === 0 ? (
              <div className="py-24 text-center text-cream/60">
                <p className="font-serif text-2xl text-cream">{t("cartEmpty")}</p>
                <p className="mt-2 text-sm">{t("cartEmptyHint")}</p>
                <button onClick={onClose} className="mt-6 rounded-full border border-brass/40 px-5 py-3 text-sm font-medium text-cream transition hover:border-brass-light">
                  {t("continue")}
                </button>
              </div>
            ) : (
              <AnimatePresence initial={false}>
                {lines.map((p) => {
                  const name = tx(p.name, lang);
                  return (
                    <motion.div
                      key={p.id}
                      layout
                      data-line={p.id}
                      initial={{ opacity: 0, x: 30 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 30, height: 0 }}
                      className="flex gap-4 border-b border-brass/10 py-4"
                    >
                      <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-[#24160c]">
                        <ProductImage product={p} t={t} size="sm" alt="" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="font-serif text-lg font-semibold leading-tight">{name}</p>
                        <p className="mt-0.5 text-xs text-cream/50">
                          {t("unit")}: {formatPrice(p.price, lang)}
                        </p>
                        <div className="mt-2 flex items-center gap-3">
                          <div className="flex h-9 items-center rounded-full border border-brass/30 text-brass-light" role="group" aria-label={`${t("qty")} — ${name}`}>
                            <button aria-label={t("dec")} className="h-full w-9" onClick={() => setQty(p.id, cart[p.id] - 1)}>−</button>
                            <span className="w-5 text-center text-sm tabular-nums text-cream">{cart[p.id]}</span>
                            <button aria-label={t("inc")} className="h-full w-9" onClick={() => setQty(p.id, Math.min(99, cart[p.id] + 1))}>+</button>
                          </div>
                          <button onClick={() => setQty(p.id, 0)} className="text-xs text-cream/55 underline-offset-4 hover:text-cream hover:underline">
                            {t("remove")}
                          </button>
                        </div>
                      </div>
                      <p className="shrink-0 text-sm font-semibold text-brass-light">{formatPrice(p.price * cart[p.id], lang)}</p>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            )}
          </div>
          {lines.length > 0 && (
            <div className="border-t border-brass/15 bg-black/30 px-7 py-5">
              <div className="flex items-baseline justify-between text-sm text-cream/65">
                <span>{t("subtotal")}</span>
                <span className="tabular-nums">{formatPrice(subtotal, lang)}</span>
              </div>
              <div className="mb-4 mt-1 flex items-baseline justify-between">
                <span className="text-sm uppercase tracking-[.2em] text-cream/60">{t("total")}</span>
                <span className="font-serif text-4xl font-semibold text-brass-light">{formatPrice(subtotal, lang)}</span>
              </div>
              <button disabled aria-disabled="true" className="h-14 w-full cursor-not-allowed rounded-full border border-brass/30 bg-white/5 font-semibold text-cream/55">
                {t("checkoutSoon")}
              </button>
              <p className="mt-3 text-center text-xs leading-relaxed text-cream/45">{t("checkoutNote")}</p>
              <button onClick={onClose} className="mt-3 h-11 w-full rounded-full border border-brass/40 text-sm font-medium text-cream transition hover:border-brass-light">
                {t("continue")}
              </button>
            </div>
          )}
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
