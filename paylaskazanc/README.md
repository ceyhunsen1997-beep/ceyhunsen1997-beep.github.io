# PaylaşKazanç — v0.4

İzinli satın alma avantajları için iki taraflı pazaryeri prototipi.

## Çalıştırma
- Yerel demo: https://ceyhunsen1997-beep.github.io/paylaskazanc/
- Çok kullanıcılı pilot: https://ceyhunsen1997-beep.github.io/paylaskazanc/pilot.html
- Yerel geliştirme: repo kökünde `python -m http.server 8000`, sonra `http://localhost:8000/paylaskazanc/`.
- Node.js 20+ ile regresyon testi: `node paylaskazanc/test.js`.

## Durum
Demo gerçek kimlik doğrulaması, ödeme veya sipariş sağlamaz; veriler tarayıcıda saklanır. Örnek teklifler kurgusaldır. Kullanıcı seçimi test içindir. V0.1 kayıtları V0.4'e otomatik aktarılmaz.

Hesaplama: referans fiyat ve indirim üzerinden, tam kuruş aritmetiği ile avantajın yaklaşık %70'i alıcıya, %20'si avantaj sahibine, %10'u platforma ayrılır. Bunlar varsayılan demo oranlarıdır. Vergiler, kargo, PSP komisyonu, vade farkı dahil değildir. Taksitler yalnızca aritmetik simülasyondur.

## Çok kullanıcılı pilot kurulumu
1. Yeni bir Supabase TEST projesi oluşturun. Üretim veya mevcut müşteri veritabanında şemayı doğrudan çalıştırmayın.
2. SQL Editor içinde `backend/schema.sql` dosyasını çalıştırın.
3. Auth için e-posta doğrulamasını ve uygun redirect URL'lerini yapılandırın.
4. Pilot sayfasında kendi proje URL'nizi ve publishable (veya anon) anahtarınızı girin. Service role / secret anahtarını hiçbir zaman tarayıcıya girmeyin.
5. İki test hesabı oluşturun. A hesabıyla ürün talebi, B hesabıyla izinli test teklifi, A hesabıyla demo rezervasyon oluşturun. Her iki hesapta rezervasyonu görün.
6. İkinci rezervasyon, kendi talebine teklif, başka kullanıcının talebini iptal ve üçüncü kullanıcının rezervasyonu görme girişimlerini kontrol edin.

Şema, RLS, kolon bazlı yetkiler, rezervasyonda satır kilidi ve benzersiz işlem kısıtı içerir. SQL henüz canlı PostgreSQL üzerinde yürütülmemiştir. Pilot sadece rezervasyon aşamasını kapsar; gönderim/iade/hak ediş durumları yerel demoda simüle edilir. Canlı Pages yayını ve gerçek cihaz testi doğrulanmamıştır.

## Gerçek ticari kullanım öncesi zorunlu kapılar
- Marka ve kurumsal indirim koşullarının belgeli doğrulaması: üçüncü kişi yararına ticari kullanım açıkça izinli olmalı.
- Satıcı/alt üye işyeri ve fatura modelinin, tüketici iadesi, garanti, KVKK ve vergi yükümlülüklerinin hukuk/mali müşavir ve ödeme kuruluşuyla değerlendirilmesi.
- Lisanslı PSP ile sözleşme, sandbox, sunucuda imzalı webhook, idempotency, tutar kontrolü, iptal/iade ve mutabakat.
- Alıcı doğrudan satıcıya borçlandırılmaz; platform kredi vermez ve müşteri parasını kendi hesabında tutmaz. Taksit uygunluğu PSP ve ürün kategorisine göre belirlenir.
- Üretim ortamında bağımsız güvenlik testi, rate limiting, moderasyon, loglar, yedekleme, erişim kontrolü ve ayrı domain.
- Hiçbir kart bilgisi veya hassas belge bu sürümde toplanmaz.

## Testler
`test.js`: fiyat, kuruş yuvarlama, taksit toplamı, model yetkileri, iptal ve iade regresyonu. Son kaynak sürümünde kod çalıştırma ortamında 1662 kontrol geçti; 13 ek arayüz davranış kontrolü taklit DOM ile yapıldı. Gerçek tarayıcı, ödeme sağlayıcı ve SQL entegrasyon testleri henüz yapılmadı.
