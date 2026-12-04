"use client";

import { motion } from "framer-motion";
import { formatTRY, type Product, type Shot } from "@/lib/catalog";
import ProductArt from "./ProductArt";

export default function Hotspot({
  product,
  shot,
  at,
  index,
  active,
  onSelect,
}: {
  product: Product;
  shot: Shot;
  /** Konum (çekimin pikselinde); masaüstü ve telefon için farklı */
  at: { x: number; y: number };
  index: number;
  active: boolean;
  onSelect: (p: Product) => void;
}) {
  return (
    <motion.div
      className="absolute z-10"
      style={{ left: `${(at.x / shot.w) * 100}%`, top: `${(at.y / shot.h) * 100}%` }}
      initial={{ opacity: 0, scale: 0 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0, transition: { duration: 0.2 } }}
      transition={{ delay: 1.6 + index * 0.14, type: "spring", stiffness: 260, damping: 18 }}
    >
      <button
        onClick={() => onSelect(product)}
        onPointerDownCapture={(e) => e.stopPropagation()}
        aria-label={`${product.name} — ${formatTRY(product.price)}`}
        className="group relative block -translate-x-1/2 -translate-y-1/2 outline-none"
      >
        <span className="absolute -inset-6 rounded-full bg-[radial-gradient(circle,rgba(255,214,140,.6)_0%,rgba(255,180,90,.18)_45%,transparent_70%)]" />
        <span className="ring absolute inset-0 rounded-full border-2 border-brass-light/90" />
        <span className="ring ring-delay absolute inset-0 rounded-full border border-brass-light/70" />
        <span
          className={`relative grid h-11 w-11 place-items-center rounded-full md:h-9 md:w-9 border border-white/70 bg-brass-light/95 shadow-glow transition-transform duration-300 group-hover:scale-125 group-focus-visible:scale-125 ${
            active ? "scale-125 bg-white" : ""
          }`}
        >
          <span className="text-lg font-semibold leading-none text-ink">+</span>
        </span>
        <span className="pointer-events-none absolute left-1/2 top-full mt-4 flex -translate-x-1/2 translate-y-1 items-center gap-3 whitespace-nowrap rounded-2xl border border-brass/30 bg-black/80 py-2 pl-2 pr-4 text-left opacity-0 backdrop-blur-md transition duration-300 group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100">
          <span className="h-11 w-11 shrink-0 rounded-xl bg-[#24160c]">
            <ProductArt art={product.art} className="h-full w-full p-1" />
          </span>
          <span>
            <span className="block font-serif text-lg font-semibold leading-tight text-cream">{product.name}</span>
            <span className="text-xs text-brass-light">{formatTRY(product.price)}</span>
          </span>
        </span>
      </button>
    </motion.div>
  );
}
