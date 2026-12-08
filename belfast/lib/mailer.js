/* E-posta bildirimi — Resend HTTP API (ek bağımlılık yok).
   Gizli bilgiler YALNIZCA sunucu ortam değişkenlerinden okunur, istemciye/site verisine asla yazılmaz:
     RESEND_API_KEY   Resend API anahtarı
     MAIL_FROM        Gönderen, ör. "The Old Belfast <bildirim@alanadiniz.com>" (Resend'de doğrulanmış alan adı)
   İsteğe bağlı: RESEND_API_URL (test için), PUBLIC_URL (e-postadaki admin bağlantısı; yoksa RENDER_EXTERNAL_URL) */

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const oneLine = (s) => String(s ?? "").replace(/[\r\n]+/g, " ").slice(0, 200); // başlık enjeksiyonuna karşı

function mailStatus() {
  const ready = !!(process.env.RESEND_API_KEY && process.env.MAIL_FROM);
  const from = process.env.MAIL_FROM || "";
  return { provider: "Resend", ready, from: from.replace(/<?([^<>@\s]+)@/, (m, u) => m.replace(u, u.slice(0, 2) + "…")) };
}

async function sendMail({ to, subject, text, html }) {
  const key = process.env.RESEND_API_KEY, from = process.env.MAIL_FROM;
  if (!key || !from) return { ok: false, error: "E-posta servisi yapılandırılmamış (RESEND_API_KEY / MAIL_FROM)" };
  if (!to || !to.length) return { ok: false, error: "Bildirim alıcısı tanımlı değil" };
  try {
    const r = await fetch(process.env.RESEND_API_URL || "https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to, subject: oneLine(subject), text, html }),
      signal: AbortSignal.timeout(12000),
    });
    if (!r.ok) {
      const j = await r.json().catch(() => ({}));
      return { ok: false, error: `Sağlayıcı hatası ${r.status}${j.message ? ": " + String(j.message).slice(0, 160) : ""}` };
    }
    return { ok: true };
  } catch (e) {
    return { ok: false, error: "Gönderilemedi: " + (e.name === "TimeoutError" ? "zaman aşımı" : e.message) };
  }
}

const TYPE_TR = { franchise: "Franchise almak istiyor", location: "Yeni şube için lokasyon öneriyor", partnership: "İş ortaklığı görüşmesi istiyor", other: "Diğer" };

/* Bildirim e-postası: yalnızca gerekli özet bilgi (telefon/e-posta gibi kişisel veriler e-postaya konmaz; panelde görülür) */
function applicationMail(app, baseUrl) {
  const link = `${baseUrl.replace(/\/$/, "")}/admin/#apps/${encodeURIComponent(app.id)}`;
  const where = [app.city, app.country].filter(Boolean).join(" / ");
  const type = TYPE_TR[app.type] || app.type;
  const subject = `Yeni franchise başvurusu — ${app.name}`;
  const text = [
    "The Old Belfast — yeni franchise başvurusu",
    "",
    `Başvuran: ${app.name}`,
    `Şehir / ülke: ${where}`,
    `Başvuru türü: ${type}`,
    "",
    `Başvuruyu admin panelinde açın: ${link}`,
    "",
    "Bu e-posta otomatik gönderilmiştir. Başvuru ayrıntıları yalnızca yetkili admin panelinde görüntülenir.",
  ].join("\n");
  const html = `<div style="font-family:Georgia,serif;background:#0d0f0c;color:#eee6d4;padding:28px">
  <p style="font:600 11px Arial,sans-serif;letter-spacing:.25em;text-transform:uppercase;color:#c4a062;margin:0 0 10px">The Old Belfast</p>
  <h1 style="font-weight:500;font-size:26px;margin:0 0 18px">Yeni franchise başvurusu</h1>
  <table style="font:14px Arial,sans-serif;color:#d8d0bf;border-collapse:collapse">
    <tr><td style="padding:4px 16px 4px 0;color:#958d7d">Başvuran</td><td>${esc(app.name)}</td></tr>
    <tr><td style="padding:4px 16px 4px 0;color:#958d7d">Şehir / ülke</td><td>${esc(where)}</td></tr>
    <tr><td style="padding:4px 16px 4px 0;color:#958d7d">Başvuru türü</td><td>${esc(type)}</td></tr>
  </table>
  <p style="margin:24px 0"><a href="${esc(link)}" style="display:inline-block;background:#c4a062;color:#17120a;padding:12px 20px;text-decoration:none;font:600 12px Arial,sans-serif;letter-spacing:.15em;text-transform:uppercase">Başvuruyu panelde aç</a></p>
  <p style="font:12px Arial,sans-serif;color:#958d7d;margin:0">Bu e-posta otomatik gönderilmiştir. Başvuru ayrıntıları yalnızca yetkili admin panelinde görüntülenir.</p>
</div>`;
  return { subject, text, html };
}

module.exports = { sendMail, mailStatus, applicationMail };
