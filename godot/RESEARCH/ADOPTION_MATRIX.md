# CITY TYCOON — Open-source altyapı incelemesi ve benimseme kararı

Tarih: 2026-12-13  
Hedef motor: Godot 4.8 stable, GDScript, Compatibility renderer  
Hedefler: Android native + Web (WebGL 2.0)

## Yönetici kararı

**Ana şehir/karakter/araç prototipi için OpenCity (MIT) en güçlü ilk adaydır.** Mevcut küçük prosedürel şehir iskeletini sıfırdan büyütmek yerine OpenCity'nin yürüyüş, araç giriş/çıkış, araba/kamyon/helikopter, trafik ve yaya sistemlerini kontrollü biçimde temel almak daha az tekrar iş üretir.

Bu karar, OpenCity'nin olduğu gibi ana oyuna kopyalanması anlamına gelmez. OpenCity README'si Godot 4.7 hedefini, placeholder geometrileri ve MIT kod lisansını açıkça belirtiyor. Kodun 4.8'e taşınması için 4.8 migration kontrolü ve çalıştırma testleri gerekir. Üçüncü taraf Quaternius karakter dosyası CC0 olarak ayrıca belirtilmiş. Kaynaklar:
- https://github.com/webgl-games/opencity
- https://github.com/webgl-games/opencity/blob/main/LICENSE
- https://github.com/webgl-games/opencity/blob/main/CREDITS.md
- https://docs.godotengine.org/en/4.8/tutorials/migrating/upgrading_to_godot_4.8.html

## İncelenen kaynaklar

### A. Şehir, sürüş, yaya ve trafik

| Kaynak | İncelenen kapsam | CITY TYCOON için karar |
|---|---|---|
| https://github.com/webgl-games/opencity | Godot 4.7; şehir üretimi, yürüyüş, araba/kamyon/helikopter, trafik, kaldırım döngüsü yapan yayalar, araç giriş/çıkışı; MIT | **Ana prototip adayı.** 4.8 uyumluluk ve mobil/Web testlerinden sonra kontrollü port. |
| https://github.com/czoka/traffic-sim | Yol editörü, kavşak, sinyal, şerit, otobüs/taksi/bisiklet, yaya geçidi, haftalık NPC rutinleri, ev/iş/alışveriş, kira/ücret/maaş/akaryakıt ekonomisi, JSON kayıt. Godot 4.7 + C++ GDExtension/Emscripten gereksinimleri var. | **Sistem tasarımı referansı.** C++/GDExtension bağımlılığı nedeniyle ana Android/Web çalışma zamanına taşınmayacak. Fikirler GDScript ile yeniden uygulanabilir. |
| https://github.com/TheDuckCow/godot-road-generator | Godot Asset Library kaydı: 3D yol/kavşak üretimi, RoadLaneAgent, şerit yolu, otomatik çarpışma ve AI lane path; MIT; 4.4+ | **İkinci aşama yol aracı adayı.** OpenCity yol sistemiyle karşılaştırılmalı; ikisi birlikte doğrudan kullanılmamalı. |
| https://github.com/SummerEngine/template-3d-procedural-road-world | Prosedürel dünya, yol, yaya kontrolü, araca binme/sürme, hava durumu ve mobil kontrol örneği; MIT | **Kontrol mimarisi ve dünya üretimi referansı.** Trafik, işletme, iç mekân ve kayıt sistemleri kapsam dışı. |
| https://github.com/Zireael07/FreeRoamRoguelikeRacerPrototype | Godot 3.3; prosedürel yol/şehir, yarışçı ve trafik AI, minimap | Eski Godot sürümü nedeniyle doğrudan alınmayacak; yol/AI yaklaşımı referans. |
| https://github.com/808baul/godot-osm-city | OSM verisinden şehir/harita üretim yaklaşımı | Gerçek şehir geometrisi için prototip araştırması; veri lisansı ve kapsama ayrıca doğrulanmalı. |
| https://github.com/kevinrgardner/GodotWorldGeneration | Godot dünya üretimi örnekleri | Yardımcı referans; ana proje temeli değil. |
| https://github.com/thoxey/City-Builder | Şehir kurma/yerleştirme yaklaşımı | İnşa/yerleştirme UX referansı; üçüncü şahıs açık dünya motoru değil. |
| https://github.com/danux-be/citopia | Şehir yönetimi, yol/trafik/yaya/ekonomi tasarımı; 2D | Şehir ekonomisi ve yönetim döngüsü referansı; 3D içerik alınmayacak. |
| https://github.com/cesswhite/my-city | 2D yaşam simülasyonu; NPC rutinleri, ihtiyaçlar, iş/ticaret | NPC rutin tasarımı referansı; 3D kaynak değil. |
| https://github.com/appleweiping/overdrive-city | Three.js tabanlı sürüş/şehir altyapısı; mevcut önceki web prototipinin temeli | Web sürümü için korunacak tarihsel temel; Godot ana sürümüyle kod paylaşımı beklenmemeli. |

### B. İşletme, müşteri, ekonomi ve NPC rutinleri

| Kaynak | Sağladığı şey | Karar |
|---|---|---|
| https://github.com/grgy078033/godot-simulation-plugins | MIT lisanslı, ayrı Godot 4 eklentileri: NPC Routine Scheduler, Relationship & Gifting, World Event Scheduler, Food Freshness, Restaurant Customer Queue. README, 4.7.2 Compatibility renderer Windows testini belirtiyor; hareket/navigation/save/inventory sağlamadığını da açıkça söylüyor. | **İşletme NPC katmanı için güçlü eklenti adayı.** Her addon ayrı demo ve API incelemesinden sonra seçilmeli; movement ve navigation kendi oyunumuzda yazılmalı. |
| https://github.com/thoxey/City-Builder | Şehir kurma, binalar ve ekonomik ilerleme yaklaşımı | Ekonomi/yerleştirme UX referansı; doğrudan entegrasyon yok. |
| https://github.com/danux-be/citopia | 2D şehir ekonomisi ve sakinlerin ekonomik davranışları | Kira, maaş, talep ve hizmet akışı tasarım referansı. |
| https://github.com/cesswhite/my-city | NPC günlük rutinleri, ihtiyaç ve ticaret | NPC durum makinesi referansı. |
| https://github.com/grgy078033/godot-simulation-plugins/tree/main/restaurant-customer-queue | FIFO müşteri kuyruğu, uygun masa ataması ve müşteri durumları | Kafe müşteri sırası için ilk addon adayı; projeye almadan önce demo/testleri çalıştırılmalı. |
| https://github.com/grgy078033/godot-simulation-plugins/tree/main/npc-routine-scheduler | Oyun saatine göre mevcut/sonraki aktivite ve konum | Çalışanların vardiya ve müşterilerin günlük rutinleri için aday. |
| https://github.com/grgy078033/godot-simulation-plugins/tree/main/food-freshness | Gün bazlı taze/bozulmuş/son kullanımı geçmiş durumları | Stok ve gıda kalitesi için opsiyonel; ilk oynanabilir sürümde zorunlu değil. |

### C. Yol, dünya ve çevre araçları

| Kaynak | Sağladığı şey | Karar |
|---|---|---|
| https://godotengine.org/asset-library/asset/5507 | Godot Road Generator 0.9.5; MIT; Godot 4.4+; yollar, kavşaklar, şerit ajanları, çarpışma ve AI lane paths | OpenCity ile aynı anda kullanılmayacak. Şehir editörü ihtiyacı doğarsa küçük izole test sahnesinde denenmeli. |
| https://godotengine.org/asset-library/asset/3379 | Road Generator 0.9.0, Godot 4.3–4.6 uyumluluk listesi | Eski kayıt; 4.8 uyumluluğu varsayılmamalı. |
| https://github.com/TokisanGames/Terrain3D | Godot için terrain sistemi | İlk şehir prototipi düz zemin kullandığından şimdilik gereksiz; kırsal/tepelik alan eklenirse değerlendir. |
| https://github.com/Zylann/godot_heightmap_plugin | Heightmap terrain | Terrain3D alternatifi; ilk aşama kapsamı dışında. |
| https://www.openstreetmap.org/ | Gerçek yol/bina verisi | ODbL atıf ve türev veri yükümlülükleri incelenmeden oyun varlığı olarak paketlenmeyecek. |

### D. 3D model, karakter, animasyon, doku

| Kaynak | Kullanım | Lisans/uyarı |
|---|---|---|
| https://kenney.nl/assets | Yol, şehir, çevre ve prop kitleri | Paket bazında lisans; City Kit Roads CC0 olarak listeleniyor. |
| https://quaternius.com/ | Karakter, animasyon ve çevre paketleri | Paket lisansını doğrula; OpenCity'nin kullandığı Universal Animation Library karakteri CC0 olarak belirtilmiş. |
| https://polyhaven.com/models | Mobilya, dekorasyon ve iç mekân modelleri | CC0. |
| https://polyhaven.com/textures | PBR yüzeyler ve materyaller | CC0. |
| https://ambientcg.com/ | Asfalt, beton, duvar, zemin dokuları | CC0. |
| https://kaylousberg.com/ | Stilize karakter/çevre kitleri | Paket bazında kullanım şartlarını kontrol et. |
| https://poly.pizza/ | Araç, bina, mobilya ve dekor modelleri | Her modelin lisansı ayrı kontrol edilmeli. |
| https://www.mixamo.com/ | Rig ve animasyon hazırlama | Adobe kullanım/indirme koşullarına göre; otomatik CC0 varsayımı yok. |
| https://opengameart.org/ | Ses, 2D/3D oyun varlıkları | Lisanslar değişken; varlık bazında kayıt şart. |
| https://www.blender.org/ | Model optimizasyonu, LOD, UV ve GLB üretimi | Araç; içerik lisansı değildir. |

## Uygulama mimarisi

### 1. Ana oyun çekirdeği
- Godot 4.8, GDScript, Compatibility renderer.
- Ana oynanış kodu GDScript kalacak; C++ GDExtension zorunlu bağımlılık olmayacak.
- Android native birincil mobil hedef; WebGL 2.0 ikincil hedef.
- Platforma göre kalite seviyesi, görüş mesafesi, NPC sayısı ve trafik yoğunluğu ayarlanacak.

### 2. Dünya ve şehir
- OpenCity şehir/karakter/araç/traffic prototipini ayrı bir entegrasyon dalında çalıştır.
- Önce sahne ve kaynak bağımlılıklarını haritala; sonra scripts/scenes/shaders/assets dosyalarını modül modül aktar.
- Şehir blokları, yol, kaldırım ve bina parselleri tek koordinat ve ölçü standardına bağlanmalı.
- İşletme parselleri yol cephesine ve yaya akışına göre yerleştirilmeli.
- Büyük şehir için chunk/sector yükleme ve mesafe bazlı görünürlük planlanmalı; ilk prototipte tek küçük bölge kullanılmalı.

### 3. Oyuncu ve araç
- Oyuncu yaya/araç durumunu tek PlayerSession/VehicleOwnership yöneticisi yönetmeli.
- Araç giriş/çıkış, kamera hedefi, hız göstergesi ve mobil kontrol aynı durum kaynağını kullanmalı.
- Park edilmiş araçlar, trafik araçları ve oyuncu araçları ayrı gruplar ve havuzlarla yönetilmeli.
- Trafik simülasyonu görsel kalabalık üretmekle sınırlı kalmamalı: kavşak önceliği, şerit takibi ve çarpışma önleme aşamalı eklenmeli.

### 4. İşletme ve iç mekân
- BusinessData Resource: id, tür, satın alma/kira bedeli, kapasite, çalışma saatleri, stok, gelir/gider.
- BusinessRuntime: açık/kapalı, kasa, çalışanlar, stok, müşteri kuyruğu ve günlük bilanço.
- İç mekân ayrı sahne olarak yüklenmeli; dış kapı etkileşimi oyuncuyu iç mekân sahnesine taşımalı.
- Mobilya yerleştirme grid/snap, çarpışma ve geçiş alanı doğrulamasıyla yapılmalı.
- Müşteri durumları: giriş → kuyruk → sipariş → masa seçimi → tüketim → ödeme → çıkış.
- Personel durumları: vardiyaya gel → görev al → sipariş/servis/temizlik → mola → vardiya bitişi.
- Kafe ilk dikey dilim; aynı BusinessData şeması daha sonra restoran, otel ve mağazaya genişletilmeli.

### 5. Ekonomi ve kayıt
- Para, stok, ücret, kira, maaş ve satış tek ekonomi servisinden geçmeli.
- İşletme gelirleri ve giderleri gün/hafta bazında raporlanmalı.
- Sürüm numaralı JSON/Resource save; bozuk kayıt ve eksik alanlar için güvenli varsayılanlar.
- NPC ve trafik için uzak simülasyon düşük frekanslı/özet durum; yakın alan tam davranış.

## Uygulama sırası ve kabul kapıları

| Aşama | Çıktı | Kabul koşulu |
|---|---|---|
| 0 — Kaynak doğrulama | OpenCity 4.8 port denemesi ve lisans kaydı | Temiz checkout Godot 4.8'de import/parse; ana sahne açılır; asset bağımlılıkları tam |
| 1 — Şehir dikey dilimi | Bir şehir mahallesi, kaldırımlar, binalar, yaya | Yaya yolda değil kaldırımda dolaşır; oyuncu yürür; şehirde düşme/çarpışma hatası yok |
| 2 — Araç | Bir araç, giriş/çıkış, kamera, mobil input | Klavye ve dokunmatik test; araçtan çıkınca karakter yol/duvar içine doğmaz |
| 3 — Trafik | Trafik araçları, kavşaklar, şeritler | Kaldırım/duvar çarpışması, trafik kilitlenmesi ve aşırı spawn ölçülür |
| 4 — Kafe iç mekânı | Kapı, kasa, masa, sandalye, dekorasyon | Oyuncu girer; mobilyayı taşır/döndürür; yerleşim çakışması engellenir |
| 5 — İşletme döngüsü | Müşteri ve çalışan | Müşteri siparişten ödemeye kadar tamamlar; kasa/stock doğru değişir |
| 6 — Ekonomi/kayıt | Satın alma/kira, personel, save/load | Oyunu kapatıp açınca para, işletme, stok ve mobilya konumu korunur |
| 7 — Mobil/Web | Android APK ve Web export | Gerçek cihaz taraması; mobil FPS, bellek, dokunmatik, web açılış süresi raporu |

## Açık riskler ve bilinmeyenler

1. OpenCity README'si Godot 4.7 diyor; 4.8 çalıştığı henüz doğrulanmadı. Godot 4.8 migration belgesi çoğu 4.7 projesi için yükseltmenin nispeten güvenli olduğunu söylüyor, ancak bu tek başına OpenCity testi değildir.
2. OpenCity'deki tüm görünen geometri placeholder. Gerçekçi görsel kalite için model/texture/animation üretimi ve optimizasyon işi var.
3. OpenCity karakter GLB dosyası 7.6 MB civarında; Android/Web indirme ve bellek bütçesi ölçülmeli.
4. Traffic Sim çok kapsamlı ancak C++ GDExtension, Emscripten ve yaklaşık 50 MB web modülü gereksinimi belirtiyor; bu, hedeflerimiz açısından büyük risk.
5. Godot Simulation Plugins README'si Godot 4.7.2 Windows Compatibility testini belirtiyor; 4.8, Android ve Web testleri yok.
6. Road Generator Asset Library kaydı MIT lisanslı ve 4.4+ diyor; 4.8 testini biz yapmalıyız.
7. Asset sitelerinin ana sayfası tek başına her modelin yeniden dağıtım iznini kanıtlamaz. Her indirilen varlık için kaynak URL, yazar, lisans ve dosya hash'i asset manifestine yazılmalı.

## Araştırma standardı

Bu belge, kaynak README/manifest ve resmi Asset Library/Godot dokümanlarından yapılan masa başı incelemedir. Burada belirtilen hiçbir adayın CITY TYCOON içine entegre edilip oyun içinde test edildiği iddia edilmez. Her entegrasyon PR/commit ve çalıştırma testiyle doğrulanmalıdır.

## Resmi teknik referanslar
- Godot 4.8 yükseltme notları: https://docs.godotengine.org/en/4.8/tutorials/migrating/upgrading_to_godot_4.8.html
- Godot sürüm desteği: https://docs.godotengine.org/en/stable/about/release_policy.html
- Godot Road Generator Asset Library: https://godotengine.org/asset-library/asset/5507
- Godot 4.8 release: https://godotengine.org/releases/4.8/
- OpenStreetMap copyright/licence: https://www.openstreetmap.org/copyright
