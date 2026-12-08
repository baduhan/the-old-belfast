/* Lokasyonlar: liste (/lokasyonlar/) ve şube detayı (/lokasyonlar/<şube>) */
(() => {
  "use strict";
  const P = window.Page;
  const { t, tx, esc, pic, $, ROMAN } = P;
  const main = $("#page");
  const slug = (location.pathname.match(/^\/lokasyonlar\/([a-z0-9-]+)\/?$/) || [])[1] || null;
  let maps = [];

  /* Kapak: masaüstü ve (varsa) ayrı mobil dikey fotoğraf; fotoğraf yoksa sade isim kartı (sahte görsel yok) */
  function cover(l, { eager = false, sizes } = {}) {
    const name = tx(l.name);
    if (l.desktop || l.mobile) {
      const d = l.desktop || l.mobile;
      return pic(d.src, name, { eager, sizes, mobile: l.mobile && l.desktop ? l.mobile.src : null, w: d.w, h: d.h });
    }
    return `<div class="loc-ph" aria-hidden="true"><span>${esc((l.city || name).split(/[·,\s]/)[0])}</span><small>The Old Belfast</small></div>`;
  }
  const where = (l) => [l.city, l.country].filter(Boolean).join(" · ");
  const btn = (href, label, cls = "btn-line", ext = true) => (href ? `<a class="btn ${cls}" href="${esc(href)}"${ext ? ' target="_blank" rel="noopener"' : ""}>${esc(label)}</a>` : "");
  const detailHref = (l) => `/lokasyonlar/${encodeURIComponent(l.slug)}?lang=${P.lang()}`;

  function destroyMaps() { maps.forEach((m) => m.remove()); maps = []; }
  /* Harita: yalnızca koordinatı olan şubeler. Leaflet + OpenStreetMap (CSS ile koyu tona çevrilir). */
  function drawMap(el, list, { zoom = 14, link = true } = {}) {
    const pts = list.filter((l) => l.lat != null && l.lng != null);
    if (!el || !window.L || !pts.length) { if (el) el.closest("[data-map-wrap]")?.setAttribute("hidden", ""); return; }
    const m = L.map(el, { scrollWheelZoom: false, attributionControl: true, zoomControl: true });
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(m);
    const icon = L.divIcon({ className: "map-pin", html: "<span></span>", iconSize: [26, 26], iconAnchor: [13, 13] });
    const group = pts.map((l) => {
      const mk = L.marker([l.lat, l.lng], { icon, title: tx(l.name), keyboard: true }).addTo(m);
      const dir = P.directions(l);
      mk.bindPopup(`<strong>${esc(tx(l.name))}</strong><br><span>${esc(l.address || where(l))}</span><br>${link ? `<a href="${detailHref(l)}">${esc(t("loc.details"))} →</a> · ` : ""}${dir ? `<a href="${esc(dir)}" target="_blank" rel="noopener">${esc(t("loc.directions"))}</a>` : ""}`);
      return [l.lat, l.lng];
    });
    if (group.length === 1) m.setView(group[0], zoom);
    else m.fitBounds(group, { padding: [48, 48], maxZoom: 13 });
    maps.push(m);
  }

  function renderList(S) {
    const list = S.locations || [];
    document.title = `${t("nav.locations")} · The Old Belfast Irish Pub`;
    const cards = list.map((l, i) => `
      <article class="loc-card${i % 2 ? " flip" : ""} reveal">
        <a class="loc-photo" href="${detailHref(l)}" tabindex="-1" aria-hidden="true">${cover(l, { eager: i === 0, sizes: "(max-width: 900px) 100vw, 58vw" })}</a>
        <div class="loc-body">
          <p class="label"><span class="num">${ROMAN[i] || i + 1}</span><span>${esc(where(l))}</span></p>
          <h2><a href="${detailHref(l)}">${esc(tx(l.name))}</a></h2>
          ${tx(l.description) ? `<p class="loc-desc">${esc(tx(l.description))}</p>` : ""}
          <dl class="loc-facts">
            ${l.address ? `<div><dt>${esc(t("loc.address"))}</dt><dd>${esc(l.address)}</dd></div>` : ""}
            ${tx(l.hours) ? `<div><dt>${esc(t("loc.hours"))}</dt><dd>${esc(tx(l.hours))}</dd></div>` : ""}
          </dl>
          <div class="loc-cta">
            <a class="btn btn-gold" href="${detailHref(l)}">${esc(t("loc.details"))}</a>
            ${btn(P.directions(l), t("loc.directions"))}
          </div>
        </div>
      </article>`).join("");
    main.innerHTML = `
      <section class="pg-hero">
        <div class="wrap">
          <p class="label"><span class="num">✦</span><span>${esc(t("loc.eyebrow"))}</span></p>
          <h1>${esc(t("loc.title1"))} <em>${esc(t("loc.title2"))}</em></h1>
          <p class="pg-lead">${esc(t("loc.lead"))}</p>
          ${list.length ? `<p class="pg-count">${esc(t("loc.count", { n: list.length }))}</p>` : ""}
        </div>
      </section>
      ${list.length ? `<section class="loc-list"><div class="wrap">${cards}</div></section>
      <section class="loc-map-sec" data-map-wrap>
        <div class="wrap">
          <p class="label"><span class="num">✦</span><span>${esc(t("loc.map"))}</span></p>
          <div class="loc-map" id="locMap" role="region" aria-label="${esc(t("loc.map"))}"></div>
          ${list.some((l) => l.lat == null || l.lng == null) ? `<p class="muted small">${esc(t("loc.noMap"))}</p>` : ""}
        </div>
      </section>` : `<section class="pg-empty"><div class="wrap"><p>${esc(t("loc.empty"))}</p></div></section>`}`;
    destroyMaps();
    drawMap($("#locMap"), list);
  }

  function renderDetail(S, l) {
    const list = S.locations || [];
    const name = tx(l.name);
    document.title = `${name} · The Old Belfast Irish Pub`;
    const others = list.filter((x) => x.id !== l.id);
    const wa = l.whatsapp ? `https://wa.me/${l.whatsapp}` : "";
    main.innerHTML = `
      <section class="ld-hero${l.desktop || l.mobile ? "" : " no-photo"}">
        <div class="ld-media">${cover(l, { eager: true, sizes: "100vw" })}</div>
        <div class="ld-veil" aria-hidden="true"></div>
        <div class="wrap ld-copy">
          <a class="ld-back" href="/lokasyonlar/?lang=${P.lang()}">← ${esc(t("loc.all"))}</a>
          <p class="label"><span>${esc(where(l))}</span></p>
          <h1>${esc(name)}</h1>
        </div>
      </section>
      <section class="ld-info">
        <div class="wrap ld-grid">
          <div class="ld-text reveal">
            ${tx(l.description) ? `<p class="ld-lead">${esc(tx(l.description))}</p>` : ""}
            <div class="loc-cta">
              ${btn(P.directions(l), t("loc.directions"), "btn-gold")}
              ${btn(P.mapsLink(l), t("loc.maps"))}
              ${btn(l.instagram, "Instagram")}
            </div>
          </div>
          <dl class="ld-facts reveal">
            ${l.address ? `<div><dt>${esc(t("loc.address"))}</dt><dd>${esc(l.address)}</dd></div>` : ""}
            ${tx(l.hours) ? `<div><dt>${esc(t("loc.hours"))}</dt><dd>${esc(tx(l.hours))}</dd></div>` : ""}
            ${l.phone ? `<div><dt>${esc(t("loc.phone"))}</dt><dd><a href="${esc(P.telHref(l.phone))}">${esc(l.phone)}</a></dd></div>` : ""}
            ${wa ? `<div><dt>WhatsApp</dt><dd><a href="${esc(wa)}" target="_blank" rel="noopener">+${esc(l.whatsapp)}</a></dd></div>` : ""}
          </dl>
        </div>
      </section>
      ${l.gallery?.length ? `<section class="ld-gallery"><div class="wrap">
        <p class="label"><span class="num">✦</span><span>${esc(t("loc.gallery"))}</span></p>
        <ul class="ld-gal">${l.gallery.map((g, i) => `<li class="reveal${g.h > g.w ? " tall" : ""}">${pic(g.src, `${name} — ${i + 1}`, { sizes: "(max-width: 680px) 100vw, 33vw", w: g.w, h: g.h })}</li>`).join("")}</ul>
      </div></section>` : ""}
      <section class="loc-map-sec" data-map-wrap><div class="wrap"><div class="loc-map small" id="ldMap" role="region" aria-label="${esc(name)}"></div></div></section>
      ${others.length ? `<section class="ld-others"><div class="wrap">
        <p class="label"><span class="num">✦</span><span>${esc(t("loc.others"))}</span></p>
        <ul class="ld-other-list">${others.map((o) => `<li><a href="${detailHref(o)}"><span class="ld-o-ph">${cover(o, { sizes: "(max-width: 680px) 100vw, 30vw" })}</span><strong>${esc(tx(o.name))}</strong><small>${esc(where(o))}</small></a></li>`).join("")}</ul>
      </div></section>` : ""}`;
    destroyMaps();
    drawMap($("#ldMap"), [l], { zoom: 16, link: false });
  }

  function render(S) {
    if (!S) { main.innerHTML = `<div class="pg-state"><p>${esc(t("loc.error"))}</p></div>`; return; }
    if (slug) {
      const l = (S.locations || []).find((x) => x.slug === slug);
      if (!l) {
        document.title = "The Old Belfast Irish Pub";
        main.innerHTML = `<section class="pg-hero"><div class="wrap"><h1>${esc(t("loc.notFound"))}</h1><p style="margin-top:28px"><a class="btn btn-gold" href="/lokasyonlar/?lang=${P.lang()}">${esc(t("loc.all"))}</a></p></div></section>`;
      } else renderDetail(S, l);
    } else renderList(S);
    P.reveal(main);
  }
  P.start(render);
})();
