# CITY TYCOON

CITY TYCOON, tarayıcı üzerinde çalışan 3D şehir ve işletme simülasyonu projesidir.

## Oyun altyapısı

Bu depo, MIT lisanslı [Overdrive City](https://github.com/appleweiping/overdrive-city) projesinin açık kaynak altyapısını kullanır. Orijinal şehir üretimi, bina çizimi, araç sürüşü, trafik, yayalar, görev sistemi ve gündüz/gece döngüsü korunur. Orijinal lisans ve atıf bilgisi `LICENSE` dosyasında tutulur.

## Çalıştırma

Node.js 22 veya üzeri gerekir.

```bash
npm install
npm run check
npm test
python -m http.server 8000
```

Tarayıcıda `http://localhost:8000` adresini açın. Three.js 0.160.0 sabit sürümü jsDelivr CDN üzerinden yüklenir.

## Geliştirme durumu

Bu dal, orijinal 3D şehir/sürüş motorunun yeniden kurulmuş temelidir. İşletme satın alma/kiralama, iç mekân, müşteri ve kasa akışları sonraki geliştirme adımlarında eklenecektir. Dokunmatik mobil kontrol desteği de ayrıca tamamlanacaktır. Şu an masaüstü klavye/fare kontrolünü hedefleyen orijinal oyun altyapısı bulunmaktadır.

## Kaynak ve lisans

- Orijinal proje: https://github.com/appleweiping/overdrive-city
- Lisans: MIT (orijinal `LICENSE` dosyası korunmuştur).
