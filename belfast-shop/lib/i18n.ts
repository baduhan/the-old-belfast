"use client";

import { useCallback, useEffect, useState } from "react";
import { LANGS, type Lang } from "./shop";

/* Shop arayüz metinleri. İçerik (alan/ürün) çevirileri veride tutulur. */
const T = {
  tr: {
    siteBack: "← Ana site",
    shopTag: "Irish Pub · Shop",
    back: "Mekâna geri dön",
    eyebrow: "Mekânı keşfedin",
    title1: "Bir masaya",
    title2: "yaklaşın.",
    lead: "Işıklı noktalara ya da alttaki bölümlere dokunun, pub'ın ürünlerini keşfedin.",
    zones: "Bölümler",
    zoneAria: "{z} bölümüne git",
    tapDots: "{n} ürün · parlayan noktalara dokunun",
    count: "{n} ürün",
    others: "Diğer ürünler",
    swipe: "Diğer ürünler için yana kaydırın",
    emptyZone: "Bu bölümde şu an ürün yok.",
    loading: "Mağaza yükleniyor…",
    error: "Mağaza şu an yüklenemedi. Bağlantınızı kontrol edip tekrar deneyin.",
    retry: "Tekrar dene",
    price: "Fiyat",
    qty: "Adet",
    dec: "Azalt",
    inc: "Arttır",
    add: "Sepete ekle",
    added: "✓ Sepete eklendi",
    illustration: "Temsili çizim",
    photoSoon: "Fotoğraf yakında",
    close: "Kapat",
    cart: "Sepetiniz",
    cartAria: "Sepet, {n} ürün",
    cartEmpty: "Sepetiniz boş",
    cartEmptyHint: "Mekânı gezin, parlayan noktalara dokunun.",
    remove: "Kaldır",
    unit: "Birim",
    subtotal: "Ara toplam",
    total: "Toplam",
    continue: "Alışverişe devam et",
    checkoutSoon: "Online ödeme yakında",
    checkoutNote: "Şu an online ödeme alınmıyor ve sipariş oluşturulmuyor. Sepetiniz yalnızca bu cihazda saklanır; ürünler için mekândan bilgi alabilirsiniz.",
    removed: "Sepetinizdeki {n} ürün artık satışta olmadığı için çıkarıldı.",
    language: "Dil",
  },
  en: {
    siteBack: "← Main site",
    shopTag: "Irish Pub · Shop",
    back: "Back to the pub",
    eyebrow: "Explore the pub",
    title1: "Step up to",
    title2: "a table.",
    lead: "Tap the glowing spots or the sections below to discover the pub's goods.",
    zones: "Sections",
    zoneAria: "Go to {z}",
    tapDots: "{n} items · tap the glowing spots",
    count: "{n} items",
    others: "More items",
    swipe: "Swipe sideways for more items",
    emptyZone: "There are no items in this section right now.",
    loading: "Loading the shop…",
    error: "The shop couldn't be loaded. Please check your connection and try again.",
    retry: "Try again",
    price: "Price",
    qty: "Quantity",
    dec: "Decrease",
    inc: "Increase",
    add: "Add to basket",
    added: "✓ Added to basket",
    illustration: "Illustration",
    photoSoon: "Photo coming soon",
    close: "Close",
    cart: "Your basket",
    cartAria: "Basket, {n} items",
    cartEmpty: "Your basket is empty",
    cartEmptyHint: "Explore the pub and tap the glowing spots.",
    remove: "Remove",
    unit: "Each",
    subtotal: "Subtotal",
    total: "Total",
    continue: "Continue shopping",
    checkoutSoon: "Online payment coming soon",
    checkoutNote: "We don't take online payments or orders yet. Your basket is only kept on this device — ask our staff about any item.",
    removed: "{n} item(s) in your basket are no longer available and were removed.",
    language: "Language",
  },
  ru: {
    siteBack: "← Главный сайт",
    shopTag: "Irish Pub · Магазин",
    back: "Назад в паб",
    eyebrow: "Исследуйте паб",
    title1: "Подойдите",
    title2: "к столику.",
    lead: "Нажимайте на светящиеся точки или разделы внизу, чтобы увидеть товары паба.",
    zones: "Разделы",
    zoneAria: "Перейти: {z}",
    tapDots: "Товаров: {n} · нажмите на светящиеся точки",
    count: "Товаров: {n}",
    others: "Другие товары",
    swipe: "Листайте в сторону — там ещё товары",
    emptyZone: "В этом разделе пока нет товаров.",
    loading: "Загружаем магазин…",
    error: "Не удалось загрузить магазин. Проверьте подключение и попробуйте снова.",
    retry: "Повторить",
    price: "Цена",
    qty: "Количество",
    dec: "Меньше",
    inc: "Больше",
    add: "В корзину",
    added: "✓ Добавлено в корзину",
    illustration: "Иллюстрация",
    photoSoon: "Фото скоро появится",
    close: "Закрыть",
    cart: "Ваша корзина",
    cartAria: "Корзина, товаров: {n}",
    cartEmpty: "Корзина пуста",
    cartEmptyHint: "Осмотрите паб и нажмите на светящиеся точки.",
    remove: "Удалить",
    unit: "За шт.",
    subtotal: "Промежуточный итог",
    total: "Итого",
    continue: "Продолжить покупки",
    checkoutSoon: "Онлайн-оплата скоро",
    checkoutNote: "Сейчас мы не принимаем онлайн-оплату и заказы. Корзина хранится только на этом устройстве — о товарах можно узнать у персонала.",
    removed: "Товаров удалено из корзины: {n} — они больше не продаются.",
    language: "Язык",
  },
} as const;

export type Key = keyof (typeof T)["tr"];
export type TFn = (k: Key, vars?: Record<string, string | number>) => string;

const KEY = "belfast_lang"; // ana siteyle ortak

export function useLang() {
  const [lang, setLangState] = useState<Lang>("tr");
  useEffect(() => {
    let l: string | null = null;
    try { l = new URLSearchParams(location.search).get("lang") || localStorage.getItem(KEY); } catch {}
    if (l && (LANGS as string[]).includes(l)) setLangState(l as Lang);
  }, []);
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    try { localStorage.setItem(KEY, l); } catch {}
  }, []);
  const t: TFn = useCallback(
    (k, vars) => {
      let s: string = T[lang][k] || T.tr[k];
      if (vars) for (const [a, b] of Object.entries(vars)) s = s.replace(`{${a}}`, String(b));
      return s;
    },
    [lang]
  );
  return { lang, setLang, t };
}
