/* The Old Belfast — site + admin sunucusu (bağımlılıksız, Node 18+)
   Çalıştır:  node server.js        → http://localhost:5510   ·   admin: /admin/
   Admin şifresi: ADMIN_PASSWORD ortam değişkeni; yoksa ilk açılışta data/.admin-password dosyasına üretilir. */
const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const ROOT = __dirname;
/* DATA_DIR: kalıcı disk (ör. Railway volume → /data). Verilmezse proje içindeki data/ kullanılır. */
const DATA_DIR = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : path.join(ROOT, "data");
const DATA = path.join(DATA_DIR, "site.json");
const SEED = path.join(ROOT, "data", "site.json");
const BACKUPS = path.join(DATA_DIR, "backups");
const PW_FILE = path.join(DATA_DIR, ".admin-password");
const UPLOADS = process.env.DATA_DIR ? path.join(DATA_DIR, "uploads") : path.join(ROOT, "img", "uploads");
const PORT = +process.env.PORT || 5510;
const SESSION_MS = 12 * 60 * 60 * 1000;

fs.mkdirSync(BACKUPS, { recursive: true });
fs.mkdirSync(UPLOADS, { recursive: true });
// Kalıcı disk ilk kez bağlandıysa başlangıç içeriğini kopyala
if (!fs.existsSync(DATA) && fs.existsSync(SEED)) { fs.copyFileSync(SEED, DATA); console.log("Başlangıç içeriği kopyalandı →", DATA); }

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

const TYPES = {
  ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg", ".webp": "image/webp", ".ico": "image/x-icon", ".woff2": "font/woff2", ".woff": "font/woff",
  ".txt": "text/plain; charset=utf-8", ".map": "application/json",
};

const send = (res, code, body, headers = {}) => {
  const isObj = typeof body === "object" && !Buffer.isBuffer(body);
  res.writeHead(code, { "Content-Type": isObj ? "application/json; charset=utf-8" : "text/plain; charset=utf-8", "Cache-Control": "no-store", ...headers });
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

const cookies = (req) => Object.fromEntries((req.headers.cookie || "").split(";").map((c) => c.trim().split("=").map(decodeURIComponent)).filter((p) => p[0]));
function authed(req) {
  const t = cookies(req).sid;
  const exp = t && sessions.get(t);
  if (!exp || exp < Date.now()) { if (t) sessions.delete(t); return false; }
  return true;
}
/* Yazma isteklerinde CSRF koruması: aynı origin + özel başlık */
function sameOrigin(req) {
  if (req.headers["x-admin"] !== "1") return false;
  const o = req.headers.origin;
  return !o || o === `http://${req.headers.host}` || o === `https://${req.headers.host}`;
}

function validateSite(d) {
  if (!d || typeof d !== "object") return "Geçersiz veri";
  if (!d.settings || !d.texts || !Array.isArray(d.categories)) return "settings, texts ve categories zorunlu";
  for (const c of d.categories) {
    if (!c.id || !Array.isArray(c.items)) return "Kategori hatalı: " + (c.id || "?");
    for (const it of c.items) if (!it.id || typeof it.price !== "number" || it.price < 0) return `Ürün hatalı: ${it.id || "?"} (${c.id})`;
  }
  return null;
}

function writeSite(d) {
  if (fs.existsSync(DATA)) {
    const stamp = new Date().toISOString().replace(/[:.]/g, "-");
    fs.copyFileSync(DATA, path.join(BACKUPS, `site-${stamp}.json`));
    const all = fs.readdirSync(BACKUPS).filter((f) => f.endsWith(".json")).sort();
    all.slice(0, Math.max(0, all.length - 30)).forEach((f) => fs.unlinkSync(path.join(BACKUPS, f)));
  }
  const tmp = DATA + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(d, null, 2));
  fs.renameSync(tmp, DATA);
}

const IMG_SIG = { "image/webp": [0x52, 0x49, 0x46, 0x46], "image/jpeg": [0xff, 0xd8, 0xff], "image/png": [0x89, 0x50, 0x4e, 0x47] };
const EXT = { "image/webp": ".webp", "image/jpeg": ".jpg", "image/png": ".png" };

async function api(req, res, url) {
  const ip = req.socket.remoteAddress;

  if (url.pathname === "/api/login" && req.method === "POST") {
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
    return send(res, 200, { ok: true }, { "Set-Cookie": `sid=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${SESSION_MS / 1000}` });
  }
  if (url.pathname === "/api/logout" && req.method === "POST") {
    sessions.delete(cookies(req).sid);
    return send(res, 200, { ok: true }, { "Set-Cookie": "sid=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0" });
  }
  if (url.pathname === "/api/me") return send(res, 200, { authed: authed(req) });

  if (url.pathname === "/api/data" && req.method === "GET") {
    return send(res, 200, fs.readFileSync(DATA), { "Content-Type": "application/json; charset=utf-8" });
  }

  // --- Buradan sonrası yetki ister ---
  if (!authed(req)) return send(res, 401, { error: "Oturum gerekli" });
  if (req.method !== "GET" && !sameOrigin(req)) return send(res, 403, { error: "Geçersiz istek kaynağı" });

  if (url.pathname === "/api/data" && req.method === "PUT") {
    const d = await readBody(req, 3 * 1024 * 1024);
    const err = validateSite(d);
    if (err) return send(res, 400, { error: err });
    writeSite(d);
    return send(res, 200, { ok: true, savedAt: new Date().toISOString() });
  }

  if (url.pathname === "/api/upload" && req.method === "POST") {
    const { dataUrl = "" } = await readBody(req, 12 * 1024 * 1024);
    const m = /^data:(image\/(?:webp|jpeg|png));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
    if (!m) return send(res, 400, { error: "Sadece WEBP, JPEG veya PNG yüklenebilir" });
    const buf = Buffer.from(m[2], "base64");
    if (buf.length > 8 * 1024 * 1024) return send(res, 413, { error: "Dosya 8 MB'den büyük" });
    if (!IMG_SIG[m[1]].every((b, i) => buf[i] === b)) return send(res, 400, { error: "Dosya içeriği görsel değil" });
    const name = `${Date.now()}-${crypto.randomBytes(4).toString("hex")}${EXT[m[1]]}`;
    fs.writeFileSync(path.join(UPLOADS, name), buf);
    return send(res, 200, { src: `img/uploads/${name}` });
  }

  if (url.pathname === "/api/backups" && req.method === "GET") {
    const list = fs.readdirSync(BACKUPS).filter((f) => f.endsWith(".json")).sort().reverse();
    return send(res, 200, { backups: list });
  }
  if (url.pathname === "/api/restore" && req.method === "POST") {
    const { file = "" } = await readBody(req, 4096);
    if (!/^site-[\w-]+\.json$/.test(file)) return send(res, 400, { error: "Geçersiz yedek" });
    const p = path.join(BACKUPS, file);
    if (!fs.existsSync(p)) return send(res, 404, { error: "Yedek bulunamadı" });
    const d = JSON.parse(fs.readFileSync(p, "utf8"));
    writeSite(d);
    return send(res, 200, { ok: true });
  }

  return send(res, 404, { error: "Bulunamadı" });
}

function serveStatic(req, res, url) {
  let p;
  try { p = decodeURIComponent(url.pathname); } catch { return send(res, 400, "400"); }
  if (p === "/shop") { res.writeHead(301, { Location: "/shop/" }); return res.end(); }
  if (p.endsWith("/")) p += "index.html";
  let file = path.normalize(path.join(ROOT, p));
  let rel = path.relative(ROOT, file);
  // Gizli / sunucu dosyalarını asla servis etme
  if (rel.startsWith("..") || path.isAbsolute(rel) || /(^|[\\/])\./.test(rel) || /^data[\\/]backups/.test(rel) || /^(server\.js|package\.json|README\.md)$/.test(rel)) {
    return send(res, 404, "404");
  }
  // Kalıcı diskteki içerik ve yüklemeler
  if (rel === path.join("data", "site.json")) file = DATA;
  else if (rel.startsWith(path.join("img", "uploads") + path.sep)) {
    file = path.join(UPLOADS, path.basename(rel));
  }
  fs.stat(file, (e, st) => {
    if (e || !st.isFile()) return send(res, 404, "404");
    const ext = path.extname(file).toLowerCase();
    const cache = /^shop[\\/]_next[\\/]static/.test(rel) ? "public, max-age=31536000, immutable"
      : /^(img|shop[\\/]photos)[\\/]/.test(rel) ? "public, max-age=86400" : "no-cache";
    res.writeHead(200, { "Content-Type": TYPES[ext] || "application/octet-stream", "Cache-Control": cache, "X-Content-Type-Options": "nosniff" });
    fs.createReadStream(file).pipe(res);
  });
}

http
  .createServer(async (req, res) => {
    const url = new URL(req.url, `http://${req.headers.host || "localhost"}`);
    try {
      if (url.pathname.startsWith("/api/")) return await api(req, res, url);
      serveStatic(req, res, url);
    } catch (e) {
      send(res, e.code || 500, { error: e.code ? e.message : "Sunucu hatası" });
      if (!e.code) console.error(e);
    }
  })
  .listen(PORT, () => console.log(`The Old Belfast → http://localhost:${PORT}  ·  admin → http://localhost:${PORT}/admin/`));
