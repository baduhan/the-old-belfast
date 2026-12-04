"use client";

import { AnimatePresence, motion } from "framer-motion";
import { formatTRY, PRODUCTS } from "@/lib/catalog";
import ProductArt from "./ProductArt";

const ease = [0.22, 1, 0.36, 1] as const;

export default function CartDrawer({
  open,
  cart,
  onClose,
  setQty,
}: {
  open: boolean;
  cart: Record<string, number>;
  onClose: () => void;
  setQty: (id: string, q: number) => void;
}) {
  const lines = PRODUCTS.filter((p) => cart[p.id]);
  const total = lines.reduce((s, p) => s + p.price * cart[p.id], 0);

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
            aria-label="Sepet"
            className="fixed inset-y-0 right-0 z-40 flex w-full max-w-[420px] flex-col border-l border-brass/25 bg-[#120c08] pb-[env(safe-area-inset-bottom)] md:bg-[#120c08]/90 md:backdrop-blur-2xl"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ duration: 0.55, ease }}
          >
            <div className="flex items-center justify-between border-b border-brass/15 px-7 py-6">
              <h2 className="font-serif text-3xl font-semibold">Sepetiniz</h2>
              <button onClick={onClose} aria-label="Sepeti kapat" className="grid h-10 w-10 place-items-center rounded-full border border-brass/25 hover:border-brass">✕</button>
            </div>
            <div className="flex-1 overflow-y-auto px-7">
              {lines.length === 0 ? (
                <div className="py-24 text-center text-cream/60">
                  <p className="font-serif text-2xl text-cream">Sepetiniz boş</p>
                  <p className="mt-2 text-sm">Mekânı gezin, parlayan noktalara dokunun.</p>
                </div>
              ) : (
                <AnimatePresence initial={false}>
                  {lines.map((p) => (
                    <motion.div
                      key={p.id}
                      layout
                      initial={{ opacity: 0, x: 30 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 30, height: 0 }}
                      className="flex items-center gap-4 border-b border-brass/10 py-4"
                    >
                      <div className="h-16 w-16 shrink-0 rounded-xl bg-[#24160c]">
                        <ProductArt art={p.art} className="h-full w-full p-1.5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-serif text-lg font-semibold">{p.name}</p>
                        <p className="text-sm text-brass-light">{formatTRY(p.price * cart[p.id])}</p>
                      </div>
                      <div className="flex h-9 items-center rounded-full border border-brass/30 text-brass-light">
                        <button aria-label="Azalt" className="w-8" onClick={() => setQty(p.id, cart[p.id] - 1)}>−</button>
                        <span className="w-5 text-center text-sm tabular-nums text-cream">{cart[p.id]}</span>
                        <button aria-label="Arttır" className="w-8" onClick={() => setQty(p.id, cart[p.id] + 1)}>+</button>
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>
              )}
            </div>
            {lines.length > 0 && (
              <div className="border-t border-brass/15 bg-black/30 px-7 py-6">
                <div className="mb-4 flex items-baseline justify-between">
                  <span className="text-sm uppercase tracking-[.2em] text-cream/60">Toplam</span>
                  <span className="font-serif text-4xl font-semibold text-brass-light">{formatTRY(total)}</span>
                </div>
                <button className="h-14 w-full rounded-full bg-gradient-to-br from-brass-light to-brass font-semibold text-ink">Ödemeye Geç</button>
                <p className="mt-3 text-center text-xs text-cream/40">Prototip — ödeme adımı henüz bağlı değil.</p>
              </div>
            )}
          </motion.aside>
      )}
    </AnimatePresence>
  );
}
