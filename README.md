# CITY TYCOON

CITY TYCOON, tarayıcı üzerinde çalışan 3D şehir ve işletme simülasyonu projesidir.

## Bu geliştirme dalında bulunanlar

- Orijinal Overdrive City'nin 96×96 karo şehir haritası, bina çizimi, trafik, yaya, araç sürüşü, görevler ve gündüz/gece sistemi.
- Şehir merkezindeki uygun binalarda kiralık/satılık dükkân tabelaları.
- İlk işletme türü olarak kafe: başlangıç parasıyla dükkân kiralama veya satın alma.
- 3D kafe iç mekânı, yürüyerek dolaşma, müşteri NPC'sinin içeri girip kasaya gelmesi.
- Kasada E ile satış yapma, stok azaltma ve para kazanma; depodan stok yenileme.
- İşletme sahipliği, stok ve para için tarayıcı localStorage kaydı.
- Android dokunmatik cihazlar için sanal yön tuşları, işletme/araç/koş/fren kontrolleri ve sürükleyerek kamera hareketi.
- Kafe dekorasyon modu: masa, sandalye, koltuk, bitki ve lamba satın alma; oyuncunun önüne yerleştirme, 90 derece döndürme, son eşyayı kaldırma ve %50 iade.
- Dekorasyonların işletme kaydına yazılması ve kafe yeniden açıldığında tekrar oluşturulması.

## Çalıştırma

Node.js 22 veya üzeri gerekir.

```bash
npm install
npm run check
npm test
python -m http.server 8000
```

Tarayıcıda `http://localhost:8000` adresini açın. Three.js 0.160.0 sabit sürümü jsDelivr CDN üzerinden yüklenir.

## Kontroller

Masaüstünde WASD ile hareket/sürüş, fare ile kamera, E ile dükkân etkileşimi, F ile araca binme/inme, Space ile el freni, Shift ile koşma.

Dokunmatik cihazlarda ekrandaki sanal yön ve eylem tuşları kullanılır; görüntü alanına dokunup sürüklemek kamerayı çevirir. Kafede B veya DEKOR düğmesi dekorasyon panelini açar. Bir eşya seç, konumuna yürü, gerekirse döndür ve Yerleştir'e bas.

## Geliştirme durumu

Bu dal, orijinal oyun altyapısını koruyan ilk CITY TYCOON oynanış temelini içerir. Kafe kiralama/satın alma, iç mekânda müşteri, kasa satışı ve stok yenileme kodlandı. Tarayıcı otomatik testleri GitHub Actions üzerinden çalıştırılır. Gerçek cihazda Android performans ve görsel oynanış kontrolü ayrıca yapılmalıdır.

Bir sonraki geliştirme aşamaları: birden fazla işletme türü, dekorasyon/eşya yerleştirme, görev/hikâye akışı ve gelişmiş mobil test.

## Kaynak ve lisans

- Orijinal proje: https://github.com/appleweiping/overdrive-city
- Lisans: MIT. Orijinal `LICENSE` dosyası korunmuştur.
