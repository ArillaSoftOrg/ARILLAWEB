# Analytics: GTM, GA4 ve Consent Mode kurulumu

- GTM container: `GTM-K665RQ9T`
- GA4 ölçüm kimliği: `G-WMPCDGT4TL`
- Meta Pixel: `2302537390311548`. **Yalnızca GTM üzerinden** yönetilir, sitede Pixel kodu yoktur.
- Kod: `src/lib/analytics/gtm.ts`, `src/components/cookie/ConsentedScripts.tsx`
- Testler: `npm run test:analytics` (birim), `npm run test:analytics:e2e` (izole gerçek tarayıcı, önce `npm run build`)

## Kodun davranışı (özet)

| Durum | Sonuç |
|---|---|
| İlk ziyaret, izin yok / reddedildi | GTM hiç yüklenmez, `dataLayer`'a dokunulmaz, Google'a istek gitmez |
| Analytics ve/veya marketing izni (ilk ziyaret veya kayıtlı) | `consent default` (hepsi denied), `consent update` (gerçek tercih), `gtm.js` sırasıyla, aynı sayfada |
| Sonradan analytics izni (GTM zaten yüklü) | `consent update`, ardından tam bir kez `cookie_consent_update` olayı |
| Sonradan marketing izni | `consent update`, ardından tam bir kez `marketing_consent_granted` olayı |
| İzin geri çekme | `consent update (denied)`, eşleşen çerezler silinir, sayfa yenilenir |
| Yalnızca marketing izni | GTM yüklenir, analytics denied, `ga-disable-G-WMPCDGT4TL = true` |
| App Router geçişi | İlk görüntülemeden sonraki her rota değişimi için tam bir `virtual_page_view` |
| Preview, localhost, dev | Hiçbir şey çalışmaz (yalnızca `arillasoft.com` ve `www.arillasoft.com`, `NODE_ENV=production`) |

Not: `PageTransition` (`key={pathname}`) her rota değişiminde public layout'u yeniden monte eder. Bu yüzden GTM durumu, izin durumu ve son rota `window` üzerinde tutulur, React durumunda değil.

## Yeni analitik altyapısı (GTM-K665RQ9T, G-WMPCDGT4TL, Meta Pixel)

- Kodda yalnızca `GTM_ID` ve `GA4_ID` (`src/lib/analytics/gtm.ts`) kimlik taşır. Başka hiçbir yerde GTM, GA4 veya Meta Pixel kodu/kimliği yoktur; eklemeyin.
- `ga-disable-G-WMPCDGT4TL` bayrağı analytics izni yoksa (ör. yalnızca marketing izni) ya da geri çekilmişse `true` olur. Bayrak, container'daki GA4 etiketinin ek izin kontrolüne ek savunmadır.
- Eski container (`GTM-PFSJXTZK`) ve eski GA4 kimliği (`G-NM6EZ5Z2CZ`) koddan tamamen kaldırıldı. Eski mülkten kalan `_ga_*` çerezleri, analytics izni geri çekilirken önek eşleşmesiyle (`_ga_`) yine silinir.

### Consent Mode: tek kaynak kodun kendisidir

Site, GTM yüklenmeden önce `consent default` (hepsi denied) ve ardından gerçek tercihle `consent update` komutlarını `dataLayer`'a itiyor. Yeni container ile çakışmaması için:

- Container'da **kendi varsayılan izin durumunu ayarlayan hiçbir şey kurmayın**: "Consent Initialization" tetikleyicili varsayılan izin etiketi, CMP şablonu (Cookiebot, OneTrust, Google CMP vb.) ya da "Consent Mode" varsayılan ayarı olan şablon. İki kaynak aynı sinyalleri farklı değerlerle ayarlamaya çalışır.
- GTM'de **Yönetici > Container ayarları > "Enable consent overview"** açık olabilir (yalnızca izin durumunu görmek için, durumu değiştirmez).
- Etiketlerin **ek izin** gereksinimlerini kullanın: GA4 etiketleri `analytics_storage`, Meta Pixel etiketleri `ad_storage`, `ad_user_data`, `ad_personalization`.
- Kodun kullandığı özel olay adları: `cookie_consent_update`, `marketing_consent_granted`, `virtual_page_view`, `generate_lead`. Container'da aynı adlı, başka amaçlı tetikleyici/etiket olmamalı.

### Yeni container'da yapılacaklar (manuel)

Durum (2026-11-28): 1-3. maddelerdeki tüm etiket, tetikleyici ve değişkenler `GTM-K665RQ9T` taslak çalışma alanına içe aktarıldı (16 öğe, **yayınlanmadı**). Kalanlar: kodu deploy et, Preview ile doğrula, Submit/Publish.

1. Google etiketi `G-WMPCDGT4TL`, tetikleyiciler: `Initialization - All Pages` ve `cookie_consent_update`; ek izin `analytics_storage`.
2. `GA4 - page_view (SPA)` ve `GA4 - generate_lead` olay etiketleri (aşağıdaki bölümler), ek izin `analytics_storage`.
3. Meta Pixel `2302537390311548`: temel kod etiketi (`Initialization - All Pages` ve `marketing_consent_granted`, ek izin `ad_storage`, `ad_user_data`, `ad_personalization`) ve `Lead` olay etiketi (tetikleyici `generate_lead`, `eventID` = `{{DLV event_id}}`).
4. Preview ile doğrulayın (aşağıdaki tablolar), ardından **Submit/Publish**. Yayınlanmadan canlıda hiçbir ölçüm çalışmaz.
5. Tag Assistant'ta: yalnızca marketing izniyle GA4 hit'i yok; analytics izniyle hit yalnızca `G-WMPCDGT4TL`'e gider; ad izni yokken Pixel tetiklenmez.

## Tek page_view stratejisi

- **İlk görüntüleme** (GTM'in yüklendiği sayfa, ya da analytics iznin sonradan verildiği sayfa): Google etiketinin kendi otomatik `page_view`'ı.
- **Sonraki rota değişimleri:** kodun gönderdiği `virtual_page_view` olayı, GTM'de tek bir GA4 `page_view` olay etiketine bağlı.
- GTM'de **History Change tetikleyicisi kullanılmaz**, GA4'te "tarayıcı geçmişi olaylarına dayalı sayfa değişiklikleri" kapatılır. Aksi halde her geçiş iki kez sayılır.
- Yalnızca `pathname` değişimi sayılır, sorgu parametresi değişimi sayılmaz.

## GTM panelinde yapılacaklar (manuel)

1. **Veri Katmanı Değişkenleri** (Variables > New > Data Layer Variable, sürüm 2): `page_location`, `page_referrer`, `page_title`, `page_path`.
2. **Tetikleyiciler** (Triggers > New > Custom Event, "tam eşleşme"):
   - `cookie_consent_update`
   - `virtual_page_view`
   - History Change tetikleyicisi **oluşturmayın**.
3. **Google etiketi** (`G-WMPCDGT4TL`):
   - Tetikleyiciler: `Initialization - All Pages` **ve** `cookie_consent_update`.
   - Ek izin: `analytics_storage` (kalsın, aşağıdaki nota bakın).
   - `send_page_view` ayarını değiştirmeyin (varsayılan açık kalsın, ilk görüntüleme bundan gelir).
4. **Yeni GA4 olay etiketi** `GA4 - page_view (SPA)`:
   - Olay adı `page_view`, ölçüm kimliği `G-WMPCDGT4TL` (veya Google etiketi ayarı).
   - Olay parametreleri: `page_location` = `{{DLV page_location}}`, `page_referrer` = `{{DLV page_referrer}}`, `page_title` = `{{DLV page_title}}`.
   - Tetikleyici: `virtual_page_view`. Ek izin: `analytics_storage`.
5. **GA4 yönetim paneli:** Veri akışı > Gelişmiş ölçüm > Sayfa görüntülemeleri > Gelişmiş ayarlar > "Tarayıcı geçmişi olaylarına dayalı sayfa değişiklikleri" **kapalı**.
6. **GTM Yönetici > Container ayarları:** "Enable consent overview" açık (izin durumlarını panelde görmek için).
7. **Doğrulama:** `Preview` ile `https://arillasoft.com` üzerinde şunlar (aşağıdaki liste), ardından `Submit` ile yayınlayın.
8. Meta Pixel etiketleri için yukarıdaki "Yeni container'da yapılacaklar" bölümüne bakın; Google Ads etiketi **eklemeyin** (henüz).

### Ek izin kontrolü hakkında not

Google'ın yardım sayfası, Google etiketlerinin kendi yerleşik izin kontrolü olduğunu ve ek kontrolle birlikte kullanımda "düzgün çalışmayabileceğini" söylüyor. Bu sitede bilerek "basic" model seçildi: izin yoksa etiket hiç ateşlenmesin, çerezsiz ping de gönderilmesin. Marketing-only ziyaretçide (GTM yüklü, analytics yok) GA4'ü engelleyen tek şey bu ek kontrol ve `ga-disable` bayrağıdır. Bu yüzden kontrolü bırakıyoruz. `ga-disable` bayrağının GTM üzerinden yüklenen Google etiketinde işlediği Google dokümantasyonunda yazmıyor, yalnızca ek savunma sayın ve Tag Assistant'ta doğrulayın.

### Preview doğrulama listesi (arillasoft.com, gizli pencere)

| Senaryo | Beklenen (Tag Assistant) |
|---|---|
| Banner'dan "Yalnızca Zorunlu Çerezler" | GTM yüklenmez, `gtm.js` isteği yok |
| İlk ziyaret, "Tümünü Kabul Et" | Aynı sayfada Google etiketi `Initialization`'da ateşlenir, tek `page_view`; Consent sekmesinde analytics granted |
| Kayıtlı analytics izniyle yeniden ziyaret | Aynı, tek `page_view` |
| Yalnızca marketing izni | GTM yüklü; Google etiketi **Blocked** ("Not fired"), GA4 hit'i yok |
| Marketing açıkken sonradan analytics | `cookie_consent_update` olayında Google etiketi ateşlenir, tek `page_view`, Consent sekmesinde `consent update` olayın **öncesinde** |
| Analytics açıkken sonradan marketing | `marketing_consent_granted`, Google etiketi **yeniden ateşlenmez** |
| Analytics'i geri çekme | Sayfa yenilenir, GA4 hit'i kesilir, `_ga*` çerezleri silinir |
| Bir sayfadan diğerine geçiş | Tam bir `virtual_page_view` ve tek GA4 `page_view`, `page_title` yeni sayfanın başlığı |

`consent update` komutlarının GTM tarafından olaydan önce işlendiğini Google yalnızca şablon API'leri (`setDefaultConsentState`, `updateConsentState`) için garanti ediyor, ham `dataLayer` komutları için garanti etmiyor. Kod komutu olaydan önce itiyor (kuyruk sırası), ama kanıt Tag Assistant'taki sıradır. Sıra bozuk çıkarsa Google etiketi engellenir (veri kaybı, gizlilik ihlali değil). O durumda tek seçenek GTM'de bir Consent Initialization şablonu (Consent API) kurmaktır.

## generate_lead (iletişim formu) — uygulandı

Kod: `src/lib/analytics/lead.ts`, tetikleyen yer: `src/components/forms/ContactFormDark.tsx` (iletişim sayfası).

Sözleşme:

- Olay yalnızca `POST /api/contact` yanıtı **HTTP 200 ve `{ "ok": true }`** olduğunda itilir. Düğmeye basmak, doğrulama hatası, 4xx/5xx, 200 ama hata gövdesi veya JSON olmayan yanıt dönüşüm sayılmaz.
- Olay yalnızca GTM sayfadayken itilir (yani ziyaretçi analytics ve/veya marketing izni vermişse). Çerezleri reddeden ziyaretçide `dataLayer` hiç oluşmaz.
- Payload yalnızca `{ event: 'generate_lead', form_id: 'contact', event_id }`. Ad, e-posta, telefon, mesaj **yoktur**.
- `event_id` her gönderimde benzersiz üretilir. Aynı `event_id` ikinci kez itilmez (sayfa yeniden monte olsa da), gönderim sürerken ikinci tıklama yok sayılır.
- Hangi etiketin çalışacağına GTM'deki izin kontrolü karar verir: GA4 `analytics_storage`, Meta/Ads `ad_storage` + `ad_user_data` (+ `ad_personalization`). Yalnızca marketing izni olan ziyaretçide olay itilir ama GA4 etiketi engelli kalır.
- İş başvuru formu (`/kurumsal/kariyer`) aynı API'ye yazar ama **lead olayı göndermez**; iş başvurusu satış adayı değildir ve GA4 lead verisini kirletir.

### GTM panelinde yapılacaklar (manuel, yayınlamadan önce Preview ile doğrulayın)

1. **Veri Katmanı Değişkenleri:** `form_id`, `event_id`.
2. **Tetikleyici:** Custom Event, tam eşleşme `generate_lead`.
3. **GA4 olay etiketi** `GA4 - generate_lead`: olay adı `generate_lead`, ölçüm kimliği `G-WMPCDGT4TL`, parametreler `form_id` = `{{DLV form_id}}`, `event_id` = `{{DLV event_id}}`. Tetikleyici: `generate_lead`. Ek izin: `analytics_storage`.
4. **Meta Pixel (GTM'de):** önce Meta Pixel temel kodu etiketi (Initialization - All Pages ve `marketing_consent_granted`, ek izin `ad_storage`, `ad_user_data`, `ad_personalization`), ardından `Lead` olay etiketi: tetikleyici `generate_lead`, `eventID` = `{{DLV event_id}}`. Sitede başka bir yerde Meta Pixel kodu **yoktur**, eklemeyin; yalnızca GTM üzerinden kurun.
5. Aynı dönüşümün çift sayılmaması: GA4 için tek olay etiketi, Meta için tek `Lead` etiketi. Dönüşümü GA4'te "Key event" yapın. Gelecekte Conversions API eklenirse aynı `event_id` ile gönderin.
6. GA4 ve Meta etiketlerine ikinci bir `generate_lead` tetikleyicisi (örneğin teşekkür sayfası ya da form gönder tetikleyicisi) **eklemeyin**.

### Doğrulama (Tag Assistant, gizli pencere, `arillasoft.com`)

| Senaryo | Beklenen |
|---|---|
| Çerezler reddedilmişken form başarıyla gönderilir | `generate_lead` yok, GTM yok |
| Analytics izni verilmiş, form başarılı | Tek `generate_lead`, GA4 etiketi bir kez ateşlenir |
| Form hatalı doldurulmuş / sunucu hatası | `generate_lead` yok |
| Yalnızca marketing izni, form başarılı | Olay itilir, GA4 etiketi engelli, Meta `Lead` (ad izni varsa) bir kez |

Ek davranış: izin tercihi bir sekmede değişince diğer açık sekmeler de güncellenir (`storage` olayı). Bir sekmede izin geri çekilirse diğer sekmeler çerezleri silip yeniden yüklenir.

## Diğer reklam olayları için sözleşme

Uygulananlar: `generate_lead` (`contact`, `teklif_al`, `appointment` = `/randevual`, `design_inquiry`) ve `contact_click` (WhatsApp, `tel:`, `mailto:`; `ConsentedScripts` içinde belge düzeyinde tek dinleyici, `placement` = `footer` veya `page`). `newsletter_signup` ve `HeroBookingForm` henüz yok. `contact_click` ikincil bir olaydır: Ads'te birincil dönüşüm yapmayın.

Kurallar:

- Olaylar yalnızca GTM sayfadayken `dataLayer`'a itilir. İzin yoksa hiçbir şey itilmez (mevcut `pushVirtualPageView` gibi).
- `dataLayer`'a kişisel veri (ad, e-posta, telefon, mesaj) **konmaz**.
- Olay yalnızca sunucudan başarılı yanıt (`res.ok`) alındıktan sonra, gönderim başına bir kez itilir.
- Her dönüşüm olayına benzersiz `event_id` konur (tarayıcı etiketi ile ileride Conversions API arasında tekilleştirme için).
- Reklam etiketleri GTM'de ek izin ister: Google Ads `ad_storage` + `ad_user_data` (+ remarketing için `ad_personalization`), Meta için `ad_storage` + `ad_user_data` + `ad_personalization`.
- Geç başlatma: reklam etiketlerinin başlatma tetikleyicileri `Initialization - All Pages` **ve** `marketing_consent_granted`.

| Olay | Parametreler | GA4 | Google Ads | Meta |
|---|---|---|---|---|
| `generate_lead` | `form_id` (`contact`, `quote`, `teklif_al`, `appointment`, `design_inquiry`), `solution?`, `event_id` | `generate_lead` | Lead dönüşümü | `Lead` |
| `contact_click` | `contact_method` (`whatsapp`, `email`, `phone`), `placement` (`footer`, `chat_widget`, `city_page`, `design_inquiry`), `event_id` | `contact` (özel) | Contact dönüşümü | `Contact` |
| `newsletter_signup` | `form_id: newsletter`, `event_id` | `newsletter_signup` (özel) | yok | `Lead` (isteğe bağlı) |

Tetik noktaları (bugün ölçülmüyor): WhatsApp bağlantıları (`Footer`, `SupportChatWidget`, `DesignInquiryForm`, şehir sayfası), `mailto:` (Footer), form başarıları (`ContactForm`, `ContactFormDark`, `QuoteForm`, `TeklifAlClient`, `RandevualClient`, `NewsletterSection`, `DesignInquiryForm`).

## Üretime geçiş öncesi kontrol

- GTM çalışma alanındaki değişiklikler **yayınlanmadan** canlıda GA4 çalışmaz. Yeni container (`GTM-K665RQ9T`) yayınlanmadan ve yukarıdaki etiketler kurulmadan GA4 ve Meta ölçümü çalışmaz.
- Yukarıdaki Preview listesi geçmeden yayınlamayın.
- Hukuki sayfalar yayında değilken banner/pencerede politika bağlantısı çıkmaz. Analytics'i canlıya almadan önce KVKK aydınlatma ve çerez politikası metinlerinin yayında olması gerekir (`LEGAL_PAGES_READY`).
- AdSense/Google CMP durumu ayrıca çözülmeli (bu çalışma AdSense'e dokunmaz).

## Form hunisi: yarım bırakılan teklif formları (`/teklif-al`)

Kodun `dataLayer`'a ittiği olaylar (kişisel veri yok, çerez onayı yoksa hiç itilmez):

| Olay | Ne zaman | Parametreler |
|---|---|---|
| `lead_form_start` | Forma ilk gerçek dokunuş (URL'den gelen ön seçim sayılmaz), sayfa yüklemesi başına bir kez | `form_id`, `step`, `step_name`, `solution` |
| `lead_form_step` | Bir sonraki adıma geçildiğinde | `form_id`, `step` (ulaşılan adım), `step_name`, `solution` |
| `lead_form_abandon` | Başladıktan sonra, başarılı gönderim ya da WhatsApp devri olmadan sayfadan ayrılma (`pagehide`), sayfa yüklemesi başına bir kez | `form_id`, `step`, `step_name`, `solution`, `reached_contact` (iletişim alanına yazıldı mı, değeri gönderilmez) |

- Adlar bilerek `lead_form_` ile başlar: GA4 gelişmiş ölçümü zaten `form_start` / `form_submit` toplar, aynı adı kullanmak çift sayım yapar.
- `pagehide` mobilde sekme değiştirmede her zaman tetiklenmez, yani abandon sayısı **alt sınırdır**. Sekme değiştirip dönüp gönderen kullanıcı yanlışlıkla abandon sayılmaz.
- "WhatsApp'ta devam edin" bağlantısı (2. ve 3. adım) `contact_click` olarak sayılır ve abandon olarak raporlanmaz. Mesaj, ziyaretçinin o ana kadar seçtiği çözümle önceden doldurulur.
- Bu yapı **kişiye geri dönüş sağlamaz**, yalnızca nerede bırakıldığını ölçer. Kişisel veriyle yarım kayıt (taslak) saklamak ayrı bir karardır: açık rıza + aydınlatma metni + veritabanı değişikliği gerektirir.

### GTM'de yapılacaklar
1. Üç özel olay tetikleyicisi (Custom Event): `lead_form_start`, `lead_form_step`, `lead_form_abandon`.
2. Her biri için bir GA4 olay etiketi (ölçüm kimliği `G-WMPCDGT4TL`), ek izin `analytics_storage`. Parametreler: `form_id`, `step`, `step_name`, `solution`, abandon için ayrıca `reached_contact` (veri katmanı değişkenleri).
3. Aynı olay için ikinci tetikleyici eklemeyin (çift sayım).

### GA4'te nereden bakılır
- **Raporlar > Etkileşim > Etkinlikler:** `lead_form_*` ve `generate_lead` sayıları.
- **Keşfet > Huni keşfi:** adımlar `lead_form_start` > `lead_form_step` (step = 2) > `lead_form_step` (step = 3) > `generate_lead`. Parametreleri kullanabilmek için Yönetici > Özel tanımlar'da `step`, `step_name`, `solution`, `reached_contact` olay kapsamlı özel boyut olarak tanımlanmalı (tanımdan sonra veri akmaya başlar, geçmişe dönük değildir).
- **Raporlar > Gerçek zamanlı:** yayında test için. GTM Önizleme (Tag Assistant) ile birlikte kullanın.

### Google Ads bağlantısı
1. GA4: Yönetici > Ürün bağlantıları > **Google Ads bağlantıları**, Ads hesabıyla bağlayın (iki tarafta da yönetici yetkisi gerekir).
2. GA4: `generate_lead` olayını **Önemli etkinlik** (key event) yapın.
3. Google Ads: Hedefler > Dönüşümler > Yeni dönüşüm > Web sitesi > **Google Analytics (GA4) önemli etkinliklerini içe aktar**, `generate_lead`'i seçin (birincil dönüşüm). `contact_click` için ikincil dönüşüm düşünülebilir.
4. Daha doğru ölçüm için tercih edilen yol: GTM'de **Google Ads Dönüşüm İzleme** etiketi (dönüşüm kimliği + etiketi Ads'ten alınır), tetikleyici `generate_lead`, ek izin `ad_storage` + `ad_user_data`. Aynı dönüşüm hem GA4 içe aktarma hem Ads etiketiyle sayılmasın: yalnızca birini **birincil** yapın.
5. Ayrıca GTM'de **Google etiketi** (Ads kimliği `AW-...`) ve yeniden pazarlama için `ad_personalization` izni gerekir. Bu adımları yapmadan önce Ads hesabındaki dönüşüm kimliği/etiketi elinizde olmalı.

## Rapor temizliği: bot ve ekip trafiği

### Spam olarak düşürülen gönderim dönüşüm sayılmaz
- Honeypot, doldurma süresi ya da link-spam filtresine takılan gönderim ziyaretçiye normal başarı gibi görünür (`200` + `{ ok: true }`), kaydedilmez ve e-posta gitmez.
- Gerçekten **kaydedilen** gönderim `{ ok: true, saved: true }` döner (`/api/contact`, `/api/quote`, `/api/appointment`, `/api/design-inquiries`). İstemci `generate_lead` olayını yalnızca `saved: true` varsa gönderir (`isRecordedSubmission`, `src/lib/analytics/lead.ts`). Böylece JavaScript çalıştıran botlar GA4 ve Google Ads'e sahte dönüşüm yazamaz.
- Sözleşme: yeni bir form endpoint'i eklerseniz kaydı başarıyla yazdıktan sonra `saved: true` döndürmeli, spam düşürme yolunda döndürmemelidir.
- Not: bu işaret bot için gözlemlenebilir bir farktır, ama yalnızca cevabı iki farklı yanıtla karşılaştıran hedefli bir bot için bir bilgi verir. Genel spam botları bunu kullanmaz.

### Ekip tarayıcıları rapora girmez
- Bir tarayıcıda herhangi bir sayfayı bir kez `?internal=1` ile açın (örnek: `https://www.arillasoft.com/tr?internal=1`). Tarayıcı `localStorage`'a işaretlenir ve o tarayıcıda **GTM hiç yüklenmez**: GA4, Google Ads ve Meta'ya hiçbir şey gitmez. İşaret hiçbir yere gönderilmez.
- Kaldırmak için `?internal=0`. GTM etiketlerini Tag Assistant ile test edecekseniz önce `?internal=0` ile işareti kaldırın.
- Her cihaz ve tarayıcıda (ve gizli pencerede ayrıca) bir kez yapılır. Bu yöntem IP'ye bağlı değildir, ev ve mobil bağlantılarda da çalışır.
- Ek önlem olarak GA4'te IP tabanlı filtre de tanımlanabilir (Yönetici > Veri akışları > Etiket ayarları > İç trafiği tanımla, ardından Veri ayarları > Veri filtreleri, önce Test modunda). Google Ads'te ekip IP'leri Ayarlar > IP hariç tutma ile engellenir.

## Reklam kişiselleştirme ve hukuki metinler (29 Kasım 2026)

- Pazarlama izni artık Google Ads (dönüşüm, yeniden pazarlama, reklam kişiselleştirme) ve Meta pikselini kapsar. Gizlilik Politikası, KVKK Aydınlatma Metni, Çerez Politikası, çerez tablosu ve banner kategori açıklaması buna göre güncellendi (`src/lib/legal/content.ts`, `src/lib/cookie-config.ts`).
- Çerez Politikası'ndaki "Meta pikseli kullanılmamaktadır" cümlesi kaldırıldı; container'da Meta Pixel etiketleri canlıydı ve metin gerçeği yansıtmıyordu.
- `CONSENT_VERSION` 4'e çıktı. Eski (v3) kayıtlarda yalnızca işlevsel tercih korunur, analitik ve pazarlama için banner yeniden sorulur. Sebep: kullanıcılar Meta'nın kullanılmadığı yazılı bir metinle izin vermişti.
- Pazarlama izni geri çekilince `_gcl_*`, `_gac*` ve Meta `_fbp` / `_fbc` çerezleri silinir (`isMarketingCookie`).
- GA4 ↔ Google Ads bağlantısında "Kişiselleştirilmiş reklamcılık" açıldı. Yeni bir reklam ürünü eklenirse (ör. TikTok, LinkedIn) önce bu metinler güncellenmeli.
- Metinler hukuk danışmanı tarafından incelenmelidir; kodlama sırasında hazırlanan taslak niteliğindedir.

## Meta Conversions API (sunucu tarafı Lead)

- Kod: `src/lib/analytics/meta-capi.ts` (saf fonksiyonlar), `src/lib/analytics/meta-capi-server.ts` (gönderim), formlarda `metaCapiFields(eventId)` (`src/lib/analytics/lead.ts`). Testler: `tests/meta-capi.test.ts` (`npm run test:analytics` içinde).
- Tarayıcı, form POST'una `meta_capi` alanını **yalnızca** GTM sayfadaysa (üretim host'u, ekip tarayıcısı değil) ve ziyaretçi **pazarlama** izni verdiyse ekler: `event_id`, sorgu dizesiz sayfa URL'si, `_fbp`, `_fbc` (yoksa `fbclid`'den üretilir). Kişisel veri taşımaz.
- Sunucu, kayıt **başarıyla saklandıktan sonra** ve yanıt döndükten sonra (`after()`) Meta'ya `Lead` gönderir. E-posta, telefon (90 ile), ad ve soyad normalize edilip SHA-256 ile hash'lenir; IP ve user agent Meta'nın istediği gibi açık gönderilir. Kariyer başvuruları gönderilmez.
- Tekilleştirme: sunucu olayı, GTM'deki Pixel `Lead` etiketiyle **aynı `event_id`'yi** kullanır (`{{DLV event_id}}`), Meta ikisini tek dönüşüm sayar.
- Ortam değişkenleri (Vercel, yalnızca Production):
  - `META_CAPI_ACCESS_TOKEN` (zorunlu; yoksa hiçbir şey gönderilmez). Events Manager > veri seti > Ayarlar > "Erişim jetonu oluşturun".
  - `META_PIXEL_ID` (opsiyonel, varsayılan `2302537390311548`).
  - `META_CAPI_TEST_EVENT_CODE` (opsiyonel; yalnızca Events Manager "Olayları test edin" sırasında ayarlayın, sonra silin).
- `VERCEL_ENV` production değilse (preview) gönderim yapılmaz.
- Onay sürümü 5: bu değişiklik pazarlama izninin kapsamını genişlettiği için v4 kayıtlar analitik/pazarlama için yeniden sorulur.

## Kampanya banner'ı (Campaign Banner V2)

Kod: `src/lib/analytics/campaign.ts`, `src/components/layout/AnnouncementBar.tsx`. Diğer olaylarla aynı sözleşme: yalnızca GTM sayfadayken (izin varsa) itilir, kişisel veri yok, analitik hatası banner'ı etkilemez. Admin önizlemesi hiçbir olay göndermez.

| Olay | Ne zaman | Tekilleştirme |
|---|---|---|
| `campaign_banner_impression` | Banner ekranda en az %50 görünür, sekme görünür, 1 sn kesintisiz | Kampanya + sürüm + sayfa görüntüleme başına 1 (re-render, hydration, geri sayım, marquee kopyaları sayılmaz) |
| `campaign_banner_click` | Tıklanabilir banner metnine tıklama | Etkileşim başına 1 |
| `campaign_banner_cta_click` | CTA butonuna tıklama | Etkileşim başına 1 (CTA ve metin kardeş öğeler, aynı tıklama iki kez sayılmaz) |
| `campaign_banner_dismiss` | Kapatma butonu (yönlendirme veya tıklama olayı üretmez) | Etkileşim başına 1 |

dataLayer parametreleri: `campaign_id`, `campaign_name`, `campaign_version` (her kayıtta +1), `cta_type` (`form`, `internal`, `external`, `whatsapp`, `phone`), `page_path`, `placement` (`top_bar`). Her push'tan sonra bu anahtarlar `undefined` ile sıfırlanır, böylece sonraki bir `generate_lead` eski kampanya değerini GTM veri modelinden miras almaz.

**İlişkilendirme:** banner/CTA tıklaması kampanyayı `sessionStorage` (`arilla-campaign-attribution`, 2 saat, yalnızca GTM yüklüyse) üzerinde tutar. Mevcut `generate_lead` ve `contact_click` olaylarına aynı üç kampanya anahtarı eklenir; yeni dönüşüm olayı yoktur. Banner'daki WhatsApp/telefon tıklaması `contact_click` (`placement: campaign_banner`) olarak kalır: görüşme değil, iletişim niyetidir. Form dönüşümü yalnızca `saved: true` sonrası (mevcut kural).

### GTM'de yapılacaklar (manuel)

1. Veri Katmanı Değişkenleri: `campaign_id`, `campaign_name`, `campaign_version`, `cta_type`, `placement` (`page_path` zaten var).
2. Dört Custom Event tetikleyicisi (tam eşleşme): yukarıdaki olay adları. Tek tetikleyici + regex de olur: `^campaign_banner_(impression|click|cta_click|dismiss)$`.
3. GA4 olay etiketi (olay adı `{{Event}}`), ek izin `analytics_storage`. Parametreler:
   - `banner_campaign_id` = `{{DLV campaign_id}}`, `banner_campaign_name` = `{{DLV campaign_name}}`, `banner_campaign_version` = `{{DLV campaign_version}}`, `cta_type`, `page_path`, `placement`.
   - **Önemli:** GA4'e `campaign_id` / `campaign_name` adıyla göndermeyin. gtag bunları manuel trafik kaynağı (utm) alanı olarak yorumlar ve oturumun gerçek kaynak/aracını ezer.
4. Mevcut `GA4 - generate_lead` ve `contact` etiketlerine de aynı üç `banner_campaign_*` parametresini ekleyin.
5. Preview ile doğrulayın, sonra yayınlayın.

### GA4'te yapılacaklar

- Yönetici > Özel tanımlar > olay kapsamlı özel boyutlar: `banner_campaign_id` (zorunlu, admin analitiği buna göre filtreler), `banner_campaign_name`, `banner_campaign_version`, `cta_type`, `placement`. Veri tanımdan sonra akmaya başlar, geçmişe dönük değildir.
- Cihaz, kaynak/araç, oturum boyutları GA4'ün kendi boyutlarıdır; ayrıca gönderilmez.

### Admin analitiği (GA4 Data API)

`src/lib/campaign-analytics-actions.ts`, yalnızca sunucuda ve `assertAdmin` sonrası çalışır. Ortam değişkenleri (Vercel):

- `GA4_PROPERTY_ID`: sayısal mülk kimliği (G- kimliği değil).
- `GA4_SERVICE_ACCOUNT_JSON` ya da `GA4_CLIENT_EMAIL` + `GA4_PRIVATE_KEY`.
- Servis hesabına GA4 mülkünde **Görüntüleyici** rolü verin; Google Cloud projesinde "Google Analytics Data API" etkin olmalı.

Eksikse panel neyin eksik olduğunu gösterir; sahte/tahmini sayı gösterilmez. "Veri yok" (GA4 bu aralıkta hiç olay döndürmedi) ile `0` ayrı gösterilir; paydası 0 olan oranlar `—`.
