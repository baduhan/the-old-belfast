/* Shop'u (Next.js) sabit dosyalara derler ve ana sitenin /shop/ klasörüne kopyalar.
   Kullanım: node tools/build-shop.js */
const { execSync } = require("child_process");
const fs = require("fs");
const path = require("path");

const SHOP = path.join(__dirname, "..", "belfast-shop");
const OUT = path.join(SHOP, "out");
const DEST = path.join(__dirname, "..", "belfast", "shop");

console.log("› Shop derleniyor (next build, /shop)…");
fs.rmSync(OUT, { recursive: true, force: true });
execSync("npx next build", { cwd: SHOP, stdio: "inherit", env: { ...process.env, SHOP_EXPORT: "1", NEXT_TELEMETRY_DISABLED: "1" } });

console.log("› belfast/shop klasörüne kopyalanıyor…");
fs.rmSync(DEST, { recursive: true, force: true });
fs.cpSync(OUT, DEST, { recursive: true });

const count = (d) => fs.readdirSync(d, { withFileTypes: true }).reduce((n, e) => n + (e.isDirectory() ? count(path.join(d, e.name)) : 1), 0);
console.log(`✓ Tamam — ${count(DEST)} dosya → belfast/shop/`);
