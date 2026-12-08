(() => {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const LANGS = [["tr", "TR"], ["en", "EN"], ["ru", "RU"]];
  const ICONS = { tv: "📺 TV / maç", card: "💳 Kart", wifi: "📶 Wi-Fi", lang: "🌐 Dil", sun: "☀️ Bahçe/teras", smoke: "🚭 Sigara", music: "🎵 Müzik", sport: "⚽ Spor", deal: "🏷️ Kampanya", star: "⭐ Genel", pet: "🐾 Evcil hayvan", kid: "👶 Çocuk" };
  const BADGES = { "": "Rozet yok", new: "Yeni", barman: "Barmen önerisi" };
  const TAGS = { veg: "🌿 Vejetaryen", spicy: "🌶 Acı", gf: "GF Glutensiz" };
  const TAB_TITLES = { menu: "Menü & Ürünler", settings: "Genel Ayarlar", texts: "Sayfa Metinleri", images: "Görseller & Galeri", events: "Etkinlikler", facts: "Bilmeniz Gerekenler", backups: "Yedekler" };

  let S = null, dirty = false, tab = "menu", catIdx = 0, itemQuery = "";

  /* ---------- DOM yardımcıları ---------- */
  function h(tag, attrs = {}, ...kids) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null || v === false) continue;
      if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
      else if (k === "class") el.className = v;
      else if (k === "style" && typeof v === "object") Object.assign(el.style, v);
      else if (k in el && k !== "list") el[k] = v;
      else el.setAttribute(k, v === true ? "" : v);
    }
    kids.flat().forEach((c) => c != null && c !== false && el.append(c.nodeType ? c : document.createTextNode(c)));
    return el;
  }
  const ml = (o) => (o && typeof o === "object" ? o : { tr: o || "", en: "", ru: "" });
  const mark = () => { dirty = true; $("#dirty").hidden = false; $("#save").disabled = false; };
  function toast(msg, bad) { const t = $("#toast"); t.textContent = msg; t.classList.toggle("bad", !!bad); t.classList.add("show"); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove("show"), 2600); }

  function input(obj, key, opts = {}) {
    const el = h(opts.textarea ? "textarea" : "input", {
      type: opts.type || "text", value: obj[key] ?? "", placeholder: opts.ph || "", rows: opts.rows || 3,
      min: opts.min, max: opts.max, step: opts.step,
      oninput: (e) => { obj[key] = opts.type === "number" ? (e.target.value === "" ? 0 : +e.target.value) : e.target.value; mark(); opts.onchange && opts.onchange(); },
    });
    return opts.label ? h("label", {}, opts.label, el) : el;
  }
  function checkbox(obj, key, label, onchange) {
    return h("label", { class: "check" }, h("input", { type: "checkbox", checked: !!obj[key], onchange: (e) => { obj[key] = e.target.checked; mark(); onchange && onchange(); } }), label);
  }
  function select(obj, key, options, onchange) {
    const s = h("select", { onchange: (e) => { obj[key] = e.target.value; mark(); onchange && onchange(); } },
      Object.entries(options).map(([v, l]) => h("option", { value: v, selected: (obj[key] || "") === v }, l)));
    return s;
  }
  /* Çok dilli alan: TR / EN / RU yan yana */
  function mlField(obj, key, { label, textarea, stack, rows } = {}) {
    obj[key] = ml(obj[key]);
    const o = obj[key];
    return h("div", {},
      label ? h("p", { class: "field-title" }, label) : null,
      h("div", { class: "ml" + (stack ? " stack" : "") },
        LANGS.map(([l, L]) => h("label", { class: "ml-in" }, h("span", { class: "lng" }, L),
          h(textarea ? "textarea" : "input", { value: o[l] || "", rows: rows || 3, placeholder: l === "tr" ? "" : "Boşsa Türkçe gösterilir", oninput: (e) => { o[l] = e.target.value; mark(); } })))));
  }

  /* ---------- Görsel yükleme (tarayıcıda küçültülür, WEBP'ye çevrilir) ---------- */
  function pickImage(maxSide = 1600) {
    return new Promise((resolve) => {
      const f = h("input", { type: "file", accept: "image/*" });
      f.onchange = async () => {
        const file = f.files[0];
        if (!file) return resolve(null);
        if (!/^image\//.test(file.type)) { toast("Lütfen bir görsel seçin", true); return resolve(null); }
        try { resolve(await uploadFile(file, maxSide)); } catch (e) { toast(e.message || "Yükleme başarısız", true); resolve(null); }
      };
      f.click();
    });
  }
  async function uploadFile(file, maxSide) {
    const bmp = await createImageBitmap(file);
    const k = Math.min(1, maxSide / Math.max(bmp.width, bmp.height));
    const c = h("canvas", { width: Math.round(bmp.width * k), height: Math.round(bmp.height * k) });
    const ctx = c.getContext("2d");
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(bmp, 0, 0, c.width, c.height);
    let dataUrl = c.toDataURL("image/webp", 0.85);
    if (!dataUrl.startsWith("data:image/webp")) dataUrl = c.toDataURL("image/jpeg", 0.88);
    toast("Görsel yükleniyor…");
    const r = await api("/api/upload", { method: "POST", body: JSON.stringify({ dataUrl }) });
    toast("Görsel yüklendi — kaydetmeyi unutmayın");
    return "/" + r.src;
  }
  const src = (s) => (s ? (s.startsWith("http") || s.startsWith("/") ? s : "/" + s) : "");
  const stored = (s) => (s && s.startsWith("/img/") ? s.slice(1) : s); // site göreli yol kullanır

  function imageField(obj, key, { label, square, maxSide } = {}) {
    const prev = h("div", { class: "prev" + (square ? " sq" : "") });
    const paint = () => { prev.style.backgroundImage = obj[key] ? `url("${src(obj[key])}")` : ""; prev.textContent = obj[key] ? "" : "Görsel yok"; urlIn.value = obj[key] || ""; };
    const urlIn = h("input", { placeholder: "veya görsel adresi (URL)", oninput: (e) => { obj[key] = e.target.value.trim(); mark(); paint(); } });
    const wrap = h("div", { class: "imgfield" }, prev,
      h("div", { style: { display: "grid", gap: "8px" } },
        label ? h("strong", { style: { fontSize: "13px" } }, label) : null,
        h("div", { class: "row" },
          h("button", { class: "btn sm", type: "button", onclick: async () => { wrap.classList.add("uploading"); const u = await pickImage(maxSide); wrap.classList.remove("uploading"); if (u) { obj[key] = stored(u); mark(); paint(); } } }, "📷 Fotoğraf yükle"),
          h("button", { class: "btn sm danger", type: "button", onclick: () => { obj[key] = ""; mark(); paint(); } }, "Kaldır")),
        urlIn));
    paint();
    return wrap;
  }

  /* ---------- API ---------- */
  async function api(url, opts = {}) {
    const r = await fetch(url, { credentials: "same-origin", ...opts, headers: { "Content-Type": "application/json", "X-Admin": "1", ...(opts.headers || {}) } });
    const j = await r.json().catch(() => ({}));
    if (r.status === 401 && url !== "/api/login") { showLogin(); throw new Error("Oturum süresi doldu, tekrar giriş yapın"); }
    if (!r.ok) throw new Error(j.error || "İşlem başarısız");
    return j;
  }
  async function load() {
    S = await api("/api/data");
    S.signature = (S.signature || []).map(String);
    dirty = false; $("#dirty").hidden = true; $("#save").disabled = true;
    render();
  }
  async function save() {
    if (!dirty) return;
    // basit doğrulama
    for (const c of S.categories) for (const it of c.items) {
      if (!(it.name?.tr || "").trim()) { toast(`"${c.title.tr}" içinde adı boş bir ürün var`, true); return; }
      if (!(it.price >= 0)) { toast(`"${it.name.tr}" fiyatı geçersiz`, true); return; }
    }
    $("#save").disabled = true;
    try {
      await api("/api/data", { method: "PUT", body: JSON.stringify(S) });
      dirty = false; $("#dirty").hidden = true;
      toast("Kaydedildi ✓ — site güncellendi");
    } catch (e) { $("#save").disabled = false; toast(e.message, true); }
  }

  /* ---------- Sekmeler ---------- */
  function render() {
    $("#tabTitle").textContent = TAB_TITLES[tab];
    document.querySelectorAll("#tabs button").forEach((b) => b.classList.toggle("on", b.dataset.tab === tab));
    const c = $("#content");
    c.replaceChildren(({ menu: viewMenu, settings: viewSettings, texts: viewTexts, images: viewImages, events: viewEvents, facts: viewFacts, backups: viewBackups })[tab]());
  }

  /* ===== MENÜ ===== */
  const uid = () => "n" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const move = (arr, i, d) => { const j = i + d; if (j < 0 || j >= arr.length) return false; [arr[i], arr[j]] = [arr[j], arr[i]]; mark(); return true; };

  function viewMenu() {
    if (catIdx >= S.categories.length) catIdx = 0;
    const cats = h("div", { class: "cat-list" },
      S.categories.map((c, i) => h("div", { class: "cat-item" + (i === catIdx ? " on" : "") + (c.hidden ? " off" : ""), onclick: () => { catIdx = i; itemQuery = ""; render(); } },
        h("span", { class: "nm" }, c.title.tr || "(adsız)"), h("span", { class: "ct" }, String(c.items.length)))),
      h("button", { class: "btn sm", style: { width: "100%", marginTop: "8px", justifyContent: "center" }, onclick: () => {
        S.categories.push({ id: uid(), title: { tr: "Yeni kategori", en: "", ru: "" }, hidden: false, promo: false, alcohol: false, items: [] });
        catIdx = S.categories.length - 1; mark(); render();
      } }, "+ Kategori ekle"));

    const c = S.categories[catIdx];
    if (!c) return h("div", { class: "menu-layout" }, cats, h("div", { class: "empty" }, "Kategori yok"));

    const catCard = h("div", { class: "card" },
      h("div", { class: "row", style: { marginBottom: "6px" } },
        h("h3", { style: { marginRight: "auto" } }, "Kategori ayarları"),
        h("button", { class: "btn sm icon", title: "Yukarı taşı", onclick: () => { if (move(S.categories, catIdx, -1)) { catIdx--; render(); } } }, "↑"),
        h("button", { class: "btn sm icon", title: "Aşağı taşı", onclick: () => { if (move(S.categories, catIdx, 1)) { catIdx++; render(); } } }, "↓"),
        h("button", { class: "btn sm danger", onclick: () => {
          if (!confirm(`"${c.title.tr}" kategorisi ve içindeki ${c.items.length} ürün silinsin mi?`)) return;
          S.categories.splice(catIdx, 1); catIdx = Math.max(0, catIdx - 1); mark(); render();
        } }, "Kategoriyi sil")),
      mlField(c, "title", { label: "Kategori adı" }),
      h("div", { class: "row", style: { marginTop: "12px", gap: "18px" } },
        checkbox(c, "hidden", "Sitede gizle", render),
        checkbox(c, "alcohol", "Alkollü içecek kategorisi (\"İçecek\" filtresinde görünür)"),
        checkbox(c, "promo", "Kampanya bölümünde göster")));

    const list = h("div");
    const paintItems = () => {
      const q = itemQuery.toLocaleLowerCase("tr");
      const rows = c.items.map((it, i) => ({ it, i })).filter(({ it }) => !q || JSON.stringify(it.name).toLocaleLowerCase("tr").includes(q));
      list.replaceChildren(...(rows.length ? rows.map(({ it, i }) => itemCard(c, it, i)) : [h("div", { class: "empty" }, "Bu kategoride ürün yok")]));
    };
    const toolbar = h("div", { class: "items-toolbar" },
      h("input", { placeholder: "Ürün ara…", value: itemQuery, oninput: (e) => { itemQuery = e.target.value; paintItems(); } }),
      h("button", { class: "btn primary", onclick: () => {
        c.items.unshift({ id: uid(), name: { tr: "Yeni ürün", en: "", ru: "" }, price: 0, desc: { tr: "", en: "", ru: "" }, img: "", badge: "", sub: null, tags: [], hidden: false, soldOut: false });
        itemQuery = ""; mark(); render();
      } }, "+ Ürün ekle"),
      h("span", { class: "muted" }, `${c.items.length} ürün · ★ = ana sayfada "İmza lezzetler"de göster`));
    paintItems();
    return h("div", { class: "menu-layout" }, cats, h("div", {}, catCard, toolbar, list));
  }

  function itemCard(c, it, i) {
    it.tags = it.tags || [];
    const ph = h("div", { class: "ph", title: "Fotoğraf yüklemek için tıklayın" });
    const paint = () => { ph.style.backgroundImage = it.img ? `url("${src(it.img)}")` : ""; ph.textContent = it.img ? "" : "📷 Fotoğraf ekle"; };
    paint();
    ph.onclick = async () => { ph.classList.add("uploading"); const u = await pickImage(1000); ph.classList.remove("uploading"); if (u) { it.img = stored(u); mark(); paint(); } };

    const isSig = () => S.signature.includes(it.id);
    const sigBtn = h("button", { class: "btn sm icon", title: "İmza lezzetlerde göster", onclick: () => {
      if (isSig()) S.signature = S.signature.filter((x) => x !== it.id); else S.signature.push(it.id);
      sigBtn.textContent = isSig() ? "★" : "☆"; mark();
    } }, isSig() ? "★" : "☆");

    const moveTo = h("select", { onchange: (e) => {
      const to = +e.target.value; if (to === catIdx) return;
      c.items.splice(i, 1); S.categories[to].items.unshift(it); mark(); toast(`"${it.name.tr}" → ${S.categories[to].title.tr}`); render();
    } }, S.categories.map((x, k) => h("option", { value: k, selected: k === catIdx }, "Kategori: " + x.title.tr)));

    const card = h("div", { class: "item" + (it.hidden ? " off" : "") },
      h("div", {}, ph, h("div", { class: "ph-actions" },
        it.img ? h("button", { class: "btn sm danger", onclick: () => { it.img = ""; mark(); paint(); } }, "Kaldır") : null)),
      h("div", {},
        h("div", { class: "top" },
          mlField(it, "name", { label: "Ürün adı" }),
          h("div", {}, h("p", { class: "field-title" }, "Fiyat (₺)"), h("div", { class: "price-in" }, input(it, "price", { type: "number", min: 0, step: 5 })))),
        h("div", { class: "meta" },
          checkbox(it, "soldOut", "Tükendi"),
          checkbox(it, "hidden", "Gizle", () => card.classList.toggle("off", it.hidden)),
          select(it, "badge", BADGES),
          Object.entries(TAGS).map(([k, l]) => h("label", { class: "check" }, h("input", { type: "checkbox", checked: it.tags.includes(k), onchange: (e) => {
            it.tags = e.target.checked ? [...new Set([...it.tags, k])] : it.tags.filter((x) => x !== k); mark();
          } }), l)),
          h("div", { class: "tools" },
            sigBtn,
            h("button", { class: "btn sm icon", title: "Yukarı", onclick: () => { if (move(c.items, i, -1)) render(); } }, "↑"),
            h("button", { class: "btn sm icon", title: "Aşağı", onclick: () => { if (move(c.items, i, 1)) render(); } }, "↓"),
            h("button", { class: "btn sm danger", onclick: () => { if (confirm(`"${it.name.tr}" silinsin mi?`)) { c.items.splice(i, 1); S.signature = S.signature.filter((x) => x !== it.id); mark(); render(); } } }, "Sil"))),
        h("details", { class: "more" },
          h("summary", {}, "Açıklama, alt grup, kategori…"),
          mlField(it, "desc", { label: "Açıklama / içerik", textarea: true, rows: 2 }),
          h("div", { class: "grid2", style: { marginTop: "6px" } },
            h("div", {}, h("p", { class: "field-title" }, "Alt grup (ör. 6cl, Şişe 70cl) — boş bırakılabilir"),
              h("input", { value: it.sub?.tr || "", oninput: (e) => { const v = e.target.value; it.sub = v ? { ...(it.sub || {}), tr: v } : null; mark(); } })),
            h("div", {}, h("p", { class: "field-title" }, "Başka kategoriye taşı"), moveTo)),
          h("div", { style: { marginTop: "8px" } }, h("p", { class: "field-title" }, "Görsel adresi (URL)"),
            h("input", { value: it.img || "", oninput: (e) => { it.img = e.target.value.trim(); mark(); paint(); } })))));
    return card;
  }

  /* ===== GENEL AYARLAR ===== */
  function viewSettings() {
    const st = S.settings;
    st.happyHour = st.happyHour || { enabled: true, start: 12, end: 19 };
    st.rates = st.rates || {};
    const hours = Object.fromEntries(Array.from({ length: 24 }, (_, i) => [i, String(i).padStart(2, "0") + ":00"]));
    const hourSel = (o, k) => h("select", { onchange: (e) => { o[k] = +e.target.value; mark(); } },
      Object.entries(hours).map(([v, l]) => h("option", { value: v, selected: +v === +o[k] }, l)));
    return h("div", {},
      h("div", { class: "card" }, h("h3", {}, "İletişim"),
        h("p", { class: "muted" }, "WhatsApp numarası siparişlerin ve rezervasyonların gideceği numaradır: ülke koduyla, boşluksuz (ör. 905321234567)."),
        h("div", { class: "grid3" },
          input(st, "whatsapp", { label: "WhatsApp numarası", ph: "905xxxxxxxxx" }),
          input(st, "phoneDisplay", { label: "Görünen telefon", ph: "+90 5xx xxx xx xx" }),
          input(st, "instagram", { label: "Instagram adresi", ph: "https://instagram.com/…" })),
        mlField(st, "address", { label: "Adres (Türkçe olan taksi kartında da gösterilir)" }),
        h("div", { class: "grid2", style: { marginTop: "10px" } },
          input(st, "lat", { label: "Enlem (yol tarifi)", type: "number", step: "any" }),
          input(st, "lng", { label: "Boylam (yol tarifi)", type: "number", step: "any" })),
        h("div", { class: "grid2", style: { marginTop: "10px" } },
          input(st, "mapQuery", { label: "Haritada aranacak işletme adı + adres", ph: "Belfast Irish Pub Liman, Atatürk Blv. …" }),
          input(st, "mapsUrl", { label: "Google Haritalar bağlantısı", ph: "https://maps.google.com/?cid=…" }))),
      h("div", { class: "card" }, h("h3", {}, "Shop"),
        h("p", { class: "muted" }, "Üst menüdeki \"Shop\" bağlantısının gideceği adres (interaktif mağaza). Boş bırakılırsa bağlantı gizlenir."),
        input(st, "shopUrl", { label: "Shop adresi", ph: "https://shop.siteniz.com" })),
      h("div", { class: "card" }, h("h3", {}, "Saatler"),
        h("div", { class: "grid4" },
          h("label", {}, "Açılış", hourSel(st, "openHour")),
          h("label", {}, "Kapanış", hourSel(st, "closeHour")),
          h("label", {}, "Happy Hour başlangıç", hourSel(st.happyHour, "start")),
          h("label", {}, "Happy Hour bitiş", hourSel(st.happyHour, "end"))),
        h("div", { class: "row", style: { marginTop: "12px" } }, checkbox(st.happyHour, "enabled", "Happy Hour bölümünü göster"))),
      h("div", { class: "card" }, h("h3", {}, "Fiyat & döviz"),
        h("p", { class: "muted" }, "Turistler için fiyatların yanında yaklaşık Euro / Sterlin / Dolar karşılığı gösterilir. Kurları buradan güncelleyin (1 ₺ = ?)."),
        h("div", { class: "grid4" },
          input(st.rates, "EUR", { label: "1 ₺ = € …", type: "number", step: "0.0001" }),
          input(st.rates, "GBP", { label: "1 ₺ = £ …", type: "number", step: "0.0001" }),
          input(st.rates, "USD", { label: "1 ₺ = $ …", type: "number", step: "0.0001" }),
          h("label", {}, "Son fiyat güncellemesi", h("div", { class: "row", style: { flexWrap: "nowrap" } },
            input(st, "priceUpdate", { ph: "gg.aa.yyyy" }),
            h("button", { class: "btn sm", onclick: (e) => { st.priceUpdate = new Date().toLocaleDateString("tr-TR"); e.target.previousSibling.value = st.priceUpdate; mark(); } }, "Bugün")))),
        h("div", { class: "row", style: { marginTop: "12px", gap: "18px" } },
          checkbox(st, "showConversion", "Yaklaşık döviz fiyatlarını göster"),
          checkbox(st, "showProductPhotos", "Menüde ürün fotoğraflarını göster (yalnızca işletmeye ait gerçek fotoğraflar doğrulandıysa açın)"),
          checkbox(st, "ageGate", "18+ yaş doğrulamasını göster"))));
  }

  /* ===== METİNLER ===== */
  function viewTexts() {
    const T = S.texts;
    const sec = (title, fields) => h("div", { class: "card" }, h("h3", {}, title), fields.map(([k, l, ta]) => mlField(T, k, { label: l, textarea: ta, rows: 3 })));
    return h("div", {},
      h("p", { class: "muted", style: { marginTop: 0 } }, "Sayfadaki ana metinler. Her alan için Türkçe, İngilizce ve Rusça yazın; boş bırakılan dilde Türkçe metin gösterilir."),
      sec("Giriş (hero)", [["heroEyebrow", "Üst satır"], ["heroTitle1", "Başlık 1. satır"], ["heroTitle2", "Başlık 2. satır (italik)"], ["heroLead", "Açıklama", true]]),
      sec("Hikâye", [["storyTitle1", "Başlık 1. satır"], ["storyTitle2", "Başlık 2. satır"], ["storyP1", "Paragraf 1", true], ["storyP2", "Paragraf 2", true]]),
      sec("Mekân", [["venueTitle1", "Başlık 1. satır"], ["venueTitle2", "Başlık 2. satır"], ["venueText", "Açıklama", true]]),
      sec("Happy Hour & rezervasyon", [["happyText", "Happy Hour açıklaması", true], ["reserveText", "Rezervasyon açıklaması", true]]),
      sec("Alt bilgi", [["footerNote", "Sorumlu tüketim notu", true]]));
  }

  /* ===== GÖRSELLER ===== */
  function viewImages() {
    const I = S.images;
    const gal = h("div");
    const paintGal = () => gal.replaceChildren(...(S.gallery.length ? S.gallery.map((g, i) => h("div", { class: "list-row" },
      h("div", { class: "ord" },
        h("button", { class: "btn sm icon", onclick: () => { if (move(S.gallery, i, -1)) paintGal(); } }, "↑"),
        h("button", { class: "btn sm icon", onclick: () => { if (move(S.gallery, i, 1)) paintGal(); } }, "↓")),
      h("div", {}, imageField(g, "src", { maxSide: 2000 }), mlField(g, "caption", { label: "Başlık" })),
      h("button", { class: "btn sm danger", onclick: () => { if (confirm("Bu fotoğraf galeriden kaldırılsın mı?")) { S.gallery.splice(i, 1); mark(); paintGal(); } } }, "Sil"))) : [h("div", { class: "empty" }, "Galeri boş")]));
    S.gallery = S.gallery || [];
    paintGal();
    return h("div", {},
      h("div", { class: "card" }, h("h3", {}, "Ana görseller"),
        h("p", { class: "muted" }, "Yüklenen fotoğraflar otomatik küçültülür ve WEBP formatına çevrilir."),
        h("div", { class: "grid2" },
          imageField(I, "hero", { label: "Giriş (hero) arka planı", maxSide: 2400 }),
          imageField(I, "logo", { label: "Logo", square: true, maxSide: 512 }),
          imageField(I, "story1", { label: "Hikâye — büyük kare", maxSide: 1600 }),
          imageField(I, "story2", { label: "Hikâye — küçük kare", maxSide: 1200 }),
          imageField(I, "happyHour", { label: "Happy Hour afişi", maxSide: 1600 }))),
      h("div", { class: "card" },
        h("div", { class: "row" }, h("h3", { style: { marginRight: "auto" } }, "Mekân galerisi"),
          h("button", { class: "btn primary", onclick: async () => { const u = await pickImage(2000); if (u) { S.gallery.push({ src: stored(u), caption: { tr: "", en: "", ru: "" } }); mark(); paintGal(); } } }, "+ Fotoğraf ekle")),
        h("p", { class: "muted" }, "İlk fotoğraf büyük, ikincisi dikey gösterilir."),
        gal));
  }

  /* ===== ETKİNLİKLER ===== */
  function viewEvents() {
    S.events = S.events || [];
    const types = { sport: "⚽ Maç / spor", music: "🎵 Müzik", deal: "🏷️ Kampanya", star: "⭐ Diğer", kid: "👶 Aile" };
    return h("div", {},
      h("div", { class: "row", style: { marginBottom: "14px" } },
        h("p", { class: "muted", style: { margin: 0, marginRight: "auto" } }, "Maç yayınları, canlı müzik, quiz geceleri… Turistlerin en çok baktığı bölümlerden biri."),
        h("button", { class: "btn primary", onclick: () => { S.events.unshift({ id: uid(), type: "sport", day: { tr: "", en: "", ru: "" }, title: { tr: "Yeni etkinlik", en: "", ru: "" }, desc: { tr: "", en: "", ru: "" }, hidden: false }); mark(); render(); } }, "+ Etkinlik ekle")),
      S.events.length ? S.events.map((e, i) => h("div", { class: "list-row" },
        h("div", { class: "ord" },
          h("button", { class: "btn sm icon", onclick: () => { if (move(S.events, i, -1)) render(); } }, "↑"),
          h("button", { class: "btn sm icon", onclick: () => { if (move(S.events, i, 1)) render(); } }, "↓")),
        h("div", {},
          h("div", { class: "row" }, h("label", { style: { width: "200px" } }, "Tür", select(e, "type", types)), checkbox(e, "hidden", "Gizle")),
          mlField(e, "day", { label: "Gün / saat (ör. Her Cumartesi 21:00)" }),
          mlField(e, "title", { label: "Başlık" }),
          mlField(e, "desc", { label: "Açıklama", textarea: true, rows: 2 })),
        h("button", { class: "btn sm danger", onclick: () => { if (confirm("Etkinlik silinsin mi?")) { S.events.splice(i, 1); mark(); render(); } } }, "Sil"))) : h("div", { class: "empty" }, "Etkinlik yok"));
  }

  /* ===== BİLMENİZ GEREKENLER ===== */
  function viewFacts() {
    S.facts = S.facts || [];
    return h("div", {},
      h("div", { class: "row", style: { marginBottom: "14px" } },
        h("p", { class: "muted", style: { margin: 0, marginRight: "auto" } }, "Girişin hemen altındaki şerit: kart geçiyor mu, Wi-Fi var mı, maç yayını var mı… Sadece doğru bilgileri yazın."),
        h("button", { class: "btn primary", onclick: () => { S.facts.push({ icon: "star", text: { tr: "", en: "", ru: "" } }); mark(); render(); } }, "+ Madde ekle")),
      S.facts.map((f, i) => h("div", { class: "list-row" },
        h("div", { class: "ord" },
          h("button", { class: "btn sm icon", onclick: () => { if (move(S.facts, i, -1)) render(); } }, "↑"),
          h("button", { class: "btn sm icon", onclick: () => { if (move(S.facts, i, 1)) render(); } }, "↓")),
        h("div", {}, h("label", { style: { width: "220px" } }, "Simge", select(f, "icon", ICONS)), mlField(f, "text", { label: "Metin" })),
        h("button", { class: "btn sm danger", onclick: () => { S.facts.splice(i, 1); mark(); render(); } }, "Sil"))));
  }

  /* ===== YEDEKLER ===== */
  function viewBackups() {
    const box = h("div", { class: "card" }, h("h3", {}, "Otomatik yedekler"),
      h("p", { class: "muted" }, "Her kayıttan önce önceki hâl otomatik yedeklenir (son 30 kayıt). Yanlış bir değişikliği geri almak için yedeği geri yükleyin."),
      h("p", { class: "muted" }, "Yükleniyor…"));
    api("/api/backups").then(({ backups }) => {
      box.lastChild.replaceWith(backups.length ? h("div", {}, backups.map((f) => {
        const m = f.match(/site-(\d{4})-(\d\d)-(\d\d)T(\d\d)-(\d\d)-(\d\d)/);
        const when = m ? new Date(Date.UTC(+m[1], m[2] - 1, +m[3], +m[4], +m[5], +m[6])).toLocaleString("tr-TR") : f;
        return h("div", { class: "row", style: { padding: "8px 0", borderBottom: "1px solid var(--line)" } },
          h("span", { style: { marginRight: "auto" } }, when),
          h("button", { class: "btn sm", onclick: async () => {
            if (dirty && !confirm("Kaydedilmemiş değişiklikleriniz kaybolacak. Devam edilsin mi?")) return;
            if (!confirm(`${when} tarihli yedek geri yüklensin mi? Şu anki hâl de yedeklenir.`)) return;
            try { await api("/api/restore", { method: "POST", body: JSON.stringify({ file: f }) }); await load(); toast("Yedek geri yüklendi"); } catch (e) { toast(e.message, true); }
          } }, "Geri yükle"));
      })) : h("p", { class: "muted" }, "Henüz yedek yok — ilk kayıttan sonra oluşur."));
    }).catch((e) => toast(e.message, true));
    return box;
  }

  /* ---------- Giriş / başlatma ---------- */
  function showLogin() { $("#app").hidden = true; $("#login").hidden = false; $("#pw").focus(); }
  async function boot() {
    const { authed } = await api("/api/me");
    if (!authed) return showLogin();
    $("#login").hidden = true; $("#app").hidden = false;
    await load();
  }
  $("#loginForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    $("#loginErr").textContent = "";
    try { await api("/api/login", { method: "POST", body: JSON.stringify({ password: $("#pw").value }) }); $("#pw").value = ""; boot(); }
    catch (err) { $("#loginErr").textContent = err.message; }
  });
  $("#logout").addEventListener("click", async () => {
    if (dirty && !confirm("Kaydedilmemiş değişiklikler var. Yine de çıkılsın mı?")) return;
    await api("/api/logout", { method: "POST" }).catch(() => {}); dirty = false; showLogin();
  });
  $("#tabs").addEventListener("click", (e) => { const b = e.target.closest("[data-tab]"); if (b) { tab = b.dataset.tab; render(); window.scrollTo(0, 0); } });
  $("#save").addEventListener("click", save);
  addEventListener("keydown", (e) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") { e.preventDefault(); save(); } });
  addEventListener("beforeunload", (e) => { if (dirty) { e.preventDefault(); e.returnValue = ""; } });

  boot().catch((e) => toast(e.message, true));
})();
