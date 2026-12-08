/* Franchise / iş ortaklığı sayfası ve başvuru formu.
   Form gerçek kayıt oluşturur: POST /api/franchise/apply → veritabanı → (varsa) e-posta bildirimi. */
(() => {
  "use strict";
  const P = window.Page;
  const { t, tx, esc, pic, $, $$ } = P;
  const form = $("#frForm");
  const shownAt = Date.now(); // bot koruması: form doldurma süresi
  let errors = {}; // alan → hata kodu (dil değişince mesajlar yeniden yazılır)
  let sending = false, formError = "";
  const EMAIL_RE = /^[^\s@<>()[\],;:"]{1,64}@[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)*\.[A-Za-z]{2,24}$/;

  function render(S) {
    if (!S) { $("#top").insertAdjacentHTML("afterbegin", `<div class="pg-state"><p>${esc(t("loc.error"))}</p></div>`); return; }
    const F = S.franchise;
    document.title = `${t("footer.franchise")} · The Old Belfast Irish Pub`;
    $$("[data-f]").forEach((el) => { el.textContent = tx(F[el.dataset.f]); });
    const im = F.images || {};
    $("#frHeroMedia").innerHTML = pic(im.hero || im.heroMobile, "The Old Belfast", { eager: true, mobile: im.hero && im.heroMobile ? im.heroMobile : null });
    $("#frStoryPhoto").innerHTML = pic(im.story, "The Old Belfast", { sizes: "(max-width: 900px) 100vw, 45vw" });
    $("#frConceptPhoto").innerHTML = pic(im.concept, "The Old Belfast", { sizes: "100vw" });
    $("#frVisionPhoto").innerHTML = pic(im.vision, "The Old Belfast", { sizes: "(max-width: 900px) 100vw, 45vw" });
    ["#frStoryPhoto", "#frConceptPhoto", "#frVisionPhoto"].forEach((s) => { $(s).hidden = !$(s).innerHTML; });
    $("#frPillars").innerHTML = (F.concept || []).map((c, i) => `<li class="reveal"><span class="fr-pn">${P.ROMAN[i]}</span><h3>${esc(tx(c.title))}</h3><p>${esc(tx(c.text))}</p></li>`).join("");
    const locs = S.locations || [];
    $("#frToday").hidden = !locs.length;
    $("#frLocs").innerHTML = locs.map((l) => `<li><a href="/lokasyonlar/${encodeURIComponent(l.slug)}?lang=${P.lang()}"><strong>${esc(tx(l.name))}</strong><span>${esc([l.city, l.country].filter(Boolean).join(" · "))}</span></a></li>`).join("");
    // Bütçe aralıkları (admin'den); seçili değer dil değişiminde korunur
    const sel = $("#f-budget"), cur = sel.value;
    sel.innerHTML = `<option value="">${esc(t("f.budgetNone"))}</option>` + (F.budgets || []).map((b) => `<option value="${esc(b.id)}">${esc(tx(b.label))}</option>`).join("");
    sel.value = cur;
    const closed = !F.enabled;
    $("#frClosed").hidden = !closed;
    if (closed) { form.hidden = true; $$('a[href="#basvuru"]').forEach((a) => (a.hidden = true)); }
    paintErrors();
    P.reveal();
  }

  /* ---------- Doğrulama (sunucuyla aynı kurallar; asıl kontrol sunucuda) ---------- */
  const val = (n) => (form.elements[n].type === "checkbox" ? form.elements[n].checked : form.elements[n].value.trim());
  function check() {
    const e = {};
    if (val("name").length < 3) e.name = "required";
    if (!val("email")) e.email = "required"; else if (!EMAIL_RE.test(val("email"))) e.email = "email";
    const ph = val("phone"), digits = ph.replace(/\D/g, "");
    if (!ph) e.phone = "required"; else if (!/^[+\d\s().-]+$/.test(ph) || digits.length < 7 || digits.length > 15) e.phone = "phone";
    if (val("country").length < 2) e.country = "required";
    if (val("city").length < 2) e.city = "required";
    if (val("location").length < 2) e.location = "required";
    if (!val("type")) e.type = "required";
    if (!val("consentKvkk")) e.consentKvkk = "consent";
    if (!val("consentContact")) e.consentContact = "consent";
    return e;
  }
  function paintErrors() {
    $$(".fld[data-field]").forEach((f) => {
      const k = f.dataset.field, code = errors[k];
      const input = f.querySelector("input, select, textarea");
      const msg = $("#e-" + k);
      f.classList.toggle("has-err", !!code);
      if (input) { input.setAttribute("aria-invalid", code ? "true" : "false"); if (code) input.setAttribute("aria-describedby", "e-" + k); else input.removeAttribute("aria-describedby"); }
      if (msg) msg.textContent = code ? t("err." + code) : "";
    });
    const sum = $("#frErrSum");
    const text = formError ? t(formError) : Object.keys(errors).length ? t("err.form") : "";
    sum.hidden = !text; sum.textContent = text;
    $("#frSubmit").innerHTML = `<span>${esc(t(sending ? "f.sending" : "f.submit"))}</span>`;
  }
  // Alan düzeltildikçe hatası kalksın
  form.addEventListener("input", (e) => {
    const k = e.target.closest(".fld")?.dataset.field;
    if (k && errors[k]) { const now = check(); if (!now[k]) { delete errors[k]; paintErrors(); } }
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (sending) return;
    formError = "";
    errors = check();
    paintErrors();
    if (Object.keys(errors).length) { form.querySelector(".has-err input, .has-err select, .has-err textarea")?.focus(); return; }
    const body = {
      name: val("name"), company: val("company"), email: val("email"), phone: val("phone"), country: val("country"), city: val("city"),
      location: val("location"), type: val("type"), budget: val("budget"), experience: val("experience"), message: form.elements.message.value.trim(),
      consentKvkk: val("consentKvkk"), consentContact: val("consentContact"), website: form.elements.website.value, elapsed: Date.now() - shownAt, lang: P.lang(),
    };
    sending = true; paintErrors(); $("#frSubmit").disabled = true;
    try {
      const r = await fetch("/api/franchise/apply", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const j = await r.json().catch(() => ({}));
      if (r.ok && j.ok) {
        form.hidden = true;
        const s = $("#frSuccess"); s.hidden = false; s.focus();
        s.scrollIntoView({ behavior: "smooth", block: "center" });
        return;
      }
      if (r.status === 400 && j.fields) { errors = j.fields; formError = ""; }
      else formError = r.status === 429 ? "err.rate" : j.error === "closed" ? "err.closed" : "err.server";
    } catch { formError = "err.server"; }
    finally { sending = false; $("#frSubmit").disabled = false; paintErrors(); }
    $("#frErrSum").scrollIntoView({ behavior: "smooth", block: "center" });
  });

  P.start(render);
})();
