/* Shop başlangıç verisi — site.json'da "shop" alanı yoksa sunucu bunu kullanır (geriye uyumluluk).
   Asıl veri kaynağı data/site.json → shop. İçerik admin panelinden (🛍️ Shop Yönetimi) düzenlenir.

   Koordinatlar fotoğraftan bağımsızdır: 0–1 arası oran (x: soldan, y: üstten).
   Her nokta ait olduğu fotoğrafın yolunu (src) taşır; alan fotoğrafı değişirse nokta
   "yeniden yerleştirilmeli" sayılır ve Shop'ta gösterilmez. */
const L = (tr, en, ru) => ({ tr, en, ru });
const D = (tr, en, ru) => ({ tr, en, ru }); // detay maddeleri: her dil için dizi

const PH = {
  overview: { src: "shop/photos/v2/ov-hall.webp", w: 2048, h: 1153 },
  overviewM: { src: "shop/photos/v2/m-ov-bar.webp", w: 1130, h: 1412 },
  vip: { src: "shop/photos/v2/vip.webp", w: 1882, h: 1108 },
  vipM: { src: "shop/photos/v2/m-vip.webp", w: 1152, h: 2048 },
  bar: { src: "shop/photos/v2/bar-front.webp", w: 2048, h: 966 },
  barM: { src: "shop/photos/v2/m-bar-front.webp", w: 1005, h: 1256 },
  apparel: { src: "shop/photos/v2/jersey-wide.webp", w: 1536, h: 1025 },
  apparelM: { src: "shop/photos/v2/m-jersey.webp", w: 1152, h: 1728 },
  gifts: { src: "shop/photos/v2/mugs-wide.webp", w: 1536, h: 1025 },
  giftsM: { src: "shop/photos/v2/m-mugs.webp", w: 1152, h: 1728 },
};
const at = (photo, x, y) => ({ x, y, src: photo.src });

function defaultShop() {
  return {
    version: 1,
    overview: { desktop: PH.overview, mobile: PH.overviewM },
    zones: [
      {
        id: "vip", order: 1, hidden: false,
        title: L("VIP Masa", "VIP Table", "VIP-стол"),
        subtitle: L("Chesterfield localar", "Chesterfield booths", "Диваны честерфилд"),
        desktop: PH.vip, mobile: PH.vipM,
        // ana sahnede bölgenin işareti (yakınlaşma noktası)
        spot: at(PH.overview, 0.14, 0.5), spotM: at(PH.overviewM, 0.438, 0.44),
      },
      {
        id: "bar", order: 2, hidden: false,
        title: L("Bar Tezgâhı", "The Bar", "Барная стойка"),
        subtitle: L("Barmenin aletleri", "Bartender's tools", "Инструменты бармена"),
        desktop: PH.bar, mobile: PH.barM,
        spot: at(PH.overview, 0.78, 0.55), spotM: at(PH.overviewM, 0.644, 0.62),
      },
      {
        id: "apparel", order: 3, hidden: false,
        title: L("Giyim", "Apparel", "Одежда"),
        subtitle: L("Pub'ın imzası, üzerinizde", "Wear the pub", "Паб, который можно надеть"),
        desktop: PH.apparel, mobile: PH.apparelM,
        spot: at(PH.overview, 0.725, 0.27), spotM: at(PH.overviewM, 0.594, 0.27),
      },
      {
        id: "gifts", order: 4, hidden: false,
        title: L("Aksesuar & Hediyelik", "Accessories & Gifts", "Аксессуары и подарки"),
        subtitle: L("Eve götürülecek küçük hatıralar", "Small keepsakes to take home", "Небольшие сувениры на память"),
        desktop: PH.gifts, mobile: PH.giftsM,
        spot: at(PH.overview, 0.8, 0.13), spotM: at(PH.overviewM, 0.583, 0.16),
      },
    ],
    products: [
      /* ---------- VIP Masa ---------- */
      {
        id: "pint", zone: "vip", order: 1, hidden: false, price: 450, image: "", art: "pint",
        name: L("Özel Pub Bardağı", "Signature Pub Glass", "Фирменный пивной бокал"),
        subtitle: L("Kabartma logolu 56 cl nonik pint", "56 cl embossed nonic pint", "Пинта нонік 56 cl с рельефным логотипом"),
        description: L(
          "Belfast Stout'un köpüğünü en iyi taşıyan klasik nonik form. Kalın tabanı ve kabartma logosuyla, pub'ın ruhunu evinizin rafına taşır.",
          "The classic nonic shape that holds a Belfast Stout head best. A heavy base and embossed logo bring the pub to your shelf at home.",
          "Классическая форма нонік, которая лучше всего держит пену Belfast Stout. Тяжёлое дно и рельефный логотип перенесут дух паба к вам домой."
        ),
        details: D(
          ["56 cl · kurşunsuz cam", "Kabartma The Old Belfast logosu", "Bulaşık makinesinde yıkanabilir"],
          ["56 cl · lead-free glass", "Embossed The Old Belfast logo", "Dishwasher safe"],
          ["56 cl · бессвинцовое стекло", "Рельефный логотип The Old Belfast", "Можно мыть в посудомоечной машине"]
        ),
        pos: at(PH.vip, 0.12, 0.45), posM: at(PH.vipM, 0.1649, 0.603),
      },
      {
        id: "kit", zone: "vip", order: 2, hidden: false, price: 1850, image: "", art: "kit",
        name: L("İmza Kokteyl Kiti", "Signature Cocktail Kit", "Набор для фирменного коктейля"),
        subtitle: L("Dark & Skye'ı evde hazırlayın", "Make a Dark & Skye at home", "Приготовьте Dark & Skye дома"),
        description: L(
          "Barmenlerimizin imza kokteyli Dark & Skye için gereken her şey: Belfast Stout şurubu, kurutulmuş limon, jigger, bar kaşığı ve tarif kartı — meşe kutuda.",
          "Everything for our bartenders' signature Dark & Skye: Belfast Stout syrup, dried lemon, jigger, bar spoon and a recipe card — in an oak box.",
          "Всё для фирменного коктейля наших барменов Dark & Skye: сироп Belfast Stout, сушёный лимон, джиггер, барная ложка и карточка с рецептом — в дубовой коробке."
        ),
        details: D(
          ["Belfast Stout şurubu (200 ml)", "Bakır jigger + bar kaşığı", "Tarif kartı · meşe hediye kutusu", "Alkol içermez"],
          ["Belfast Stout syrup (200 ml)", "Copper jigger + bar spoon", "Recipe card · oak gift box", "Contains no alcohol"],
          ["Сироп Belfast Stout (200 мл)", "Медный джиггер + барная ложка", "Карточка с рецептом · дубовая подарочная коробка", "Не содержит алкоголя"]
        ),
        pos: at(PH.vip, 0.6908, 0.5776), posM: at(PH.vipM, 0.6076, 0.5933),
      },
      {
        id: "straws", zone: "vip", order: 3, hidden: false, price: 290, image: "", art: "straws",
        name: L("Metal Pipet Seti", "Metal Straw Set", "Набор металлических трубочек"),
        subtitle: L("4 pipet · fırça · bez kese", "4 straws · brush · cloth pouch", "4 трубочки · ёршик · тканевый мешочек"),
        description: L(
          "Kokteyllerimizde kullandığımız paslanmaz çelik pipetler. İkisi düz, ikisi kıvrık; temizleme fırçası ve logolu keten kesesiyle birlikte.",
          "The stainless steel straws we use in our cocktails. Two straight, two bent — with a cleaning brush and a logo linen pouch.",
          "Трубочки из нержавеющей стали, которые мы используем в коктейлях. Две прямые и две изогнутые — с ёршиком и льняным мешочком с логотипом."
        ),
        details: D(
          ["304 paslanmaz çelik", "2 düz + 2 kıvrık, 21,5 cm", "Temizleme fırçası + keten kese"],
          ["304 stainless steel", "2 straight + 2 bent, 21.5 cm", "Cleaning brush + linen pouch"],
          ["Нержавеющая сталь 304", "2 прямые + 2 изогнутые, 21,5 см", "Ёршик + льняной мешочек"]
        ),
        pos: at(PH.vip, 0.8502, 0.6318), posM: at(PH.vipM, 0.3906, 0.6445),
      },
      /* ---------- Bar Tezgâhı ---------- */
      {
        id: "glass", zone: "bar", order: 1, hidden: false, price: 680, image: "", art: "glass",
        name: L("Kristal Kokteyl Bardağı", "Crystal Cocktail Glass", "Хрустальный бокал для коктейлей"),
        subtitle: L("2'li set · tezgâhtaki bardağın aynısı", "Set of 2 · the same glass as on our bar", "Набор из 2 · такой же, как на нашей стойке"),
        description: L(
          "Negroni ve viski bazlı kokteyllerimizin servis edildiği kesme desenli kristal bardaklar. Ağır tabanı elde güzel bir ağırlık bırakır.",
          "The cut-crystal glasses we serve our Negroni and whisky cocktails in. A heavy base that sits nicely in the hand.",
          "Гранёные хрустальные бокалы, в которых мы подаём негрони и коктейли на виски. Тяжёлое дно приятно лежит в руке."
        ),
        details: D(
          ["2 adet · 330 ml", "Kesme desenli kristal cam", "Elde yıkama önerilir"],
          ["2 pieces · 330 ml", "Cut-pattern crystal glass", "Hand wash recommended"],
          ["2 шт. · 330 мл", "Гранёное хрустальное стекло", "Рекомендуется ручная мойка"]
        ),
        pos: at(PH.bar, 0.395, 0.436), posM: at(PH.barM, 0.134, 0.436),
      },
      {
        id: "jigger", zone: "bar", order: 2, hidden: false, price: 540, image: "", art: "jigger",
        name: L("Japon Jigger Seti", "Japanese Jigger Set", "Набор японских джиггеров"),
        subtitle: L("3'lü · çelik ve bakır", "Set of 3 · steel and copper", "Набор из 3 · сталь и медь"),
        description: L(
          "Barmenlerimizin her gün kullandığı Japon tipi ölçü kapları. 25/50, 30/60 ve 15/30 ml çift taraflı; iç çizgilerle hassas ölçüm.",
          "The Japanese-style jiggers our bartenders use every day. Double-sided 25/50, 30/60 and 15/30 ml, with inner lines for precise pours.",
          "Японские мерные стаканы, которыми наши бармены пользуются каждый день. Двусторонние 25/50, 30/60 и 15/30 мл, с внутренними рисками для точности."
        ),
        details: D(
          ["3 farklı ölçü", "Paslanmaz çelik + bakır kaplama", "İç ölçü çizgileri"],
          ["3 sizes", "Stainless steel + copper plating", "Inner measuring lines"],
          ["3 размера", "Нержавеющая сталь + медное покрытие", "Внутренние мерные риски"]
        ),
        pos: at(PH.bar, 0.614, 0.448), posM: at(PH.barM, 0.716, 0.448),
      },
      {
        id: "shaker", zone: "bar", order: 3, hidden: false, price: 890, image: "", art: "shaker",
        name: L("Boston Shaker", "Boston Shaker", "Бостонский шейкер"),
        subtitle: L("Tezgâhtaki ağırlıklı çelik tin seti", "The weighted steel tins from our bar", "Утяжелённые стальные тины с нашей стойки"),
        description: L(
          "Profesyonel barların tercihi iki parçalı ağırlıklı Boston shaker. Sıkı kapanır, hızlı soğutur, kolay açılır.",
          "The two-piece weighted Boston shaker professional bars choose. Seals tight, chills fast, opens easily.",
          "Двухсоставной утяжелённый бостонский шейкер — выбор профессиональных баров. Плотно закрывается, быстро охлаждает, легко открывается."
        ),
        details: D(
          ["28 oz + 18 oz tin", "Ağırlıklı paslanmaz çelik", "Hawthorne süzgeçle uyumlu"],
          ["28 oz + 18 oz tins", "Weighted stainless steel", "Fits a Hawthorne strainer"],
          ["Тины 28 oz + 18 oz", "Утяжелённая нержавеющая сталь", "Подходит к стрейнеру Хоторн"]
        ),
        pos: at(PH.bar, 0.668, 0.436), posM: at(PH.barM, 0.858, 0.436),
      },
      /* ---------- Giyim (fotoğraflar sonradan eklenecek) ---------- */
      {
        id: "sweatshirt", zone: "apparel", order: 1, hidden: false, price: 1450, image: "", art: "",
        name: L("The Old Belfast Sweatshirt", "The Old Belfast Sweatshirt", "Свитшот The Old Belfast"),
        subtitle: L("Koyu şişe yeşili · nakış logo", "Bottle green · embroidered logo", "Бутылочно-зелёный · вышитый логотип"),
        description: L(
          "Kalın pamuklu, rahat kesim sweatshirt. Göğüste nakış The Old Belfast logosu; serin Antalya akşamları için.",
          "A heavyweight cotton sweatshirt with a relaxed fit and an embroidered The Old Belfast logo on the chest — for cool Antalya evenings.",
          "Плотный хлопковый свитшот свободного кроя с вышитым логотипом The Old Belfast на груди — для прохладных вечеров в Анталье."
        ),
        details: D(
          ["%80 pamuk · %20 polyester", "Nakış logo", "S · M · L · XL"],
          ["80% cotton · 20% polyester", "Embroidered logo", "S · M · L · XL"],
          ["80% хлопок · 20% полиэстер", "Вышитый логотип", "S · M · L · XL"]
        ),
        pos: at(PH.apparel, 0.51, 0.62), posM: at(PH.apparelM, 0.48, 0.4),
      },
      {
        id: "tshirt", zone: "apparel", order: 2, hidden: false, price: 750, image: "", art: "",
        name: L("The Old Belfast Tişört", "The Old Belfast T-Shirt", "Футболка The Old Belfast"),
        subtitle: L("Antrasit · ön baskı", "Charcoal · front print", "Антрацит · принт спереди"),
        description: L(
          "Yumuşak dokulu pamuklu tişört; önde vintage pub tabelası baskısı.",
          "A soft cotton tee with a vintage pub-sign print on the front.",
          "Мягкая хлопковая футболка с винтажным принтом пабной вывески спереди."
        ),
        details: D(
          ["%100 pamuk", "Ön baskı", "S · M · L · XL"],
          ["100% cotton", "Front print", "S · M · L · XL"],
          ["100% хлопок", "Принт спереди", "S · M · L · XL"]
        ),
        pos: at(PH.apparel, 0.3, 0.52), posM: at(PH.apparelM, 0.7, 0.31),
      },
      {
        id: "cap", zone: "apparel", order: 3, hidden: false, price: 650, image: "", art: "",
        name: L("The Old Belfast Şapka", "The Old Belfast Cap", "Кепка The Old Belfast"),
        subtitle: L("Ayarlanabilir · pirinç toka", "Adjustable · brass buckle", "Регулируемая · латунная пряжка"),
        description: L(
          "Ön panelde nakış logo, arkada pirinç tokalı ayarlanabilir kayış.",
          "Embroidered logo on the front panel and an adjustable strap with a brass buckle at the back.",
          "Вышитый логотип спереди и регулируемый ремешок с латунной пряжкой сзади."
        ),
        details: D(
          ["Tek beden · ayarlanabilir", "Nakış logo", "Pirinç toka"],
          ["One size · adjustable", "Embroidered logo", "Brass buckle"],
          ["Один размер · регулируется", "Вышитый логотип", "Латунная пряжка"]
        ),
        pos: at(PH.apparel, 0.7, 0.47), posM: at(PH.apparelM, 0.55, 0.66),
      },
      /* ---------- Aksesuar & Hediyelik ---------- */
      {
        id: "keychain", zone: "gifts", order: 1, hidden: false, price: 220, image: "", art: "",
        name: L("The Old Belfast Anahtarlık", "The Old Belfast Keyring", "Брелок The Old Belfast"),
        subtitle: L("Pirinç · kazıma logo", "Brass · engraved logo", "Латунь · гравированный логотип"),
        description: L(
          "Zamanla patine kazanan masif pirinç anahtarlık; kazıma The Old Belfast logosu.",
          "A solid brass keyring that develops a patina over time, with an engraved The Old Belfast logo.",
          "Брелок из цельной латуни, со временем покрывающийся патиной, с гравированным логотипом The Old Belfast."
        ),
        details: D(
          ["Masif pirinç", "Lazer kazıma", "Hediye kesesiyle"],
          ["Solid brass", "Laser engraved", "Comes with a gift pouch"],
          ["Цельная латунь", "Лазерная гравировка", "В подарочном мешочке"]
        ),
        pos: at(PH.gifts, 0.56, 0.56), posM: at(PH.giftsM, 0.52, 0.34),
      },
      {
        id: "tote", zone: "gifts", order: 2, hidden: false, price: 390, image: "", art: "",
        name: L("The Old Belfast Bez Çanta", "The Old Belfast Tote Bag", "Сумка-шопер The Old Belfast"),
        subtitle: L("Doğal kanvas · uzun sap", "Natural canvas · long handles", "Натуральный канвас · длинные ручки"),
        description: L(
          "Sağlam kanvas çanta; pazar alışverişinden plaja, her yere.",
          "A sturdy canvas tote — from the market to the beach.",
          "Прочная сумка из канваса — и на рынок, и на пляж."
        ),
        details: D(
          ["%100 pamuk kanvas", "38 × 42 cm", "Tek renk baskı"],
          ["100% cotton canvas", "38 × 42 cm", "Single-colour print"],
          ["100% хлопковый канвас", "38 × 42 см", "Одноцветная печать"]
        ),
        pos: at(PH.gifts, 0.2, 0.36), posM: at(PH.giftsM, 0.28, 0.27),
      },
      {
        id: "coasters", zone: "gifts", order: 3, hidden: false, price: 240, image: "", art: "",
        name: L("The Old Belfast Bardak Altlığı Seti", "The Old Belfast Coaster Set", "Набор подставок The Old Belfast"),
        subtitle: L("6'lı · meşe", "Set of 6 · oak", "Набор из 6 · дуб"),
        description: L(
          "Masif meşeden kesilip lazerle kazınmış altılı bardak altlığı seti. Pint'inizin altına küçük bir Belfast hatırası.",
          "Six coasters cut from solid oak and laser engraved — a little piece of Belfast under your pint.",
          "Шесть подставок из массива дуба с лазерной гравировкой — частичка Белфаста под вашей пинтой."
        ),
        details: D(
          ["6 adet · Ø 10 cm", "Masif meşe, doğal yağ cilası", "Kaymaz mantar taban"],
          ["6 pieces · Ø 10 cm", "Solid oak, natural oil finish", "Non-slip cork base"],
          ["6 шт. · Ø 10 см", "Массив дуба, натуральное масло", "Нескользящая пробковая основа"]
        ),
        pos: at(PH.gifts, 0.8, 0.68), posM: at(PH.giftsM, 0.76, 0.4),
      },
    ],
  };
}

/* Eksik/bozuk shop verisini güvenli hâle getirir (eski JSON'lar için) */
function normalizeShop(shop) {
  if (!shop || typeof shop !== "object" || !Array.isArray(shop.zones) || !Array.isArray(shop.products)) return defaultShop();
  const ml = (o) => (o && typeof o === "object" && !Array.isArray(o) ? { tr: o.tr || "", en: o.en || "", ru: o.ru || "" } : { tr: typeof o === "string" ? o : "", en: "", ru: "" });
  const mlList = (o) => ({ tr: Array.isArray(o?.tr) ? o.tr : [], en: Array.isArray(o?.en) ? o.en : [], ru: Array.isArray(o?.ru) ? o.ru : [] });
  const photo = (p) => (p && p.src ? { src: String(p.src), w: +p.w || 1600, h: +p.h || 900 } : null);
  const pt = (p) => (p && isFinite(p.x) && isFinite(p.y) ? { x: Math.min(1, Math.max(0, +p.x)), y: Math.min(1, Math.max(0, +p.y)), src: String(p.src || "") } : null);
  const zones = shop.zones.map((z, i) => ({
    id: String(z.id), order: isFinite(z.order) ? +z.order : i + 1, hidden: !!z.hidden,
    title: ml(z.title), subtitle: ml(z.subtitle), desktop: photo(z.desktop), mobile: photo(z.mobile), spot: pt(z.spot), spotM: pt(z.spotM),
  }));
  const zoneIds = new Set(zones.map((z) => z.id));
  const seen = new Set();
  const products = shop.products
    .filter((p) => p && p.id && !seen.has(String(p.id)) && seen.add(String(p.id)))
    .map((p, i) => ({
      id: String(p.id), zone: zoneIds.has(String(p.zone)) ? String(p.zone) : zones[0]?.id, order: isFinite(p.order) ? +p.order : i + 1,
      hidden: !!p.hidden, price: Math.max(0, +p.price || 0), image: String(p.image || ""), art: String(p.art || ""),
      name: ml(p.name), subtitle: ml(p.subtitle), description: ml(p.description), details: mlList(p.details), pos: pt(p.pos), posM: pt(p.posM),
    }));
  return { version: 1, overview: { desktop: photo(shop.overview?.desktop), mobile: photo(shop.overview?.mobile) }, zones, products };
}

module.exports = { defaultShop, normalizeShop };
