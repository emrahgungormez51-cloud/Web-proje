# CITY TYCOON — Godot 4 geçişi

## Motor ve hedefler
- Motor: Godot 4.8 stable.
- Dil: GDScript 2.0. GDScript seçildi; Godot 4 C# projeleri web'e dışa aktarılamıyor.
- Ana hedefler: Android yerel uygulaması ve HTML5/Web export.
- Web export Compatibility renderer (WebGL 2.0) ile; Android yerel export performans için tercih edilecek.
- Mevcut Three.js sürümü geçiş boyunca korunacak; Godot sürümü oynanış ve performans testleri tamamlanmadan onun yerine geçirilmiş sayılmayacak.

## İlk Godot proje iskeleti
- `project.godot`: Godot 4.8 proje ayarları.
- `scenes/main.tscn`: ana 3D sahne.
- `scripts/city_world.gd`: prosedürel şehir, yol/kaldırım ve bina başlangıç üretimi.
- `scripts/player_controller.gd`: CharacterBody3D yaya hareketi ve kamera.
- `scripts/business_manager.gd`: para, işletme stoku, satış, personel ve JSON kayıt altyapısı.
- `scripts/game_ui.gd`: ilk HUD.

## Port sırası
1. Şehir geometrisi, ölçek, yol/kaldırım, çarpışmalar ve oyuncu kontrolü.
2. Araç fiziği, trafik ve yaya NavigationAgent3D AI.
3. İşletme sahipliği, iç mekân, dekorasyon ve kayıt sistemi.
4. Müşteri sipariş/oturma/tüketim/ödeme durum makinesi ve çalışan görevleri.
5. Mobil dokunmatik kontrol, performans optimizasyonu, Android ve Web export.
6. Her aşamada headless doğrulama, ardından masaüstü/Android gerçek cihaz testi.

## Şu anki doğrulama sınırı
Bu commitler Godot proje kaynak iskeletini oluşturur. Henüz Godot editörü/headless motoru ile import veya oynanış testi yapılmadı. Araç, trafik, yaya AI, tam müşteri davranışı ve dekorasyon sistemi Three.js sürümünden henüz Godot'a taşınmadı.
