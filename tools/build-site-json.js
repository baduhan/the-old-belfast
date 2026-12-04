/* Tek seferlik geçiş: belfast/js/menu-data.js + çeviriler -> belfast/data/site.json
   Kullanım: node tools/build-site-json.js  (mevcut site.json varsa üzerine YAZMAZ, --force ile yazar) */
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = path.join(__dirname, "..", "belfast");
const OUT = path.join(ROOT, "data", "site.json");
if (fs.existsSync(OUT) && !process.argv.includes("--force")) {
  console.log("site.json zaten var — admin panelindeki değişiklikleri korumak için çıkılıyor. (--force ile zorla)");
  process.exit(0);
}

const ctx = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(ROOT, "js", "menu-data.js"), "utf8"), ctx);
const { SITE_CONFIG: C, MENU, IMG_BASE, SIGNATURE_IDS } = ctx.window;

const L = (tr, en, ru) => ({ tr, en: en ?? tr, ru: ru ?? en ?? tr });

/* ---------- Kategori adları ---------- */
const CAT = {
  kampanyalar: ["Deals & Buckets", "Акции и вёдра"],
  "fici-bira": ["Draught Beer", "Разливное пиво"],
  "sise-bira": ["Bottled Beer", "Бутылочное пиво"],
  "craft-bira": ["Craft Beer", "Крафтовое пиво"],
  kokteyl: ["Cocktails", "Коктейли"],
  shot: ["Shots", "Шоты"],
  viski: ["Whisky", "Виски"],
  votka: ["Vodka", "Водка"],
  cin: ["Gin", "Джин"],
  rom: ["Rum", "Ром"],
  tekila: ["Tequila", "Текила"],
  likor: ["Liqueurs", "Ликёры"],
  sarap: ["Wine", "Вино"],
  fries: ["Loaded Fries", "Картофель фри"],
  burger: ["Burgers", "Бургеры"],
  pizza: ["Pizza", "Пицца"],
  "hot-dog": ["Hot Dogs", "Хот-доги"],
  "nachos-wrap": ["Nachos & Wraps", "Начос и врапы"],
  atistirmalik: ["Bar Snacks", "Закуски к пиву"],
  soft: ["Soft Drinks", "Безалкогольные напитки"],
};
const SUB = {
  "Craft Fıçı": ["Craft on Draught", "Крафт разливной"],
  "Craft Şişe": ["Craft Bottles", "Крафт в бутылках"],
  "Şişe 70cl": ["Bottle 70cl (with 4 soft drinks & snacks)", "Бутылка 70 cl (4 б/а напитка и закуски)"],
  "Shot": ["Shot", "Шот"],
  "Nachos": ["Nachos", "Начос"],
  "Wrap": ["Wraps", "Врапы"],
};

/* ---------- Ürün adları (yalnızca Türkçe olanlar) ---------- */
const NAME = {
  "4'lü Belfast Kova + Seçeceğiniz Fries": ["Belfast Bucket of 4 + Fries of your choice", "Ведро Belfast (4 шт.) + фри на выбор"],
  "Stout Burger + 25cl Belfast Stout": ["Stout Burger + 25cl Belfast Stout", "Стаут-бургер + Belfast Stout 25 cl"],
  "Seçeceğiniz Burger + 25cl Efes Fıçı": ["Any burger + 25cl Efes draught", "Любой бургер + Efes разливное 25 cl"],
  "Seçeceğiniz Pizza + 2 adet 25cl Efes Fıçı": ["Any pizza + 2 × 25cl Efes draught", "Любая пицца + 2 × Efes разливное 25 cl"],
  "Seçeceğiniz Hot Dog + 25cl Efes Fıçı": ["Any hot dog + 25cl Efes draught", "Любой хот-дог + Efes разливное 25 cl"],
  "Seçeceğiniz Nachos + 2 adet 25cl Efes Fıçı": ["Any nachos + 2 × 25cl Efes draught", "Любые начос + 2 × Efes разливное 25 cl"],
  "5'li Casamigos Blanco Shot": ["Casamigos Blanco — 5 shots", "Casamigos Blanco — 5 шотов"],
  "5'li Casamigos Reposado Shot": ["Casamigos Reposado — 5 shots", "Casamigos Reposado — 5 шотов"],
  "4'lü Belfast Kovası": ["Belfast Bucket of 4", "Ведро Belfast (4 шт.)"],
  "6'lı Belfast Kovası": ["Belfast Bucket of 6", "Ведро Belfast (6 шт.)"],
  "8'li Belfast Kovası": ["Belfast Bucket of 8", "Ведро Belfast (8 шт.)"],
  "Meksikan Bardak": ["Mexican glass (salt & lime rim)", "Мексиканский бокал (соль и лайм)"],
  "Bomonti Filtresiz 50cl": ["Bomonti Unfiltered 50cl", "Bomonti нефильтрованное 50cl"],
  "Efes Glutensiz 50cl": ["Efes Gluten-free 50cl", "Efes без глютена 50cl"],
  "Efes Tombul 50cl": ["Efes Stubby 50cl", "Efes Tombul 50cl"],
  "Kadeh Beyaz Şarap": ["Glass of white wine", "Бокал белого вина"],
  "Kadeh Rose Şarap": ["Glass of rosé wine", "Бокал розового вина"],
  "Kadeh Kırmızı Şarap": ["Glass of red wine", "Бокал красного вина"],
  "İsli Peynir": ["Smoked cheese", "Копчёный сыр"],
  "Tuzlu Fıstık": ["Salted peanuts", "Солёный арахис"],
  "Karışık Çerez": ["Mixed nuts", "Ассорти орехов"],
  "Turşu": ["Pickles", "Соленья"],
  "Zeytin": ["Olives", "Оливки"],
  "Havuç Salatalık Kokteyl": ["Carrot & cucumber sticks", "Морковь и огурец"],
  "Doritos Peynir": ["Doritos Cheese", "Doritos сыр"],
  "Klasik Burger": ["Classic Burger", "Классический бургер"],
  "Cheese Burger": ["Cheeseburger", "Чизбургер"],
  "Trüf Burger": ["Truffle Burger", "Трюфельный бургер"],
  "Margarita Pizza": ["Margherita Pizza", "Пицца Маргарита"],
  "Karışık Pizza": ["Mixed Pizza", "Пицца ассорти"],
  "4 Peynirli Pizza": ["Four Cheese Pizza", "Пицца «Четыре сыра»"],
  "Tavuklu Mangal Pizza": ["BBQ Chicken Pizza", "Пицца с курицей барбекю"],
  "Tavuk Fries": ["Chicken Fries", "Фри с курицей"],
  "Bira Tabağı": ["Beer Platter", "Пивная тарелка"],
  "Tavuk Nachos": ["Chicken Nachos", "Начос с курицей"],
  "Tavuklu Wrap": ["Chicken Wrap", "Врап с курицей"],
  "Kıymalı Wrap": ["Beef Mince Wrap", "Врап с говяжьим фаршем"],
  "Burn Enerji": ["Burn Energy", "Burn энергетик"],
  "Cappy Karışık": ["Cappy Mixed Fruit", "Cappy мультифрукт"],
  "Cappy Vişne": ["Cappy Sour Cherry", "Cappy вишня"],
  "Cappy Şeftali": ["Cappy Peach", "Cappy персик"],
  "Fuse Tea Şeftali": ["Fuse Tea Peach", "Fuse Tea персик"],
  "Fuse Tea Limon": ["Fuse Tea Lemon", "Fuse Tea лимон"],
  "Damla Su 33cl": ["Still water 33cl", "Вода без газа 33cl"],
  "Damla Soda": ["Sparkling mineral water", "Минеральная вода с газом"],
  "Churchill": ["Churchill (lemon & salt soda)", "Черчилль (сода с лимоном и солью)"],
  "Taze Sıkılmış Portakal Suyu": ["Fresh orange juice", "Свежевыжатый апельсиновый сок"],
};
const ruleName = (tr, lang) =>
  lang === "en" ? tr.replace(/Fıçı/g, "Draught").replace(/Bavyera/g, "Stein")
                : tr.replace(/Fıçı/g, "разливное").replace(/Bavyera/g, "кружка");

/* ---------- Açıklamalar ---------- */
const DESC = {
  "Kampanyalı": ["On promotion", "Акция"],
  "%6 ABV · IBU 40 · Tropikal meyve": ["6% ABV · IBU 40 · Tropical fruit", "6% ABV · IBU 40 · Тропические фрукты"],
  "%6 ABV · IBU 17 · Buğday, muz, vanilya, karanfil": ["6% ABV · IBU 17 · Wheat, banana, vanilla, clove", "6% ABV · IBU 17 · Пшеница, банан, ваниль, гвоздика"],
  "%100 mavi agavdan üretilen Casamigos Blanco; pürüzsüz içim, taze agav ve narenciye notaları.": ["100% blue agave Casamigos Blanco — smooth, with fresh agave and citrus notes.", "Casamigos Blanco из 100% голубой агавы — мягкий, с нотами свежей агавы и цитрусов."],
  "Meşe fıçılarda dinlendirilmiş; vanilya, karamel ve hafif baharat notalarıyla pürüzsüz premium tekila.": ["Rested in oak; smooth premium tequila with vanilla, caramel and light spice.", "Выдержана в дубе; мягкая текила с ванилью, карамелью и лёгкими специями."],
  // Kokteyller
  "Johnnie Walker Black Ruby Whisky, hibiscus cordial, limon suyu": ["Johnnie Walker Black Ruby whisky, hibiscus cordial, lemon juice", "Виски Johnnie Walker Black Ruby, кордиал из гибискуса, лимонный сок"],
  "Hendrick's Gin, salatalık, zencefil, süt. Berrak görünür; hikâyesi 24 saat sürer.": ["Hendrick's gin, cucumber, ginger, milk-clarified. Crystal clear — takes 24 hours to make.", "Джин Hendrick's, огурец, имбирь, осветлён молоком. Кристально прозрачный — готовится 24 часа."],
  "Monkey Shoulder Whisky, portakal reçeli sosu, limon suyu": ["Monkey Shoulder whisky, orange marmalade, lemon juice", "Виски Monkey Shoulder, апельсиновый мармелад, лимонный сок"],
  "Gordon's Gin, taze kuzukulağı, limon suyu, şeker": ["Gordon's gin, fresh sorrel, lemon juice, sugar", "Джин Gordon's, свежий щавель, лимонный сок, сахар"],
  "Talisker Whisky, Belfast Stout şurubu, limon": ["Talisker whisky, Belfast Stout syrup, lemon", "Виски Talisker, сироп Belfast Stout, лимон"],
  "Belfast Stout birası, şampanya": ["Belfast Stout, champagne", "Пиво Belfast Stout, шампанское"],
  "Acı biberle infüze Casamigos Blanco Tequila, çarkıfelek, limon suyu, şeker": ["Chilli-infused Casamigos Blanco tequila, passion fruit, lemon juice, sugar", "Текила Casamigos Blanco на остром перце, маракуйя, лимонный сок, сахар"],
  "Smirnoff Vodka, Baileys, kahve likörü": ["Smirnoff vodka, Baileys, coffee liqueur", "Водка Smirnoff, Baileys, кофейный ликёр"],
  "Tullamore Whisky, kahve, süt kreması (şeker opsiyonlu)": ["Tullamore whisky, coffee, cream (sugar optional)", "Виски Tullamore, кофе, сливки (сахар по желанию)"],
  "Tullamore Whisky, turşu": ["Tullamore whisky with a pickle-brine chaser", "Виски Tullamore с рассолом"],
  "Casamigos Blanco Tequila, gül cordial, pink tonic, limon suyu": ["Casamigos Blanco tequila, rose cordial, pink tonic, lemon juice", "Текила Casamigos Blanco, розовый кордиал, розовый тоник, лимонный сок"],
  "Whisky, tea cordial, portakal bitter, limon suyu": ["Whisky, tea cordial, orange bitters, lemon juice", "Виски, чайный кордиал, апельсиновый биттер, лимонный сок"],
  "Gordon's Gin, zencefil, şeker, limon suyu": ["Gordon's gin, ginger, sugar, lemon juice", "Джин Gordon's, имбирь, сахар, лимонный сок"],
  "Tanqueray London Dry Gin, Rosso, Campari": ["Tanqueray London Dry gin, Rosso vermouth, Campari", "Джин Tanqueray London Dry, вермут Rosso, Campari"],
  "Smirnoff Vodka, karpuz kabuğu sosu, limon suyu": ["Smirnoff vodka, watermelon-rind syrup, lemon juice", "Водка Smirnoff, сироп из арбузной корки, лимонный сок"],
  "NEIPA fıçı birası, portakal cordial, prosecco, soda": ["NEIPA draught, orange cordial, prosecco, soda", "Разливной NEIPA, апельсиновый кордиал, просекко, содовая"],
  // Shot / likör / tekila
  "İrlanda viskisi ve kremanın buluştuğu kadifemsi ikonik likör; kakao, vanilya, hafif kahve.": ["Velvety Irish whiskey & cream liqueur — cocoa, vanilla, a hint of coffee.", "Бархатистый ликёр из ирландского виски и сливок — какао, ваниль, нотка кофе."],
  "Baileys'in kremamsı dokusu ile zengin çikolata aromaları.": ["Creamy Baileys with rich chocolate.", "Сливочный Baileys с насыщенным шоколадом."],
  "Taze agav ve narenciye notalarıyla pürüzsüz premium tekila.": ["Smooth premium tequila with fresh agave and citrus.", "Мягкая текила премиум-класса с нотами агавы и цитрусов."],
  "Meşe fıçıda dinlenmiş; vanilya, karamel, hafif baharat.": ["Oak-rested — vanilla, caramel, light spice.", "Выдержана в дубе — ваниль, карамель, лёгкие специи."],
  "Espadín agavesinden; dumanlı, mineral, uzun bitişli.": ["Espadín agave — smoky, mineral, long finish.", "Из агавы эспадин — дымный, минеральный, долгое послевкусие."],
  "Karamel, vanilya, kakao ve baharat; ipeksi, uzun bitiş.": ["Caramel, vanilla, cocoa and spice; silky, long finish.", "Карамель, ваниль, какао и специи; шелковистый, долгий финиш."],
  "%100 Blue Weber agave; narenciye ve bitkisel notalar, ferah bitiş.": ["100% Blue Weber agave; citrus and herbal notes, fresh finish.", "100% голубая агава Вебера; цитрусовые и травяные ноты, свежий финиш."],
  "56 bitki, kök ve baharattan üretilen ikonik Alman likörü.": ["Iconic German liqueur of 56 herbs, roots and spices.", "Культовый немецкий ликёр из 56 трав, корней и специй."],
  "Kahve ve krema likörünün iki katmanda buluşması.": ["Coffee and cream liqueur in two layers.", "Кофейный и сливочный ликёр в двух слоях."],
  "Narenciye, agave, bitkisel notalar; ferah bitiş.": ["Citrus, agave and herbal notes; fresh finish.", "Цитрус, агава, травы; свежий финиш."],
  "Taze agav ve narenciye; pürüzsüz.": ["Fresh agave and citrus; smooth.", "Свежая агава и цитрус; мягкая."],
  "Vanilya, karamel, hafif baharat.": ["Vanilla, caramel, light spice.", "Ваниль, карамель, лёгкие специи."],
  "Dumanlı, mineral, uzun bitişli.": ["Smoky, mineral, long finish.", "Дымный, минеральный, долгий финиш."],
  "Karamel, vanilya, kakao; ipeksi.": ["Caramel, vanilla, cocoa; silky.", "Карамель, ваниль, какао; шелковистый."],
  "%100 Blue Weber agave; temiz ve dengeli.": ["100% Blue Weber agave; clean and balanced.", "100% голубая агава Вебера; чистый и сбалансированный."],
  "Kakao, vanilya ve hafif kahve; kadifemsi.": ["Cocoa, vanilla and a hint of coffee; velvety.", "Какао, ваниль и нотка кофе; бархатистый."],
  "Çikolata, krema ve vanilya.": ["Chocolate, cream and vanilla.", "Шоколад, сливки и ваниль."],
  "Kahve ve krema; iki katmanlı ikon.": ["Coffee and cream; the two-layer classic.", "Кофе и сливки; двухслойная классика."],
  "Bitkisel, narenciye, meyan kökü.": ["Herbal, citrus, liquorice.", "Травы, цитрус, солодка."],
  // Viski
  "Olgun kırmızı meyve, yumuşak vanilya ve hafif is.": ["Ripe red fruit, soft vanilla, a touch of smoke.", "Спелые красные ягоды, мягкая ваниль, лёгкий дымок."],
  "12 yıllık; zengin meyve, kremsi vanilya, karakteristik is.": ["12 years old; rich fruit, creamy vanilla, signature smoke.", "12 лет; насыщенные фрукты, сливочная ваниль, фирменный дымок."],
  "Canlı baharat, hafif is; ikonik ve dengeli.": ["Lively spice, light smoke; iconic and balanced.", "Яркие специи, лёгкий дым; культовый и сбалансированный."],
  "Hafif, yumuşak; meyvemsi ve malt notaları.": ["Light and smooth; fruity and malty.", "Лёгкий и мягкий; фруктовые и солодовые ноты."],
  "Bal, vanilya ve hafif meşe; zarif içim.": ["Honey, vanilla, light oak; elegant.", "Мёд, ваниль, лёгкий дуб; элегантный."],
  "Yoğun is, koyu meyve, zengin meşe.": ["Intense smoke, dark fruit, rich oak.", "Интенсивный дым, тёмные фрукты, насыщенный дуб."],
  "Bal, vanilya, hafif meyve; zarif premium harman.": ["Honey, vanilla, light fruit; elegant premium blend.", "Мёд, ваниль, лёгкие фрукты; элегантный премиальный купаж."],
  "Zengin malt, vanilya ve baharat; dolgun içim.": ["Rich malt, vanilla and spice; full-bodied.", "Насыщенный солод, ваниль и специи; полнотелый."],
  "Taze meyve, hafif duman, vanilya; katmanlı ve uzun bitişli.": ["Fresh fruit, light smoke, vanilla; layered with a long finish.", "Свежие фрукты, лёгкий дым, ваниль; многослойный, долгий финиш."],
  "Vanilya, bal, hafif baharat; zarif bir İrlanda viskisi.": ["Vanilla, honey, light spice; an elegant Irish whiskey.", "Ваниль, мёд, лёгкие специи; элегантный ирландский виски."],
  "Yüksek çavdar; vanilya, karamel, baharat.": ["High rye; vanilla, caramel, spice.", "Много ржи; ваниль, карамель, специи."],
  "Bal, olgun meyve, kavrulmuş fındık.": ["Honey, ripe fruit, toasted hazelnut.", "Мёд, спелые фрукты, жареный фундук."],
  "Deniz tuzu, hafif is, karabiber, tatlı malt.": ["Sea salt, light smoke, black pepper, sweet malt.", "Морская соль, лёгкий дым, чёрный перец, сладкий солод."],
  "Yoğun is, deniz tuzu, baharat; dumanlı ve uzun.": ["Intense smoke, sea salt, spice; smoky and long.", "Интенсивный дым, морская соль, специи; дымный и долгий."],
  "Deniz esintisi, isli karakter, turunçgil.": ["Sea breeze, smoky character, citrus.", "Морской бриз, дымный характер, цитрус."],
  "Turba dumanı, deniz tuzu, narenciye; Islay karakteri.": ["Peat smoke, sea salt, citrus; classic Islay.", "Торфяной дым, морская соль, цитрус; классический Айла."],
  "Taze armut, yeşil elma, hafif meşe; Speyside.": ["Fresh pear, green apple, light oak; Speyside.", "Свежая груша, зелёное яблоко, лёгкий дуб; Спейсайд."],
  // Votka / cin / rom
  "Temiz, yumuşak ve nötr; klasik votka.": ["Clean, smooth and neutral; a classic vodka.", "Чистая, мягкая, нейтральная; классическая водка."],
  "Üzüm bazlı, ipeksi; narenciye ve taze meyve.": ["Grape-based and silky; citrus and fresh fruit.", "На основе винограда, шелковистая; цитрус и свежие фрукты."],
  "Canlı narenciye, bal ve tahıl; premium Hollanda votkası.": ["Bright citrus, honey and grain; premium Dutch vodka.", "Яркий цитрус, мёд и зерно; премиальная голландская водка."],
  "4 soft içecek + ikramlar": ["Served with 4 soft drinks + complimentary snacks", "Подаётся с 4 б/а напитками + закуски в подарок"],
  "Belirgin ardıç, narenciye; klasik London Dry.": ["Bold juniper and citrus; a classic London Dry.", "Яркий можжевельник и цитрус; классический London Dry."],
  "Çilek ve frambuaz; meyvemsi pembe gin.": ["Strawberry and raspberry; fruity pink gin.", "Клубника и малина; фруктовый розовый джин."],
  "Sicilya limonu ve ardıç; ferah ve parlak.": ["Sicilian lemon and juniper; fresh and bright.", "Сицилийский лимон и можжевельник; свежий и яркий."],
  "Ardıç, narenciye, kişniş; kuru ve canlı.": ["Juniper, citrus, coriander; dry and lively.", "Можжевельник, цитрус, кориандр; сухой и живой."],
  "Sevilla portakalı ve portakal çiçeği.": ["Seville orange and orange blossom.", "Севильский апельсин и апельсиновый цвет."],
  "Greyfurt, lime, portakal; rafine premium gin.": ["Grapefruit, lime, orange; a refined premium gin.", "Грейпфрут, лайм, апельсин; изысканный премиальный джин."],
  "Salatalık ve gül; çiçeksi İskoç gini.": ["Cucumber and rose; a floral Scottish gin.", "Огурец и роза; цветочный шотландский джин."],
  "Kinin, pelin otu, mavi lotus; kompleks.": ["Quinine, wormwood, blue lotus; complex.", "Хинин, полынь, голубой лотос; сложный."],
  "Yeşil aromalar ve narenciye; egzotik ve canlı.": ["Green botanicals and citrus; exotic and lively.", "Зелёные травы и цитрус; экзотичный и живой."],
  "Gül, salatalık, portakal çiçeği ve kakao çekirdeği.": ["Rose, cucumber, orange blossom and cacao nib.", "Роза, огурец, апельсиновый цвет и какао-бобы."],
  "Hafif ve temiz; yumuşak vanilya.": ["Light and clean; soft vanilla.", "Лёгкий и чистый; мягкая ваниль."],
  "Vanilya, sıcak baharat, hafif meşe.": ["Vanilla, warm spice, light oak.", "Ваниль, тёплые специи, лёгкий дуб."],
  "Karamel, vanilya, kuru meyve, kakao; Guatemala.": ["Caramel, vanilla, dried fruit, cocoa; Guatemala.", "Карамель, ваниль, сухофрукты, какао; Гватемала."],
  // Mutfak
  "Patates kızartması, cheddar, trüflü mayonez, kıtır soğan, sosis ve Belfast'a özel sos.": ["Fries, cheddar, truffle mayo, crispy onion, sausage and house Belfast sauce.", "Картофель фри, чеддер, трюфельный майонез, хрустящий лук, сосиски и фирменный соус Belfast."],
  "Patates kızartması, cheddar, karamelize soğan, sosis ve Belfast'a özel sos.": ["Fries, cheddar, caramelised onion, sausage and house Belfast sauce.", "Картофель фри, чеддер, карамелизированный лук, сосиски и фирменный соус."],
  "Patates kızartması, cheddar, kıtır soğan, sosis, turşu ve Belfast'a özel sos.": ["Fries, cheddar, crispy onion, sausage, pickles and house Belfast sauce.", "Картофель фри, чеддер, хрустящий лук, сосиски, соленья и фирменный соус."],
  "Patates kızartması, cheddar, Belfast'a özel sriracha, soğan, jalapeño, sosis.": ["Fries, cheddar, house sriracha, onion, jalapeño, sausage. Spicy!", "Картофель фри, чеддер, фирменная шрирача, лук, халапеньо, сосиски. Остро!"],
  "Patates kızartması, cheddar, BBQ sos, kıtır soğan, sosis.": ["Fries, cheddar, BBQ sauce, crispy onion, sausage.", "Картофель фри, чеддер, соус барбекю, хрустящий лук, сосиски."],
  "Patates kızartması, cheddar, çıtır tavuk, Belfast'a özel sos.": ["Fries, cheddar, crispy chicken, house Belfast sauce.", "Картофель фри, чеддер, хрустящая курица, фирменный соус."],
  "Patates kızartması, çıtır tavuk, sosis, kaşarlı börek ve Belfast sosu.": ["Fries, crispy chicken, sausage, cheese pastry rolls and Belfast sauce — made for sharing.", "Картофель фри, хрустящая курица, сосиски, сырные рулетики и соус Belfast — на компанию."],
  "120 g dana köfte, Irish sos, kıtır patates, cheddar, karamelize soğan, iceberg.": ["120 g beef patty, Irish sauce, crispy potato, cheddar, caramelised onion, iceberg.", "Говяжья котлета 120 г, ирландский соус, хрустящий картофель, чеддер, карамелизированный лук, айсберг."],
  "120 g dana köfte, Belfast Stout sosu, cheddar, karamelize soğan, roka.": ["120 g beef patty, Belfast Stout sauce, cheddar, caramelised onion, rocket.", "Говяжья котлета 120 г, соус Belfast Stout, чеддер, карамелизированный лук, руккола."],
  "120 g dana köfte, blue cheese, vişne reçeli, karamelize soğan, Belfast burger sosu.": ["120 g beef patty, blue cheese, sour-cherry jam, caramelised onion, house burger sauce.", "Говяжья котлета 120 г, голубой сыр, вишнёвый джем, карамелизированный лук, фирменный соус."],
  "120 g dana köfte, trüflü mayonez, cheddar, karamelize soğan, Belfast burger sosu.": ["120 g beef patty, truffle mayo, cheddar, caramelised onion, house burger sauce.", "Говяжья котлета 120 г, трюфельный майонез, чеддер, карамелизированный лук, фирменный соус."],
  "Pizza sosu, mozzarella, sucuk, salam, sosis, mantar, renkli biber, zeytin, mısır.": ["Tomato sauce, mozzarella, Turkish sucuk, salami, sausage, mushroom, peppers, olives, sweetcorn.", "Томатный соус, моцарелла, суджук, салями, сосиски, грибы, перец, оливки, кукуруза."],
  "Pizza sosu, mozzarella, roquefort, emmental, parmesan, taze kekik.": ["Tomato sauce, mozzarella, roquefort, emmental, parmesan, fresh thyme.", "Томатный соус, моцарелла, рокфор, эмменталь, пармезан, свежий тимьян."],
  "Pizza sosu, mozzarella, tavuk but, kırmızı soğan, renkli biber.": ["Tomato sauce, mozzarella, chicken thigh, red onion, peppers.", "Томатный соус, моцарелла, куриное бедро, красный лук, перец."],
  "Hot dog sosisi, kıtır patates, cheddar, BBQ, kıtır soğan, Belfast'a özel sos.": ["Hot dog sausage, crispy potato, cheddar, BBQ, crispy onion, house sauce.", "Сосиска, хрустящий картофель, чеддер, барбекю, хрустящий лук, фирменный соус."],
  "Hot dog sosisi, kıtır patates, cheddar, BBQ, kıtır soğan, Belfast sriracha.": ["Hot dog sausage, crispy potato, cheddar, BBQ, crispy onion, house sriracha. Spicy!", "Сосиска, хрустящий картофель, чеддер, барбекю, хрустящий лук, шрирача. Остро!"],
  "Hot dog sosisi, kıtır patates, cheddar, karamelize soğan, Belfast'a özel sos.": ["Hot dog sausage, crispy potato, cheddar, caramelised onion, house sauce.", "Сосиска, хрустящий картофель, чеддер, карамелизированный лук, фирменный соус."],
  "Doritos, cheddar, kıyma, guacamole.": ["Doritos, cheddar, beef mince, guacamole.", "Doritos, чеддер, говяжий фарш, гуакамоле."],
  "Doritos, cheddar, tavuk, Belfast'a özel sos.": ["Doritos, cheddar, chicken, house sauce.", "Doritos, чеддер, курица, фирменный соус."],
  "Tavuk, iceberg, cheddar, Belfast'a özel sos.": ["Chicken, iceberg, cheddar, house sauce.", "Курица, айсберг, чеддер, фирменный соус."],
  "Kıyma, iceberg, cheddar, BBQ, Belfast'a özel sos.": ["Beef mince, iceberg, cheddar, BBQ, house sauce.", "Говяжий фарш, айсберг, чеддер, барбекю, фирменный соус."],
};

/* Etiketler — turistlerin en çok sorduğu bilgiler */
const TAGS = {
  774718: ["spicy"], 774723: ["spicy"], 779359: ["spicy"],
  593878: ["veg"], 593882: ["veg"], 655005: ["veg"], 593832: ["veg"], 593833: ["veg"], 593837: ["veg"],
  593838: ["veg"], 593839: ["veg"], 732512: ["veg"], 732513: ["veg"], 732514: ["veg"], 594049: ["gf"],
  594144: ["veg"], 594138: ["veg"], 594140: ["veg"],
};
const DRINK_CATS = new Set(["fici-bira", "sise-bira", "craft-bira", "kokteyl", "shot", "viski", "votka", "cin", "rom", "tekila", "likor", "sarap"]);

const missing = new Set();
const tr = (map, s) => { if (!s) return L("", "", ""); const t = map[s]; if (!t && map === DESC) missing.add(s); return t ? L(s, t[0], t[1]) : L(s); };

const categories = MENU.map((c) => ({
  id: c.s,
  title: L(c.t, CAT[c.s]?.[0], CAT[c.s]?.[1]),
  hidden: false,
  promo: c.s === "kampanyalar",
  alcohol: DRINK_CATS.has(c.s),
  items: c.x.map(([id, name, price, desc, img, badge, sub]) => {
    const n = NAME[name];
    return {
      id: String(id),
      name: n ? L(name, n[0], n[1]) : /Fıçı|Bavyera/.test(name) ? L(name, ruleName(name, "en"), ruleName(name, "ru")) : L(name),
      price,
      desc: /^%[\d.]+ ABV · IBU \d+$/.test(desc) ? L(desc) : tr(DESC, desc),
      img: img ? IMG_BASE + img : "",
      badge: badge || "",
      sub: sub ? (SUB[sub] ? L(sub, SUB[sub][0], SUB[sub][1]) : L(sub)) : null,
      tags: TAGS[id] || [],
      hidden: false,
      soldOut: false,
    };
  }),
}));

const site = {
  version: 1,
  settings: {
    name: C.name,
    branch: C.branch,
    whatsapp: C.whatsapp,
    phoneDisplay: C.phoneDisplay,
    instagram: C.instagram,
    address: L(C.address, "Liman, Konyaaltı, Antalya", "Лиман, Коньяалты, Анталья"),
    lat: C.lat,
    lng: C.lng,
    openHour: 12,
    closeHour: 2,
    happyHour: { enabled: true, start: 12, end: 19 },
    priceUpdate: C.priceUpdate,
    showConversion: true,
    rates: { EUR: 0.022, GBP: 0.019, USD: 0.024 },
    ageGate: true,
  },
  images: {
    logo: C.logo,
    hero: C.heroImage,
    story1: C.sideImage,
    story2: C.cocktailImage,
    happyHour: C.happyHourImage,
  },
  texts: {
    heroEyebrow: L("Antalya · Liman · Est. Belfast Spirit", "Antalya · Liman · Est. Belfast Spirit", "Анталья · Лиман · Est. Belfast Spirit"),
    heroTitle1: L("Bir pint,", "One pint,", "Одна пинта —"),
    heroTitle2: L("bir hikâye.", "one story.", "одна история."),
    heroLead: L(
      "Soğuk fıçı biralar, barmenlerimizin imza kokteylleri, İskoç ve İrlanda viskileri ve bira yanına yakışan pub mutfağı — limanın en sıcak masasında.",
      "Ice-cold draught beer, signature cocktails, Scotch & Irish whisky and proper pub food — at the friendliest table in Antalya's marina district.",
      "Холодное разливное пиво, авторские коктейли, шотландский и ирландский виски и настоящая паб-кухня — за самым тёплым столом района Лиман."
    ),
    storyTitle1: L("Belfast'ın ruhu,", "The spirit of Belfast,", "Дух Белфаста"),
    storyTitle2: L("Akdeniz'in kıyısında.", "on the Mediterranean.", "на берегу Средиземного моря."),
    storyP1: L(
      "The Old Belfast; ahşabın, pirinç muslukların ve kalabalık masaların arasında, eski bir İrlanda pub'ının samimiyetini Antalya Liman'a taşıyor. Burada bira her zaman soğuk, sohbet her zaman uzun.",
      "Dark wood, brass taps and busy tables — The Old Belfast brings the warmth of a proper Irish pub to Antalya. The beer is always cold and the craic is always good.",
      "Тёмное дерево, латунные краны и шумные столы — The Old Belfast привёз в Анталью уют настоящего ирландского паба. Пиво всегда холодное, а разговоры — долгие."
    ),
    storyP2: L(
      "Kendi Belfast Stout'umuzdan Belfast Stout şuruplu Dark & Skye'a, 24 saat süren hikâyesiyle Sefid'den Belfast'a özel soslarla hazırlanan burgerlere kadar her şey, bu masaya bir kez oturanın tekrar dönmesi için tasarlandı.",
      "From our own Belfast Stout to the Dark & Skye cocktail, the 24-hour Sefid and burgers with our house sauces — everything here is made so you'll come back.",
      "От нашего Belfast Stout до коктейля Dark & Skye, 24-часового Sefid и бургеров с фирменными соусами — здесь всё сделано так, чтобы вы вернулись."
    ),
    venueTitle1: L("Limanın en sıcak", "The cosiest corner", "Самый уютный уголок"),
    venueTitle2: L("köşesine buyurun.", "of the marina.", "у марины."),
    venueText: L(
      "Chesterfield localar, yeşil bar tezgahı, duvarlardaki kupalar ve sekiz musluklu bira kuleleri.",
      "Chesterfield booths, a long green bar, beer steins on the walls and eight taps pouring.",
      "Диваны честерфилд, длинная зелёная барная стойка, пивные кружки на стенах и восемь пивных кранов."
    ),
    happyText: L(
      "Saat 19:00'a kadar tüm alkollü içeceklerde %25 indirim. Gün batımını bir pint ile karşılayın.",
      "25% off all alcoholic drinks until 7 pm. Catch the sunset with a pint.",
      "Скидка 25% на все алкогольные напитки до 19:00. Встречайте закат с пинтой."
    ),
    reserveText: L(
      "Maç gecesi, doğum günü ya da sadece kalabalık bir akşam — formu doldurun, rezervasyon talebiniz WhatsApp üzerinden doğrudan ekibimize ulaşsın.",
      "Match night, birthday or just a big night out — fill in the form and your request goes straight to our team on WhatsApp.",
      "Матч, день рождения или просто большая компания — заполните форму, и запрос сразу придёт нашей команде в WhatsApp."
    ),
    footerNote: L(
      "Alkollü içecekler 18 yaşından küçüklere satılmaz. Lütfen sorumlu tüketin; içtiyseniz araç kullanmayın.",
      "Alcohol is not sold to under-18s. Please drink responsibly — never drink and drive.",
      "Алкоголь не продаётся лицам младше 18 лет. Пожалуйста, пейте ответственно и не садитесь за руль."
    ),
  },
  facts: [
    { icon: "tv", text: L("Canlı maç yayınları — Premier Lig, Şampiyonlar Ligi, Süper Lig", "Live sports — Premier League, Champions League & more", "Прямые трансляции — АПЛ, Лига чемпионов и другие") },
    { icon: "card", text: L("Kredi kartı & temassız ödeme", "Cards & contactless accepted", "Оплата картой и бесконтактно") },
    { icon: "wifi", text: L("Ücretsiz Wi-Fi", "Free Wi-Fi", "Бесплатный Wi-Fi") },
    { icon: "lang", text: L("Menü: Türkçe · English · Русский", "Menu in English · Türkçe · Русский", "Меню на русском · English · Türkçe") },
    { icon: "sun", text: L("Bahçeye bakan pencereler, ferah salon", "Bright room overlooking the garden", "Светлый зал с видом на сад") },
    { icon: "smoke", text: L("İç mekânda sigara içilmez", "Non-smoking inside", "Внутри не курят") },
  ],
  events: [
    { id: "e1", type: "sport", day: L("Her hafta sonu", "Every weekend", "Каждые выходные"), title: L("Premier Lig maçları", "Premier League live", "Матчи АПЛ в прямом эфире"), desc: L("Büyük ekranlarda, sesli yayın. Büyük maçlarda masa ayırtın.", "Big screens, sound on. Book a table for the big games.", "Большие экраны со звуком. Бронируйте стол на большие матчи.") },
    { id: "e2", type: "music", day: L("Cuma", "Fridays", "Пятница"), title: L("Cucumber Night", "Cucumber Night", "Cucumber Night"), desc: L("Canlı müzik ve DJ performansı.", "Live music and DJ.", "Живая музыка и диджей.") },
    { id: "e3", type: "deal", day: L("Her gün 12:00–19:00", "Daily 12:00–19:00", "Ежедневно 12:00–19:00"), title: L("Happy Hour", "Happy Hour", "Happy Hour"), desc: L("Tüm alkollü içeceklerde %25 indirim.", "25% off all alcoholic drinks.", "Скидка 25% на весь алкоголь.") },
  ],
  gallery: [
    { src: "img/g-salon.webp", caption: L("Ana salon", "Main room", "Главный зал") },
    { src: "img/g-bar.webp", caption: L("Bar tezgahı", "The bar", "Барная стойка") },
    { src: "img/g-taps.webp", caption: L("8 musluk", "8 taps", "8 кранов") },
    { src: "img/g-booths.webp", caption: L("Localar", "Booths", "Ложи") },
    { src: "img/g-counter.webp", caption: L("Barmen tezgahı", "Behind the bar", "За стойкой") },
    { src: "img/g-jersey.webp", caption: L("Maç köşesi", "Match corner", "Футбольный уголок") },
  ],
  signature: SIGNATURE_IDS.map(String),
  categories,
};

fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, JSON.stringify(site, null, 2));
const n = categories.reduce((s, c) => s + c.items.length, 0);
console.log(`site.json yazıldı: ${categories.length} kategori, ${n} ürün`);
if (missing.size) console.log("Çevirisi eksik açıklamalar:\n- " + [...missing].join("\n- "));
