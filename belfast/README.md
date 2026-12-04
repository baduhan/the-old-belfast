# The Old Belfast — web sitesi + yönetim paneli

## Çalıştırma
```
node server.js
```
- Site: http://localhost:5510 (dil: `?lang=tr`, `?lang=en`, `?lang=ru`)
- Admin paneli: http://localhost:5510/admin/

Node.js 18+ yeterli, ek paket gerekmez.

## Admin şifresi
- `ADMIN_PASSWORD` ortam değişkeni verilirse o kullanılır.
- Verilmezse ilk açılışta rastgele bir şifre üretilir ve `data/.admin-password` dosyasına yazılır.
  Şifreyi değiştirmek için bu dosyayı düzenleyip sunucuyu yeniden başlatın.
- Arka arkaya 8 hatalı girişte o IP 15 dakika engellenir.

## Veriler nerede?
| Dosya / klasör | İçerik |
|---|---|
| `data/site.json` | Tüm içerik: menü, fiyatlar, metinler (TR/EN/RU), etkinlikler, ayarlar |
| `data/backups/` | Her kayıttan önceki otomatik yedek (son 30) — panelden geri yüklenir |
| `img/uploads/` | Panelden yüklenen fotoğraflar (otomatik küçültülüp WEBP yapılır) |
| `js/i18n.js` | Düğme/etiket gibi sabit arayüz metinleri (3 dil) |

## Render'a yükleme (ücretsiz)
Proje kökü bir git deposudur; `render.yaml` kökte durur ve Render'a yalnızca `belfast/` klasörünü yayınlamasını söyler.
1. **GitHub:** github.com → sağ üstte **+ → New repository** → ad: `the-old-belfast` → **Private** → README ekleme → **Create repository**.
2. **Gönder:** proje klasöründe:
   ```
   git remote add origin https://github.com/KULLANICI_ADIN/the-old-belfast.git
   git push -u origin main
   ```
   İlk seferde tarayıcı açılır, GitHub hesabınla giriş yaparsın.
3. **Render:** render.com → **GitHub ile kaydol** → **New + → Blueprint** → `the-old-belfast` deposunu seç.
   Render `render.yaml` dosyasını okur; **ADMIN_PASSWORD** için kendi güçlü şifreni yaz → **Apply**.
4. 1–2 dakika sonra adres hazır: `https://the-old-belfast.onrender.com` (admin: `/admin/`, shop: `/shop/`).
5. Sonraki güncellemeler: `git add -A`, `git commit -m "…"`, `git push` → Render otomatik yeniden yayınlar.

**Ücretsiz planın sınırları:**
- 15 dakika ziyaretçi gelmezse uyur; sonraki ilk açılış ~50 saniye sürer.
- Disk kalıcı değildir: uyuyup uyanınca **admin panelinden yapılan değişiklikler ve yüklenen fotoğraflar sıfırlanır**.
  Kalıcı değişiklik için: `data/site.json` dosyasını GitHub'da güncelle (Render otomatik yeniden yayınlar).
- Gerçek kullanım için: Render **Starter** planı + **Disk** ekle (mount path: `/var/data`) ve ortam değişkeni
  `DATA_DIR=/var/data` tanımla. Böylece içerik, yedekler ve fotoğraflar kalıcı olur.

**Güncelleme:** Shop'ta değişiklik yaptıysan önce `node tools/build-shop.js` çalıştır, sonra değişen dosyaları GitHub'a yükle.

## Yayına alırken
- Node çalıştırabilen bir sunucu gerekir (VPS, Render, Railway vb.). Sadece statik hosting'e
  yüklenirse site çalışır ama admin paneli **kayıt yapamaz**.
- `data/` ve `img/uploads/` klasörleri kalıcı diskte olmalı; aksi hâlde yeniden başlatmada değişiklikler silinir.
- Mutlaka HTTPS arkasında çalıştırın (şifre ve oturum çerezi için).
- `data/.admin-password` ve `data/backups/` dosyaları sunucu tarafından dışarıya hiçbir zaman servis edilmez.
