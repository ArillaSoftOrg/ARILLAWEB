import { COMPANY_CONTACT, COMPANY_LEGAL } from '@/lib/constants/company';
import type { LegalDocId } from './config';

/**
 * Copy for the legal pages (Gizlilik Politikası, KVKK Aydınlatma Metni, Çerez Politikası).
 *
 * Statements about what the site does were checked against the code (forms, mail,
 * analytics, hosting). The only values that cannot come from the code are the
 * company's legal identity, which lives in COMPANY_LEGAL (constants/company.ts).
 * Retention periods and legal bases are a proposal for the owner / counsel to approve.
 */

export type LegalSection = {
  id: string;
  heading: string;
  paragraphs?: string[];
  bullets?: string[];
  /** Renders the live cookie table from src/lib/cookie-config.ts. */
  cookieTable?: boolean;
};

export type LegalDocument = {
  id: LegalDocId;
  eyebrow: string;
  title: string;
  description: string;
  sections: LegalSection[];
};

const L = COMPANY_LEGAL;
const controller = `${L.legalName} (${L.companyType}), ${L.address}`;

const privacy: LegalDocument = {
  id: 'privacy',
  eyebrow: 'Hukuki',
  title: 'Gizlilik Politikası',
  description:
    'Arillasoft web sitesini kullanırken hangi verilerin, hangi amaçlarla ve nasıl işlendiğini açıklar.',
  sections: [
    {
      id: 'kapsam',
      heading: '1. Kapsam',
      paragraphs: [
        'Bu politika arillasoft.com web sitesi için geçerlidir. Last Hope mobil oyununun gizlilik politikası ayrı bir belgedir.',
      ],
    },
    {
      id: 'veri-sorumlusu',
      heading: '2. Veri sorumlusu',
      paragraphs: [controller, `İletişim: ${COMPANY_CONTACT.email} · ${COMPANY_CONTACT.phoneDisplay}`],
    },
    {
      id: 'toplanan-veriler',
      heading: '3. Toplanan veriler',
      bullets: [
        'İletişim formu: ad soyad, e-posta, telefon, şirket, konu, mesaj.',
        'Teklif formları: ad soyad, e-posta, telefon, şirket, çözüm türü, proje detayı, bütçe aralığı, hedef platform, teslim beklentisi, entegrasyonlar, mevcut sistem bilgisi.',
        'Randevu formu: hizmet, tarih, saat, ad, telefon, e-posta, mesaj.',
        'Bülten: e-posta adresi.',
        'Tasarım talebi formu: ad soyad, şirket, telefon, e-posta, mesaj, tasarım kodu, sektör.',
        'Kariyer başvuru formu: ad soyad, e-posta, telefon, başvurulan pozisyon, portfolyo / LinkedIn / GitHub bağlantısı, kendinizi tanıttığınız metin ve isteğe bağlı olarak yüklediğiniz CV dosyası. CV’nizde yer alan bilgiler (eğitim, iş deneyimi vb.) sizin tarafınızdan paylaşılır.',
        'Otomatik olarak işlenenler: IP adresi ve tarayıcı/cihaz bilgisi (barındırma ve güvenlik altyapısı üzerinden). Form gönderimlerini sınırlamak için IP adresi yalnızca geçici olarak bellekte tutulur.',
        'Ölçüm olayları (yalnızca çerez izninizle): sayfa görüntüleme, form adımı ve form gönderimi olayları, WhatsApp / telefon / e-posta bağlantılarına tıklama. Bu olaylar ad, e-posta, telefon veya mesaj içeriği taşımaz.',
        'Reklam dönüşüm eşleştirmesi (yalnızca pazarlama izninizle): pazarlama izni verdiyseniz ve bir formu gönderdiyseniz, e-posta adresiniz, telefon numaranız ve ad soyadınız SHA-256 ile tek yönlü şifrelenerek (hash) IP adresiniz, tarayıcı bilginiz ve Meta’nın tarayıcı kimlikleriyle (_fbp, _fbc) birlikte sunucumuzdan Meta’ya (Dönüşümler API) ve Meta pikseli üzerinden tarayıcınızdan Meta’ya iletilir. Meta bu bilgileri yalnızca reklam dönüşümünü ölçmek ve hesaplarla eşleştirmek için kullanır; mesaj içeriğiniz iletilmez.',
        'Çerezler ve benzeri teknolojiler: ayrıntılar Çerez Politikası’nda.',
        'WhatsApp: bağlantıya tıkladığınızda yazışma WhatsApp üzerinden yürür; mesaj içeriğini siz gönderirsiniz.',
      ],
    },
    {
      id: 'amaclar',
      heading: '4. İşleme amaçları ve hukuki sebepler',
      paragraphs: [
        'Verilerinizi aşağıdaki amaçlarla ve 6698 sayılı Kişisel Verilerin Korunması Kanunu’nun (“KVKK”) 5. maddesindeki hukuki sebeplere dayanarak işliyoruz.',
      ],
      bullets: [
        'İletişim, teklif, randevu ve tasarım talepleri: taleplerinize yanıt vermek, teklif hazırlamak ve randevunuzu yönetmek. Hukuki sebep: sözleşmenin kurulması veya ifasıyla doğrudan ilgili olması (m.5/2-c) ve talebinizin karşılanması için meşru menfaatimiz (m.5/2-f).',
        'Kariyer başvuruları: başvurunuzu değerlendirmek ve sizinle iletişime geçmek. Hukuki sebep: başvurunuzu kendiniz yaparak verilerinizi bizimle paylaşmanız ve ilişkinin kurulmasına yönelik işlem yapılması (m.5/2-c, m.5/2-f).',
        'Bülten: size haber ve duyuru e-postaları göndermek. Hukuki sebep: açık rızanız (m.5/1). Aboneliğinizi her e-postadaki bağlantıdan veya bize yazarak iptal edebilirsiniz.',
        'Güvenlik ve kötüye kullanımın önlenmesi (IP adresi, form gönderim sınırı, spam koruması): sitenin ve sistemlerin güvenliğini sağlamak. Hukuki sebep: meşru menfaatimiz (m.5/2-f).',
        'Analitik çerezler: siteyi nasıl kullandığınızı ölçerek siteyi geliştirmek. Hukuki sebep: açık rızanız (m.5/1).',
        'Pazarlama çerezleri: Google Ads ve Meta (Facebook / Instagram) etiketleriyle reklam performansını ve dönüşümleri ölçmek, ilginize uygun reklamlar göstermek ve sitemizi ziyaret etmiş kişilere yeniden pazarlama yapmak (reklam kişiselleştirme). Bu kapsamda, pazarlama izniyle gönderdiğiniz formlardaki iletişim bilgileriniz şifrelenmiş (hash) olarak dönüşüm eşleştirmesi için Meta’ya iletilir. Hukuki sebep: açık rızanız (m.5/1). Pazarlama iznini vermezseniz bu amaçlarla hiçbir veri işlenmez; izninizi dilediğiniz zaman geri alabilirsiniz.',
        'Hukuki yükümlülükler ve hak tesisi: mevzuattan doğan saklama ve bildirim yükümlülüklerini yerine getirmek, bir hakkın tesisi, kullanılması veya korunması (m.5/2-ç, m.5/2-e).',
      ],
    },
    {
      id: 'aktarim',
      heading: '5. Alıcılar ve hizmet sağlayıcılar',
      paragraphs: [
        'Verilerinizi satmıyoruz. Yalnızca siteyi ve hizmetlerimizi çalıştırmak için kullandığımız aşağıdaki hizmet sağlayıcılarla, amaçla sınırlı olarak paylaşıyoruz:',
      ],
      bullets: [
        'Barındırma ve altyapı: Vercel, Cloudflare.',
        'Veritabanı: PostgreSQL (Neon, AWS Frankfurt / eu-central-1).',
        'Görsel dağıtımı: Cloudinary.',
        'E-posta gönderimi: Resend (bildirim ve onay e-postaları) ve e-posta kutumuzun bulunduğu Google (Gmail).',
        'Reklam: Google AdSense.',
        'Reklam ölçümü ve yeniden pazarlama: Google Ads (Google Ireland Limited / Google LLC) ve Meta (Meta Platforms Ireland Limited). Yalnızca pazarlama izninizle çalışır.',
        'Etiket yönetimi ve analitik: Google Tag Manager ve Google Analytics 4. Yalnızca analitik izninizle çalışır.',
        'Yetkili kamu kurum ve kuruluşları ile hukuken yetkili kişiler: mevzuatın gerektirdiği ölçüde.',
      ],
    },
    {
      id: 'yurt-disi',
      heading: '6. Yurt dışına aktarım',
      paragraphs: [
        'Yukarıdaki hizmet sağlayıcıların bir kısmının sunucuları veya şirketleri yurt dışındadır (ör. ABD, Avrupa Birliği). Aktarımlar KVKK’nın 9. maddesine uygun olarak; yeterlilik kararı bulunan ülkelere, Kişisel Verileri Koruma Kurulu’nca öngörülen uygun güvencelerin (standart sözleşme gibi) sağlandığı hâllerde veya açık rızanıza dayanarak yapılır. Analitik ve pazarlama çerezleri nedeniyle yapılan aktarım yalnızca verdiğiniz açık rızaya dayanır; rızanızı geri aldığınızda bu aktarım durur.',
      ],
    },
    {
      id: 'saklama',
      heading: '7. Saklama süreleri',
      paragraphs: [
        'Verilerinizi işleme amacının gerektirdiği süre kadar saklar, sürenin sonunda siler, yok eder veya anonim hâle getiririz. Mevzuatın daha uzun bir süre öngördüğü veya bir uyuşmazlık nedeniyle saklamanın gerektiği hâller saklıdır.',
      ],
      bullets: [
        'İletişim mesajları: son yazışmadan itibaren 2 yıl.',
        'Teklif talepleri: son yazışmadan itibaren 3 yıl; sözleşme kurulursa sözleşmeden doğan yükümlülük süreleri uygulanır.',
        'Randevu talepleri: randevu tarihinden itibaren 1 yıl.',
        'Bülten abonelikleri: abonelikten çıkana veya rızanızı geri alana kadar.',
        'Tasarım talepleri: son yazışmadan itibaren 2 yıl.',
        'Kariyer başvuruları ve CV: başvuru tarihinden itibaren 1 yıl. Daha uzun süre değerlendirilmek istemiyorsanız silinmesini isteyebilirsiniz.',
        'Çerezler: Çerez Politikası’ndaki tabloda belirtilen süreler.',
      ],
    },
    {
      id: 'guvenlik',
      heading: '8. Güvenlik',
      paragraphs: [
        'Verilerinizi yetkisiz erişime, kayba ve kötüye kullanıma karşı korumak için makul teknik ve idari tedbirler uyguluyoruz:',
      ],
      bullets: [
        'Sitenin şifreli (HTTPS) bağlantıyla sunulması.',
        'Yönetim paneline yalnızca yetkili ekip üyelerinin kimlik doğrulamasıyla erişilmesi; erişimin görev ihtiyacıyla sınırlı tutulması.',
        'Formlarda otomatik gönderim ve spam koruması, gönderim sıklığı sınırları.',
        'Hizmet sağlayıcılarımızın altyapı düzeyindeki güvenlik önlemlerinden yararlanılması.',
        'Kişisel verilere erişen ekip üyelerinin gizlilik konusunda bilgilendirilmesi.',
      ],
    },
    {
      id: 'haklar',
      heading: '9. Haklarınız ve başvuru',
      paragraphs: [
        `Haklarınız KVKK Aydınlatma Metni’nde açıklanmıştır. Başvurular için: ${L.requestEmail}`,
      ],
    },
    {
      id: 'degisiklik',
      heading: '10. Değişiklikler',
      paragraphs: ['Politika güncellendiğinde bu sayfadaki tarih değiştirilir.'],
    },
  ],
};

const kvkk: LegalDocument = {
  id: 'kvkk',
  eyebrow: 'Hukuki',
  title: 'KVKK Aydınlatma Metni',
  description:
    '6698 sayılı Kişisel Verilerin Korunması Kanunu’nun 10. maddesi kapsamında aydınlatma metni.',
  sections: [
    {
      id: 'veri-sorumlusu',
      heading: '1. Veri sorumlusunun kimliği',
      bullets: [
        `Unvan: ${L.legalName}`,
        `Tür: ${L.companyType}`,
        `Adres: ${L.address}`,
        `E-posta: ${COMPANY_CONTACT.email}`,
      ],
    },
    {
      id: 'islenen-veriler',
      heading: '2. İşlenen kişisel veriler',
      bullets: [
        'Kimlik: ad soyad.',
        'İletişim: e-posta adresi, telefon numarası.',
        'Müşteri işlemi: talep, teklif, randevu ve tasarım talebi bilgileri; mesaj içeriği.',
        'Şirket / meslek: şirket adı, çözüm veya sektör bilgisi; kariyer başvurularında pozisyon, portfolyo bağlantısı, tanıtım metni ve yüklediğiniz CV’deki bilgiler.',
        'İşlem güvenliği: IP adresi, tarayıcı ve cihaz bilgisi.',
        'Çerez verileri: yalnızca izninizle ve Çerez Politikası’nda açıklandığı kadar.',
      ],
      paragraphs: ['Ayrıntı için Gizlilik Politikası’na bakınız.'],
    },
    {
      id: 'amaclar',
      heading: '3. İşleme amaçları',
      bullets: [
        'İletişim, teklif, randevu ve tasarım taleplerinize yanıt vermek, teklif hazırlamak ve randevu süreçlerini yönetmek.',
        'Kariyer başvurularını değerlendirmek ve başvuru sahipleriyle iletişim kurmak.',
        'Bülten abonelerine haber ve duyuru göndermek (açık rıza ile).',
        'Web sitesinin ve sistemlerin güvenliğini sağlamak, kötüye kullanımı ve spam’i önlemek.',
        'Siteyi geliştirmek için kullanım ölçümü yapmak (yalnızca açık rıza ile).',
        'Reklam performansını ve dönüşümleri ölçmek, ilginize uygun reklamlar göstermek ve siteyi ziyaret etmiş kişilere yeniden pazarlama yapmak; pazarlama izniyle gönderilen formlarda iletişim bilgilerini şifrelenmiş (hash) olarak dönüşüm eşleştirmesi için Meta’ya iletmek (Google Ads, Meta; yalnızca açık rıza ile).',
        'Hukuki yükümlülükleri yerine getirmek ve bir hakkın tesisi, kullanılması veya korunması.',
      ],
    },
    {
      id: 'hukuki-sebep',
      heading: '4. Toplama yöntemi ve hukuki sebep',
      paragraphs: [
        'Verileriniz, web sitesindeki formlar ve çerezler aracılığıyla elektronik ortamda, otomatik veya kısmen otomatik yollarla toplanır.',
        'Hukuki sebepler: sözleşmenin kurulması veya ifasıyla doğrudan ilgili olması (KVKK m.5/2-c), veri sorumlusunun meşru menfaati (m.5/2-f), hukuki yükümlülüğün yerine getirilmesi (m.5/2-ç), bir hakkın tesisi, kullanılması veya korunması (m.5/2-e) ve bülten ile analitik/pazarlama çerezleri için açık rızanız (m.5/1). Açık rızaya dayanan işlemelerde rızanızı dilediğiniz zaman geri alabilirsiniz; bu, geri almadan önceki işlemelerin hukuka uygunluğunu etkilemez.',
      ],
    },
    {
      id: 'aktarim',
      heading: '5. Verilerin aktarılması',
      paragraphs: [
        'Verileriniz; barındırma ve altyapı (Vercel, Cloudflare), veritabanı (Neon / AWS), görsel dağıtımı (Cloudinary), e-posta gönderimi (Resend, Google), reklam ve analitik (Google AdSense, Google Tag Manager, Google Analytics, Google Ads, Meta) hizmet sağlayıcılarına ve mevzuatın gerektirdiği hâllerde yetkili kamu kurum ve kuruluşlarına, yukarıdaki amaçlarla sınırlı olarak aktarılabilir.',
        'Hizmet sağlayıcıların bir kısmı yurt dışındadır. Yurt dışına aktarım KVKK m.9’a uygun olarak; yeterlilik kararı bulunan ülkelere, uygun güvencelerin (standart sözleşme gibi) sağlandığı hâllerde veya açık rızanıza dayanarak yapılır.',
      ],
    },
    {
      id: 'haklar',
      heading: '6. İlgili kişinin hakları (m.11)',
      bullets: [
        'Kişisel verilerinin işlenip işlenmediğini öğrenme',
        'İşlenmişse buna ilişkin bilgi talep etme',
        'İşlenme amacını ve amaca uygun kullanılıp kullanılmadığını öğrenme',
        'Yurt içinde / yurt dışında aktarıldığı üçüncü kişileri bilme',
        'Eksik veya yanlış işlenmişse düzeltilmesini isteme',
        'Silinmesini veya yok edilmesini isteme ve bunun aktarılan üçüncü kişilere bildirilmesini isteme',
        'Otomatik sistemlerle analiz sonucu aleyhine bir sonuca itiraz etme',
        'Kanuna aykırı işleme nedeniyle zarara uğranması halinde zararın giderilmesini talep etme',
      ],
    },
    {
      id: 'basvuru',
      heading: '7. Başvuru yöntemi',
      paragraphs: [
        `Başvurular yazılı olarak ${L.address} adresine veya ${L.requestEmail} e-posta adresine iletilebilir.`,
        'Başvurunuzda ad soyadınızı, imzanızı (yazılı başvuruda), T.C. kimlik numaranızı (yabancılar için uyruğunuzu ve pasaport numarasını), tebligata esas yerleşim yeri veya iş yeri adresinizi, varsa e-posta ve telefon bilgilerinizi ve talebinizi belirtmeniz gerekir. Talepleriniz niteliğine göre en geç otuz gün içinde ücretsiz olarak sonuçlandırılır; işlemin ayrıca bir maliyet gerektirmesi hâlinde Kurul’ca belirlenen tarifedeki ücret alınabilir.',
        'Cevabımızdan memnun kalmamanız hâlinde cevabı öğrendiğiniz tarihten itibaren otuz gün içinde, her hâlde başvuru tarihinden itibaren altmış gün içinde Kişisel Verileri Koruma Kurulu’na şikâyette bulunabilirsiniz.',
      ],
    },
  ],
};

const cookies: LegalDocument = {
  id: 'cookies',
  eyebrow: 'Hukuki',
  title: 'Çerez Politikası',
  description:
    'Arillasoft web sitesinde kullanılan çerezler, tarayıcı depolama alanları ve izin tercihlerinizi nasıl yönetebileceğiniz.',
  sections: [
    {
      id: 'nedir',
      heading: '1. Çerez nedir?',
      paragraphs: [
        'Çerezler ve benzeri teknolojiler (yerel ve oturum depolaması), siteyi çalıştırmak, tercihlerinizi hatırlamak ve kullanımı ölçmek için tarayıcınıza kaydedilen küçük verilerdir.',
      ],
    },
    {
      id: 'kategoriler',
      heading: '2. Kategoriler ve kullanılan çerezler',
      paragraphs: [
        'Zorunlu çerezler her zaman etkindir. İşlevsel, analitik ve pazarlama çerezleri yalnızca onayınızla kullanılır.',
      ],
      cookieTable: true,
    },
    {
      id: 'ucuncu-taraflar',
      heading: '3. Üçüncü taraf hizmetler',
      bullets: [
        'Google Tag Manager ve Google Analytics 4: analitik amaçlı, yalnızca analitik izniyle.',
        'Google Ads etiketleri: Google Tag Manager üzerinden yalnızca pazarlama izniyle yüklenir. Reklam dönüşümlerini ölçer ve yeniden pazarlama ile reklam kişiselleştirme için kullanılabilir.',
        'Meta (Facebook / Instagram) pikseli: Google Tag Manager üzerinden yalnızca pazarlama izniyle yüklenir. Sayfa görüntüleme ve teklif talebi gönderimi olaylarını Meta’ya iletir. Form gönderiminde e-posta, telefon ve ad soyad bilgileriniz şifrelenmiş (hash) olarak tarayıcınızdan ve sunucumuzdan (Meta Dönüşümler API) Meta’ya iletilir; Meta’nın kendi gizlilik politikası geçerlidir.',
        'Google AdSense: reklam göstermek için kullanılır ve kendi çerezlerini yerleştirebilir. Bu çerezlerin izni ve yönetimi, sitemizin çerez tercihlerinden bağımsız olarak Google’ın kendi izin mekanizması ve politikaları üzerinden yürütülür.',
      ],
    },
    {
      id: 'yonetim',
      heading: '4. Tercihlerinizi yönetme',
      paragraphs: [
        'Sayfa altındaki “Çerez Tercihleri” bağlantısından istediğiniz zaman tercihlerinizi değiştirebilirsiniz. Analitik veya pazarlama iznini geri çektiğinizde ilgili çerezler silinir ve izlemenin durması için sayfa yenilenir. Tarayıcı ayarlarınızdan da çerezleri engelleyebilir veya silebilirsiniz.',
      ],
    },
    {
      id: 'saklama',
      heading: '5. Saklama süreleri',
      paragraphs: [
        'Süreler yukarıdaki tabloda belirtilmiştir. Üçüncü taraf çerezlerinin süreleri ilgili sağlayıcılar tarafından belirlenir ve zaman içinde değişebilir; güncel bilgi için sağlayıcının kendi dokümantasyonuna bakabilirsiniz.',
      ],
    },
    {
      id: 'iletisim',
      heading: '6. İletişim',
      paragraphs: [`Sorularınız için: ${COMPANY_CONTACT.email}`],
    },
  ],
};

export const LEGAL_DOCUMENTS: Record<LegalDocId, LegalDocument> = { privacy, kvkk, cookies };
