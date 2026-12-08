/* Alt sayfalar (Lokasyonlar, Franchise) için ortak katman: başlık, dil, alt bilgi, görseller.
   Ana sayfadaki dil seçimiyle aynı depolama anahtarını (belfast_lang) kullanır. */
window.Page = (() => {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
  };
  const LANGS = ["tr", "en", "ru"];
  const star = (cx, cy, R, r, rot) => Array.from({ length: 10 }, (_, i) => {
    const a = ((rot + i * 36) * Math.PI) / 180, rr = i % 2 ? r : R;
    return `${(cx + rr * Math.cos(a)).toFixed(2)},${(cy + rr * Math.sin(a)).toFixed(2)}`;
  }).join(" ");
  const FLAGS = {
    tr: `<svg class="flag" viewBox="0 0 30 20" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="30" height="20" fill="#E30A17"/><circle cx="10.6" cy="10" r="5" fill="#fff"/><circle cx="11.85" cy="10" r="4" fill="#E30A17"/><polygon fill="#fff" points="${star(16.9, 10, 2.5, 1, 180)}"/></svg>`,
    en: `<svg class="flag" viewBox="0 0 60 30" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="60" height="30" fill="#012169"/><path d="M0,0 60,30M60,0 0,30" stroke="#fff" stroke-width="6"/><path d="M0,0 60,30M60,0 0,30" stroke="#C8102E" stroke-width="2"/><path d="M30,0v30M0,15h60" stroke="#fff" stroke-width="10"/><path d="M30,0v30M0,15h60" stroke="#C8102E" stroke-width="6"/></svg>`,
    ru: `<svg class="flag" viewBox="0 0 30 20" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="30" height="20" fill="#fff"/><rect y="6.67" width="30" height="6.67" fill="#0039A6"/><rect y="13.33" width="30" height="6.67" fill="#D52B1E"/></svg>`,
  };
  function detectLang() {
    const q = new URLSearchParams(location.search).get("lang");
    if (LANGS.includes(q)) return q;
    const saved = store.get("belfast_lang", null);
    if (LANGS.includes(saved)) return saved;
    const nav = (navigator.languages || [navigator.language || "en"]).map((l) => l.slice(0, 2).toLowerCase());
    for (const l of nav) { if (l === "tr") return "tr"; if (["ru", "uk", "be", "kk"].includes(l)) return "ru"; if (l === "en") return "en"; }
    return "en";
  }
  let lang = detectLang(), S = null, renderFn = () => {};
  const t = (key, vars = {}) => (I18N[lang][key] ?? I18N.tr[key] ?? key).replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? "");
  const tx = (o) => (o == null ? "" : typeof o === "string" ? o : (o[lang] || "").trim() ? o[lang] : o.tr || o.en || "");
  /* Site köküne göre yol (alt sayfalarda da çalışsın) */
  const abs = (s) => (!s ? "" : /^(https?:|data:|\/)/.test(s) ? s : "/" + s);
  const V2 = /^(.*\/v2\/[\w-]+)-(\d+)\.webp$/;
  const srcset = (base, ext) => [640, 1024, 1536].map((w) => `${abs(base)}-${w}.${ext} ${w}w`).join(", ");
  /* Duyarlı görsel: masaüstü + (varsa) ayrı mobil dikey kaynak. Mobil, masaüstünden kırpılarak üretilmez. */
  function pic(src, alt = "", { sizes = "100vw", eager = false, mobile = null, w, h } = {}) {
    if (!src) return "";
    const load = eager ? 'fetchpriority="high"' : 'loading="lazy"';
    const dims = w && h ? ` width="${+w}" height="${+h}"` : "";
    const m = V2.exec(src), mm = mobile && V2.exec(mobile);
    const mob = mobile ? (mm ? `<source media="(max-width: 680px)" type="image/avif" srcset="${srcset(mm[1], "avif")}" sizes="100vw"><source media="(max-width: 680px)" type="image/webp" srcset="${srcset(mm[1], "webp")}" sizes="100vw">`
      : `<source media="(max-width: 680px)" srcset="${esc(abs(mobile))}">`) : "";
    if (!m) return `<picture>${mob}<img src="${esc(abs(src))}" alt="${esc(alt)}"${dims} ${load} decoding="async"></picture>`;
    return `<picture>${mob}<source type="image/avif" srcset="${srcset(m[1], "avif")}" sizes="${sizes}"><source type="image/webp" srcset="${srcset(m[1], "webp")}" sizes="${sizes}"><img src="${esc(abs(src))}" alt="${esc(alt)}" sizes="${sizes}"${dims} ${load} decoding="async"></picture>`;
  }
  const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII", "XIII", "XIV", "XV", "XVI", "XVII", "XVIII", "XIX", "XX"];

  /* Lokasyon bağlantıları */
  const directions = (l) => l.directionsUrl || (l.lat != null && l.lng != null ? `https://www.google.com/maps/dir/?api=1&destination=${l.lat},${l.lng}` : l.address ? `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(l.address)}` : "");
  const mapsLink = (l) => l.mapsUrl || (l.lat != null && l.lng != null ? `https://www.google.com/maps/search/?api=1&query=${l.lat},${l.lng}` : "");
  const telHref = (p) => "tel:" + String(p || "").replace(/[^\d+]/g, "");

  function applyLang() {
    document.documentElement.lang = lang;
    $$("[data-i18n]").forEach((el) => { el.textContent = t(el.dataset.i18n); });
    $$("[data-i18n-ph]").forEach((el) => { el.placeholder = t(el.dataset.i18nPh); });
    $$("[data-i18n-aria]").forEach((el) => { el.setAttribute("aria-label", t(el.dataset.i18nAria)); });
    $$("[data-lang-switch]").forEach((box) => {
      box.innerHTML = LANGS.map((l) => `<button type="button" class="${l === lang ? "on" : ""}" data-setlang="${l}" aria-pressed="${l === lang}" title="${I18N[l].langName}">${FLAGS[l]}<span>${l.toUpperCase()}</span></button>`).join("");
    });
    const lb = $("#langBtn");
    if (lb) {
      lb.innerHTML = `${FLAGS[lang]}<span>${lang.toUpperCase()}</span><svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>`;
      lb.setAttribute("aria-label", t("lang.choose"));
      $("#langMenu").innerHTML = LANGS.map((l) => `<button type="button" role="menuitemradio" aria-checked="${l === lang}" class="${l === lang ? "on" : ""}" data-setlang="${l}">${FLAGS[l]}<span>${I18N[l].langName}</span>${l === lang ? '<b aria-hidden="true">✓</b>' : ""}</button>`).join("");
    }
    // Sayfa içi bağlantılar dili taşısın
    $$("a[data-keep-lang]").forEach((a) => { const u = new URL(a.getAttribute("href"), location.origin); u.searchParams.set("lang", lang); a.href = u.pathname + u.search + u.hash; });
  }
  /* Masaüstünde bağlantılar logoya çarpıyorsa menü düğmesine geç (dil ve genişlikten bağımsız) */
  function fitNav() {
    const nav = $("#nav"), links = $("#navLinks"), brand = $(".brand-center");
    if (!nav || !links || !brand) return;
    nav.classList.remove("nav-collapsed");
    if (innerWidth <= 1100) return;
    if (links.getBoundingClientRect().right > brand.getBoundingClientRect().left - 20) nav.classList.add("nav-collapsed");
  }
  function setLang(l) {
    if (!LANGS.includes(l) || l === lang) return;
    lang = l; store.set("belfast_lang", l);
    const u = new URL(location.href); u.searchParams.set("lang", l); history.replaceState(null, "", u);
    applyLang();
    fitNav();
    if (S) renderFn(S);
  }

  function bind() {
    const nav = $("#nav");
    const onScroll = () => nav.classList.toggle("scrolled", scrollY > 40);
    addEventListener("scroll", onScroll, { passive: true }); onScroll();
    const burger = $("#burger"), links = $("#navLinks");
    const setNav = (o) => { links.classList.toggle("open", o); nav.classList.toggle("menu-open", o); burger.setAttribute("aria-expanded", o); };
    burger.addEventListener("click", () => setNav(!links.classList.contains("open")));
    links.addEventListener("click", (e) => { if (e.target.closest("a")) setNav(false); });
    const langBtn = $("#langBtn"), langMenu = $("#langMenu");
    const setMenu = (o) => { langMenu.hidden = !o; langBtn.setAttribute("aria-expanded", o); };
    langBtn.addEventListener("click", (e) => { e.stopPropagation(); setMenu(langMenu.hidden); });
    document.addEventListener("click", (e) => {
      const sl = e.target.closest("[data-setlang]");
      if (sl) { setLang(sl.dataset.setlang); setMenu(false); return; }
      if (!e.target.closest("#langDd")) setMenu(false);
    });
    addEventListener("keydown", (e) => { if (e.key === "Escape") { setMenu(false); setNav(false); } });
  }

  function fillChrome() {
    const st = S.settings || {};
    $$("[data-img]").forEach((el) => { const v = S.images?.[el.dataset.img]; if (v) el.src = abs(v); });
    $$("[data-shop]").forEach((a) => { a.href = st.shopUrl || "/shop/"; a.hidden = !st.shopUrl; });
    const cart = store.get("belfast_cart", {});
    const n = Object.values(cart).reduce((a, b) => a + (+b || 0), 0);
    const cc = $("#cartCount"); if (cc) { cc.textContent = n; cc.classList.toggle("show", n > 0); }
    const y = $("#year"); if (y) y.textContent = new Date().getFullYear();
  }

  /* Görünür olunca yumuşak beliriş (ana sayfadaki .reveal ile aynı) */
  let io;
  function reveal(root = document) {
    io = io || new IntersectionObserver((ents) => ents.forEach((en) => { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } }), { rootMargin: "0px 0px -8% 0px" });
    $$(".reveal:not(.in)", root).forEach((el) => io.observe(el));
  }

  async function start(render) {
    renderFn = render;
    bind();
    applyLang();
    fitNav();
    addEventListener("resize", fitNav);
    document.fonts?.ready.then(fitNav);
    try {
      const r = await fetch("/data/site.json", { cache: "no-cache" });
      if (!r.ok) throw new Error(r.status);
      S = await r.json();
    } catch {
      render(null);
      return;
    }
    fillChrome();
    render(S);
  }

  return { start, t, tx, esc, pic, abs, $, $$, ROMAN, directions, mapsLink, telHref, reveal, lang: () => lang, store };
})();
