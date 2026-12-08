/* The Old Belfast — site + admin sunucusu (Node 18+)
   Çalıştır:  node server.js        → http://localhost:5510   ·   admin: /admin/
   Admin şifresi: ADMIN_PASSWORD ortam değişkeni; yoksa ilk açılışta data/.admin-password dosyasına üretilir.
   Kalıcı veri: DATABASE_URL (PostgreSQL) — bkz. lib/store.js. E-posta: RESEND_API_KEY + MAIL_FROM — bkz. lib/mailer.js */
const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { normalizeShop } = require("./shop-defaults");
const { normalizeLocations, normalizeFranchise, normalizeVideo } = require("./lib/content-defaults");
const { createStore, newId } = require("./lib/store");
const { sendMail, mailStatus, applicationMail } = require("./lib/mailer");

const ROOT = __dirname;
/* DATA_DIR: yerel geliştirmede veri klasörü (Render'da kalıcı değildir; üretimde DATABASE_URL kullanın) */
const DATA_DIR = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : path.join(ROOT, "data");
const DATA = path.join(DATA_DIR, "site.json");
const SEED = path.join(ROOT, "data", "site.json");
const PW_FILE = path.join(DATA_DIR, ".admin-password");
const UPLOADS = process.env.DATA_DIR ? path.join(DATA_DIR, "uploads") : path.join(ROOT, "img", "uploads");
const PORT = +process.env.PORT || 5510;
const SESSION_MS = 12 * 60 * 60 * 1000;

fs.mkdirSync(DATA_DIR, { recursive: true });

let PASSWORD = process.env.ADMIN_PASSWORD;
if (!PASSWORD) {
  if (fs.existsSync(PW_FILE)) PASSWORD = fs.readFileSync(PW_FILE, "utf8").trim();
  else {
    PASSWORD = crypto.randomBytes(12).toString("base64url");
    fs.writeFileSync(PW_FILE, PASSWORD + "\n", { mode: 0o600 });
    console.log("Yeni admin şifresi oluşturuldu → data/.admin-password");
  }
}
const PW_HASH = crypto.createHash("sha256").update(PASSWORD).digest();

const sessions = new Map(); // token -> expiry
const failures = new Map(); // ip -> {n, until}
let store = null;
let SITE = null; // site içeriğinin bellekteki kopyası (kaynak: store)

const TYPES = {
  ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg", ".webp": "image/webp", ".avif": "image/avif", ".ico": "image/x-icon", ".woff2": "font/woff2", ".woff": "font/woff",
  ".txt": "text/plain; charset=utf-8", ".map": "application/json", ".mp4": "video/mp4", ".webm": "video/webm",
};
/* Video için Range (kısmi içerik) desteği — Safari/iOS videoyu yalnızca 206 yanıtlarıyla oynatır */
function parseRange(h, size) {
  const m = /^bytes=(\d*)-(\d*)$/.exec(h || "");
  if (!m || (m[1] === "" && m[2] === "")) return null;
  let start = m[1] === "" ? size - +m[2] : +m[1];
  let end = m[1] !== "" && m[2] !== "" ? +m[2] : size - 1;
  if (m[1] === "") end = size - 1;
  if (start < 0) start = 0;
  if (start > end || start >= size) return false;
  return { start, end: Math.min(end, size - 1) };
}
const SEC = { "X-Content-Type-Options": "nosniff", "Referrer-Policy": "strict-origin-when-cross-origin", "X-Frame-Options": "SAMEORIGIN" };

const send = (res, code, body, headers = {}) => {
  const isObj = typeof body === "object" && !Buffer.isBuffer(body);
  res.writeHead(code, { "Content-Type": isObj ? "application/json; charset=utf-8" : "text/plain; charset=utf-8", "Cache-Control": "no-store", ...SEC, ...headers });
  res.end(isObj ? JSON.stringify(body) : body);
};

function readBody(req, limit) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on("data", (c) => {
      size += c.length;
      if (size > limit) { reject(Object.assign(new Error("too large"), { code: 413 })); req.destroy(); return; }
      chunks.push(c);
    });
    req.on("end", () => {
      try { resolve(JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}")); }
      catch { reject(Object.assign(new Error("bad json"), { code: 400 })); }
    });
    req.on("error", reject);
  });
}

function readRaw(req, limit) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on("data", (c) => {
      size += c.length;
      if (size > limit) { reject(Object.assign(new Error("Dosya çok büyük (en çok 40 MB)"), { code: 413 })); req.destroy(); return; }
      chunks.push(c);
    });
    req.on("end", () => resolve(Buffer.concat(chunks)));
    req.on("error", reject);
  });
}

const cookies = (req) => Object.fromEntries((req.headers.cookie || "").split(";").map((c) => c.trim().split("=").map((x) => { try { return decodeURIComponent(x); } catch { return x; } })).filter((p) => p[0]));
function authed(req) {
  const t = cookies(req).sid;
  const exp = t && sessions.get(t);
  if (!exp || exp < Date.now()) { if (t) sessions.delete(t); return false; }
  return true;
}
/* Yazma isteklerinde CSRF koruması: aynı origin + özel başlık */
const originOk = (req) => { const o = req.headers.origin; return !o || o === `http://${req.headers.host}` || o === `https://${req.headers.host}`; };
const sameOrigin = (req) => req.headers["x-admin"] === "1" && originOk(req);
/* Ziyaretçi IP'si (Render/Cloudflare arkasında başlıktan) — yalnızca bellekte, hız sınırı için; veritabanına yazılmaz */
function clientIp(req) {
  const h = req.headers;
  const v = h["cf-connecting-ip"] || h["true-client-ip"] || (h["x-forwarded-for"] || "").split(",")[0].trim();
  return (process.env.RENDER || process.env.TRUST_PROXY) && v ? v : req.socket.remoteAddress || "?";
}

/* ---------- Site içeriği ---------- */
function prepareSite(d) {
  d.shop = normalizeShop(d.shop);
  d.locations = normalizeLocations(d.locations);
  d.franchise = normalizeFranchise(d.franchise);
  d.video = normalizeVideo(d.video);
  return d;
}
function validateSite(d) {
  if (!d || typeof d !== "object") return "Geçersiz veri";
  if (!d.settings || !d.texts || !Array.isArray(d.categories)) return "settings, texts ve categories zorunlu";
  for (const c of d.categories) {
    if (!c.id || !Array.isArray(c.items)) return "Kategori hatalı: " + (c.id || "?");
    for (const it of c.items) if (!it.id || typeof it.price !== "number" || it.price < 0) return `Ürün hatalı: ${it.id || "?"} (${c.id})`;
  }
  if (d.locations !== undefined) {
    if (!Array.isArray(d.locations)) return "Lokasyon verisi hatalı";
    const ids = new Set();
    for (const l of d.locations) {
      if (!l || !l.id || !/^[\w-]{1,40}$/.test(l.id)) return "Lokasyon kimliği hatalı";
      if (ids.has(l.id)) return "Aynı kimlikli iki lokasyon var: " + l.id;
      ids.add(l.id);
      if (!String(l.name?.tr || "").trim()) return "Türkçe şube adı zorunlu";
      for (const k of ["lat", "lng"]) if (l[k] !== null && l[k] !== "" && l[k] !== undefined && !isFinite(+l[k])) return `Koordinat hatalı: ${l.name.tr}`;
    }
  }
  return null;
}
function validateShop(s) {
  if (s === undefined) return null; // eski istemciler: shop göndermezse dokunulmaz
  if (!s || !Array.isArray(s.zones) || !Array.isArray(s.products)) return "Shop verisi hatalı";
  const zids = new Set();
  for (const z of s.zones) {
    if (!z.id || !/^[\w-]{1,40}$/.test(z.id)) return "Shop alanı kimliği hatalı: " + (z.id || "?");
    if (zids.has(z.id)) return "Aynı kimlikli iki alan var: " + z.id;
    zids.add(z.id);
  }
  const pids = new Set();
  for (const p of s.products) {
    if (!p.id || !/^[\w-]{1,40}$/.test(p.id)) return "Shop ürün kimliği hatalı: " + (p.id || "?");
    if (pids.has(p.id)) return "Aynı kimlikli iki ürün var: " + p.id;
    pids.add(p.id);
    if (typeof p.price !== "number" || !isFinite(p.price) || p.price < 0) return `Fiyat hatalı: ${p.name?.tr || p.id}`;
    if (!zids.has(p.zone)) return `Ürünün alanı bulunamadı: ${p.name?.tr || p.id}`;
    if (!p.name || !String(p.name.tr || "").trim()) return `Türkçe ürün adı zorunlu: ${p.id}`;
  }
  return null;
}
/* Ziyaretçiye giden shop: gizli alan/ürünler çıkarılır, sıraya dizilir */
function publicShop(shop) {
  const zones = shop.zones.filter((z) => !z.hidden).sort((a, b) => a.order - b.order);
  const ids = new Set(zones.map((z) => z.id));
  const products = shop.products.filter((p) => !p.hidden && ids.has(p.zone)).sort((a, b) => a.order - b.order);
  return { version: shop.version, overview: shop.overview, zones, products };
}
/* Herkese açık site verisi: gizli lokasyonlar ve yönetici notları çıkarılır */
function publicSite() {
  const d = { ...SITE };
  d.locations = SITE.locations.filter((l) => !l.hidden).sort((a, b) => a.order - b.order).map(({ verifyNote, sources, ...l }) => l);
  d.shop = publicShop(SITE.shop);
  return d;
}
/* Next.js geliştirme sunucusu (localhost:3000) başka bir origin'den okur */
function cors(req) {
  const o = req.headers.origin || "";
  return /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(o) ? { "Access-Control-Allow-Origin": o, Vary: "Origin" } : {};
}
async function writeSite(d) {
  if (SITE) await store.addBackup(SITE);
  await store.setKV("site", d);
  SITE = d;
}

/* ---------- Franchise başvuruları ---------- */
const APP_TYPES = ["franchise", "location", "partnership", "other"];
const EXPERIENCE = ["none", "business", "hospitality", "multi"];
const STATUSES = ["new", "review", "contacted", "positive", "negative", "archived"];
const EMAIL_RE = /^[^\s@<>()[\],;:"]{1,64}@[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)*\.[A-Za-z]{2,24}$/;
const clean = (v, max) => String(v ?? "").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "").replace(/\s+\n/g, "\n").trim().slice(0, max);
const line = (v, max) => clean(v, max).replace(/\s+/g, " ");

/* Sunucu tarafı doğrulama — hata kodları istemcide 3 dilde gösterilir */
function validateApplication(b) {
  const f = {
    name: line(b.name, 100), company: line(b.company, 120), email: line(b.email, 254).toLowerCase(), phone: line(b.phone, 30),
    country: line(b.country, 60), city: line(b.city, 60), location: line(b.location, 120), budget: line(b.budget, 20),
    experience: line(b.experience, 20), type: line(b.type, 20), message: clean(b.message, 3000), lang: ["tr", "en", "ru"].includes(b.lang) ? b.lang : "tr",
  };
  const e = {};
  if (f.name.length < 3 || !/\p{L}/u.test(f.name)) e.name = "required";
  if (!f.email) e.email = "required"; else if (!EMAIL_RE.test(f.email)) e.email = "email";
  const digits = f.phone.replace(/\D/g, "");
  if (!f.phone) e.phone = "required"; else if (!/^[+\d\s().-]+$/.test(f.phone) || digits.length < 7 || digits.length > 15) e.phone = "phone";
  if (f.country.length < 2) e.country = "required";
  if (f.city.length < 2) e.city = "required";
  if (f.location.length < 2) e.location = "required";
  if (!APP_TYPES.includes(f.type)) e.type = "required";
  if (f.experience && !EXPERIENCE.includes(f.experience)) e.experience = "invalid";
  const budgets = (SITE.franchise.budgets || []).map((x) => x.id);
  if (f.budget && !budgets.includes(f.budget)) e.budget = "invalid";
  if (b.consentKvkk !== true) e.consentKvkk = "consent";
  if (b.consentContact !== true) e.consentContact = "consent";
  return { f, e };
}

/* Basit, bellek içi hız sınırı */
const hits = new Map();
function rateLimited(key, limits) {
  const now = Date.now();
  const arr = (hits.get(key) || []).filter((t) => now - t < 24 * 3600e3);
  for (const [n, ms] of limits) if (arr.filter((t) => now - t < ms).length >= n) { hits.set(key, arr); return true; }
  arr.push(now); hits.set(key, arr);
  return false;
}
setInterval(() => { const now = Date.now(); for (const [k, a] of hits) if (!a.some((t) => now - t < 24 * 3600e3)) hits.delete(k); }, 3600e3).unref();

const baseUrl = (req) => process.env.PUBLIC_URL || process.env.RENDER_EXTERNAL_URL || `http://${req.headers.host}`;
async function getNotify() {
  const n = (await store.getKV("notify")) || {};
  return { enabled: n.enabled !== false, recipients: Array.isArray(n.recipients) ? n.recipients : [] };
}
/* Başvuru önce kaydedilir; e-posta sonra denenir. E-posta başarısız olsa da kayıt kalır, durumu panelde görünür. */
async function notifyApplication(app, req) {
  const n = await getNotify();
  if (!n.enabled) return store.updateApp(app.id, { email_status: "disabled", email_error: "" });
  const r = await sendMail({ to: n.recipients, ...applicationMail(app, baseUrl(req)) });
  if (!r.ok) console.error("Başvuru e-postası gönderilemedi:", r.error);
  return store.updateApp(app.id, { email_status: r.ok ? "sent" : "failed", email_error: r.ok ? "" : r.error });
}

const IMG_SIG = { "image/webp": [0x52, 0x49, 0x46, 0x46], "image/jpeg": [0xff, 0xd8, 0xff], "image/png": [0x89, 0x50, 0x4e, 0x47] };
const EXT = { "image/webp": ".webp", "image/jpeg": ".jpg", "image/png": ".png" };

async function api(req, res, url) {
  const ip = clientIp(req);
  const p = url.pathname;

  if (p === "/api/login" && req.method === "POST") {
    const f = failures.get(ip);
    if (f && f.until > Date.now()) return send(res, 429, { error: "Çok fazla deneme. 15 dakika sonra tekrar deneyin." });
    const { password = "" } = await readBody(req, 4096);
    const ok = crypto.timingSafeEqual(crypto.createHash("sha256").update(String(password)).digest(), PW_HASH);
    if (!ok) {
      const n = (f?.n || 0) + 1;
      failures.set(ip, { n, until: n >= 8 ? Date.now() + 15 * 60 * 1000 : 0 });
      return send(res, 401, { error: "Şifre hatalı" });
    }
    failures.delete(ip);
    const token = crypto.randomBytes(32).toString("hex");
    sessions.set(token, Date.now() + SESSION_MS);
    const secure = (req.headers["x-forwarded-proto"] || "").includes("https") ? "; Secure" : "";
    return send(res, 200, { ok: true }, { "Set-Cookie": `sid=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${SESSION_MS / 1000}${secure}` });
  }
  if (p === "/api/logout" && req.method === "POST") {
    sessions.delete(cookies(req).sid);
    return send(res, 200, { ok: true }, { "Set-Cookie": "sid=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0" });
  }
  if (p === "/api/me") return send(res, 200, { authed: authed(req) });

  if (p === "/api/shop" && req.method === "GET") return send(res, 200, publicShop(SITE.shop), cors(req));

  /* Herkese açık: franchise başvurusu (yalnızca kayıt oluşturur; listeleme yetki ister) */
  if (p === "/api/franchise/apply" && req.method === "POST") {
    if (!originOk(req)) return send(res, 403, { error: "origin" });
    if (!/^application\/json/.test(req.headers["content-type"] || "")) return send(res, 415, { error: "type" });
    if (!SITE.franchise.enabled) return send(res, 403, { error: "closed" });
    const b = await readBody(req, 16 * 1024);
    // Bot tuzakları: gizli alan dolu ya da form insanüstü hızda gönderildiyse kayıt yapılmaz (bota başarı görünür)
    const elapsed = +b.elapsed || 0;
    const links = (String(b.message || "").match(/https?:\/\//gi) || []).length;
    if (b.website || elapsed < 3000 || links > 3) return send(res, 200, { ok: true });
    if (rateLimited("apply:" + ip, [[3, 10 * 60e3], [8, 24 * 3600e3]]) || rateLimited("apply:*", [[60, 3600e3]])) return send(res, 429, { error: "rate" });
    const { f, e } = validateApplication(b);
    if (Object.keys(e).length) return send(res, 400, { error: "validation", fields: e });
    const now = new Date().toISOString();
    const app = { id: newId(), created_at: now, updated_at: now, status: "new", ...f, consent_at: now, consent_version: SITE.franchise.consentVersion, notes: [], email_status: "pending", email_error: "" };
    await store.insertApp(app);
    notifyApplication(app, req).catch((err) => console.error("Bildirim hatası:", err.message)); // yanıtı bekletmez
    return send(res, 200, { ok: true });
  }

  if (p === "/api/data" && req.method === "GET") {
    if (!authed(req)) return send(res, 200, publicSite()); // eski istemciler için: herkese açık görünüm
    return send(res, 200, SITE);
  }

  // --- Buradan sonrası yetki ister ---
  if (!authed(req)) return send(res, 401, { error: "Oturum gerekli" });
  if (req.method !== "GET" && !sameOrigin(req)) return send(res, 403, { error: "Geçersiz istek kaynağı" });

  if (p === "/api/data" && req.method === "PUT") {
    const d = await readBody(req, 4 * 1024 * 1024);
    const err = validateSite(d) || validateShop(d.shop);
    if (err) return send(res, 400, { error: err });
    if (d.shop === undefined) d.shop = SITE.shop; // shop'u bilmeyen istemci silemesin
    if (d.locations === undefined) d.locations = SITE.locations;
    if (d.franchise === undefined) d.franchise = SITE.franchise;
    await writeSite(prepareSite(d));
    return send(res, 200, { ok: true, savedAt: new Date().toISOString() });
  }

  if (p === "/api/upload" && req.method === "POST") {
    const { dataUrl = "" } = await readBody(req, 12 * 1024 * 1024);
    const m = /^data:(image\/(?:webp|jpeg|png));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
    if (!m) return send(res, 400, { error: "Sadece WEBP, JPEG veya PNG yüklenebilir" });
    const buf = Buffer.from(m[2], "base64");
    if (buf.length > 8 * 1024 * 1024) return send(res, 413, { error: "Dosya 8 MB'den büyük" });
    if (!IMG_SIG[m[1]].every((b, i) => buf[i] === b)) return send(res, 400, { error: "Dosya içeriği görsel değil" });
    const name = `${Date.now()}-${crypto.randomBytes(4).toString("hex")}${EXT[m[1]]}`;
    await store.putUpload(name, m[1], buf);
    return send(res, 200, { src: `img/uploads/${name}` });
  }

  /* Video yükleme (ana sayfa arka planı): ham gövde, yalnızca MP4/WebM, en çok 40 MB, içerik imzası kontrol edilir */
  if (p === "/api/upload-video" && req.method === "POST") {
    const type = (req.headers["content-type"] || "").split(";")[0].trim();
    if (!["video/mp4", "video/webm"].includes(type)) return send(res, 400, { error: "Sadece MP4 veya WebM video yüklenebilir" });
    const buf = await readRaw(req, 40 * 1024 * 1024);
    const isMp4 = buf.length > 12 && buf.toString("ascii", 4, 8) === "ftyp";
    const isWebm = buf.length > 4 && buf[0] === 0x1a && buf[1] === 0x45 && buf[2] === 0xdf && buf[3] === 0xa3;
    if ((type === "video/mp4" && !isMp4) || (type === "video/webm" && !isWebm)) return send(res, 400, { error: "Dosya içeriği geçerli bir video değil" });
    const name = `${Date.now()}-${crypto.randomBytes(4).toString("hex")}${type === "video/mp4" ? ".mp4" : ".webm"}`;
    await store.putUpload(name, type, buf);
    return send(res, 200, { src: `img/uploads/${name}`, size: buf.length });
  }

  if (p === "/api/backups" && req.method === "GET") return send(res, 200, { backups: await store.listBackups() });
  if (p === "/api/restore" && req.method === "POST") {
    const { id = "", file = "" } = await readBody(req, 4096);
    const d = await store.getBackup(String(id || file));
    if (!d) return send(res, 404, { error: "Yedek bulunamadı" });
    await writeSite(prepareSite(d));
    return send(res, 200, { ok: true });
  }

  if (p === "/api/system" && req.method === "GET") {
    return send(res, 200, { storage: { driver: store.driver, persistent: store.persistent }, mail: mailStatus(), counts: await store.countApps() });
  }

  /* --- Bildirim ayarları (gizli anahtarlar burada değil, ortam değişkenlerinde) --- */
  if (p === "/api/notify" && req.method === "GET") return send(res, 200, { ...(await getNotify()), mail: mailStatus() });
  if (p === "/api/notify" && req.method === "PUT") {
    const b = await readBody(req, 8 * 1024);
    const list = [...new Set((Array.isArray(b.recipients) ? b.recipients : []).map((x) => line(x, 254).toLowerCase()).filter(Boolean))];
    const bad = list.find((x) => !EMAIL_RE.test(x));
    if (bad) return send(res, 400, { error: `Geçersiz e-posta adresi: ${bad}` });
    if (list.length > 10) return send(res, 400, { error: "En fazla 10 alıcı" });
    await store.setKV("notify", { enabled: b.enabled !== false, recipients: list });
    return send(res, 200, { ok: true });
  }
  if (p === "/api/notify/test" && req.method === "POST") {
    if (rateLimited("mailtest", [[5, 10 * 60e3]])) return send(res, 429, { error: "Çok sık deneme" });
    const n = await getNotify();
    const r = await sendMail({ to: n.recipients, subject: "The Old Belfast — test bildirimi", text: "Bu bir test e-postasıdır. Franchise başvurusu bildirimleri bu adrese gelecek.", html: "<p>Bu bir test e-postasıdır. Franchise başvurusu bildirimleri bu adrese gelecek.</p>" });
    return send(res, r.ok ? 200 : 502, r.ok ? { ok: true } : { error: r.error });
  }

  /* --- Franchise başvuruları (yalnızca admin) --- */
  if (p === "/api/applications" && req.method === "GET") {
    const s = url.searchParams;
    const status = s.get("status") || "";
    const date = (v) => (/^\d{4}-\d\d-\d\d$/.test(v || "") ? v : "");
    if (status && status !== "open" && !STATUSES.includes(status)) return send(res, 400, { error: "Geçersiz durum" });
    const list = await store.listApps({ status, from: date(s.get("from")), to: date(s.get("to")), q: line(s.get("q"), 80) });
    return send(res, 200, { applications: list, counts: await store.countApps() });
  }
  const am = /^\/api\/applications\/([\w-]{8,64})$/.exec(p);
  if (am) {
    const id = am[1];
    const app = await store.getApp(id);
    if (!app) return send(res, 404, { error: "Başvuru bulunamadı" });
    if (req.method === "GET") return send(res, 200, app);
    if (req.method === "PATCH") {
      const b = await readBody(req, 8 * 1024);
      const patch = {};
      if (b.status !== undefined) {
        if (!STATUSES.includes(b.status)) return send(res, 400, { error: "Geçersiz durum" });
        patch.status = b.status;
      }
      const note = clean(b.note, 2000);
      if (note) patch.notes = [...(app.notes || []), { at: new Date().toISOString(), text: note }];
      if (b.deleteNote !== undefined) patch.notes = (patch.notes || app.notes || []).filter((_, i) => i !== +b.deleteNote);
      if (b.resend === true) { await notifyApplication(app, req); return send(res, 200, await store.getApp(id)); }
      return send(res, 200, await store.updateApp(id, patch));
    }
    if (req.method === "DELETE") { await store.deleteApp(id); return send(res, 200, { ok: true }); }
  }

  return send(res, 404, { error: "Bulunamadı" });
}

async function serveStatic(req, res, url) {
  let p;
  try { p = decodeURIComponent(url.pathname); } catch { return send(res, 400, "400"); }
  if (p === "/shop" || p === "/lokasyonlar" || p === "/franchise") { res.writeHead(301, { Location: p + "/" + url.search }); return res.end(); }
  // Lokasyon detay sayfası: /lokasyonlar/<şube> → aynı sayfa, şube istemcide seçilir
  if (/^\/lokasyonlar\/[a-z0-9-]{1,80}\/?$/.test(p)) p = "/lokasyonlar/index.html";
  if (p.endsWith("/")) p += "index.html";
  let file = path.normalize(path.join(ROOT, p));
  const rel = path.relative(ROOT, file);
  // Gizli / sunucu dosyalarını asla servis etme
  if (rel.startsWith("..") || path.isAbsolute(rel) || /(^|[\\/])\./.test(rel) || /^(data|lib|node_modules)([\\/]|$)/.test(rel) && rel !== path.join("data", "site.json")
    || /^(server\.js|shop-defaults\.js|package(-lock)?\.json|README\.md)$/.test(rel)) {
    return send(res, 404, "404");
  }
  // Site içeriği: bellekten (gizli lokasyonlar çıkarılmış hâli)
  if (rel === path.join("data", "site.json")) return send(res, 200, JSON.stringify(publicSite()), { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-cache" });
  // Yüklenen görseller: kalıcı depodan
  if (rel.startsWith(path.join("img", "uploads") + path.sep)) {
    const name = path.basename(rel);
    if (!/^[\w.-]{1,80}$/.test(name)) return send(res, 404, "404");
    const u = await store.getUpload(name);
    if (!u) return send(res, 404, "404");
    const head = { "Content-Type": u.mime, "Cache-Control": "public, max-age=604800, immutable", "Accept-Ranges": "bytes", ...SEC };
    const r = parseRange(req.headers.range, u.data.length);
    if (r === false) { res.writeHead(416, { "Content-Range": `bytes */${u.data.length}` }); return res.end(); }
    if (r) { res.writeHead(206, { ...head, "Content-Range": `bytes ${r.start}-${r.end}/${u.data.length}`, "Content-Length": r.end - r.start + 1 }); return res.end(u.data.subarray(r.start, r.end + 1)); }
    res.writeHead(200, { ...head, "Content-Length": u.data.length });
    return res.end(u.data);
  }
  fs.stat(file, (e, st) => {
    if (e || !st.isFile()) return send(res, 404, "404");
    const ext = path.extname(file).toLowerCase();
    const cache = /^shop[\\/]_next[\\/]static/.test(rel) ? "public, max-age=31536000, immutable"
      : /^(img|shop[\\/]photos)[\\/]/.test(rel) ? "public, max-age=86400" : "no-cache";
    const head = { "Content-Type": TYPES[ext] || "application/octet-stream", "Cache-Control": cache, "Accept-Ranges": "bytes", ...SEC, ...(rel.startsWith("admin") ? { "X-Frame-Options": "DENY" } : {}) };
    const r = parseRange(req.headers.range, st.size);
    if (r === false) { res.writeHead(416, { "Content-Range": `bytes */${st.size}` }); return res.end(); }
    if (r) {
      res.writeHead(206, { ...head, "Content-Range": `bytes ${r.start}-${r.end}/${st.size}`, "Content-Length": r.end - r.start + 1 });
      return fs.createReadStream(file, { start: r.start, end: r.end }).pipe(res);
    }
    res.writeHead(200, { ...head, "Content-Length": st.size });
    fs.createReadStream(file).pipe(res);
  });
}

/* Tek seferlik içerik güncellemeleri. Veritabanı ilk açılışta depodaki site.json'dan doldurulur; sonradan depoya
   eklenen görsel/sahne değişiklikleri buraya bir kez uygulanır (her biri SITE.migrations içine kaydedilir, tekrar çalışmaz).
   Ürün metinleri, fiyatlar ve admin'de yazılan içerik değiştirilmez; uygulamadan önce otomatik yedek alınır. */
/* Depodaki shop sahnelerini (fotoğraflar + nokta koordinatları) veritabanına uygular */
function syncShopScenes(cur, seed) {
  const sh = cur.shop, ss = seed.shop;
  if (!ss) return;
  sh.overview = ss.overview;
  for (const z of ss.zones) {
    const t = sh.zones.find((x) => x.id === z.id);
    if (t) Object.assign(t, { desktop: z.desktop, mobile: z.mobile, spot: z.spot, spotM: z.spotM });
  }
  for (const p of ss.products) {
    const t = sh.products.find((x) => x.id === p.id);
    if (t) Object.assign(t, { pos: p.pos, posM: p.posM });
  }
}
const MIGRATIONS = [
  {
    id: "2026-12-08-shop-scenes-and-photos",
    apply(cur, seed) {
      syncShopScenes(cur, seed);
      for (const k of ["story1", "venue", "shopPromo"]) if (seed.images?.[k]) cur.images[k] = seed.images[k];
      const g = (cur.gallery || []).find((x) => x.src === "img/v2/gal-jersey-1536.webp");
      if (g) g.src = "img/v2/jersey-wall-1536.webp";
    },
  },
  // VIP: salon fotoğrafındaki gerçek localar · Bar mobil: üç ürün de görünen yeni kesim
  { id: "2026-12-08b-vip-booths-bar-mobile", apply: syncShopScenes },
];
async function runMigrations() {
  const done = new Set(SITE.migrations || []);
  const todo = MIGRATIONS.filter((m) => !done.has(m.id));
  if (!todo.length) return;
  const seed = prepareSite(JSON.parse(fs.readFileSync(SEED, "utf8")));
  const next = JSON.parse(JSON.stringify(SITE));
  for (const m of todo) { m.apply(next, seed); done.add(m.id); console.log("İçerik güncellemesi uygulandı:", m.id); }
  next.migrations = [...done];
  await writeSite(prepareSite(next)); // önceki hâl otomatik yedeklenir
}

async function boot() {
  store = await createStore({ DATA_DIR, UPLOADS });
  let d = await store.getKV("site");
  if (!d) {
    // İlk açılış: mevcut içerik (yerel dosya ya da depodaki başlangıç içeriği) veritabanına aktarılır
    const src = fs.existsSync(DATA) ? DATA : SEED;
    d = JSON.parse(fs.readFileSync(src, "utf8"));
    await store.setKV("site", prepareSite(d));
    console.log(`Başlangıç içeriği aktarıldı (${path.relative(ROOT, src)} → ${store.driver})`);
  }
  SITE = prepareSite(d);
  await runMigrations();
  if (!store.persistent) console.warn(`⚠ Veri sürücüsü: ${store.driver} — kalıcı değil. Üretimde DATABASE_URL tanımlayın.`);
  http
    .createServer(async (req, res) => {
      const url = new URL(req.url, `http://${req.headers.host || "localhost"}`);
      try {
        if (url.pathname.startsWith("/api/")) return await api(req, res, url);
        await serveStatic(req, res, url);
      } catch (e) {
        if (!res.headersSent) send(res, e.code || 500, { error: e.code ? e.message : "Sunucu hatası" });
        if (!e.code) console.error(e);
      }
    })
    .listen(PORT, () => console.log(`The Old Belfast → http://localhost:${PORT}  ·  admin → http://localhost:${PORT}/admin/  ·  veri: ${store.driver}`));
}
boot().catch((e) => { console.error("Sunucu başlatılamadı:", e.message); process.exit(1); });
