"use client";

import { asset, type Product } from "@/lib/shop";
import type { TFn } from "@/lib/i18n";
import ProductArt, { hasArt } from "./ProductArt";

/** Ürün görseli: gerçek fotoğraf (oran bozulmadan) → temsili çizim (etiketli) → "fotoğraf yakında" */
export default function ProductImage({ product, t, size = "lg", alt }: { product: Product; t: TFn; size?: "lg" | "sm"; alt: string }) {
  if (product.image) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={asset(product.image)} alt={alt} loading="lazy" draggable={false} className="h-full w-full select-none object-contain" />;
  }
  if (hasArt(product.art)) {
    return (
      <>
        <ProductArt art={product.art} className={size === "lg" ? "relative h-full w-full p-8" : "h-full w-full p-1.5"} />
        {size === "lg" && (
          <span className="absolute bottom-3 left-3 border border-brass/30 bg-black/60 px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-[.18em] text-cream/70">
            {t("illustration")}
          </span>
        )}
      </>
    );
  }
  return (
    <div className="grid h-full w-full place-items-center text-center">
      <div>
        <svg viewBox="0 0 24 24" className={`mx-auto fill-none stroke-brass/60 ${size === "lg" ? "h-10 w-10" : "h-6 w-6"}`} strokeWidth={1.4} aria-hidden="true">
          <path d="M4 8h3l2-3h6l2 3h3v11H4z" />
          <circle cx="12" cy="13" r="3.5" />
        </svg>
        {size === "lg" && <p className="mt-3 text-[11px] font-semibold uppercase tracking-[.2em] text-cream/50">{t("photoSoon")}</p>}
      </div>
    </div>
  );
}
