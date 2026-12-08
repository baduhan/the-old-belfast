# The Old Belfast — Fotoğraf Envanteri ve İşleme Planı
*Cinematic Heritage yeniden tasarımı · 1. Aşama (denetim) · görsellerde henüz hiçbir değişiklik yapılmadı*

Görsel özet: [foto-envanteri-mevcut.jpg](foto-envanteri-mevcut.jpg) (sitedeki 9 + Shop'taki 6 işlenmiş görsel, numaralı).

---

## 1. Temel bulgular

| # | Bulgu | Etkisi | Öneri |
|---|---|---|---|
| 1 | **Tüm kaynak fotoğraflar WhatsApp sıkıştırmalı, 1024 × 576 px.** Sitedeki 2048 px'lik dosyalar bunların 2 kat büyütülmüş hâli; gerçek ayrıntı yok. | Tam ekran "sinematik" kullanımda (özellikle Retina / 4K) yumuşak ve sıkıştırma izli görünür. Bu, tasarımın tavanını belirleyen en büyük sınır. | **Telefondaki orijinal dosyaları** (genelde 4032 × 3024, HEIC/JPG) WhatsApp yerine Google Drive / AirDrop / USB ile alalım. Aynı kareler, 4 kat çözünürlük. |
| 2 | **Shop görselleri aşırı karartılmış.** Gömük siyah oranı: vip.webp %16,6 · bar.webp %8,9 · overview %6,5 (orijinallerde %0–3). | Brief'teki "aşırı karartma" kuralını ihlal ediyor; ahşap ve deri dokusu kayboluyor. | Orijinallerden yeniden işlenecek: gölgeler açılacak, "loş" his ışık/vinyet ile verilecek. |
| 3 | **Beyaz dengesi tutarsız.** Sıcaklık (R−B) −5 ile +52 arasında; m-vip.webp ve g-booths soğuk, story-glasses ve m-bar çok sıcak. | Sayfalar arasında renk "atlıyor"; tek marka hissi zayıf. | Tek bir derecelendirme reçetesi (aşağıda §4) + kare başına beyaz dengesi düzeltmesi. |
| 4 | **Tüm fotoğraflar gündüz çekilmiş.** Pencerelerden gün ışığı, patlak pencereler (g-booths %3,8), klima, "Sigara İçilmez" tabelaları, Coca-Cola dolabı, flipchart görünüyor. | "Koyu, amber ışıklı" yönle çelişiyor. Gün ışığını geceye çevirmek mekânı olduğundan farklı gösterir; **yapılmayacak**. | Mevcut kareler sadece doğal sınırlar içinde işlenecek. Gerçek akşam atmosferi için **akşam çekimi** (§6). |
| 5 | **Shop ürünlerinin gerçek fotoğrafı yok.** Pint bardağı, pipet seti, kokteyl kiti, shaker, jigger ve kristal bardak şu an SVG çizim. | Brief: ürünler gerçek fotoğrafla gösterilmeli. | Gerçek ürün çekimi gerekli (§6). Çizimler o zamana kadar "çizim" olduğu belli şekilde kalır, fotoğraf gibi sunulmaz. |
| 6 | **Shop'taki ürünler ve fiyatlar prototip için uyduruldu.** İşletmenin gerçekte böyle ürünler satıp satmadığını bilmiyoruz. | "İşletme bilgisini izinsiz değiştirme / yanıltma" kuralı. | **Senin onayın gerekli:** gerçek ürün listesi + fiyatlar. Onay gelene kadar Shop'a "örnek ürünler" ibaresi koymayı öneriyorum. |
| 7 | **VIP Masa'daki üç ürün noktası boş masanın üstünde.** Ürünler fotoğrafta fiziksel olarak yok. | Ürün "masada duruyor" izlenimi veriyor. | Ürünler masaya konup çekildiğinde noktalar gerçek nesnelerin üstüne taşınır. O zamana kadar nokta etiketlerinde ürün çizimi gösterilir, fotoğrafmış gibi davranılmaz. |
| 8 | **Menü ürün görselleri (123 ürün, 111 benzersiz görsel) Pardon sunucusundan çekiliyor.** İçlerinde mekâna ait görünen yemek fotoğrafları, marka şişe/kutu görselleri ve logo kompozisyonları var. | Hangilerinin işletmenin kendi çekimi olduğunu doğrulayamıyorum. Ayrıca Pardon hesabı kapanırsa görseller kaybolur. | İşletme hangi görsellerin kendi çekimi olduğunu onaylamalı. Onaylananlar siteye kopyalanıp aynı reçeteyle işlenir; diğerleri için menü fotoğrafsız, tipografik liste olarak tasarlanır. |
| 9 | **Shop görselleri iki yerde duruyor:** `belfast-shop/public/photos` (kaynak) ve `belfast/shop/photos` (derleme kopyası). | Karışıklık riski. | Kaynak tek yer: `belfast-shop/public/photos`. Derleme kopyası her derlemede otomatik üretilir; elle düzenlenmez. |

---

## 2. Orijinal → site eşleşmesi

Orijinaller: `Desktop\belfast\` (25 adet, **dokunulmadı, dokunulmayacak**). Kısa adlar: `07(1)` = `WhatsApp Image 2026-12-04 at 12.17.07 (1).jpeg`.

| Orijinal | Yön | Ölçüm (parlaklık / kontrast / patlak% / gömük% / sıcaklık) | Kullanıldığı yer |
|---|---|---|---|
| 07(1) bar ucu, pipet kapları, tabureler | yatay | 87 / 61 / 0,9 / 0,2 / 26 | — (kullanılmıyor) |
| 07(2) tezgah: kristal bardak, jigger, tin, B01 | yatay | 77 / 54 / 0,1 / 0,3 / 40 | g-counter, shop/bar |
| 07(3) bar lavabo / ekipman | yatay | 72 / 51 / 0,1 / 3,2 / 31 | — (zayıf, kullanılmamalı) |
| 07 bar ucu, bardaklar, şişeler | yatay | 82 / 62 / 0,4 / 1,9 / 19 | — |
| 08(1) kavanozlar, kırmızı mat | yatay | 68 / 52 / 0 / 0,8 / 31 | — |
| 08(2) 8'li bira kulesi | yatay | 83 / 63 / 1,5 / 1,1 / 15 | g-taps |
| 08 jigger + shaker tinleri | yatay | 73 / 49 / 0,1 / 0,2 / 17 | — (ürün çekimi için değerli) |
| 09(1) bar + Becks/Efes matlar, B03 | yatay | 86 / 52 / 0,2 / 0 / 20 | — |
| 09 arka bar | yatay | 83 / 60 / 0,3 / 0,2 / 17 | — |
| 10(1) asılı kadehler + ampul | yatay | 75 / 59 / 0,9 / 0,4 / 32 | story-glasses |
| 10(2) kupalar, kadeh askısı, musluklar | yatay | 87 / 64 / 0,8 / 0,7 / 19 | **hero** |
| 10 bar geniş | yatay | 74 / 57 / 0,3 / 1,1 / 15 | — |
| 11(1) kupalar + Stout Burger ekranı | yatay | 84 / 64 / 0,9 / 1,1 / 26 | story-mugs |
| 11 kupalar geniş | yatay | 89 / 66 / 1,6 / 1,4 / 17 | — |
| 33(1) koridor, masalar | **dikey** | 100 / 62 / 0,7 / 1,5 / 15 | — |
| 33(2) loca + masa | **dikey** | 88 / 56 / 1,7 / 0 / −8 | shop/m-vip |
| 33 ana salon geniş | yatay | 85 / 61 / 0,7 / 1,2 / 15 | g-salon, shop/overview |
| 34(1) salon, masalar | **dikey** | 94 / 58 / 0,8 / 1,0 / 34 | — |
| 34 masalar | yatay | 90 / 55 / 0 / 0,3 / 9 | — |
| 35 forma duvarı + localar | yatay | 100 / 56 / 0,3 / 0,5 / 23 | g-jersey |
| 36(1) chesterfield localar | yatay | 93 / 69 / **3,9** / 0,2 / 0 | g-booths, shop/vip |
| 36 localar | yatay | 87 / 58 / 0,2 / 0,7 / 15 | — |
| 59 yeşil bar + tabureler | yatay | 99 / 55 / 0,2 / 0,5 / 17 | g-bar |
| 00(1) bar köşesi, Stella | **dikey** | 91 / 55 / 0,2 / 0,4 / 39 | shop/m-bar |
| 00 bar boyunca salon | **dikey** | 92 / 57 / 0,5 / 1,6 / 27 | shop/m-overview |

---

## 3. Görsel bazında envanter ve plan

Ölçüm sırası: parlaklık (0–255) / kontrast / % patlak / % gömük / sıcaklık (R−B).

| Dosya | Konum | Bölüm | Mevcut kalite | Önerilen kırpma | Renk işlemi | Yeni foto gerekli mi? |
|---|---|---|---|---|---|---|
| hero.webp | belfast/img | Hero | İyi konu (kupalar, musluklar); kalabalık, buzdolabı yeşili baskın. 84/67/0,6/2,4/30 | Masaüstü 21:9 sinema kırpması (kupalar + kadeh askısı, buzdolabı dışarıda). Mobil için 4:5 dikey kırpma (kupalar + musluk). | Buzdolabı LED yeşilini −30 doygunluk; amber vurgular; gölgeler hafif açık. | **Evet (ideal):** akşam, ışıklar açık, aynı açı. |
| story-glasses.webp | belfast/img | Hikâyemiz | **En sinematik kare.** Fazla sıcak (49). | 4:5 dikey, ampul üst üçte birde. | Sıcaklığı ~30'a indir; highlight koruma (ampul). | Hayır |
| story-mugs.webp | belfast/img | Hikâyemiz (küçük) | Eğik, kesik kompozisyon; mavi kupa dikkat dağıtıyor. | 11(1)'den yeniden kırpma: kupa sırası yatay 3:2. | Mavi kanal −15 doygunluk. | Hayır (yeniden kırpma) |
| g-salon.webp | belfast/img | Mekân / galeri | Mekânı en iyi anlatan geniş kare; tavan soğuk; Coca-Cola dolabı ve flipchart görünüyor. | 16:9; sol alt dolap dışarıda. | Tavan griyi nötrle, ahşabı ısıt. | Akşam versiyonu istenir |
| g-bar.webp | belfast/img | Galeri / Rezervasyon | Güçlü: yeşil bar + tabureler. Zemin parlak. | 3:4 dikey (galeride dikey kare), 16:9 masaüstü. | Zemin highlight −; bar yeşilini derinleştir (koyu yeşil marka rengi). | Hayır |
| g-taps.webp | belfast/img | Galeri / Fıçı bira başlığı | Net, ürün odaklı. | 21:9 şerit (musluk sırası) — menüde "Fıçı Bira" başlığı için. | Nötr; metal yansımaları koru. | Hayır |
| g-booths.webp | belfast/img | Galeri / Rezervasyon | Patlak pencereler (%3,8); klima + tabela görünüyor. | Sağ alt localara 4:3; klima dışarıda. | Pencere highlight kurtarma; soğuk (0) → sıcak 20. | Akşam versiyonu istenir |
| g-counter.webp | belfast/img | Galeri | **En zayıf:** arka bar dağınık (bulaşık makinesi). | Alt şerit (tezgah + aletler) 21:9 veya galeriden çıkar. | — | Evet: düzenli tezgah çekimi |
| g-jersey.webp | belfast/img | Etkinlikler (maç) | Forma iyi; Coca-Cola dolabı baskın. | Forma + localar 4:3; dolap kenarda. | Kırmızı doygunluk −. | Maç gecesi çekimi istenir |
| shop/overview.webp | belfast-shop/public/photos | Shop masaüstü sahne | **Fazla karanlık** (%6,5 gömük). | Aynı. | Orijinal 33'ten yeniden: gölgeleri açarak. | Akşam versiyonu istenir |
| shop/bar.webp | 〃 | Shop bar yakın plan | **Fazla karanlık** (%8,9); altta sarı sandalye sırtları. | Alt kenarı 20 px daha kırp. | Yeniden işle. | Hayır |
| shop/vip.webp | 〃 | Shop VIP yakın plan | **En karanlık** (%16,6 gömük). | Aynı. | Yeniden işle. | Ürünlerin masada olduğu çekim |
| shop/m-overview.webp | 〃 | Shop mobil sahne | İyi kompozisyon; %7,3 gömük. | Aynı. | Yeniden işle. | Hayır |
| shop/m-bar.webp | 〃 | Shop mobil bar | Dağınık (peçetelik, kafes); fazla sıcak (52). | Üst kafesi azalt. | Sıcaklık ~30. | Hayır |
| shop/m-vip.webp | 〃 | Shop mobil VIP | Soğuk (−5); patlak pencere. | Aynı. | Isıt ~25; pencere kurtarma. | Ürünlü çekim |
| Logo | Pardon sunucusu | Üst menü, giriş | Düşük çözünürlüklü; harici. | — | — | **Evet: logo vektör (SVG/AI) dosyası** |
| Happy Hour afişi | Pardon sunucusu | Happy Hour | Pazarlama grafiği, fotoğraf değil. | — | Dokunulmaz. | Hayır (grafik olarak kalır) |
| Menü ürün görselleri (111) | Pardon sunucusu | Menü / imza / kampanyalar | Kaynağı doğrulanamadı (§1-8). | — | Onaylananlar aynı reçeteyle işlenir. | İşletme onayı gerekli |

---

## 4. Sinematik renk reçetesi (önerilen, tüm site için tek)

Hepsi **orijinal 1024 px dosyalardan** baştan uygulanacak; mevcut site dosyalarının üstüne yazılmayacak.

1. **Beyaz dengesi:** Kare başına nötr noktadan ölçülür; hedef sıcaklık R−B ≈ 22–30 (sıcak ama doğal).
2. **Ton eğrisi:** Siyah noktası 12'de tutulur (gömük < %1,5); orta tonlar korunur; highlight omuzu ile patlak < %0,5.
3. **Bölünmüş tonlama:** Gölgelere çok hafif koyu yeşil-mavi (marka zemini), parlak alanlara amber. Yoğunluk %8–12; fark edilmeyecek kadar ince.
4. **Doygunluk:** Genel −5; LED yeşili, Coca-Cola kırmızısı ve mavi kupa gibi baskın renkler seçici −20/−30. Ahşap ve pirinç tonları korunur.
5. **Keskinlik / gren:** Büyütme yalnızca 1,5×'e kadar; üstüne ince film greni (sıkıştırma izlerini gizler, uydurma ayrıntı eklemez).
6. **"Loş" his:** Pikselleri karartarak değil, sayfa tasarımında vinyet ve gradyanla verilir (geri alınabilir, fotoğrafa gömülmez).
7. **Çıktı:** AVIF + WebP, her görsel için 3 genişlik (640 / 1280 / 2048) + mobil için ayrı dikey kırpımlar; `srcset` ile servis edilir.

**Dosya düzeni (hiçbir şey silinmez):**
- `Desktop\belfast\` → orijinaller (değişmez)
- `belfast/img/` → mevcut dosyalar olduğu gibi kalır
- `belfast/img/v2/` → yeni derecelendirilmiş seriler (site bunlara geçer)
- `belfast-shop/public/photos/v2/` → Shop'un yeni serisi

---

## 5. Bölüm bazında sanat yönetimi (özet)

| Bölüm | Kompozisyon (masaüstü) | Mobil | Kullanılacak gerçek görsel |
|---|---|---|---|
| Hero | 21:9 sinema karesi, sol altta büyük serif başlık, sağda dikey "Est." şeridi | 4:5 dikey kırpma, başlık altta | hero (10(2)) |
| Hikâye | Asimetrik: büyük dikey kare sola taşar, metin dar sütunda, büyük alıntı | Tek sütun, kare tam genişlik | story-glasses + 11(1) |
| Mekân | Tam genişlik panorama + üstte ince altyazı şeridi | Yatay kaydırmalı panorama | g-salon |
| Galeri | Kontakt baskı / "film şeridi" düzeni, farklı oranlar | 2 sütun, farklı yükseklikler | g-bar, g-booths, g-taps, g-jersey |
| Etkinlikler | Editoryal liste (tarih büyük, çizgilerle ayrılmış), kart yok | Aynı liste | g-jersey (maç) |
| İmza içecekler | Numaralı, büyük tipografik liste + tek fotoğraf | Yatay kaydırma | Onaylanmış menü fotoğrafları |
| Happy Hour | Pirinç tabela hissi: koyu yeşil blok, büyük saat rakamları | Aynı | Afiş (grafik) |
| Kampanyalar | Fiyat odaklı tipografik tablo | Liste | — |
| Menü | Klasik pub menü kartı: noktalı fiyat çizgileri, kategori başlıklarında şerit fotoğraf | Sekmeli, yapışkan kategori çubuğu | g-taps (fıçı bira), onaylı ürünler |
| Rezervasyon | Bölünmüş ekran: solda dikey bar fotoğrafı, sağda form | Fotoğraf üstte, form altta | g-bar |
| İletişim | Harita + büyük adres tipografisi + taksi kartı | Aynı | — |
| Shop | Mevcut sahne + nokta deneyimi korunur; ürün kartları gerçek ürün fotoğrafıyla | Mevcut dikey düzen | Shop serisi (yeniden işlenmiş) |

---

## 6. Eksik fotoğraflar — çekim listesi

Bunlar mevcut arşivden üretilemez; **yerine uydurma ya da stok görsel konulmayacak.** Gelene kadar ilgili bölümler fotoğrafsız, tipografik tasarlanır.

| Öncelik | Çekim | Neden | Not |
|---|---|---|---|
| 1 | **Mevcut 25 karenin orijinal çözünürlüklü dosyaları** | Kalite tavanı (§1-1) | Telefon galerisinden, WhatsApp'sız |
| 1 | **Logo vektör dosyası** | Üst menü / favicon netliği | SVG, AI veya PDF |
| 2 | **Akşam atmosferi** — aynı açılardan (hero, salon, localar, bar), ışıklar açık, gün batımı sonrası | "Amber ışık" yönü ancak gerçek akşam karesiyle doğru olur | Tripod, 1/30 sn, insanlar yoksa daha iyi |
| 2 | **Dış cephe + giriş** | Turistin mekânı tanıması (taksi kartı, İletişim) | Gündüz + akşam |
| 2 | **İmza kokteyller** (Sefid, Dark & Skye, Black Velvet, IPA Spritz) ve 2–3 yemek | Menü / imza bölümünün gerçek görseli | Bar tezgahında, mekân ışığında |
| 3 | **Shop ürünleri** (gerçekten satılacaksa) — tek tek, nötr koyu zeminde + VIP masada birlikte | §1-5, §1-7 | Ürün listesi onayından sonra |
| 3 | Maç gecesi / canlı müzik | Etkinlikler bölümü | Kişilerin izniyle |
| 3 | Barmen çalışırken (eller, döküm) | Hikâye bölümü | İzinli |

---

## 7. Senin onayın gereken kararlar

1. **Renk reçetesi (§4)** ve "fotoğrafı karartmak yerine tasarımla loşluk" yaklaşımı uygun mu?
2. **Mevcut 25 karenin orijinal dosyaları** gönderilebilir mi? Gönderilirse işlemeye onlarla başlarım; gönderilemezse mevcut 1024 px dosyalarla devam ederim (sınırlarıyla).
3. **Shop ürünleri:** Gerçek ürün listesi ve fiyatlar nedir? Onaya kadar Shop'a "örnek ürünler" ibaresi eklensin mi?
4. **Menü görselleri:** Pardon'daki görsellerden hangileri işletmenin kendi çekimi?
5. **Tipografi:** Mevcut Cormorant Garamond (başlık) + Inter (metin) korunsun mu, yoksa daha editoryal bir eşleşme mi denensin? Önerim: başlıkta Cormorant korunur, metin için daha karakterli bir grotesk (ör. *Manrope* ya da *Instrument Sans*) ve küçük büyük harf etiketler için ayrı bir aralık sistemi.

*Hazırlayan: denetim betiği ölçümleri + tek tek görsel inceleme · Mevcut dosyalarda değişiklik yapılmadı.*

---

## 8. Uygulama durumu (2. – 7. Aşama)

**Renk işleme:** `tools/grade-v2.js` — §4 reçetesi, orijinallerden baştan. Büyütme en çok 1,5×. Çıktılar:
`belfast/img/v2/` (12 kare × 640/1024/1536 px × AVIF + WebP) ve `belfast-shop/public/photos/v2/` (6 Shop karesi).
Eski dosyalar silinmedi. Sonuç ölçümleri ve görsel özet: [foto-v2-sonuc.jpg](foto-v2-sonuc.jpg).

| Ölçüt | Önce | Sonra |
|---|---|---|
| Gömük siyah (en kötü kare) | %16,6 (shop/vip) | %0,1 |
| Patlak alan (en kötü kare) | %3,8 (g-booths) | %0,0 |
| Sıcaklık aralığı (R−B) | −5 … +52 | +9 … +42 (çoğu 20–33) |

Yeşil deri localı içeren kareler (vip, m-vip, gal-booths) bilinçli olarak +9…+12'de bırakıldı; daha fazla ısıtınca deri turuncuya kaçıyor.

**Kararlar (onay sonrası varsayılanlar):**
- Menü ürün fotoğrafları varsayılan **kapalı** (admin → Genel Ayarlar → "Menüde ürün fotoğraflarını göster"). Veriler silinmedi.
- Shop ürünleri "Örnek ürün · Temsili çizim" olarak işaretli; "masadaki her şey satın alınabilir" ifadesi kaldırıldı.
- Yazı tipleri: Cormorant Garamond (başlık) + Manrope (metin, Kiril destekli).

**Hâlâ eksik (§6):** orijinal çözünürlüklü dosyalar, logo vektörü, akşam çekimleri, dış cephe, imza içecek/yemek fotoğrafları, gerçek Shop ürün fotoğrafları ve ürün listesi onayı.
