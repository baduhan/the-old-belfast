(() => {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const LANGS = [["tr", "TR"], ["en", "EN"], ["ru", "RU"]];
  const ICONS = { tv: "📺 TV / maç", card: "💳 Kart", wifi: "📶 Wi-Fi", lang: "🌐 Dil", sun: "☀️ Bahçe/teras", smoke: "🚭 Sigara", music: "🎵 Müzik", sport: "⚽ Spor", deal: "🏷️ Kampanya", star: "⭐ Genel", pet: "🐾 Evcil hayvan", kid: "👶 Çocuk" };
  const BADGES = { "": "Rozet yok", new: "Yeni", barman: "Barmen önerisi" };
  const TAGS = { veg: "🌿 Vejetaryen", spicy: "🌶 Acı", gf: "GF Glutensiz" };
  const TAB_TITLES = { menu: "Menü & Ürünler", shop: "Shop Yönetimi", locations: "Lokasyon Yönetimi", franchise: "Franchise Sayfası", apps: "Franchise Başvuruları", notify: "Bildirim Ayarları", settings: "Genel Ayarlar", texts: "Sayfa Metinleri", images: "Görseller & Galeri", events: "Etkinlikler", facts: "Bilmeniz Gerekenler", backups: "Yedekler" };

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
      type: opts.textarea ? null : opts.type || "text", value: obj[key] ?? "", placeholder: opts.ph || "", rows: opts.textarea ? opts.rows || 3 : null,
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
  let lastDims = null; // son yüklenen görselin gerçek boyutu (shop noktaları için)
  async function uploadFile(file, maxSide) {
    const bmp = await createImageBitmap(file);
    const k = Math.min(1, maxSide / Math.max(bmp.width, bmp.height));
    const c = h("canvas", { width: Math.round(bmp.width * k), height: Math.round(bmp.height * k) });
    lastDims = { w: c.width, h: c.height };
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
    for (const l of S.locations || []) {
      if (!(l.name?.tr || "").trim()) { toast("Türkçe adı boş bir şube var", true); return; }
      for (const k of ["lat", "lng"]) if (l[k] !== null && l[k] !== "" && !isFinite(+l[k])) { toast(`"${l.name.tr}" koordinatı geçersiz`, true); return; }
    }
    if (S.shop) for (const p of S.shop.products) {
      if (!(p.name?.tr || "").trim()) { toast("Shop'ta Türkçe adı boş bir ürün var", true); return; }
      if (!(typeof p.price === "number" && p.price >= 0)) { toast(`Shop: "${p.name.tr}" fiyatı geçersiz`, true); return; }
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
    c.replaceChildren(({ menu: viewMenu, shop: viewShop, locations: viewLocations, franchise: viewFranchise, apps: viewApps, notify: viewNotify, settings: viewSettings, texts: viewTexts, images: viewImages, events: viewEvents, facts: viewFacts, backups: viewBackups })[tab]());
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

  /* ===== SHOP YÖNETİMİ ===== */
  let shopSel = "overview";
  const peSel = {};        // nokta editöründe seçili öğe (editör anahtarı → öğe id)
  const langTab = {};      // ürün kartında açık dil sekmesi
  const PHONE = { w: 390, h: 720 }; // tipik telefonda yakın plan alanı (CSS px)
  const MIN_GAP = 44;      // telefonda iki nokta arası en az mesafe (parmak boyu)
  const clamp01 = (v) => Math.min(1, Math.max(0, v));
  const shopUid = (p) => p + "-" + Date.now().toString(36).slice(-4) + Math.random().toString(36).slice(2, 5);
  const zonesSorted = () => S.shop.zones.slice().sort((a, b) => a.order - b.order);
  const zoneProducts = (zid) => S.shop.products.filter((p) => p.zone === zid).sort((a, b) => a.order - b.order);
  const renumber = (list) => list.forEach((x, i) => (x.order = i + 1));
  const fresh = (pt, photo) => !!(pt && photo && pt.src === photo.src);
  const stale = (pt, photo) => !!(pt && (!photo || pt.src !== photo.src));
  const swapOrder = (list, i, d) => { const j = i + d; if (j < 0 || j >= list.length) return false; [list[i], list[j]] = [list[j], list[i]]; renumber(list); mark(); return true; };

  /* Fotoğraf yükleme alanı: {src,w,h} saklar; önizleme oranı bozmadan (contain) */
  function photoField(obj, key, { label, hint, maxSide, portrait, onchange }) {
    const prev = h("div", { class: "sp-prev" + (portrait ? " tall" : "") });
    const info = h("p", { class: "hint" });
    const paint = () => {
      const p = obj[key];
      prev.style.backgroundImage = p ? `url("${src(p.src)}")` : "";
      prev.textContent = p ? "" : "Fotoğraf yok";
      const warn = p && portrait && p.w > p.h ? " ⚠ Bu fotoğraf yatay — mobil için dikey (4:5 veya 9:16) yükleyin." : p && !portrait && p.h > p.w ? " ⚠ Bu fotoğraf dikey — masaüstü için yatay (16:9) önerilir." : "";
      info.textContent = (p ? `${p.w} × ${p.h} px.` : "") + warn;
      info.classList.toggle("warn", !!warn);
    };
    const wrap = h("div", { class: "sp-field" }, prev,
      h("div", { style: { display: "grid", gap: "8px", alignContent: "start" } },
        h("strong", { style: { fontSize: "13px" } }, label),
        h("p", { class: "hint", style: { margin: 0 } }, hint),
        h("div", { class: "row" },
          h("button", { class: "btn sm", type: "button", onclick: async () => {
            wrap.classList.add("uploading"); const u = await pickImage(maxSide); wrap.classList.remove("uploading");
            if (u) { obj[key] = { src: stored(u), w: lastDims.w, h: lastDims.h }; mark(); paint(); onchange && onchange(); }
          } }, obj[key] ? "📷 Değiştir" : "📷 Fotoğraf yükle"),
          obj[key] ? h("button", { class: "btn sm danger", type: "button", onclick: () => {
            if (!confirm("Fotoğraf kaldırılsın mı? Bu fotoğrafa bağlı ürün noktaları yeniden yerleştirilmelidir.")) return;
            obj[key] = null; mark(); paint(); onchange && onchange();
          } }, "Kaldır") : null),
        info));
    paint();
    return wrap;
  }

  /* Telefonda bu noktalar nasıl görünür? (shop ile aynı hesap: fotoğraf ekranı kaplar, yatayda noktaların ortasına hizalanır) */
  function phoneCheck(photo, pts) {
    const k = Math.max(PHONE.w / photo.w, PHONE.h / photo.h);
    const W = photo.w * k, H = photo.h * k;
    const px = pts.map((p) => ({ ...p, X: p.x * W, Y: p.y * H }));
    const warns = [];
    for (let i = 0; i < px.length; i++) for (let j = i + 1; j < px.length; j++) {
      const d = Math.hypot(px[i].X - px[j].X, px[i].Y - px[j].Y);
      if (d < MIN_GAP) warns.push(`"${px[i].label}" ile "${px[j].label}" telefonda çok yakın (${Math.round(d)} px, en az ${MIN_GAP}). Shop bunları biraz ayırır; yine de aralarını açmanız önerilir.`);
    }
    let rect = null;
    if (px.length) {
      const xs = px.map((p) => p.X), ys = px.map((p) => p.Y);
      const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
      const left = Math.min(Math.max(cx - PHONE.w / 2, 0), W - PHONE.w), top = Math.min(Math.max(cy - PHONE.h / 2, 0), H - PHONE.h);
      rect = { x: left / W, y: top / H, w: PHONE.w / W, h: PHONE.h / H };
      const pad = 26;
      px.forEach((p) => { if (p.X < left + pad || p.X > left + PHONE.w - pad || p.Y < top + pad || p.Y > top + PHONE.h - pad) warns.push(`"${p.label}" telefonda ekranın kenarına çok yakın ya da dışında kalıyor. Diğer noktalara yaklaştırın.`); });
    }
    return { warns, rect };
  }

  /* Tıkla / sürükle nokta editörü. items: [{id,label,get(),set(v)}] */
  function pointEditor({ edKey, photo, items, phone, onChange }) {
    if (!photo) return h("div", { class: "empty", style: { padding: "26px" } }, "Önce bu görünüm için fotoğraf yükleyin.");
    const box = h("div", { class: "pe" + (phone ? " phone" : "") });
    box.style.aspectRatio = `${photo.w} / ${photo.h}`;
    box.append(h("img", { src: src(photo.src), alt: "", draggable: false }));
    const layer = h("div", { class: "pe-layer" });
    const safe = h("div", { class: "pe-safe", hidden: true }, h("span", {}, "telefon ekranı"));
    box.append(safe, layer);
    const chips = h("div", { class: "pe-chips" });
    const warnBox = h("div", { class: "pe-warns" });
    if (!items.some((it) => it.id === peSel[edKey])) peSel[edKey] = (items.find((it) => !fresh(it.get(), photo)) || items[0] || {}).id;
    const frac = (e) => { const r = box.getBoundingClientRect(); return { x: clamp01((e.clientX - r.left) / r.width), y: clamp01((e.clientY - r.top) / r.height) }; };
    const round = (v) => Math.round(v * 10000) / 10000;
    const place = (it, f) => it.set({ x: round(f.x), y: round(f.y), src: photo.src });

    function paint() {
      layer.replaceChildren(...items.map((it, i) => {
        const v = it.get();
        if (!fresh(v, photo)) return null;
        const dot = h("div", { class: "pe-dot" + (peSel[edKey] === it.id ? " on" : ""), title: it.label, style: { left: v.x * 100 + "%", top: v.y * 100 + "%" } }, String(i + 1));
        dot.addEventListener("pointerdown", (e) => {
          e.preventDefault(); e.stopPropagation();
          dot.setPointerCapture(e.pointerId);
          if (peSel[edKey] !== it.id) { peSel[edKey] = it.id; paintChips(); layer.querySelectorAll(".pe-dot").forEach((d) => d.classList.toggle("on", d === dot)); }
          const mv = (ev) => { const f = frac(ev); place(it, f); dot.style.left = f.x * 100 + "%"; dot.style.top = f.y * 100 + "%"; };
          const up = () => { dot.removeEventListener("pointermove", mv); dot.removeEventListener("pointerup", up); dot.removeEventListener("pointercancel", up); mark(); paint(); onChange && onChange(); };
          dot.addEventListener("pointermove", mv); dot.addEventListener("pointerup", up); dot.addEventListener("pointercancel", up);
        });
        return dot;
      }));
      paintChips();
      const placed = items.filter((it) => fresh(it.get(), photo)).map((it) => ({ label: it.label, ...it.get() }));
      const warns = [];
      if (phone) {
        const pc = phoneCheck(photo, placed);
        warns.push(...pc.warns);
        safe.hidden = !pc.rect;
        if (pc.rect) Object.assign(safe.style, { left: pc.rect.x * 100 + "%", top: pc.rect.y * 100 + "%", width: pc.rect.w * 100 + "%", height: pc.rect.h * 100 + "%" });
      }
      const st = items.filter((it) => stale(it.get(), photo));
      if (st.length) warns.unshift(`${st.length} noktanın konumu eski fotoğrafa ait ve Shop'ta gösterilmiyor: ${st.map((x) => x.label).join(", ")}. Yeniden yerleştirin.`);
      warnBox.replaceChildren(...warns.map((w) => h("p", { class: "warn" }, "⚠ " + w)));
    }
    function paintChips() {
      chips.replaceChildren(...items.map((it, i) => {
        const v = it.get();
        const state = fresh(v, photo) ? "ok" : stale(v, photo) ? "stale" : "none";
        return h("button", { type: "button", class: `pe-chip ${state}` + (peSel[edKey] === it.id ? " on" : ""), onclick: () => { peSel[edKey] = it.id; paint(); } },
          h("b", {}, String(i + 1)), it.label, h("small", {}, state === "ok" ? "✓ yerleşti" : state === "stale" ? "⚠ yeniden yerleştir" : "yerleştirilmedi"));
      }));
      const cur = items.find((it) => it.id === peSel[edKey]);
      if (cur && cur.get()) chips.append(h("button", { type: "button", class: "btn sm danger", onclick: () => { cur.set(null); mark(); paint(); onChange && onChange(); } }, "Seçilinin noktasını kaldır"));
    }
    box.addEventListener("click", (e) => {
      if (e.target.closest(".pe-dot")) return;
      const it = items.find((x) => x.id === peSel[edKey]);
      if (!it) return toast("Önce aşağıdan bir öğe seçin", true);
      place(it, frac(e)); mark();
      const next = items.find((x) => !fresh(x.get(), photo)); // sıradaki yerleşmemiş öğeye geç
      if (next) peSel[edKey] = next.id;
      paint(); onChange && onChange();
    });
    paint();
    return h("div", { class: "pe-wrap" + (phone ? " phone" : "") }, box,
      h("div", { class: "pe-side" }, h("p", { class: "hint", style: { marginTop: 0 } }, "Öğeyi seçin, fotoğrafta ürünün üstüne tıklayın. Noktaları sürükleyerek taşıyabilirsiniz." + (phone ? " Kesikli çerçeve, telefonda ilk açılışta görünen alandır." : "")), chips, warnBox));
  }

  /* Dil sekmeli çok dilli alan grubu (ürün kartı) */
  function langTabs(p) {
    const cur = langTab[p.id] || "tr";
    const body = h("div", { class: "lt-body" });
    const missing = (l) => l !== "tr" && (!p.name[l] || !p.subtitle[l] || !p.description[l] || !(p.details[l] || []).length);
    const tabs = h("div", { class: "lt-tabs" }, LANGS.map(([l, L]) => h("button", { type: "button", class: "lt" + (l === cur ? " on" : ""), onclick: () => { langTab[p.id] = l; body.replaceWith(langTabs(p)); } },
      L, missing(l) ? h("i", { title: "Eksik çeviri — boş alanlarda Türkçe gösterilir" }, "•") : null)));
    const fld = (key, label, ta) => h("label", {}, label, h(ta ? "textarea" : "input", { value: p[key][cur] || "", rows: 3, placeholder: cur === "tr" ? "" : "Boşsa Türkçe gösterilir: " + (p[key].tr || ""), oninput: (e) => { p[key][cur] = e.target.value; mark(); } }));
    body.append(tabs,
      h("div", { class: "grid2" }, fld("name", cur === "tr" ? "Ürün adı (zorunlu)" : "Ürün adı"), fld("subtitle", "Kısa alt başlık")),
      fld("description", "Açıklama", true),
      h("label", {}, "Detaylar — her satıra bir madde", h("textarea", { rows: 3, value: (p.details[cur] || []).join("\n"), placeholder: cur === "tr" ? "56 cl · kurşunsuz cam" : "Boşsa Türkçe maddeler gösterilir",
        oninput: (e) => { p.details[cur] = e.target.value.split("\n").map((s) => s.trim()).filter(Boolean); mark(); } })));
    return body;
  }

  function shopProductCard(z, p, i, list) {
    const ph = h("div", { class: "ph", title: "Ürün fotoğrafı yüklemek için tıklayın (kare veya 4:5 önerilir)" });
    const paint = () => { ph.style.backgroundImage = p.image ? `url("${src(p.image)}")` : ""; ph.textContent = p.image ? "" : "📷 Ürün fotoğrafı ekle"; };
    paint();
    ph.onclick = async () => { ph.classList.add("uploading"); const u = await pickImage(1400); ph.classList.remove("uploading"); if (u) { p.image = stored(u); mark(); paint(); render(); } };
    const posState = (pt, photo, lbl) => h("span", { class: "pill " + (fresh(pt, photo) ? "ok" : stale(pt, photo) ? "warn" : "") }, lbl + ": " + (fresh(pt, photo) ? "✓" : stale(pt, photo) ? "yeniden yerleştir" : "yok"));
    const card = h("div", { class: "item" + (p.hidden ? " off" : ""), id: "sp-" + p.id },
      h("div", {}, ph, h("div", { class: "ph-actions" },
        p.image ? h("button", { class: "btn sm danger", onclick: () => { p.image = ""; mark(); render(); } }, "Kaldır") : null),
        h("p", { class: "hint" }, p.image ? "" : p.art ? "Fotoğraf yokken temsili çizim gösterilir." : "Fotoğraf yokken \"fotoğraf yakında\" gösterilir.")),
      h("div", {},
        h("div", { class: "row", style: { marginBottom: "6px" } },
          h("strong", { style: { marginRight: "auto" } }, `${i + 1}. ${p.name.tr || "(adsız)"}`),
          posState(p.pos, z.desktop, "Masaüstü nokta"), posState(p.posM, z.mobile, "Mobil nokta")),
        langTabs(p),
        h("div", { class: "meta" },
          h("label", { style: { width: "150px" } }, "Fiyat (₺)", h("div", { class: "price-in" }, input(p, "price", { type: "number", min: 0, step: 5 }))),
          h("label", { style: { width: "220px" } }, "Alan", h("select", { onchange: (e) => {
            const to = e.target.value; if (to === p.zone) return;
            p.zone = to; p.pos = null; p.posM = null; // yeni alanın fotoğrafında konumu yok
            p.order = zoneProducts(to).length + 1; renumber(zoneProducts(z.id)); mark();
            toast(`"${p.name.tr}" taşındı — yeni alanda noktasını yerleştirin`); render();
          } }, zonesSorted().map((x) => h("option", { value: x.id, selected: x.id === p.zone }, x.title.tr || x.id)))),
          checkbox(p, "hidden", "Shop'ta gizle", () => card.classList.toggle("off", p.hidden)),
          h("div", { class: "tools" },
            h("button", { class: "btn sm icon", title: "Yukarı", onclick: () => { if (swapOrder(list, i, -1)) render(); } }, "↑"),
            h("button", { class: "btn sm icon", title: "Aşağı", onclick: () => { if (swapOrder(list, i, 1)) render(); } }, "↓"),
            h("button", { class: "btn sm danger", onclick: () => {
              if (!confirm(`"${p.name.tr}" Shop'tan silinsin mi? (Müşterilerin sepetindeyse sepetten otomatik düşer.)`)) return;
              S.shop.products.splice(S.shop.products.indexOf(p), 1); renumber(zoneProducts(z.id)); mark(); render();
            } }, "Sil")))));
    return card;
  }

  function viewShop() {
    const sh = S.shop;
    const zs = zonesSorted();
    if (shopSel !== "overview" && !zs.some((z) => z.id === shopSel)) shopSel = "overview";
    const side = h("div", { class: "cat-list" },
      h("div", { class: "cat-item" + (shopSel === "overview" ? " on" : ""), onclick: () => { shopSel = "overview"; render(); } }, h("span", { class: "nm" }, "🏠 Ana sahne"), h("span", { class: "ct" }, "")),
      h("p", { class: "hint", style: { margin: "10px 10px 4px" } }, "Alanlar"),
      zs.map((z) => h("div", { class: "cat-item" + (shopSel === z.id ? " on" : "") + (z.hidden ? " off" : ""), onclick: () => { shopSel = z.id; render(); } },
        h("span", { class: "nm" }, z.title.tr || "(adsız)"), h("span", { class: "ct" }, String(zoneProducts(z.id).length)))),
      h("button", { class: "btn sm", style: { width: "100%", marginTop: "8px", justifyContent: "center" }, onclick: () => {
        const z = { id: shopUid("z"), order: zs.length + 1, hidden: false, title: { tr: "Yeni alan", en: "", ru: "" }, subtitle: { tr: "", en: "", ru: "" }, desktop: null, mobile: null, spot: null, spotM: null };
        sh.zones.push(z); shopSel = z.id; mark(); render();
      } }, "+ Alan ekle"),
      h("p", { class: "hint", style: { margin: "12px 10px 4px" } }, `${sh.products.length} ürün · ${sh.products.filter((p) => !p.hidden).length} görünür`));

    let main;
    if (shopSel === "overview") {
      const zoneItems = (key) => zs.map((z) => ({ id: z.id, label: z.title.tr || z.id, get: () => z[key], set: (v) => (z[key] = v) }));
      main = h("div", {},
        h("div", { class: "card" }, h("h3", {}, "Ana sahne"),
          h("p", { class: "muted" }, "Shop açıldığında görünen genel mekân fotoğrafı. Alanları bu fotoğrafın üzerine yerleştirirsiniz; ziyaretçi tıklayınca kamera o noktaya yaklaşır. Fotoğrafta yeri olmayan alanlar yalnızca üstteki sekmelerden açılır."),
          h("div", { class: "sp-photos" },
            photoField(sh.overview, "desktop", { label: "Masaüstü fotoğrafı", hint: "Yatay · 16:9 veya daha geniş önerilir · en az 1920 px genişlik", maxSide: 2400, onchange: render }),
            photoField(sh.overview, "mobile", { label: "Mobil fotoğrafı (ayrı dikey kare)", hint: "Dikey · 9:16 veya 4:5 · en az 1080 px genişlik. Masaüstü fotoğrafı mobilde kırpılarak kullanılmaz.", maxSide: 2048, portrait: true, onchange: render }))),
        h("div", { class: "card" }, h("h3", {}, "Alanların yeri — masaüstü"),
          pointEditor({ edKey: "ov-d", photo: sh.overview.desktop, items: zoneItems("spot") })),
        h("div", { class: "card" }, h("h3", {}, "Alanların yeri — mobil"),
          pointEditor({ edKey: "ov-m", photo: sh.overview.mobile, items: zoneItems("spotM"), phone: true })));
    } else {
      const z = zs.find((x) => x.id === shopSel);
      const zi = zs.indexOf(z);
      const list = zoneProducts(z.id);
      const pItems = (key) => list.map((p) => ({ id: p.id, label: p.name.tr || p.id, get: () => p[key], set: (v) => (p[key] = v) }));
      main = h("div", {},
        h("div", { class: "card" },
          h("div", { class: "row", style: { marginBottom: "6px" } },
            h("h3", { style: { marginRight: "auto" } }, "Alan ayarları"),
            h("button", { class: "btn sm icon", title: "Sekmelerde sola", onclick: () => { if (swapOrder(zs, zi, -1)) render(); } }, "↑"),
            h("button", { class: "btn sm icon", title: "Sekmelerde sağa", onclick: () => { if (swapOrder(zs, zi, 1)) render(); } }, "↓"),
            h("button", { class: "btn sm danger", onclick: () => {
              if (list.length) return toast(`Bu alanda ${list.length} ürün var. Önce ürünleri başka alana taşıyın veya silin.`, true);
              if (!confirm(`"${z.title.tr}" alanı silinsin mi?`)) return;
              sh.zones.splice(sh.zones.indexOf(z), 1); renumber(zonesSorted()); shopSel = "overview"; mark(); render();
            } }, "Alanı sil")),
          mlField(z, "title", { label: "Alan adı (sekmede görünür)" }),
          mlField(z, "subtitle", { label: "Alt başlık" }),
          h("div", { class: "row", style: { marginTop: "12px" } }, checkbox(z, "hidden", "Shop'ta gizle (ürünleriyle birlikte)", render))),
        h("div", { class: "card" }, h("h3", {}, "Alan fotoğrafları"),
          h("p", { class: "muted" }, "Ürünlerin gerçekte durduğu yerin fotoğrafı. Masaüstü ve mobil için ayrı fotoğraf yükleyin; fotoğraf değişirse o fotoğraftaki ürün noktaları yeniden yerleştirilmelidir. Fotoğraf yoksa ürünler bu alanda düzenli bir liste olarak gösterilir."),
          h("div", { class: "sp-photos" },
            photoField(z, "desktop", { label: "Masaüstü sahne fotoğrafı", hint: "Yatay · 16:9 önerilir (ör. 1920 × 1080)", maxSide: 2400, onchange: render }),
            photoField(z, "mobile", { label: "Mobil dikey fotoğraf", hint: "Dikey · 9:16 (ör. 1080 × 1920) veya 4:5 (1080 × 1350)", maxSide: 2048, portrait: true, onchange: render }))),
        list.length ? h("div", { class: "card" }, h("h3", {}, "Ürün noktaları — masaüstü"),
          pointEditor({ edKey: z.id + "-d", photo: z.desktop, items: pItems("pos") })) : null,
        list.length ? h("div", { class: "card" }, h("h3", {}, "Ürün noktaları — mobil"),
          pointEditor({ edKey: z.id + "-m", photo: z.mobile, items: pItems("posM"), phone: true })) : null,
        h("div", { class: "items-toolbar" },
          h("h3", { style: { margin: 0, marginRight: "auto", fontSize: "1.35rem" } }, `Ürünler (${list.length})`),
          h("button", { class: "btn primary", onclick: () => {
            const p = { id: shopUid("p"), zone: z.id, order: list.length + 1, hidden: false, price: 0, image: "", art: "",
              name: { tr: "Yeni ürün", en: "", ru: "" }, subtitle: { tr: "", en: "", ru: "" }, description: { tr: "", en: "", ru: "" }, details: { tr: [], en: [], ru: [] }, pos: null, posM: null };
            sh.products.push(p); mark(); render();
            requestAnimationFrame(() => document.getElementById("sp-" + p.id)?.scrollIntoView({ block: "center" }));
          } }, "+ Ürün ekle")),
        list.length ? list.map((p, i) => shopProductCard(z, p, i, list)) : h("div", { class: "empty" }, "Bu alanda ürün yok"));
    }
    return h("div", { class: "menu-layout" }, side, main);
  }

  /* ===== LOKASYON YÖNETİMİ ===== */
  let locSel = null;
  const slugify = (s) => String(s || "").toLocaleLowerCase("tr").replace(/ı/g, "i").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);
  /* Google Haritalar bağlantısından koordinat çıkar (…/@36.85,30.61,17z veya !3d36.85!4d30.61) */
  const coordsFromUrl = (u) => {
    const m = /!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/.exec(u) || /@(-?\d+\.\d+),(-?\d+\.\d+)/.exec(u) || /[?&](?:q|ll|query|destination)=(-?\d+\.\d+),\s*(-?\d+\.\d+)/.exec(u);
    return m ? { lat: +m[1], lng: +m[2] } : null;
  };
  function numInput(obj, key, label, ph) {
    return h("label", {}, label, h("input", { type: "text", inputMode: "decimal", value: obj[key] ?? "", placeholder: ph || "",
      oninput: (e) => { const v = e.target.value.trim().replace(",", "."); obj[key] = v === "" ? null : isFinite(+v) ? +v : v; mark(); } }));
  }
  function galleryField(l) {
    const box = h("div", { class: "gal-grid" });
    const paint = () => box.replaceChildren(
      ...l.gallery.map((g, i) => h("div", { class: "gal-it" },
        h("div", { class: "gal-ph", style: { backgroundImage: `url("${src(g.src)}")` } }),
        h("div", { class: "row", style: { gap: "4px" } },
          h("button", { class: "btn sm icon", type: "button", title: "Sola", onclick: () => { if (move(l.gallery, i, -1)) paint(); } }, "←"),
          h("button", { class: "btn sm icon", type: "button", title: "Sağa", onclick: () => { if (move(l.gallery, i, 1)) paint(); } }, "→"),
          h("button", { class: "btn sm danger", type: "button", onclick: () => { if (confirm("Fotoğraf galeriden kaldırılsın mı?")) { l.gallery.splice(i, 1); mark(); paint(); } } }, "Sil")))),
      h("button", { class: "gal-add", type: "button", onclick: async () => {
        const u = await pickImage(2000);
        if (u) { l.gallery.push({ src: stored(u), w: lastDims.w, h: lastDims.h }); mark(); paint(); }
      } }, "+ Fotoğraf ekle"));
    paint();
    return box;
  }
  function viewLocations() {
    S.locations = S.locations || [];
    const list = S.locations.slice().sort((a, b) => a.order - b.order);
    if (!list.some((l) => l.id === locSel)) locSel = list[0]?.id || null;
    const side = h("div", { class: "cat-list" },
      list.length ? list.map((l) => h("div", { class: "cat-item" + (l.id === locSel ? " on" : "") + (l.hidden ? " off" : ""), onclick: () => { locSel = l.id; render(); } },
        h("span", { class: "nm" }, l.name.tr || "(adsız)"), h("span", { class: "ct" }, l.city || ""))) : h("p", { class: "hint", style: { margin: "8px" } }, "Henüz şube yok."),
      h("button", { class: "btn sm", style: { width: "100%", marginTop: "8px", justifyContent: "center" }, onclick: () => {
        const l = { id: "loc-" + Date.now().toString(36), slug: "", order: list.length + 1, hidden: true, name: { tr: "Yeni şube", en: "", ru: "" }, city: "", country: "Türkiye", address: "", phone: "", whatsapp: "",
          mapsUrl: "", directionsUrl: "", instagram: "", hours: { tr: "", en: "", ru: "" }, description: { tr: "", en: "", ru: "" }, lat: null, lng: null, desktop: null, mobile: null, gallery: [], sources: [], verifyNote: "" };
        S.locations.push(l); locSel = l.id; mark(); render();
      } }, "+ Şube ekle"),
      h("p", { class: "hint", style: { margin: "12px 10px 4px" } }, "Yeni şube gizli olarak eklenir. Bilgileri doğruladıktan sonra yayına alın."));
    const l = list.find((x) => x.id === locSel);
    if (!l) return h("div", { class: "menu-layout" }, side, h("div", { class: "empty" }, "Şube ekleyin."));
    const li = list.indexOf(l);
    l.gallery = l.gallery || []; l.sources = l.sources || [];
    const pub = `/lokasyonlar/${l.slug || slugify(l.name.tr)}`;
    const coordHint = h("p", { class: "hint" }, l.lat != null && l.lng != null ? `Haritada gösterilir (${l.lat}, ${l.lng}).` : "Koordinat yok — bu şube haritada gösterilmez.");
    const main = h("div", {},
      h("div", { class: "card" },
        h("div", { class: "row", style: { marginBottom: "6px" } },
          h("h3", { style: { marginRight: "auto" } }, "Şube bilgileri"),
          h("a", { class: "btn sm", href: pub, target: "_blank", rel: "noopener" }, "Sayfayı aç ↗"),
          h("button", { class: "btn sm icon", title: "Yukarı", onclick: () => { if (swapOrder(list, li, -1)) render(); } }, "↑"),
          h("button", { class: "btn sm icon", title: "Aşağı", onclick: () => { if (swapOrder(list, li, 1)) render(); } }, "↓"),
          h("button", { class: "btn sm danger", onclick: () => {
            if (!confirm(`"${l.name.tr}" şubesi silinsin mi? (Kaydettikten sonra yedeklerden geri alınabilir.)`)) return;
            S.locations.splice(S.locations.indexOf(l), 1); renumber(S.locations.slice().sort((a, b) => a.order - b.order)); locSel = null; mark(); render();
          } }, "Şubeyi sil")),
        h("div", { class: "row", style: { gap: "18px", margin: "4px 0 6px" } },
          checkbox(l, "hidden", "Gizli (sitede gösterilmez)", render),
          h("span", { class: "pill " + (l.hidden ? "warn" : "ok") }, l.hidden ? "Yayında değil" : "Yayında")),
        mlField(l, "name", { label: "Şube adı (ör. The Old Belfast Liman)" }),
        h("div", { class: "grid3", style: { marginTop: "10px" } },
          input(l, "city", { label: "Şehir / ilçe", ph: "Antalya · Konyaaltı" }),
          input(l, "country", { label: "Ülke", ph: "Türkiye" }),
          input(l, "slug", { label: "Sayfa adresi (boşsa addan üretilir)", ph: slugify(l.name.tr) })),
        h("div", { style: { marginTop: "10px" } }, input(l, "address", { label: "Açık adres (tüm dillerde aynı)", textarea: true, rows: 2 })),
        h("div", { class: "grid3", style: { marginTop: "10px" } },
          input(l, "phone", { label: "Telefon", ph: "+90 5xx xxx xx xx" }),
          input(l, "whatsapp", { label: "WhatsApp (ülke koduyla, boşluksuz)", ph: "905xxxxxxxxx" }),
          input(l, "instagram", { label: "Instagram bağlantısı", ph: "https://www.instagram.com/…" })),
        h("div", { class: "grid2", style: { marginTop: "10px" } },
          h("div", {}, input(l, "mapsUrl", { label: "Google Haritalar bağlantısı", ph: "https://maps.app.goo.gl/… veya https://www.google.com/maps/…" }),
            h("button", { class: "btn sm", type: "button", style: { marginTop: "6px" }, onclick: () => {
              const c = coordsFromUrl(l.mapsUrl || ""); if (!c) return toast("Bağlantıda koordinat bulunamadı. Kısa bağlantılarda (maps.app.goo.gl) önce bağlantıyı tarayıcıda açıp tam adresi yapıştırın.", true);
              l.lat = c.lat; l.lng = c.lng; mark(); render(); toast("Koordinat alındı");
            } }, "Bağlantıdan koordinat al")),
          input(l, "directionsUrl", { label: "Yol tarifi bağlantısı (boşsa koordinattan otomatik)", ph: "https://www.google.com/maps/dir/…" })),
        h("div", { class: "grid2", style: { marginTop: "10px" } }, numInput(l, "lat", "Enlem", "36.8504"), numInput(l, "lng", "Boylam", "30.6156")),
        coordHint,
        mlField(l, "hours", { label: "Çalışma saatleri (ör. Her gün 12:00 – 02:00)" }),
        mlField(l, "description", { label: "Şube açıklaması", textarea: true, rows: 3 })),
      h("div", { class: "card" }, h("h3", {}, "Fotoğraflar"),
        h("p", { class: "muted" }, "Yalnızca şubeye ait gerçek fotoğraflar. Masaüstü ve mobil için ayrı fotoğraf yükleyin; mobil fotoğraf masaüstünden kırpılmaz. Fotoğraf yoksa sitede sade bir isim kartı gösterilir."),
        h("div", { class: "sp-photos" },
          photoField(l, "desktop", { label: "Masaüstü kapak fotoğrafı", hint: "Yatay · 16:9 veya 3:2 (ör. 1920 × 1080)", maxSide: 2400, onchange: render }),
          photoField(l, "mobile", { label: "Mobil dikey kapak", hint: "Dikey · 4:5 (1080 × 1350) veya 9:16", maxSide: 2048, portrait: true, onchange: render })),
        h("p", { class: "field-title" }, `Galeri (${l.gallery.length})`), galleryField(l)),
      h("div", { class: "card" }, h("h3", {}, "Doğrulama (yalnızca admin görür)"),
        h("p", { class: "muted" }, "Bilginin kaynağını ve doğrulanması gerekenleri not edin. Bu alanlar sitede yayınlanmaz."),
        input(l, "verifyNote", { label: "Doğrulama notu", textarea: true, rows: 3, ph: "ör. Telefon Google Haritalar'dan alındı — şubeyle teyit edilmeli" }),
        h("label", { style: { marginTop: "10px" } }, "Kaynak bağlantıları (her satıra bir)",
          h("textarea", { rows: 3, value: l.sources.join("\n"), oninput: (e) => { l.sources = e.target.value.split("\n").map((s) => s.trim()).filter(Boolean); mark(); } }))));
    return h("div", { class: "menu-layout" }, side, main);
  }

  /* ===== FRANCHISE SAYFASI ===== */
  function viewFranchise() {
    const F = S.franchise;
    F.images = F.images || {};
    const sec = (title, desc, ...kids) => h("div", { class: "card" }, h("h3", {}, title), desc ? h("p", { class: "muted" }, desc) : null, ...kids);
    const conceptBox = h("div");
    const paintConcept = () => conceptBox.replaceChildren(...F.concept.map((c, i) => h("div", { class: "list-row" },
      h("div", { class: "ord" },
        h("button", { class: "btn sm icon", onclick: () => { if (move(F.concept, i, -1)) paintConcept(); } }, "↑"),
        h("button", { class: "btn sm icon", onclick: () => { if (move(F.concept, i, 1)) paintConcept(); } }, "↓")),
      h("div", {}, mlField(c, "title", { label: "Başlık" }), mlField(c, "text", { label: "Metin", textarea: true, rows: 2 })),
      h("button", { class: "btn sm danger", onclick: () => { F.concept.splice(i, 1); mark(); paintConcept(); } }, "Sil"))),
      F.concept.length < 6 ? h("button", { class: "btn sm", onclick: () => { F.concept.push({ title: { tr: "", en: "", ru: "" }, text: { tr: "", en: "", ru: "" } }); mark(); paintConcept(); } }, "+ Madde ekle") : null);
    paintConcept();
    const budgetBox = h("div");
    const paintBudget = () => budgetBox.replaceChildren(...F.budgets.map((b, i) => h("div", { class: "list-row" },
      h("div", { class: "ord" },
        h("button", { class: "btn sm icon", onclick: () => { if (move(F.budgets, i, -1)) paintBudget(); } }, "↑"),
        h("button", { class: "btn sm icon", onclick: () => { if (move(F.budgets, i, 1)) paintBudget(); } }, "↓")),
      mlField(b, "label", { label: "Aralık" }),
      h("button", { class: "btn sm danger", onclick: () => { F.budgets.splice(i, 1); mark(); paintBudget(); } }, "Sil"))),
      h("button", { class: "btn sm", onclick: () => { F.budgets.push({ id: "b" + Date.now().toString(36), label: { tr: "", en: "", ru: "" } }); mark(); paintBudget(); } }, "+ Aralık ekle"));
    paintBudget();
    return h("div", {},
      h("div", { class: "card warn-card" },
        h("p", { style: { margin: 0 } }, "⚠ Franchise bedeli, yatırım getirisi, kârlılık, şube sayısı veya garanti edilmiş kazanç gibi ticari bilgileri yalnızca doğrulandıktan ve hukuki onaydan geçtikten sonra yayınlayın."),
        h("div", { class: "row", style: { marginTop: "10px", gap: "18px" } },
          checkbox(F, "enabled", "Franchise sayfası ve başvuru formu açık"),
          h("a", { class: "btn sm", href: "/franchise/", target: "_blank", rel: "noopener" }, "Sayfayı aç ↗"))),
      sec("Ana sayfadaki franchise bölümü", "Ana sayfada lokasyonların altında görünen sinematik bölüm. Başlık ve metin sabit çeviriden, açıklama ve 3 madde bu sayfanın içeriğinden (giriş açıklaması, konsept maddeleri, bilgilendirme notu) gelir.",
        h("div", { class: "grid2" },
          imageField(F.images, "home", { label: "Masaüstü fotoğrafı (yatay, geniş)", maxSide: 2400 }),
          imageField(F.images, "homeMobile", { label: "Mobil fotoğrafı (dikey 4:5)", maxSide: 2048 }))),
      sec("Giriş (hero)", null,
        mlField(F, "heroEyebrow", { label: "Üst satır" }), mlField(F, "heroTitle1", { label: "Başlık 1. satır" }), mlField(F, "heroTitle2", { label: "Başlık 2. satır (italik)" }),
        mlField(F, "heroLead", { label: "Açıklama", textarea: true, rows: 2 }),
        h("div", { class: "grid2", style: { marginTop: "12px" } },
          imageField(F.images, "hero", { label: "Masaüstü fotoğrafı (yatay)", maxSide: 2400 }),
          imageField(F.images, "heroMobile", { label: "Mobil fotoğrafı (dikey)", maxSide: 2048 }))),
      sec("Marka hikâyesi", null, mlField(F, "storyTitle", { label: "Başlık" }), mlField(F, "storyText", { label: "Metin", textarea: true, rows: 3 }),
        h("div", { style: { marginTop: "12px" } }, imageField(F.images, "story", { label: "Fotoğraf", maxSide: 2000 }))),
      sec("Mekân konsepti ve deneyim", null, mlField(F, "conceptTitle", { label: "Başlık" }),
        h("div", { style: { margin: "12px 0" } }, imageField(F.images, "concept", { label: "Fotoğraf", maxSide: 2400 })), conceptBox),
      sec("Lokasyon ve büyüme vizyonu", "Lokasyonlar bölümü, Lokasyon Yönetimi'ndeki yayındaki şubelerden otomatik oluşur.",
        mlField(F, "visionTitle", { label: "Başlık" }), mlField(F, "visionText", { label: "Metin", textarea: true, rows: 3 }),
        mlField(F, "visionNote", { label: "Bilgilendirme notu", textarea: true, rows: 2 }),
        h("div", { style: { marginTop: "12px" } }, imageField(F.images, "vision", { label: "Fotoğraf", maxSide: 2000 }))),
      sec("İş ortaklığına davet", null, mlField(F, "inviteTitle1", { label: "Başlık 1. satır" }), mlField(F, "inviteTitle2", { label: "Başlık 2. satır (italik)" }),
        mlField(F, "inviteText", { label: "Metin", textarea: true, rows: 2 })),
      sec("Başvuru formu", null, mlField(F, "formTitle", { label: "Başlık" }), mlField(F, "formIntro", { label: "Açıklama", textarea: true, rows: 2 }),
        mlField(F, "successTitle", { label: "Teşekkür başlığı" }), mlField(F, "successText", { label: "Teşekkür metni", textarea: true, rows: 2 }),
        h("p", { class: "field-title" }, "Yatırım bütçesi aralıkları (formda isteğe bağlı seçim)"), budgetBox),
      sec("KVKK aydınlatma metni", "Formda gösterilir; başvuran onay kutularını işaretlemeden gönderemez. Metni hukuk danışmanınıza kontrol ettirin. Metni değiştirdiğinizde sürümü güncelleyin — her başvuruda onaylanan sürüm kaydedilir.",
        mlField(F, "kvkkText", { label: "Aydınlatma metni", textarea: true, rows: 6, stack: true }),
        h("div", { style: { maxWidth: "260px", marginTop: "10px" } }, input(F, "consentVersion", { label: "Metin sürümü" }))));
  }

  /* ===== FRANCHISE BAŞVURULARI ===== */
  const APP_STATUS = { new: "Yeni", review: "İnceleniyor", contacted: "İletişime geçildi", positive: "Olumlu", negative: "Olumsuz", archived: "Arşivlendi" };
  const APP_TYPE = { franchise: "Franchise almak istiyor", location: "Lokasyon öneriyor", partnership: "İş ortaklığı görüşmesi", other: "Diğer" };
  const APP_EXP = { "": "Belirtilmedi", none: "Deneyimi yok", business: "İşletme deneyimi var", hospitality: "Restoran / bar deneyimi var", multi: "Birden fazla işletme yönetti" };
  const MAIL_ST = { sent: "✓ E-posta gönderildi", failed: "⚠ E-posta gönderilemedi", pending: "E-posta bekliyor", disabled: "Bildirim kapalı" };
  const appF = { status: "open", from: "", to: "", q: "" };
  let appOpen = null;
  const fmtDate = (s) => new Date(s).toLocaleString("tr-TR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
  const budgetLabel = (id) => (S.franchise?.budgets || []).find((b) => b.id === id)?.label?.tr || (id ? id : "Belirtilmedi");
  function updateAppsBadge(counts) { const n = counts?.new || 0, b = $("#appsBadge"); if (!b) return; b.hidden = !n; b.textContent = n; }

  function viewApps() {
    const wrap = h("div", { class: "apps" });
    const listBox = h("div", { class: "apps-list" }, h("p", { class: "muted" }, "Yükleniyor…"));
    const detailBox = h("div", { class: "apps-detail" });
    const statusSel = h("select", { onchange: (e) => { appF.status = e.target.value; load(); } },
      [["open", "Açık başvurular (arşiv hariç)"], ["", "Tümü"], ...Object.entries(APP_STATUS)].map(([v, l]) => h("option", { value: v, selected: appF.status === v }, l)));
    const dateIn = (k) => h("input", { type: "date", value: appF[k], onchange: (e) => { appF[k] = e.target.value; load(); } });
    const qIn = h("input", { placeholder: "Ad, e-posta, şehir, firma…", value: appF.q, oninput: (e) => { appF.q = e.target.value; clearTimeout(qIn.t); qIn.t = setTimeout(load, 300); } });
    const chips = h("div", { class: "row apps-counts" });
    async function load() {
      const qs = new URLSearchParams(Object.entries(appF).filter(([, v]) => v !== ""));
      try {
        const { applications, counts } = await api("/api/applications?" + qs);
        updateAppsBadge(counts);
        chips.replaceChildren(...Object.entries(APP_STATUS).map(([k, l]) => h("button", { class: "pill st-" + k + (appF.status === k ? " sel" : ""), type: "button", onclick: () => { appF.status = appF.status === k ? "open" : k; statusSel.value = appF.status; load(); } }, `${l}: ${counts[k] || 0}`)));
        listBox.replaceChildren(...(applications.length ? applications.map((a) => h("button", { type: "button", class: "app-row" + (a.id === appOpen ? " on" : "") + (a.status === "new" ? " is-new" : ""), onclick: () => openApp(a.id) },
          h("span", { class: "app-date" }, fmtDate(a.created_at)),
          h("span", { class: "app-name" }, h("strong", {}, a.name), a.company ? h("small", {}, a.company) : null),
          h("span", { class: "app-where" }, [a.city, a.country].filter(Boolean).join(", ")),
          h("span", { class: "app-type" }, APP_TYPE[a.type] || a.type),
          h("span", { class: "pill st-" + a.status }, APP_STATUS[a.status] || a.status),
          a.email_status === "failed" ? h("span", { class: "app-mail", title: a.email_error }, "⚠") : null)) : [h("div", { class: "empty" }, "Bu filtrede başvuru yok.")]));
      } catch (e) { listBox.replaceChildren(h("div", { class: "empty" }, e.message)); }
    }
    async function openApp(id) {
      appOpen = id;
      history.replaceState(null, "", "#apps/" + id);
      listBox.querySelectorAll(".app-row").forEach((r) => r.classList.remove("on"));
      detailBox.replaceChildren(h("p", { class: "muted" }, "Yükleniyor…"));
      let a;
      try { a = await api("/api/applications/" + encodeURIComponent(id)); } catch (e) { detailBox.replaceChildren(h("div", { class: "empty" }, e.message)); return; }
      const patch = async (body, msg) => {
        try { await api("/api/applications/" + encodeURIComponent(id), { method: "PATCH", body: JSON.stringify(body) }); toast(msg); await load(); openApp(id); }
        catch (e) { toast(e.message, true); }
      };
      const field = (k, v, link) => h("div", { class: "app-f" }, h("dt", {}, k), h("dd", {}, link ? h("a", { href: link }, v) : v || "—"));
      const noteIn = h("textarea", { rows: 3, placeholder: "Dahili not (yalnızca admin görür)…" });
      detailBox.replaceChildren(h("div", { class: "card" },
        h("div", { class: "row", style: { marginBottom: "4px" } },
          h("h3", { style: { marginRight: "auto" } }, a.name),
          h("button", { class: "btn sm icon", title: "Kapat", onclick: () => { appOpen = null; history.replaceState(null, "", "#"); detailBox.replaceChildren(); listBox.querySelectorAll(".app-row").forEach((r) => r.classList.remove("on")); } }, "✕")),
        h("p", { class: "muted", style: { margin: "0 0 12px" } }, `${fmtDate(a.created_at)} · ${APP_TYPE[a.type] || a.type} · form dili: ${a.lang.toUpperCase()}`),
        h("div", { class: "row", style: { gap: "10px", marginBottom: "14px" } },
          h("label", { style: { minWidth: "220px" } }, "Durum", h("select", { onchange: (e) => patch({ status: e.target.value }, "Durum güncellendi") },
            Object.entries(APP_STATUS).map(([v, l]) => h("option", { value: v, selected: a.status === v }, l)))),
          a.status !== "archived" ? h("button", { class: "btn sm", style: { alignSelf: "end" }, onclick: () => patch({ status: "archived" }, "Arşivlendi") }, "Arşivle") : null),
        h("dl", { class: "app-fields" },
          field("Ad soyad", a.name), field("Firma", a.company),
          field("E-posta", a.email, "mailto:" + a.email), field("Telefon", a.phone, "tel:" + a.phone.replace(/[^\d+]/g, "")),
          field("Ülke", a.country), field("Şehir", a.city),
          field("İlgilenilen lokasyon", a.location), field("Yatırım bütçesi", budgetLabel(a.budget)),
          field("Deneyim", APP_EXP[a.experience] ?? a.experience), field("Başvuru türü", APP_TYPE[a.type] || a.type)),
        h("p", { class: "field-title" }, "Mesaj"),
        h("div", { class: "app-msg" }, a.message || "—"),
        h("p", { class: "hint" }, `KVKK onayı: ${fmtDate(a.consent_at)} · metin sürümü ${a.consent_version || "—"}`),
        h("p", { class: "hint" + (a.email_status === "failed" ? " warn" : "") }, (MAIL_ST[a.email_status] || a.email_status) + (a.email_error ? ` — ${a.email_error}` : ""),
          a.email_status === "failed" || a.email_status === "pending" ? h("button", { class: "btn sm", style: { marginLeft: "10px" }, onclick: () => patch({ resend: true }, "Bildirim yeniden denendi") }, "Yeniden gönder") : null),
        h("p", { class: "field-title" }, `Dahili notlar (${a.notes.length})`),
        ...a.notes.map((n, i) => h("div", { class: "app-note" }, h("small", {}, fmtDate(n.at)), h("p", {}, n.text),
          h("button", { class: "btn sm danger", onclick: () => { if (confirm("Not silinsin mi?")) patch({ deleteNote: i }, "Not silindi"); } }, "Sil"))),
        noteIn,
        h("div", { class: "row", style: { marginTop: "8px" } },
          h("button", { class: "btn sm primary", onclick: () => { if (noteIn.value.trim()) patch({ note: noteIn.value }, "Not eklendi"); } }, "Not ekle"),
          h("button", { class: "btn sm danger", style: { marginLeft: "auto" }, onclick: async () => {
            if (!confirm(`"${a.name}" başvurusu ve tüm notları KALICI olarak silinsin mi? Bu işlem geri alınamaz.\n\nSaklamak istiyorsanız "Arşivle" kullanın.`)) return;
            try { await api("/api/applications/" + encodeURIComponent(id), { method: "DELETE" }); toast("Başvuru silindi"); appOpen = null; history.replaceState(null, "", "#"); detailBox.replaceChildren(); load(); }
            catch (e) { toast(e.message, true); }
          } }, "Kalıcı olarak sil"))));
      if (innerWidth < 900) detailBox.scrollIntoView({ behavior: "smooth" });
    }
    wrap.append(
      h("div", { class: "card apps-filters" },
        h("div", { class: "grid4" },
          h("label", {}, "Durum", statusSel), h("label", {}, "Başlangıç tarihi", dateIn("from")), h("label", {}, "Bitiş tarihi", dateIn("to")), h("label", {}, "Ara", qIn)),
        chips),
      h("div", { class: "apps-layout" }, listBox, detailBox));
    load();
    if (appOpen) openApp(appOpen);
    return wrap;
  }

  /* ===== BİLDİRİM AYARLARI ===== */
  function viewNotify() {
    const box = h("div", {}, h("p", { class: "muted" }, "Yükleniyor…"));
    Promise.all([api("/api/notify"), api("/api/system")]).then(([n, sys]) => {
      const st = { enabled: n.enabled, recipients: n.recipients.length ? n.recipients.slice() : [""] };
      const rows = h("div");
      const paint = () => rows.replaceChildren(...st.recipients.map((r, i) => h("div", { class: "row", style: { marginBottom: "8px", flexWrap: "nowrap" } },
        h("input", { type: "email", value: r, placeholder: "ornek@alanadiniz.com", oninput: (e) => { st.recipients[i] = e.target.value.trim(); } }),
        h("button", { class: "btn sm danger", type: "button", onclick: () => { st.recipients.splice(i, 1); if (!st.recipients.length) st.recipients.push(""); paint(); } }, "Kaldır"))),
        st.recipients.length < 10 ? h("button", { class: "btn sm", type: "button", onclick: () => { st.recipients.push(""); paint(); } }, "+ Alıcı ekle") : null);
      paint();
      const ok = (b) => h("span", { class: "pill " + (b ? "ok" : "warn") }, b ? "Hazır" : "Eksik");
      box.replaceChildren(
        h("div", { class: "card" }, h("h3", {}, "Franchise başvurusu bildirimleri"),
          h("p", { class: "muted" }, "Yeni başvuru geldiğinde önce veritabanına kaydedilir, sonra bu adreslere bildirim gönderilir. E-posta gönderilemese bile başvuru kaybolmaz ve panelde görünür."),
          h("div", { class: "row", style: { marginBottom: "12px" } }, h("label", { class: "check" }, h("input", { type: "checkbox", checked: st.enabled, onchange: (e) => (st.enabled = e.target.checked) }), "E-posta bildirimi gönder")),
          h("p", { class: "field-title" }, "Bildirim alıcıları (en fazla 10)"), rows,
          h("div", { class: "row", style: { marginTop: "14px" } },
            h("button", { class: "btn primary", onclick: async () => {
              try { await api("/api/notify", { method: "PUT", body: JSON.stringify({ enabled: st.enabled, recipients: st.recipients.filter(Boolean) }) }); toast("Bildirim ayarları kaydedildi ✓"); }
              catch (e) { toast(e.message, true); }
            } }, "Kaydet"),
            h("button", { class: "btn", onclick: async () => {
              try { await api("/api/notify/test", { method: "POST" }); toast("Test e-postası gönderildi ✓"); } catch (e) { toast(e.message, true); }
            } }, "Kayıtlı adreslere test gönder"))),
        h("div", { class: "card" }, h("h3", {}, "Sistem durumu"),
          h("dl", { class: "app-fields" },
            h("div", { class: "app-f" }, h("dt", {}, "Veri saklama"), h("dd", {}, sys.storage.persistent ? "PostgreSQL (kalıcı) " : `${sys.storage.driver} — KALICI DEĞİL `, ok(sys.storage.persistent))),
            h("div", { class: "app-f" }, h("dt", {}, "E-posta servisi"), h("dd", {}, `${sys.mail.provider}${sys.mail.from ? " · " + sys.mail.from : ""} `, ok(sys.mail.ready)))),
          !sys.storage.persistent ? h("p", { class: "hint warn" }, "Sunucuda DATABASE_URL tanımlı değil. Render'da yeniden başlatma veya deploy sonrası içerik değişiklikleri, yüklenen görseller ve başvurular kaybolur.") : null,
          !sys.mail.ready ? h("p", { class: "hint warn" }, "E-posta göndermek için sunucu ortam değişkenlerine RESEND_API_KEY ve MAIL_FROM ekleyin (Render → Environment). Anahtarlar bu panele ya da siteye yazılmaz.") : null));
    }).catch((e) => box.replaceChildren(h("div", { class: "empty" }, e.message)));
    return box;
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
      viewVideoCard(),
      h("div", { class: "card" }, h("h3", {}, "Ana görseller"),
        h("p", { class: "muted" }, "Yüklenen fotoğraflar otomatik küçültülür ve WEBP formatına çevrilir."),
        h("div", { class: "grid2" },
          imageField(I, "hero", { label: "Giriş (hero) arka planı", maxSide: 2400 }),
          imageField(I, "logo", { label: "Logo", square: true, maxSide: 512 }),
          imageField(I, "story1", { label: "Hikâye — büyük kare", maxSide: 1600 }),
          imageField(I, "story2", { label: "Hikâye — küçük kare", maxSide: 1200 }),
          imageField(I, "happyHour", { label: "Happy Hour afişi", maxSide: 1600 }),
          imageField(I, "venue", { label: "Mekân panoraması (geniş)", maxSide: 2400 }),
          imageField(I, "shopPromo", { label: "Virtual Shop tanıtımı (dikey 4:5)", maxSide: 1600 }))),
      h("div", { class: "card" },
        h("div", { class: "row" }, h("h3", { style: { marginRight: "auto" } }, "Mekân galerisi"),
          h("button", { class: "btn primary", onclick: async () => { const u = await pickImage(2000); if (u) { S.gallery.push({ src: stored(u), caption: { tr: "", en: "", ru: "" } }); mark(); paintGal(); } } }, "+ Fotoğraf ekle")),
        h("p", { class: "muted" }, "İlk fotoğraf büyük, ikincisi dikey gösterilir."),
        gal));
  }

  /* ===== ANA SAYFA VİDEOSU ===== */
  function videoField(obj, key, { label, hint }) {
    const prev = h("video", { class: "vid-prev", muted: true, loop: true, playsInline: true, controls: true, preload: "metadata" });
    const info = h("p", { class: "hint" });
    const paint = () => { prev.hidden = !obj[key]; if (obj[key]) prev.src = src(obj[key]); else prev.removeAttribute("src"); info.textContent = obj[key] || "Video yok"; };
    const wrap = h("div", { class: "sp-field" }, prev,
      h("strong", { style: { fontSize: "13px" } }, label), h("p", { class: "hint", style: { margin: 0 } }, hint),
      h("div", { class: "row" },
        h("button", { class: "btn sm", type: "button", onclick: () => {
          const f = h("input", { type: "file", accept: "video/mp4,video/webm" });
          f.onchange = async () => {
            const file = f.files[0]; if (!file) return;
            if (!/^video\/(mp4|webm)$/.test(file.type)) return toast("Yalnızca MP4 veya WebM video", true);
            if (file.size > 40 * 1024 * 1024) return toast("Video en çok 40 MB olabilir", true);
            wrap.classList.add("uploading"); toast("Video yükleniyor…");
            try {
              const r = await fetch("/api/upload-video", { method: "POST", credentials: "same-origin", headers: { "Content-Type": file.type, "X-Admin": "1" }, body: file });
              const j = await r.json().catch(() => ({}));
              if (r.status === 401) { showLogin(); throw new Error("Oturum süresi doldu"); }
              if (!r.ok) throw new Error(j.error || "Yükleme başarısız");
              obj[key] = j.src; mark(); paint(); toast("Video yüklendi — kaydetmeyi unutmayın");
            } catch (e) { toast(e.message, true); }
            wrap.classList.remove("uploading");
          };
          f.click();
        } }, "🎬 Video yükle"),
        h("button", { class: "btn sm danger", type: "button", onclick: () => { obj[key] = ""; mark(); paint(); } }, "Kaldır")),
      info);
    paint();
    return wrap;
  }
  function viewVideoCard() {
    S.video = S.video || { enabled: true, desktop: "", mobile: "", poster: "", posterMobile: "", posDesktop: "50% 50%", posMobile: "50% 50%" };
    const V = S.video;
    const posSel = (k, label) => h("label", {}, label, h("select", { onchange: (e) => { V[k] = e.target.value; mark(); } },
      [["50% 50%", "Orta"], ["50% 30%", "Üst-orta"], ["50% 70%", "Alt-orta"], ["30% 50%", "Sol-orta"], ["70% 50%", "Sağ-orta"], ["35% 50%", "Biraz sola"], ["65% 50%", "Biraz sağa"]]
        .map(([v, l]) => h("option", { value: v, selected: V[k] === v }, l))));
    return h("div", { class: "card" }, h("h3", {}, "Ana sayfa arka plan videosu"),
      h("p", { class: "muted" }, "Video sessiz, döngüde ve otomatik oynar. Yüklenene kadar ve oynatılamazsa kapak fotoğrafı görünür; hareket azaltma tercihi olan ziyaretçilere yalnızca kapak gösterilir. Öneri: MP4 (H.264), sessiz, 10–20 sn, en çok 40 MB. Masaüstü yatay (1920×1080 veya 1280×720), mobil dikey (1080×1350 / 1080×1920)."),
      h("div", { class: "row", style: { marginBottom: "12px" } }, checkbox(V, "enabled", "Arka plan videosunu göster")),
      h("div", { class: "sp-photos" },
        videoField(V, "desktop", { label: "Masaüstü videosu (yatay)", hint: "Boşsa mobil video kullanılır." }),
        videoField(V, "mobile", { label: "Mobil videosu (dikey)", hint: "Boşsa masaüstü videosu ortalanarak kullanılır." })),
      h("div", { class: "grid2", style: { marginTop: "12px" } }, posSel("posDesktop", "Masaüstü kadraj"), posSel("posMobile", "Mobil kadraj")),
      h("div", { class: "grid2", style: { marginTop: "14px" } },
        imageField(V, "poster", { label: "Video kapağı — masaüstü", maxSide: 2400 }),
        imageField(V, "posterMobile", { label: "Video kapağı — mobil (dikey)", maxSide: 2048 })));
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
      box.lastChild.replaceWith(backups.length ? h("div", {}, backups.map((b) => {
        const f = b.id;
        const when = b.at ? new Date(b.at).toLocaleString("tr-TR") : f;
        return h("div", { class: "row", style: { padding: "8px 0", borderBottom: "1px solid var(--line)" } },
          h("span", { style: { marginRight: "auto" } }, when),
          h("button", { class: "btn sm", onclick: async () => {
            if (dirty && !confirm("Kaydedilmemiş değişiklikleriniz kaybolacak. Devam edilsin mi?")) return;
            if (!confirm(`${when} tarihli yedek geri yüklensin mi? Şu anki hâl de yedeklenir.`)) return;
            try { await api("/api/restore", { method: "POST", body: JSON.stringify({ id: f }) }); await load(); toast("Yedek geri yüklendi"); } catch (e) { toast(e.message, true); }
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
    // E-postadaki bağlantı: /admin/#apps/<id> → başvuru doğrudan açılır
    const m = /^#apps(?:\/([\w-]+))?$/.exec(location.hash);
    if (m) { tab = "apps"; appOpen = m[1] || null; }
    await load();
    api("/api/system").then((s) => updateAppsBadge(s.counts)).catch(() => {});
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
