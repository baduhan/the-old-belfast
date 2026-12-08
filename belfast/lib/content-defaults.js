/* Lokasyonlar ve franchise sayfası — varsayılanlar ve doğrulama.
   Veri site.json → locations / franchise alanlarında; admin panelinden yönetilir.
   Franchise metinleri bilerek ticari vaat içermez (bedel, getiri, şube sayısı, garanti YOK). */
const L = (tr, en, ru) => ({ tr, en, ru });
const ml = (o) => (o && typeof o === "object" && !Array.isArray(o) ? { tr: String(o.tr || ""), en: String(o.en || ""), ru: String(o.ru || "") } : { tr: typeof o === "string" ? o : "", en: "", ru: "" });
const str = (v, max = 500) => String(v ?? "").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").trim().slice(0, max);
/* Bağlantılar yalnızca http(s) olabilir — "javascript:" vb. ile XSS engellenir */
const url = (v) => { const s = str(v, 600); return /^https:\/\/[^\s"'<>]+$/i.test(s) ? s : ""; };
const photo = (p) => (p && typeof p === "object" && p.src && /^(img\/|shop\/|https:\/\/)/.test(String(p.src)) ? { src: str(p.src, 300), w: Math.max(1, +p.w || 1600), h: Math.max(1, +p.h || 900) } : null);
const imgPath = (s) => { const v = str(s, 300); return /^(img\/|shop\/|https:\/\/)/.test(v) ? v : ""; };
const num = (v, lo, hi) => (v === "" || v === null || v === undefined || !isFinite(+v) || +v < lo || +v > hi ? null : +v);
const slugify = (s) => String(s || "").toLocaleLowerCase("tr").replace(/ı/g, "i").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "sube";

function normalizeLocations(list) {
  if (!Array.isArray(list)) return [];
  const ids = new Set(), slugs = new Set();
  return list.filter((l) => l && l.id && !ids.has(String(l.id)) && ids.add(String(l.id))).map((l, i) => {
    let slug = slugify(l.slug || l.name?.tr || l.city);
    while (slugs.has(slug)) slug += "-2";
    slugs.add(slug);
    return {
      id: str(l.id, 40), slug, order: isFinite(l.order) ? +l.order : i + 1, hidden: !!l.hidden,
      name: ml(l.name), city: str(l.city, 80), country: str(l.country, 80), address: str(l.address, 300),
      phone: str(l.phone, 30), whatsapp: str(l.whatsapp, 20).replace(/[^\d]/g, ""),
      mapsUrl: url(l.mapsUrl), directionsUrl: url(l.directionsUrl), instagram: url(l.instagram),
      hours: ml(l.hours), description: ml(l.description),
      lat: num(l.lat, -90, 90), lng: num(l.lng, -180, 180),
      desktop: photo(l.desktop), mobile: photo(l.mobile),
      gallery: (Array.isArray(l.gallery) ? l.gallery : []).map(photo).filter(Boolean).slice(0, 24),
      sources: (Array.isArray(l.sources) ? l.sources : []).map(url).filter(Boolean).slice(0, 12),
      verifyNote: str(l.verifyNote, 600),
    };
  });
}

function defaultFranchise() {
  return {
    enabled: true,
    consentVersion: "2026-12",
    images: { home: "img/v2/bar-front-1536.webp", homeMobile: "img/v2/fr-hall-1536.webp", hero: "img/v2/venue-pano-1536.webp", heroMobile: "img/v2/reserve-bar-1536.webp", story: "img/v2/story-main-1536.webp", concept: "img/v2/gal-taps-1536.webp", vision: "img/v2/gal-booths-1536.webp" },
    heroEyebrow: L("İş ortaklığı", "Partnership", "Партнёрство"),
    heroTitle1: L("Pub kültürünü", "Let's grow", "Давайте вместе"),
    heroTitle2: L("birlikte büyütelim.", "pub culture together.", "растить культуру паба."),
    heroLead: L(
      "The Old Belfast'ı yeni şehirlere ve yeni masalara taşımak isteyen girişimcilerle tanışmak istiyoruz.",
      "We'd like to meet entrepreneurs who want to bring The Old Belfast to new cities and new tables.",
      "Мы хотим познакомиться с предпринимателями, которые хотят открыть The Old Belfast в новых городах."
    ),
    storyTitle: L("Bir pint, bir hikâye.", "A pint, a story.", "Пинта и история."),
    storyText: L(
      "The Old Belfast; ahşap, pirinç ve loş amber ışığın altında, iyi bir biranın ve iyi bir sohbetin etrafında toplanan insanlar için var. Bizim için pub bir mekândan fazlası: mahallenin oturma odası.",
      "The Old Belfast exists for people who gather around a good beer and a good conversation, under wood, brass and low amber light. To us a pub is more than a venue — it's the neighbourhood's living room.",
      "The Old Belfast — для тех, кто собирается за хорошим пивом и хорошей беседой среди дерева, латуни и тёплого янтарного света. Для нас паб — больше, чем заведение: это гостиная всего района."
    ),
    conceptTitle: L("Mekân ve deneyim", "The venue & the experience", "Атмосфера и впечатления"),
    concept: [
      { title: L("Fıçıdan bardağa", "From keg to glass", "Из бочки в бокал"), text: L("Özenle seçilmiş fıçı ve şişe biralar, doğru sıcaklıkta ve doğru bardakta.", "Carefully chosen draught and bottled beers, at the right temperature in the right glass.", "Тщательно подобранное разливное и бутылочное пиво — правильной температуры и в правильном бокале.") },
      { title: L("Barmen imzası", "The bartender's signature", "Почерк бармена"), text: L("Kendi tariflerimizle hazırlanan kokteyller ve viski seçkisi.", "Cocktails made to our own recipes and a considered whisky list.", "Коктейли по нашим собственным рецептам и продуманная винная карта виски.") },
      { title: L("Masadaki sıcaklık", "Warmth at the table", "Тепло за столом"), text: L("Canlı müzik, maç yayınları ve pub mutfağıyla uzun ve keyifli akşamlar.", "Live music, match screenings and pub food for long, easy evenings.", "Живая музыка, трансляции матчей и паб-кухня для долгих приятных вечеров.") },
    ],
    visionTitle: L("Büyüme vizyonu", "Our vision for growth", "Видение роста"),
    visionText: L(
      "Yeni lokasyonlarda aynı sıcaklığı ve aynı özeni korumak önceliğimiz. Her yeni şubeyi mekânın ruhu, ekibi ve bulunduğu şehirle birlikte değerlendiriyoruz.",
      "Keeping the same warmth and the same care in every new location is our priority. We assess each new branch together with its space, its team and its city.",
      "Наш приоритет — сохранить то же тепло и ту же заботу в каждом новом месте. Каждый новый филиал мы оцениваем вместе с его пространством, командой и городом."
    ),
    visionNote: L(
      "Franchise koşulları, yatırım bilgileri ve süreç ayrıntıları; başvurunuz değerlendirildikten sonra birebir görüşmede paylaşılır.",
      "Franchise terms, investment details and the process are shared in a one-to-one meeting after your application has been reviewed.",
      "Условия франшизы, инвестиционные детали и порядок работы обсуждаются на личной встрече после рассмотрения заявки."
    ),
    inviteTitle1: L("Masaya bir", "Pull up", "Ещё один стул"),
    inviteTitle2: L("sandalye daha.", "another chair.", "к нашему столу."),
    inviteText: L(
      "Kendi şehrinizde bir The Old Belfast açmayı, mekânınızı önermeyi ya da iş ortaklığı görüşmeyi düşünüyorsanız sizi dinlemek isteriz.",
      "If you're thinking of opening a The Old Belfast in your city, suggesting a venue or discussing a partnership, we'd love to hear from you.",
      "Если вы думаете открыть The Old Belfast в своём городе, предложить помещение или обсудить партнёрство — мы будем рады вас выслушать."
    ),
    formTitle: L("Başvuru formu", "Application form", "Форма заявки"),
    formIntro: L(
      "Formu doldurun; ekibimiz başvurunuzu inceleyip sizinle iletişime geçsin. Zorunlu alanlar * ile işaretlidir.",
      "Fill in the form and our team will review your application and get in touch. Required fields are marked *.",
      "Заполните форму — наша команда рассмотрит заявку и свяжется с вами. Обязательные поля отмечены *."
    ),
    successTitle: L("Teşekkür ederiz.", "Thank you.", "Спасибо."),
    successText: L(
      "Başvurunuz bize ulaştı. Ekibimiz bilgilerinizi inceleyecek ve uygun görülmesi hâlinde belirttiğiniz iletişim bilgileri üzerinden sizinle iletişime geçecek.",
      "Your application has reached us. Our team will review it and, where appropriate, contact you using the details you provided.",
      "Ваша заявка получена. Наша команда рассмотрит её и при необходимости свяжется с вами по указанным контактам."
    ),
    kvkkText: L(
      "Bu formda paylaştığınız ad soyad, iletişim bilgileri, şehir/ülke ve başvuru ayrıntıları; yalnızca franchise ve iş ortaklığı başvurunuzun değerlendirilmesi ve sizinle bu amaçla iletişime geçilmesi için işlenir. Verileriniz üçüncü kişilerle paylaşılmaz, yalnızca yetkili ekip tarafından görüntülenir ve başvurunun değerlendirilmesi için gerekli süre boyunca saklanır. 6698 sayılı KVKK'nın 11. maddesi kapsamındaki haklarınızı kullanmak (bilgi talebi, düzeltme, silme) için bizimle iletişime geçebilirsiniz.",
      "The name, contact details, city/country and application details you share in this form are processed only to review your franchise/partnership application and to contact you about it. Your data is not shared with third parties, is viewed only by the authorised team and is kept only as long as needed to review the application. You may contact us to exercise your rights under Turkish data protection law (KVKK, Article 11), including access, correction and deletion.",
      "Указанные в форме имя, контакты, город/страна и детали заявки обрабатываются только для рассмотрения заявки на франшизу/партнёрство и связи с вами по этому вопросу. Данные не передаются третьим лицам, доступны только уполномоченной команде и хранятся только в течение срока, необходимого для рассмотрения заявки. Вы можете связаться с нами, чтобы воспользоваться правами по закону Турции о защите персональных данных (KVKK, ст. 11): запросить сведения, исправить или удалить данные."
    ),
    budgets: [
      { id: "b1", label: L("2 milyon ₺'ye kadar", "Up to ₺2 million", "До 2 млн ₺") },
      { id: "b2", label: L("2 – 5 milyon ₺", "₺2 – 5 million", "2 – 5 млн ₺") },
      { id: "b3", label: L("5 – 10 milyon ₺", "₺5 – 10 million", "5 – 10 млн ₺") },
      { id: "b4", label: L("10 milyon ₺ ve üzeri", "₺10 million or more", "От 10 млн ₺") },
    ],
  };
}

function normalizeFranchise(f) {
  const d = defaultFranchise();
  if (!f || typeof f !== "object") return d;
  const out = { ...d, enabled: f.enabled !== false, consentVersion: str(f.consentVersion || d.consentVersion, 40) };
  for (const k of Object.keys(d)) if (d[k] && typeof d[k] === "object" && "tr" in d[k]) out[k] = f[k] ? ml(f[k]) : d[k];
  out.images = Object.fromEntries(Object.keys(d.images).map((k) => [k, f.images && k in f.images ? imgPath(f.images[k]) : d.images[k]]));
  out.concept = Array.isArray(f.concept) ? f.concept.slice(0, 6).map((c) => ({ title: ml(c.title), text: ml(c.text) })) : d.concept;
  const bIds = new Set();
  out.budgets = Array.isArray(f.budgets) ? f.budgets.filter((b) => b && b.id && !bIds.has(b.id) && bIds.add(b.id)).slice(0, 10).map((b) => ({ id: str(b.id, 20), label: ml(b.label) })) : d.budgets;
  return out;
}

/* Ana sayfa arka plan videosu (admin → Görseller & Galeri). Video yalnızca MP4/WebM; konumlar CSS object-position değeri. */
const vpath = (s) => { const v = str(s, 300); return /^(img\/)[\w./-]+\.(mp4|webm)$/i.test(v) ? v : ""; };
const pos = (s, d) => { const v = str(s, 30); return /^\d{1,3}% \d{1,3}%$/.test(v) ? v : d; };
function normalizeVideo(v) {
  const d = { enabled: true, desktop: "img/video/hero-1280.mp4", mobile: "img/video/hero-mobile-540.mp4", poster: "img/video/hero-poster.webp", posterMobile: "img/video/hero-poster-m.webp", posDesktop: "50% 50%", posMobile: "50% 50%" };
  if (!v || typeof v !== "object") return d;
  return {
    enabled: v.enabled !== false,
    desktop: "desktop" in v ? vpath(v.desktop) : d.desktop,
    mobile: "mobile" in v ? vpath(v.mobile) : d.mobile,
    poster: "poster" in v ? imgPath(v.poster) : d.poster,
    posterMobile: "posterMobile" in v ? imgPath(v.posterMobile) : d.posterMobile,
    posDesktop: pos(v.posDesktop, d.posDesktop),
    posMobile: pos(v.posMobile, d.posMobile),
  };
}

module.exports = { normalizeLocations, normalizeFranchise, defaultFranchise, normalizeVideo, slugify };
