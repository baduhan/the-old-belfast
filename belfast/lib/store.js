/* Kalıcı veri katmanı.
   - Üretim (Render): DATABASE_URL tanımlıysa PostgreSQL. Site içeriği, yedekler, yüklenen görseller,
     franchise başvuruları ve bildirim ayarları veritabanında tutulur; yeniden başlatma/deploy sonrası kaybolmaz.
   - Geliştirme: DATABASE_URL yoksa yerel dosyalar (data/). Render'da bu mod KALICI DEĞİLDİR; admin panel uyarır.
   - Test: DB_DRIVER=pglite → gömülü PostgreSQL (aynı SQL'i yerelde doğrulamak için).
   Tüm sorgular parametrelidir (SQL injection'a kapalı). */
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const SCHEMA = `
create table if not exists kv (key text primary key, value jsonb not null, updated_at timestamptz not null default now());
create table if not exists site_backups (id bigserial primary key, created_at timestamptz not null default now(), data jsonb not null);
create table if not exists uploads (name text primary key, mime text not null, data bytea not null, created_at timestamptz not null default now());
create table if not exists applications (
  id text primary key,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  status text not null default 'new',
  type text not null,
  name text not null,
  company text not null default '',
  email text not null,
  phone text not null,
  country text not null,
  city text not null,
  location text not null default '',
  budget text not null default '',
  experience text not null default '',
  message text not null default '',
  lang text not null default 'tr',
  consent_at timestamptz not null,
  consent_version text not null default '',
  notes jsonb not null default '[]'::jsonb,
  email_status text not null default 'pending',
  email_error text not null default ''
);
create index if not exists applications_created_idx on applications (created_at desc);
create index if not exists applications_status_idx on applications (status);
`;

const APP_COLS = ["id", "created_at", "updated_at", "status", "type", "name", "company", "email", "phone", "country", "city", "location", "budget", "experience", "message", "lang", "consent_at", "consent_version", "notes", "email_status", "email_error"];
const iso = (v) => (v instanceof Date ? v.toISOString() : v);
const rowApp = (r) => (r ? Object.fromEntries(APP_COLS.map((c) => [c, c === "notes" ? (typeof r.notes === "string" ? JSON.parse(r.notes) : r.notes || []) : iso(r[c])])) : null);

/* ---------- SQL sürücüsü (pg veya pglite) ---------- */
function sqlStore(exec, label) {
  const q = async (text, params = []) => (await exec(text, params)).rows;
  return {
    driver: label,
    persistent: label === "postgres",
    async init() { for (const s of SCHEMA.split(";").map((x) => x.trim()).filter(Boolean)) await q(s); },
    async getKV(key) { const r = await q("select value from kv where key = $1", [key]); return r[0] ? r[0].value : null; },
    async setKV(key, value) {
      await q("insert into kv (key, value, updated_at) values ($1, $2::jsonb, now()) on conflict (key) do update set value = excluded.value, updated_at = now()", [key, JSON.stringify(value)]);
    },
    async addBackup(data) {
      await q("insert into site_backups (data) values ($1::jsonb)", [JSON.stringify(data)]);
      await q("delete from site_backups where id not in (select id from site_backups order by id desc limit 30)");
    },
    async listBackups() { return (await q("select id, created_at from site_backups order by id desc")).map((r) => ({ id: String(r.id), at: iso(r.created_at) })); },
    async getBackup(id) { if (!/^\d+$/.test(String(id))) return null; const r = await q("select data from site_backups where id = $1", [Number(id)]); return r[0] ? r[0].data : null; },
    async putUpload(name, mime, buf) { await q("insert into uploads (name, mime, data) values ($1, $2, $3)", [name, mime, buf]); },
    async getUpload(name) { const r = await q("select mime, data from uploads where name = $1", [name]); return r[0] ? { mime: r[0].mime, data: Buffer.from(r[0].data) } : null; },
    async insertApp(a) {
      const cols = APP_COLS.filter((c) => a[c] !== undefined);
      const vals = cols.map((c) => (c === "notes" ? JSON.stringify(a[c]) : a[c]));
      await q(`insert into applications (${cols.join(",")}) values (${cols.map((c, i) => (c === "notes" ? `$${i + 1}::jsonb` : `$${i + 1}`)).join(",")})`, vals);
    },
    async listApps({ status, from, to, q: term } = {}) {
      const where = [], p = [];
      if (status === "open") where.push("status <> 'archived'");
      else if (status) { p.push(status); where.push(`status = $${p.length}`); }
      if (from) { p.push(from); where.push(`created_at >= $${p.length}::timestamptz`); }
      if (to) { p.push(to); where.push(`created_at < ($${p.length}::date + interval '1 day')`); }
      if (term) { p.push(`%${term.toLowerCase()}%`); where.push(`(lower(name) like $${p.length} or lower(email) like $${p.length} or lower(city) like $${p.length} or lower(company) like $${p.length})`); }
      const rows = await q(`select * from applications ${where.length ? "where " + where.join(" and ") : ""} order by created_at desc limit 500`, p);
      return rows.map(rowApp);
    },
    async countApps() { const r = await q("select status, count(*)::int as n from applications group by status"); return Object.fromEntries(r.map((x) => [x.status, x.n])); },
    async getApp(id) { const r = await q("select * from applications where id = $1", [id]); return rowApp(r[0]); },
    async updateApp(id, patch) {
      const sets = [], p = [];
      for (const [k, v] of Object.entries(patch)) {
        if (!["status", "notes", "email_status", "email_error"].includes(k)) continue;
        p.push(k === "notes" ? JSON.stringify(v) : v);
        sets.push(`${k} = $${p.length}${k === "notes" ? "::jsonb" : ""}`);
      }
      if (!sets.length) return this.getApp(id);
      p.push(id);
      await q(`update applications set ${sets.join(", ")}, updated_at = now() where id = $${p.length}`, p);
      return this.getApp(id);
    },
    async deleteApp(id) { const r = await q("delete from applications where id = $1 returning id", [id]); return r.length > 0; },
  };
}

/* ---------- Dosya sürücüsü (yalnızca geliştirme) ---------- */
function fileStore({ DATA_DIR, UPLOADS }) {
  const BACKUPS = path.join(DATA_DIR, "backups");
  const KV = (k) => path.join(DATA_DIR, k === "site" ? "site.json" : `${k}.json`);
  const APPS = path.join(DATA_DIR, "applications.json");
  const atomic = (f, s) => { const tmp = f + ".tmp"; fs.writeFileSync(tmp, s); fs.renameSync(tmp, f); };
  const readApps = () => (fs.existsSync(APPS) ? JSON.parse(fs.readFileSync(APPS, "utf8")) : []);
  const writeApps = (a) => atomic(APPS, JSON.stringify(a, null, 2));
  return {
    driver: "file",
    persistent: false,
    async init() { fs.mkdirSync(BACKUPS, { recursive: true }); fs.mkdirSync(UPLOADS, { recursive: true }); },
    async getKV(key) { const f = KV(key); return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, "utf8")) : null; },
    async setKV(key, value) { atomic(KV(key), JSON.stringify(value, null, 2)); },
    async addBackup(data) {
      const stamp = new Date().toISOString().replace(/[:.]/g, "-");
      fs.writeFileSync(path.join(BACKUPS, `site-${stamp}.json`), JSON.stringify(data, null, 2));
      const all = fs.readdirSync(BACKUPS).filter((f) => f.endsWith(".json")).sort();
      all.slice(0, Math.max(0, all.length - 30)).forEach((f) => fs.unlinkSync(path.join(BACKUPS, f)));
    },
    async listBackups() {
      return fs.readdirSync(BACKUPS).filter((f) => /^site-[\w-]+\.json$/.test(f)).sort().reverse().map((f) => {
        const m = f.match(/site-(\d{4})-(\d\d)-(\d\d)T(\d\d)-(\d\d)-(\d\d)/);
        return { id: f, at: m ? new Date(Date.UTC(+m[1], m[2] - 1, +m[3], +m[4], +m[5], +m[6])).toISOString() : null };
      });
    },
    async getBackup(id) { if (!/^site-[\w-]+\.json$/.test(id)) return null; const p = path.join(BACKUPS, id); return fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, "utf8")) : null; },
    async putUpload(name, mime, buf) { fs.writeFileSync(path.join(UPLOADS, name), buf); },
    async getUpload(name) {
      const p = path.join(UPLOADS, path.basename(name));
      if (!fs.existsSync(p)) return null;
      const ext = path.extname(p).toLowerCase();
      return { mime: { ".webp": "image/webp", ".jpg": "image/jpeg", ".png": "image/png", ".mp4": "video/mp4", ".webm": "video/webm" }[ext] || "application/octet-stream", data: fs.readFileSync(p) };
    },
    async insertApp(a) { const all = readApps(); all.push(a); writeApps(all); },
    async listApps({ status, from, to, q: term } = {}) {
      let a = readApps();
      if (status === "open") a = a.filter((x) => x.status !== "archived");
      else if (status) a = a.filter((x) => x.status === status);
      if (from) a = a.filter((x) => x.created_at >= new Date(from).toISOString());
      if (to) { const end = new Date(to); end.setUTCDate(end.getUTCDate() + 1); a = a.filter((x) => x.created_at < end.toISOString()); }
      if (term) { const t = term.toLowerCase(); a = a.filter((x) => [x.name, x.email, x.city, x.company].some((v) => String(v || "").toLowerCase().includes(t))); }
      return a.sort((x, y) => (x.created_at < y.created_at ? 1 : -1)).slice(0, 500);
    },
    async countApps() { return readApps().reduce((m, x) => ((m[x.status] = (m[x.status] || 0) + 1), m), {}); },
    async getApp(id) { return readApps().find((x) => x.id === id) || null; },
    async updateApp(id, patch) {
      const all = readApps(), a = all.find((x) => x.id === id);
      if (!a) return null;
      for (const k of ["status", "notes", "email_status", "email_error"]) if (patch[k] !== undefined) a[k] = patch[k];
      a.updated_at = new Date().toISOString();
      writeApps(all);
      return a;
    },
    async deleteApp(id) { const all = readApps(), n = all.length, rest = all.filter((x) => x.id !== id); writeApps(rest); return rest.length < n; },
  };
}

async function createStore(opts) {
  const url = process.env.DATABASE_URL;
  let store;
  if (process.env.DB_DRIVER === "pglite") {
    // Yalnızca test: gömülü PostgreSQL (PGLITE_MODULE ile yolu verilir)
    const { PGlite } = await import(process.env.PGLITE_MODULE ? "file://" + process.env.PGLITE_MODULE.replace(/\\/g, "/") : "@electric-sql/pglite");
    const db = new PGlite(process.env.PGLITE_DIR || undefined);
    store = sqlStore((t, p) => db.query(t, p), "pglite");
  } else if (url) {
    let Pool;
    try { ({ Pool } = require("pg")); } catch { throw new Error("DATABASE_URL tanımlı ama 'pg' paketi kurulu değil. Render Build Command: npm install"); }
    const pool = new Pool({ connectionString: url, max: 5, idleTimeoutMillis: 30000 });
    pool.on("error", (e) => console.error("PostgreSQL bağlantı hatası:", e.message));
    store = sqlStore((t, p) => pool.query(t, p), "postgres");
  } else {
    store = fileStore(opts);
  }
  await store.init();
  return store;
}

const newId = () => crypto.randomUUID();
module.exports = { createStore, newId };
