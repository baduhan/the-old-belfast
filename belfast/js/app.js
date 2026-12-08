(() => {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const norm = (s) => String(s).toLocaleLowerCase("tr").normalize("NFD").replace(/[̀-ͯ]/g, "");
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
  };
  const LANGS = ["tr", "en", "ru"];
  const LOCALE = { tr: "tr-TR", en: "en-GB", ru: "ru-RU" };

  /* Bayraklar — SVG (Windows'ta emoji bayraklar görünmediği için) */
  const star = (cx, cy, R, r, rot) => Array.from({ length: 10 }, (_, i) => {
    const a = ((rot + i * 36) * Math.PI) / 180, rr = i % 2 ? r : R;
    return `${(cx + rr * Math.cos(a)).toFixed(2)},${(cy + rr * Math.sin(a)).toFixed(2)}`;
  }).join(" ");
  const FLAGS = {
    tr: `<svg class="flag" viewBox="0 0 30 20" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="30" height="20" fill="#E30A17"/><circle cx="10.6" cy="10" r="5" fill="#fff"/><circle cx="11.85" cy="10" r="4" fill="#E30A17"/><polygon fill="#fff" points="${star(16.9, 10, 2.5, 1, 180)}"/></svg>`,
    en: `<svg class="flag" viewBox="0 0 60 30" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="60" height="30" fill="#012169"/><path d="M0,0 60,30M60,0 0,30" stroke="#fff" stroke-width="6"/><path d="M0,0 60,30M60,0 0,30" stroke="#C8102E" stroke-width="2"/><path d="M30,0v30M0,15h60" stroke="#fff" stroke-width="10"/><path d="M30,0v30M0,15h60" stroke="#C8102E" stroke-width="6"/></svg>`,
    ru: `<svg class="flag" viewBox="0 0 30 20" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="30" height="20" fill="#fff"/><rect y="6.67" width="30" height="6.67" fill="#0039A6"/><rect y="13.33" width="30" height="6.67" fill="#D52B1E"/></svg>`,
  };

  let S; // site.json
  let lang = detectLang();
  let currency = store.get("belfast_currency", null); // yalnızca müşteri kendisi seçtiyse kayıtlı
  const userPickedCurrency = () => !!store.get("belfast_currency", null);
  const DEFAULT_CUR = { tr: "TRY", en: "GBP", ru: "EUR" };
  let cart = store.get("belfast_cart", {});
  const P = new Map(); // id -> item (+cat)

  function detectLang() {
    const q = new URLSearchParams(location.search).get("lang");
    if (LANGS.includes(q)) return q;
    const saved = store.get("belfast_lang", null);
    if (LANGS.includes(saved)) return saved;
    const nav = (navigator.languages || [navigator.language || "en"]).map((l) => l.slice(0, 2).toLowerCase());
    for (const l of nav) {
      if (l === "tr") return "tr";
      if (["ru", "uk", "be", "kk"].includes(l)) return "ru";
      if (l === "en") return "en";
    }
    return "en";
  }
  const t = (key, vars = {}) => (I18N[lang][key] ?? I18N.tr[key] ?? key).replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? "");
  const tx = (o) => (o == null ? "" : typeof o === "string" ? o : o[lang] || o.tr || o.en || "");
  const hh = (h) => String(h).padStart(2, "0") + ":00";

  /* ---------- Fiyat ---------- */
  const fmt = (n) => "₺" + Number(n).toLocaleString("tr-TR");
  function approx(n) {
    if (!S.settings.showConversion || !currency || currency === "TRY") return "";
    const r = S.settings.rates?.[currency];
    if (!r) return "";
    const v = n * r;
    return "≈ " + new Intl.NumberFormat(LOCALE[lang], { style: "currency", currency, maximumFractionDigits: v < 20 ? 2 : 0 }).format(v);
  }
  /* ---------- Duyarlı görseller ----------
     img/v2/<ad>-<genişlik>.webp biçimindeki (grade-v2 çıktısı) görseller için AVIF + WebP srcset üretir;
     admin panelinden yüklenen diğer görseller düz <img> olarak gösterilir. */
  const V2 = /^(.*\/v2\/[\w-]+)-(\d+)\.webp$/;
  const srcset = (base, ext) => [640, 1024, 1536].map((w) => `${base}-${w}.${ext} ${w}w`).join(", ");
  function pic(src, alt = "", sizes = "100vw", eager = false, mobileSrc = null) {
    if (!src) return "";
    const load = eager ? 'fetchpriority="high"' : 'loading="lazy"';
    const m = V2.exec(src), mm = mobileSrc && V2.exec(mobileSrc);
    if (!m) {
      // v2 dışı görseller (ör. admin'den yüklenen kapak): varsa ayrı mobil kaynakla
      const ms = mobileSrc ? (mm ? `<source media="(max-width: 680px)" type="image/webp" srcset="${srcset(mm[1], "webp")}" sizes="100vw">` : `<source media="(max-width: 680px)" srcset="${esc(mobileSrc)}">`) : "";
      return `<picture>${ms}<img src="${esc(src)}" alt="${esc(alt)}" ${load} decoding="async"></picture>`;
    }
    const mob = mm ? `<source media="(max-width: 680px)" type="image/avif" srcset="${srcset(mm[1], "avif")}" sizes="100vw"><source media="(max-width: 680px)" type="image/webp" srcset="${srcset(mm[1], "webp")}" sizes="100vw">` : "";
    return `<picture>${mob}<source type="image/avif" srcset="${srcset(m[1], "avif")}" sizes="${sizes}"><source type="image/webp" srcset="${srcset(m[1], "webp")}" sizes="${sizes}"><img src="${esc(src)}" alt="${esc(alt)}" sizes="${sizes}" ${load} decoding="async"></picture>`;
  }
  function fillPics() {
    $$("[data-pic]").forEach((el) => {
      const src = S.images[el.dataset.pic];
      el.hidden = !src;
      el.innerHTML = pic(src, "The Old Belfast Irish Pub, Liman", el.dataset.sizes || "100vw", "eager" in el.dataset, el.dataset.picM ? S.images[el.dataset.picM] : null);
    });
  }

  /* ---------- Hero arka plan videosu ----------
     Önce kapak fotoğrafı görünür; video oynamaya başlayınca yumuşakça belirir.
     Video kapalıysa, hareket azaltma tercihinde, veri tasarrufu modunda ya da oynatılamazsa fotoğraf kalır. */
  function setupHeroVideo() {
    const V = S.video, el = $("#heroVideo"), hero = $(".hero");
    if (!el || !V || !V.enabled) return;
    const mq = matchMedia("(max-width: 680px)");
    // Kapak: video kapağı (masaüstü + ayrı mobil) — yoksa mevcut hero fotoğrafı kalır
    if (V.poster || V.posterMobile) $(".hero-media").innerHTML = pic(V.poster || V.posterMobile, "The Old Belfast Irish Pub", "100vw", true, V.posterMobile || null);
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    const saveData = navigator.connection && navigator.connection.saveData;
    /* Mobil "sinema kadrajı": yatay video telefonda zorla kırpılıp büyütülmez; orijinal 16:9 oranında, keskin olarak
       gösterilir, arkasını aynı videonun bulanık kopyası doldurur. Ayrı dikey bir mobil video yüklenmişse tam ekran kaplar. */
    const bg = $("#heroVideoBg");
    const setLetterbox = (on) => {
      hero.classList.toggle("vid-letterbox", on);
      if (on) { el.poster = V.poster ? V.poster : ""; el.hidden = false; }
      else { el.removeAttribute("poster"); if (bg) { bg.pause(); bg.removeAttribute("src"); bg.hidden = true; } }
    };
    const mobileIsLandscape = () => !V.mobile; // ayrı mobil video yoksa masaüstü (yatay) video kullanılır
    if (mq.matches) setLetterbox(mobileIsLandscape());
    if (reduce.matches || saveData) return; // yalnızca kapak (mobilde kadraj içinde kapak görüntüsü)
    let current = "";
    const load = () => {
      const mobile = mq.matches;
      const src = (mobile ? V.mobile || V.desktop : V.desktop || V.mobile) || "";
      el.style.objectPosition = mobile ? V.posMobile : V.posDesktop;
      setLetterbox(mobile && mobileIsLandscape());
      if (!src) { el.hidden = true; hero.classList.remove("has-video"); return; }
      if (src === current) return;
      current = src;
      hero.classList.remove("video-on");
      el.hidden = false;
      el.src = src;
      el.load();
      const p = el.play();
      if (p && p.catch) p.catch(() => fail());
      if (bg && hero.classList.contains("vid-letterbox")) { bg.hidden = false; bg.src = src; bg.play().catch(() => {}); }
    };
    const fail = () => {
      el.hidden = true; el.removeAttribute("src"); hero.classList.remove("video-on", "has-video", "vid-letterbox");
      if (bg) { bg.pause(); bg.removeAttribute("src"); bg.hidden = true; }
    };
    el.addEventListener("playing", () => hero.classList.add("video-on"));
    el.addEventListener("error", fail);
    // Admin'den yüklenen mobil video yatay çıkarsa o da kadraj içinde gösterilir
    el.addEventListener("loadedmetadata", () => {
      if (!mq.matches || !V.mobile) return;
      const land = el.videoWidth > el.videoHeight;
      setLetterbox(land);
      if (land && bg) { bg.hidden = false; bg.src = el.currentSrc; bg.play().catch(() => {}); }
    });
    hero.classList.add("has-video");
    // Sayfanın ilk çizimini geciktirmesin: yükleme bittikten sonra başlat
    const start = () => load();
    if (document.readyState === "complete") setTimeout(start, 150); else addEventListener("load", () => setTimeout(start, 150), { once: true });
    mq.addEventListener("change", load);
    reduce.addEventListener("change", (e) => { if (e.matches) { el.pause(); fail(); } });
    // Sekme arka plandayken durdur, dönünce devam et
    document.addEventListener("visibilitychange", () => {
      if (el.hidden || !el.src) return;
      const vids = [el, ...(bg && !bg.hidden ? [bg] : [])];
      vids.forEach((v) => (document.hidden ? v.pause() : v.play().catch(() => {})));
    });
  }

  const priceHTML = (n) => {
    const a = approx(n);
    return `<span class="price">${fmt(n)}</span>${a ? `<span class="approx-p">${a}</span>` : ""}`;
  };

  /* ---------- Başlat ---------- */
  fetch("data/site.json", { cache: "no-cache" })
    .then((r) => r.json())
    .then((data) => { S = data; init(); })
    .catch(() => { document.body.insertAdjacentHTML("afterbegin", '<p style="padding:20px;color:#fff">Site verisi yüklenemedi.</p>'); });

  function init() {
    if (!currency) currency = DEFAULT_CUR[lang];
    S.categories.forEach((c) => c.items.forEach((it) => P.set(it.id, { ...it, cat: c })));
    Object.keys(cart).forEach((k) => { const p = P.get(k); if (!p || p.hidden || p.cat.hidden || p.soldOut) delete cart[k]; });

    const st = S.settings, img = S.images;
    $$("[data-img]").forEach((el) => { if (img[el.dataset.img]) el.src = img[el.dataset.img]; });
    $$("[data-bg]").forEach((el) => { if (img[el.dataset.bg]) el.style.backgroundImage = `url("${img[el.dataset.bg]}")`; });
    fillPics();
    setupHeroVideo();
    $("#priceUpdate").textContent = st.priceUpdate || "";
    $("#phoneLink").textContent = st.phoneDisplay;
    $("#phoneLink").href = "tel:+" + st.whatsapp;
    $("#qCall").href = "tel:+" + st.whatsapp;
    $("#qWa").href = `https://wa.me/${st.whatsapp}`;
    const dir = `https://www.google.com/maps/dir/?api=1&destination=${st.lat},${st.lng}`;
    $("#directions").href = dir; $("#qMap").href = dir;
    $("#instaLink").href = st.instagram;
    $$("[data-shop]").forEach((a) => { a.href = st.shopUrl || "#"; a.hidden = !st.shopUrl; });
    $("#shop-tanitim").hidden = !st.shopUrl || !img.shopPromo;
    $("#year").textContent = new Date().getFullYear();
    $("#currency").value = currency;
    if (!st.happyHour?.enabled) { $("#happy").hidden = true; $("#heroHappy").hidden = true; }

    // Yaş doğrulaması
    const gate = $("#ageGate");
    if (st.ageGate !== false && !store.get("belfast_age_ok", false)) { gate.hidden = false; document.body.classList.add("lock"); }
    $("#ageYes").addEventListener("click", () => { store.set("belfast_age_ok", true); gate.hidden = true; document.body.classList.remove("lock"); });

    bindStatic();
    applyLang();
    tick(); setInterval(tick, 1000);
    observeReveals();
  }

  /* ---------- Dil ---------- */
  function setLang(l) {
    if (!LANGS.includes(l) || l === lang) return;
    lang = l; store.set("belfast_lang", l);
    if (!userPickedCurrency()) { currency = DEFAULT_CUR[l]; $("#currency").value = currency; }
    const u = new URL(location.href); u.searchParams.set("lang", l); history.replaceState(null, "", u);
    applyLang();
  }
  function applyLang() {
    document.documentElement.lang = lang;
    $$("[data-i18n]").forEach((el) => { el.textContent = t(el.dataset.i18n); });
    $$("[data-i18n-ph]").forEach((el) => { el.placeholder = t(el.dataset.i18nPh); });
    $$("[data-i18n-aria]").forEach((el) => { el.setAttribute("aria-label", t(el.dataset.i18nAria)); });
    $$("[data-t]").forEach((el) => { el.textContent = tx(S.texts[el.dataset.t]); });
    $$("[data-lang-switch]").forEach((box) => {
      box.innerHTML = LANGS.map((l) => `<button type="button" class="${l === lang ? "on" : ""}" data-setlang="${l}" aria-pressed="${l === lang}" title="${I18N[l].langName}">${FLAGS[l]}<span>${l.toUpperCase()}</span></button>`).join("");
    });
    $$("[data-lang-big]").forEach((box) => {
      box.innerHTML = LANGS.map((l) => `<button type="button" class="${l === lang ? "on" : ""}" data-setlang="${l}" aria-pressed="${l === lang}">${FLAGS[l]}<span>${I18N[l].langName}</span></button>`).join("");
    });
    $("#langBtn").innerHTML = `${FLAGS[lang]}<span>${lang.toUpperCase()}</span><svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>`;
    $("#langBtn").setAttribute("aria-label", t("lang.choose"));
    $("#langMenu").innerHTML = LANGS.map((l) => `<button type="button" role="menuitemradio" aria-checked="${l === lang}" class="${l === lang ? "on" : ""}" data-setlang="${l}">${FLAGS[l]}<span>${I18N[l].langName}</span>${l === lang ? '<b aria-hidden="true">✓</b>' : ""}</button>`).join("");
    const st = S.settings;
    $("#heroHours").textContent = `${hh(st.openHour)} – ${hh(st.closeHour)}`;
    $("#heroHappyVal").textContent = t("hero.happyVal", { end: hh(st.happyHour?.end ?? 19) });
    $("#happyDaily").textContent = t("happy.daily", { start: st.happyHour?.start ?? 12, end: st.happyHour?.end ?? 19 });
    $("#hoursVal").textContent = t("contact.hoursVal", { open: hh(st.openHour), close: hh(st.closeHour) });
    $("#addr").textContent = tx(st.address);
    // Google Haritalar: işletmenin kendi kaydı (isim + adres ile), ziyaretçinin dilinde
    const q = st.mapQuery || `${st.lat},${st.lng}`;
    const mapSrc = `https://maps.google.com/maps?q=${encodeURIComponent(q)}&ll=${st.lat},${st.lng}&z=17&hl=${lang}&output=embed`;
    if ($("#mapFrame").src !== mapSrc) $("#mapFrame").src = mapSrc;
    $("#mapsLink").href = st.mapsUrl || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
    $("#taxiAddr").textContent = st.address.tr;
    $("#approxNote").hidden = !st.showConversion || currency === "TRY";
    $(".currency").hidden = !st.showConversion;
    renderFacts(); renderEvents(); renderGallery(); renderStats(); renderSignature(); renderPromos(); renderMenu(); renderLegend(); renderCart();
    renderHomeLocs();
    fitNav();
    // Alt sayfalara giden bağlantılar seçili dili taşısın
    $$("a[data-keep-lang]").forEach((a) => { const u = new URL(a.getAttribute("href"), location.origin); u.searchParams.set("lang", lang); a.href = u.pathname + u.search + u.hash; });
    if (sheetId) paintSheet();
    tick();
  }

  /* ---------- Saat ---------- */
  function istNow() {
    const p = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Istanbul", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" })
      .formatToParts(new Date()).map((x) => [x.type, +x.value || 0]));
    return { h: p.hour, secs: p.hour * 3600 + p.minute * 60 + p.second };
  }
  const pad = (n) => String(n).padStart(2, "0");
  function tick() {
    if (!S) return;
    const st = S.settings, n = istNow();
    const o = st.openHour, c = st.closeHour;
    const open = o < c ? n.h >= o && n.h < c : n.h >= o || n.h < c;
    const stText = open ? t("status.open", { close: hh(c) }) : t("status.closed", { open: hh(o) });
    const ho = $("#heroOpen"); ho.textContent = stText; ho.classList.toggle("open", open);
    const hhCfg = st.happyHour; if (!hhCfg?.enabled) return;
    const A = hhCfg.start * 3600, B = hhCfg.end * 3600;
    let target, label;
    if (n.secs >= A && n.secs < B) { target = B - n.secs; label = t("cd.running"); }
    else { target = n.secs < A ? A - n.secs : 86400 - n.secs + A; label = t("cd.next"); }
    $('[data-cd="h"]').textContent = pad(Math.floor(target / 3600));
    $('[data-cd="m"]').textContent = pad(Math.floor((target % 3600) / 60));
    $('[data-cd="s"]').textContent = pad(target % 60);
    $("#cdLabel").textContent = label;
  }

  /* ---------- Bölümler ---------- */
  const ICONS = {
    tv: '<rect x="3" y="5" width="18" height="12" rx="2"/><path d="M8 21h8M12 17v4"/>',
    card: '<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M3 10h18M7 15h3"/>',
    wifi: '<path d="M2 9a15 15 0 0 1 20 0M5 12.5a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0"/><circle cx="12" cy="19" r="1"/>',
    lang: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M5 19l1.5-1.5M17.5 6.5 19 5"/>',
    smoke: '<path d="M3 15h14v3H3zM19 15v3M21 15v3"/><path d="m4 4 16 16"/>',
    music: '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
    sport: '<circle cx="12" cy="12" r="9"/><path d="m12 7 4 3-1.5 4.5h-5L8 10z"/>',
    deal: '<path d="M20 12 12 20l-8-8V4h8z"/><circle cx="8" cy="8" r="1.5"/>',
    star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
    pet: '<circle cx="6" cy="10" r="2"/><circle cx="18" cy="10" r="2"/><circle cx="9" cy="5" r="2"/><circle cx="15" cy="5" r="2"/><path d="M8 17c0-3 2-5 4-5s4 2 4 5-2 3-4 3-4 0-4-3Z"/>',
    kid: '<circle cx="12" cy="6" r="3"/><path d="M6 21v-6a6 6 0 0 1 12 0v6"/>',
  };
  const icon = (k) => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[k] || ICONS.star}</svg>`;

  function renderFacts() {
    $("#factsList").innerHTML = (S.facts || []).map((f) => `<li>${icon(f.icon)}<span>${esc(tx(f.text))}</span></li>`).join("");
    $(".facts").hidden = !(S.facts || []).length;
  }
  /* Masaüstünde bağlantılar logoya çarpıyorsa menü düğmesine geç (dil ve genişlikten bağımsız) */
  function fitNav() {
    const nav = $("#nav"), links = $("#navLinks"), brand = $(".brand-center");
    nav.classList.remove("nav-collapsed");
    if (innerWidth <= 1100) return;
    if (links.getBoundingClientRect().right > brand.getBoundingClientRect().left - 20) nav.classList.add("nav-collapsed");
  }
  addEventListener("resize", () => S && fitNav());
  document.fonts?.ready.then(() => S && fitNav());

  /* Lokasyonlarımız (yalnızca yayındaki şubeler) + franchise çağrısı */
  function renderHomeLocs() {
    const locs = S.locations || [];
    $("#lokasyonlar").hidden = !locs.length;
    $("#homeLocs").innerHTML = locs.map((l) => {
      const ph = l.mobile || l.desktop; // dikey kart: varsa mobil dikey kapak
      const img = ph ? pic(ph.src, tx(l.name), "(max-width: 680px) 78vw, 30vw") : `<div class="loc-ph" aria-hidden="true"><span>${esc((l.city || tx(l.name)).split(/[·,\s]/)[0])}</span><small>The Old Belfast</small></div>`;
      return `<li><a href="/lokasyonlar/${encodeURIComponent(l.slug)}?lang=${lang}">${img}<span class="home-loc-cap"><small>${esc([l.city, l.country].filter(Boolean).join(" · "))}</small><strong>${esc(tx(l.name))}</strong></span></a></li>`;
    }).join("");
    // Franchise bölümü
    const F = S.franchise;
    $("#franchise").hidden = !F || F.enabled === false;
    if (F) {
      const im = F.images || {};
      const d = im.home || im.hero, m = im.homeMobile || null;
      $("#frhMedia").innerHTML = d ? pic(d, "The Old Belfast", "100vw", false, m) : "";
      $("#frhLead").textContent = tx(F.heroLead);
      $("#frhNote").textContent = tx(F.visionNote);
      $("#frhPillars").innerHTML = (F.concept || []).slice(0, 3).map((c, i) => `<li class="reveal"><span class="frh-n">${["I", "II", "III"][i]}</span><h3>${esc(tx(c.title))}</h3><p>${esc(tx(c.text))}</p></li>`).join("");
    }
  }

  function renderEvents() {
    const ev = (S.events || []).filter((e) => !e.hidden);
    $("#events").innerHTML = ev.map((e) => `<li class="event">
        <p class="ev-day">${icon(e.type)}<span>${esc(tx(e.day))}</span></p>
        <div class="ev-body"><h3>${esc(tx(e.title))}</h3><p>${esc(tx(e.desc))}</p></div>
        <a href="#rezervasyon" class="ev-cta">${esc(t("whatson.book"))} <span aria-hidden="true">→</span></a>
      </li>`).join("");
    $("#etkinlik").hidden = !ev.length;
  }
  let figs = [];
  function renderGallery() {
    figs = S.gallery || [];
    $("#gallery").innerHTML = figs.map((g, i) => `<li class="frame-${i % 3}">
        <figure data-gi="${i}" tabindex="0" role="button" aria-label="${esc(tx(g.caption))}">
          ${pic(g.src, tx(g.caption), "(max-width: 680px) 80vw, 34vw")}
          <figcaption><span>${String(i + 1).padStart(2, "0")}</span>${esc(tx(g.caption))}</figcaption>
        </figure></li>`).join("");
  }
  function renderStats() {
    const count = (ids, skip) => S.categories.filter((c) => ids.includes(c.id)).reduce((s, c) => s + c.items.filter((i) => !i.hidden && !(skip && skip(i))).length, 0);
    const v = { cocktails: count(["kokteyl"]), whisky: count(["viski"]), beers: count(["fici-bira", "sise-bira", "craft-bira"], (i) => /Meksikan/i.test(i.name.tr)) };
    $$("[data-count]").forEach((el) => { el.dataset.end = v[el.dataset.count]; if (el.dataset.done) el.textContent = el.dataset.end; });
  }

  const visible = (p) => p && !p.hidden && !p.cat.hidden;
  const badge = (b, inline) => (b ? `<span class="badge ${b === "barman" ? "barman" : ""} ${inline ? "inline" : ""}">${esc(t(b === "barman" ? "badge.barman" : "badge.new"))}</span>` : "");
  const tagsHTML = (tags) => (tags || []).map((g) => `<span class="tag tag-${g}" title="${esc(t("tag." + g))}">${{ veg: "🌿", spicy: "🌶", gf: "GF" }[g] || ""}</span>`).join("");
  const ctrl = (id) => {
    const p = P.get(id);
    if (p?.soldOut) return `<span class="sold">${esc(t("menu.soldOut"))}</span>`;
    const q = cart[id] || 0;
    return q
      ? `<div class="qty" data-ctrl="${id}"><button data-dec="${id}" aria-label="−">−</button><span>${q}</span><button data-inc="${id}" aria-label="+">+</button></div>`
      : `<button class="add" data-ctrl="${id}" data-inc="${id}"><span aria-hidden="true">+</span> ${esc(t("menu.add"))}</button>`;
  };

  function renderSignature() {
    const items = (S.signature || []).map((id) => P.get(String(id))).filter(visible);
    $("#sigGrid").innerHTML = items.map((p, i) => `<li class="sig-item">
        <span class="sig-no">${String(i + 1).padStart(2, "0")}</span>
        <div class="sig-main" data-open="${p.id}">
          <span class="kicker">${esc(tx(p.cat.title))}</span>
          <h3>${esc(tx(p.name))}</h3>
          <p>${esc(tx(p.desc))}</p>
        </div>
        <div class="sig-side"><span class="price-wrap">${priceHTML(p.price)}</span>${ctrl(p.id)}</div>
      </li>`).join("");
    $("#imza").hidden = !items.length;
  }
  function renderPromos() {
    const c = S.categories.find((x) => x.promo && !x.hidden);
    const items = c ? c.items.map((i) => P.get(i.id)).filter(visible) : [];
    $("#promoGrid").innerHTML = items.map((p) => `<li class="deal">
        <div class="deal-name" data-open="${p.id}"><h3>${esc(tx(p.name))}</h3>${tx(p.desc) ? `<p>${esc(tx(p.desc))}</p>` : ""}</div>
        <span class="dots" aria-hidden="true"></span>
        <span class="price-wrap">${priceHTML(p.price)}</span>
        <div class="deal-act">${ctrl(p.id)}</div>
      </li>`).join("");
    $("#kampanyalar").hidden = !items.length;
    const more = $("#dealsMore"), grid = $("#promoGrid");
    more.hidden = items.length <= 4;
    more.textContent = grid.classList.contains("collapsed") ? t("deals.all", { n: items.length }) : t("deals.less");
  }

  let mtype = "all";
  const catType = (c) => (c.alcohol || c.id === "soft" ? "drink" : "food");
  function renderMenu() {
    const cats = S.categories.filter((c) => !c.promo && !c.hidden && c.items.some((i) => !i.hidden));
    const shown = cats.filter((c) => mtype === "all" || catType(c) === mtype);
    $("#chips").innerHTML = shown.map((c, i) => `<button class="chip${i ? "" : " active"}" role="tab" data-target="cat-${esc(c.id)}">${esc(tx(c.title))}</button>`).join("");

    const card = (p) => `<article class="card${p.soldOut ? " is-sold" : ""}" data-item="${p.id}">
        <div class="img" data-open="${p.id}">${p.img ? `<img src="${esc(p.img)}" alt="${esc(tx(p.name))}" loading="lazy">` : ""}${badge(p.badge)}</div>
        <div class="body" data-open="${p.id}"><h4>${esc(tx(p.name))} ${tagsHTML(p.tags)}</h4><p>${esc(tx(p.desc))}</p>
        <div class="foot"><span class="price-wrap">${priceHTML(p.price)}</span>${ctrl(p.id)}</div></div></article>`;
    const li = (p) => `<div class="li${p.soldOut ? " is-sold" : ""}" data-item="${p.id}">
        <h4><span class="li-name" data-open="${p.id}">${esc(tx(p.name))}${badge(p.badge, true)} ${tagsHTML(p.tags)}</span><span class="dots"></span><span class="price-wrap">${priceHTML(p.price)}</span></h4>
        ${tx(p.desc) ? `<p>${esc(tx(p.desc))}</p>` : ""}<div class="act">${ctrl(p.id)}</div></div>`;

    const photos = !!S.settings.showProductPhotos; // kaynağı doğrulanmamış ürün fotoğrafları varsayılan kapalı
    const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII", "XIII", "XIV", "XV", "XVI", "XVII", "XVIII", "XIX", "XX"];
    $("#menuList").innerHTML = shown.map((c, ci) => {
      const items = c.items.filter((i) => !i.hidden).map((i) => P.get(i.id));
      const isVisual = photos && items.filter((p) => p.img).length > items.length / 2;
      const banner = S.banners?.[c.id];
      const groups = [];
      items.forEach((p) => {
        const k = p.sub ? tx(p.sub) : "";
        let g = groups.find((x) => x.k === k);
        if (!g) groups.push((g = { k, items: [] }));
        g.items.push(p);
      });
      return `<section class="cat${banner ? " has-banner" : ""}" id="cat-${esc(c.id)}">
        ${banner ? `<figure class="cat-banner">${pic(banner, tx(c.title), "(max-width: 680px) 100vw, 1200px")}</figure>` : ""}
        <div class="cat-head"><span class="cat-no">${ROMAN[ci] || ci + 1}</span><h3>${esc(tx(c.title))}</h3><span class="line"></span><span class="count">${esc(t("menu.items", { n: items.length }))}</span></div>
        ${groups.map((g) => `<div class="grp">${g.k ? `<p class="sub-title">${esc(g.k)}</p>` : ""}<div class="${isVisual ? "grid" : "list"}">${g.items.map(isVisual ? card : li).join("")}</div></div>`).join("")}
      </section>`;
    }).join("");
    applySearch();
  }
  function renderLegend() {
    $("#legend").innerHTML = ["veg", "spicy", "gf"].map((g) => `<span>${tagsHTML([g])} ${esc(t("tag." + g))}</span>`).join("");
  }

  function applySearch() {
    const q = norm($("#search").value.trim());
    let any = false;
    $$(".cat").forEach((cat) => {
      let catHit = false;
      $$(".grp", cat).forEach((g) => {
        let gHit = false;
        $$("[data-item]", g).forEach((el) => {
          const p = P.get(el.dataset.item);
          const hay = norm([p.name.tr, p.name.en, p.name.ru, p.desc.tr, p.desc.en, p.desc.ru, tx(p.sub)].join(" "));
          const hit = !q || hay.includes(q);
          el.hidden = !hit; if (hit) gHit = true;
        });
        g.hidden = !gHit; if (gHit) catHit = true;
      });
      cat.hidden = !catHit; if (catHit) any = true;
    });
    $("#emptyState").hidden = any;
  }

  /* ---------- Ürün detayı ---------- */
  let sheetId = null, sheetQty = 1;
  function openSheet(id) {
    if (!P.get(id)) return;
    sheetId = id; sheetQty = 1; paintSheet();
    $("#sheet").classList.add("open"); $("#sheet").setAttribute("aria-hidden", false);
    $("#sheetBackdrop").hidden = false; document.body.classList.add("lock");
    setTimeout(() => $("#sheetClose").focus(), 50);
  }
  function closeSheet() {
    if (!sheetId) return;
    sheetId = null;
    $("#sheet").classList.remove("open"); $("#sheet").setAttribute("aria-hidden", true);
    $("#sheetBackdrop").hidden = true; document.body.classList.remove("lock");
  }
  function paintSheet() {
    const p = P.get(sheetId);
    const tagLine = (p.tags || []).map((g) => `<span class="tag-l">${tagsHTML([g])} ${esc(t("tag." + g))}</span>`).join("");
    $("#sheetBody").innerHTML = `
      ${p.img && S.settings.showProductPhotos ? `<div class="sheet-img"><img src="${esc(p.img)}" alt="${esc(tx(p.name))}"></div>` : ""}
      <div class="sheet-content">
        <p class="kicker">${esc(tx(p.cat.title))}${p.sub ? " · " + esc(tx(p.sub)) : ""} ${badge(p.badge, true)}</p>
        <h3>${esc(tx(p.name))}</h3>
        ${tagLine ? `<div class="tag-line">${tagLine}</div>` : ""}
        ${tx(p.desc) ? `<p class="sheet-desc">${esc(tx(p.desc))}</p>` : ""}
        <div class="sheet-price">${priceHTML(p.price)}</div>
        ${p.soldOut ? `<span class="sold">${esc(t("menu.soldOut"))}</span>` : `
        <div class="sheet-actions">
          <div class="qty"><button data-sq="-1" aria-label="−">−</button><span>${sheetQty}</span><button data-sq="1" aria-label="+">+</button></div>
          <button class="btn btn-gold" data-sheet-add>${esc(t("detail.add", { price: fmt(p.price * sheetQty) }))}</button>
        </div>`}
      </div>`;
  }

  /* ---------- Sepet ---------- */
  let sentUrl = null; // sipariş WhatsApp'a aktarıldıktan sonra onay ekranı
  function setQty(id, q) {
    sentUrl = null;
    if (q <= 0) delete cart[id]; else cart[id] = q;
    store.set("belfast_cart", cart);
    $$(`[data-ctrl="${id}"]`).forEach((el) => { el.outerHTML = ctrl(id); });
    renderCart();
  }
  const cartCount = () => Object.values(cart).reduce((a, b) => a + b, 0);
  const cartTotal = () => Object.entries(cart).reduce((a, [id, q]) => a + P.get(id).price * q, 0);
  function renderCart() {
    const n = cartCount(), total = cartTotal();
    const cc = $("#cartCount"); cc.textContent = n; cc.classList.toggle("show", n > 0);
    $("#cartBarCount").textContent = n; $("#cartBarTotal").textContent = fmt(total);
    $("#qCart").hidden = n === 0;
    $("#cartTotal").textContent = fmt(total);
    $("#cartApprox").textContent = approx(total);
    $("#cartFoot").style.display = n && !sentUrl ? "" : "none";
    const body = $("#cartItems");
    if (n && sentUrl) {
      body.innerHTML = `<div class="sent">
        <div class="sent-check" aria-hidden="true">✓</div>
        <strong>${esc(t("sent.title"))}</strong>
        <p>${esc(t("sent.text"))}</p>
        <button class="btn btn-gold btn-block" data-sent-new>${esc(t("sent.new"))}</button>
        <button class="btn btn-ghost btn-block" data-sent-again>${esc(t("sent.again"))}</button>
        <button class="link-btn" data-sent-keep>${esc(t("sent.keep"))}</button>
      </div>`;
      return;
    }
    if (!n) {
      body.innerHTML = `<div class="cart-empty"><strong>${esc(t("cart.empty"))}</strong>${esc(t("cart.emptyText"))}<br><br><a href="#menu" class="btn btn-ghost" data-close-cart>${esc(t("cart.browse"))}</a></div>`;
      return;
    }
    body.innerHTML = Object.entries(cart).map(([id, q]) => {
      const p = P.get(id);
      return `<div class="ci"><div class="th">${p.img && S.settings.showProductPhotos ? `<img src="${esc(p.img)}" alt="" loading="lazy">` : esc(tx(p.name).trim().charAt(0))}</div>
        <div><h4>${esc(tx(p.name))}</h4><small>${fmt(p.price * q)}</small></div>${ctrl(id)}</div>`;
    }).join("");
  }

  /* ---------- Olay bağlama (bir kez) ---------- */
  function bindStatic() {
    const nav = $("#nav");
    const onScroll = () => nav.classList.toggle("scrolled", scrollY > 40);
    addEventListener("scroll", onScroll, { passive: true }); onScroll();
    const burger = $("#burger"), links = $("#navLinks");
    const setNav = (o) => { links.classList.toggle("open", o); nav.classList.toggle("menu-open", o); burger.setAttribute("aria-expanded", o); };
    burger.addEventListener("click", () => setNav(!links.classList.contains("open")));
    links.addEventListener("click", (e) => { if (e.target.closest("a")) setNav(false); });
    document.addEventListener("click", (e) => { if (links.classList.contains("open") && !e.target.closest("#nav")) setNav(false); });

    // Bayraklı dil menüsü
    const langBtn = $("#langBtn"), langMenu = $("#langMenu");
    const setMenu = (o) => { langMenu.hidden = !o; langBtn.setAttribute("aria-expanded", o); };
    langBtn.addEventListener("click", (e) => { e.stopPropagation(); setMenu(langMenu.hidden); });

    const bump = () => { const b = $("#cartOpen"); b.classList.remove("bump"); void b.offsetWidth; b.classList.add("bump"); };
    document.addEventListener("click", (e) => {
      if (!e.target.closest("#langDd")) setMenu(false);
      const sl = e.target.closest("[data-setlang]");
      if (sl) { setMenu(false); return setLang(sl.dataset.setlang); }
      const inc = e.target.closest("[data-inc]"), dec = e.target.closest("[data-dec]");
      if (inc) {
        const id = inc.dataset.inc, was = cart[id] || 0;
        setQty(id, was + 1);
        if (!was) { toast(t("toast.added", { name: tx(P.get(id).name) })); bump(); }
        return;
      }
      if (dec) return setQty(dec.dataset.dec, (cart[dec.dataset.dec] || 0) - 1);
      // Ürün detayı
      const sq = e.target.closest("[data-sq]");
      if (sq) { sheetQty = Math.max(1, sheetQty + +sq.dataset.sq); return paintSheet(); }
      if (e.target.closest("[data-sheet-add]")) {
        const p = P.get(sheetId);
        setQty(p.id, (cart[p.id] || 0) + sheetQty);
        toast(t("toast.added", { name: tx(p.name) })); bump(); closeSheet(); return;
      }
      const op = e.target.closest("[data-open]");
      if (op) return openSheet(op.dataset.open);
      // Sipariş sonrası
      if (e.target.closest("[data-sent-new]")) { Object.keys(cart).forEach((k) => delete cart[k]); store.set("belfast_cart", cart); sentUrl = null; $$("[data-ctrl]").forEach((el) => { el.outerHTML = ctrl(el.dataset.ctrl); }); renderCart(); closeCart(); return; }
      if (e.target.closest("[data-sent-again]")) { window.open(sentUrl, "_blank", "noopener"); return; }
      if (e.target.closest("[data-sent-keep]")) { sentUrl = null; renderCart(); return; }
      const gi = e.target.closest("[data-gi]");
      if (gi) showLb(+gi.dataset.gi);
    });
    $("#sheetClose").addEventListener("click", closeSheet);
    $("#sheetBackdrop").addEventListener("click", closeSheet);
    $("#dealsMore").addEventListener("click", () => {
      const g = $("#promoGrid"), collapsed = g.classList.toggle("collapsed");
      if (collapsed) $("#kampanyalar").scrollIntoView({ behavior: "smooth" });
      renderPromos();
    });

    // Masa numarası & ad hatırlansın (QR: ?table=12)
    const tq = new URLSearchParams(location.search).get("table");
    if (tq && /^[\w-]{1,8}$/.test(tq)) store.set("belfast_table", tq);
    $("#tableNo").value = store.get("belfast_table", "");
    $("#custName").value = store.get("belfast_name", "");
    $("#tableNo").addEventListener("input", (e) => store.set("belfast_table", e.target.value.trim()));
    $("#custName").addEventListener("input", (e) => store.set("belfast_name", e.target.value.trim()));
    if (tq) {
      const welcome = () => { toast(t("table.toast", { n: tq })); setTimeout(() => $("#menu").scrollIntoView({ behavior: "smooth" }), 400); };
      if ($("#ageGate").hidden) welcome(); else $("#ageYes").addEventListener("click", welcome, { once: true });
    }

    $("#currency").addEventListener("change", (e) => { currency = e.target.value; store.set("belfast_currency", currency); applyLang(); });
    $("#typeFilter").addEventListener("change", (e) => { mtype = e.target.value; renderMenu(); });
    $("#search").addEventListener("input", applySearch);

    // Kategori çipleri + scrollspy
    const barH = () => (innerWidth <= 680 ? 60 : 68) + $("#menuBar").offsetHeight + 16;
    $("#chips").addEventListener("click", (e) => {
      const b = e.target.closest(".chip"); if (!b) return;
      const el = document.getElementById(b.dataset.target);
      scrollTo({ top: el.getBoundingClientRect().top + scrollY - barH(), behavior: "smooth" });
    });
    let last = "";
    addEventListener("scroll", () => {
      const y = barH() + 40; let cur = "";
      $$(".cat").forEach((s) => { if (!s.hidden && s.getBoundingClientRect().top <= y) cur = s.id; });
      if (cur && cur !== last) {
        last = cur;
        $$(".chip").forEach((c) => {
          const on = c.dataset.target === cur; c.classList.toggle("active", on);
          if (on) { const ch = $("#chips"); ch.scrollTo({ left: c.offsetLeft - ch.clientWidth / 2 + c.clientWidth / 2, behavior: "smooth" }); }
        });
      }
    }, { passive: true });

    // Sepet çekmecesi
    const drawer = $("#drawer"), backdrop = $("#backdrop");
    const openCart = () => { drawer.classList.add("open"); drawer.setAttribute("aria-hidden", false); backdrop.hidden = false; document.body.classList.add("lock"); };
    const closeCart = () => { drawer.classList.remove("open"); drawer.setAttribute("aria-hidden", true); backdrop.hidden = true; document.body.classList.remove("lock"); };
    // Alt sayfalardaki sepet düğmesi: /?cart=1 → sepet açık gelir
    if (new URLSearchParams(location.search).get("cart") === "1") {
      setTimeout(openCart, 300);
      const u = new URL(location.href); u.searchParams.delete("cart"); history.replaceState(null, "", u);
    }
    $("#cartOpen").addEventListener("click", openCart);
    $("#qCart").addEventListener("click", openCart);
    $("#cartClose").addEventListener("click", closeCart);
    backdrop.addEventListener("click", closeCart);
    drawer.addEventListener("click", (e) => { if (e.target.closest("[data-close-cart]")) closeCart(); });
    $("#clearCart").addEventListener("click", () => { if (confirm(t("cart.clearConfirm"))) Object.keys(cart).forEach((id) => setQty(id, 0)); });
    const tbl = $(".tbl-field"), tblHint = $(".tbl-hint");
    $$('input[name="otype"]').forEach((r) => r.addEventListener("change", () => { const pick = r.value === "pickup" && r.checked; tbl.classList.toggle("hide", pick); tblHint.hidden = pick; }));

    // Sipariş — personel için Türkçe ürün adlarıyla
    $("#checkout").addEventListener("click", () => {
      const type = $('input[name="otype"]:checked').value;
      const table = $("#tableNo").value.trim(), name = $("#custName").value.trim(), note = $("#orderNote").value.trim();
      if (type === "table" && !table) { $("#tableNo").classList.add("invalid"); $("#tableNo").focus(); toast(t("cart.tableNeeded")); return; }
      $("#tableNo").classList.remove("invalid");
      const lines = Object.entries(cart).map(([id, q]) => { const p = P.get(id); return `• ${q} x ${p.name.tr} — ${fmt(p.price * q)}`; });
      const msg = [
        `🍀 *Yeni Sipariş — The Old Belfast*`,
        type === "table" ? `Masa: *${table}*` : `*Gel-Al*`,
        name ? `Ad: ${name}` : "",
        `Müşteri dili: ${I18N[lang].langName}`,
        "", ...lines, "",
        `*Toplam: ${fmt(cartTotal())}*`,
        note ? `Not: ${note}` : "",
      ].filter((l, i, a) => l !== "" || a[i - 1] !== "").join("\n");
      sentUrl = `https://wa.me/${S.settings.whatsapp}?text=${encodeURIComponent(msg)}`;
      window.open(sentUrl, "_blank", "noopener");
      renderCart();
    });

    // Rezervasyon
    const form = $("#reserveForm");
    const today = new Date(); today.setMinutes(today.getMinutes() - today.getTimezoneOffset());
    form.date.min = today.toISOString().slice(0, 10); form.date.value = form.date.min;
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      let ok = true;
      ["name", "phone", "date", "time"].forEach((n) => { const bad = !form[n].value.trim(); form[n].classList.toggle("invalid", bad); if (bad) ok = false; });
      if (!ok) { toast(t("form.required")); return; }
      const [y, m, dd] = form.date.value.split("-");
      const msg = [
        `🍀 *Rezervasyon Talebi — The Old Belfast*`,
        `Ad: ${form.name.value.trim()}`, `Telefon: ${form.phone.value.trim()}`,
        `Tarih: ${dd}.${m}.${y} · Saat: ${form.time.value}`, `Kişi: ${form.guests.value}`,
        `Müşteri dili: ${I18N[lang].langName}`,
        form.note.value.trim() ? `Not: ${form.note.value.trim()}` : "",
      ].filter(Boolean).join("\n");
      window.open(`https://wa.me/${S.settings.whatsapp}?text=${encodeURIComponent(msg)}`, "_blank", "noopener");
    });

    // Lightbox
    const lb = $("#lightbox");
    $("#lbClose").addEventListener("click", hideLb);
    $("#lbPrev").addEventListener("click", () => showLb(lbi - 1));
    $("#lbNext").addEventListener("click", () => showLb(lbi + 1));
    lb.addEventListener("click", (e) => { if (e.target === lb) hideLb(); });

    // Taksi kartı
    const taxi = $("#taxi");
    $("#taxiBtn").addEventListener("click", () => { taxi.hidden = false; document.body.classList.add("lock"); });
    const closeTaxi = () => { taxi.hidden = true; document.body.classList.remove("lock"); };
    $("#taxiClose").addEventListener("click", closeTaxi);
    taxi.addEventListener("click", (e) => { if (e.target === taxi) closeTaxi(); });

    addEventListener("keydown", (e) => {
      if (e.key === "Escape") { closeCart(); hideLb(); closeTaxi(); closeSheet(); setMenu(false); }
      if (!lb.hidden && e.key === "ArrowRight") showLb(lbi + 1);
      if (!lb.hidden && e.key === "ArrowLeft") showLb(lbi - 1);
    });
  }

  let lbi = 0;
  function showLb(i) {
    if (!figs.length) return;
    lbi = (i + figs.length) % figs.length;
    $("#lbImg").src = figs[lbi].src; $("#lbImg").alt = tx(figs[lbi].caption);
    $("#lbCap").textContent = tx(figs[lbi].caption);
    $("#lightbox").hidden = false; document.body.classList.add("lock");
  }
  function hideLb() { if ($("#lightbox").hidden) return; $("#lightbox").hidden = true; document.body.classList.remove("lock"); }

  let tt;
  function toast(text) { const el = $("#toast"); el.textContent = text; el.classList.add("show"); clearTimeout(tt); tt = setTimeout(() => el.classList.remove("show"), 2200); }

  function observeReveals() {
    const io = new IntersectionObserver((ents) => ents.forEach((en) => {
      if (!en.isIntersecting) return;
      en.target.classList.add("in"); io.unobserve(en.target);
      $$("[data-count]", en.target).forEach((el) => {
        const end = +el.dataset.end || 0, t0 = performance.now();
        const step = (now) => { const k = Math.min(1, (now - t0) / 1400); el.textContent = Math.round(end * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(step); else el.dataset.done = 1; };
        requestAnimationFrame(step);
      });
    }), { threshold: 0.12 });
    $$(".reveal").forEach((el) => io.observe(el));
  }
})();
