import { COMPANY_CONTACT, COMPANY_LEGAL } from '@/lib/constants/company';
import type { LegalDocId } from './config';

/**
 * Skeleton copy for the legal pages. This is a structure with placeholders, NOT
 * final legal text. Statements about facts that are not confirmed are marked
 * `[DOĞRULANACAK: …]`; missing company data is `[DOLDURULACAK: …]`.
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
        'Otomatik olarak işlenenler: IP adresi ve tarayıcı/cihaz bilgisi (barındırma ve güvenlik altyapısı üzerinden). Form gönderimlerini sınırlamak için IP adresi yalnızca geçici olarak bellekte tutulur.',
        'Çerezler ve benzeri teknolojiler: ayrıntılar Çerez Politikası’nda.',
        'WhatsApp: bağlantıya tıkladığınızda yazışma WhatsApp üzerinden yürür; mesaj içeriğini siz gönderirsiniz.',
      ],
    },
    {
      id: 'amaclar',
      heading: '4. İşleme amaçları ve hukuki sebepler',
      paragraphs: ['[DOLDURULACAK: her veri grubu için amaç ve KVKK m.5 hukuki sebep eşlemesi]'],
    },
    {
      id: 'aktarim',
      heading: '5. Alıcılar ve hizmet sağlayıcılar',
      bullets: [
        'Barındırma / altyapı: Vercel, Cloudflare [DOĞRULANACAK: güncel hizmet sağlayıcı listesi].',
        'Veritabanı: PostgreSQL (Neon, AWS eu-central-1 / Frankfurt) [DOĞRULANACAK: sağlayıcı ve bölge].',
        'Görsel dağıtımı: Cloudinary.',
        'Reklam: Google AdSense.',
        'Etiket yönetimi ve analitik: Google Tag Manager ve Google Analytics 4. Yalnızca izninizle çalışır. [DOĞRULANACAK: yayın tarihi]',
        '[DOĞRULANACAK: Meta Pixel / Google Ads kullanılacaksa burada ayrıca belirtilecek]',
      ],
    },
    {
      id: 'yurt-disi',
      heading: '6. Yurt dışına aktarım',
      paragraphs: [
        'Yukarıdaki hizmet sağlayıcıların sunucuları yurt dışında olabilir. [DOLDURULACAK: KVKK m.9 kapsamındaki dayanak ve güvenceler]',
      ],
    },
    {
      id: 'saklama',
      heading: '7. Saklama süreleri',
      bullets: [
        'İletişim mesajları: [DOLDURULACAK: süre]',
        'Teklif talepleri: [DOLDURULACAK: süre]',
        'Randevu talepleri: [DOLDURULACAK: süre]',
        'Bülten abonelikleri: [DOLDURULACAK: süre / abonelikten çıkana kadar]',
        'Tasarım talepleri: [DOLDURULACAK: süre]',
      ],
    },
    {
      id: 'guvenlik',
      heading: '8. Güvenlik',
      paragraphs: ['[DOLDURULACAK: uygulanan teknik ve idari tedbirlerin özeti]'],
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
        `Vergi dairesi / no: ${L.taxOffice} / ${L.taxNumber}`,
        `MERSİS / sicil: ${L.mersisNumber}`,
        `Adres: ${L.address}`,
        `KEP: ${L.kepAddress}`,
        `E-posta: ${COMPANY_CONTACT.email}`,
      ],
    },
    {
      id: 'islenen-veriler',
      heading: '2. İşlenen kişisel veriler',
      paragraphs: [
        'Kimlik (ad soyad), iletişim (e-posta, telefon), müşteri işlemi (talep, teklif, randevu bilgileri), şirket bilgisi ve işlem güvenliği (IP adresi) verileri. Ayrıntı için Gizlilik Politikası’na bakınız.',
      ],
    },
    {
      id: 'amaclar',
      heading: '3. İşleme amaçları',
      paragraphs: [
        '[DOLDURULACAK: amaçların listesi, ör. taleplere yanıt, teklif hazırlama, randevu yönetimi, bülten gönderimi, güvenlik]',
      ],
    },
    {
      id: 'hukuki-sebep',
      heading: '4. Toplama yöntemi ve hukuki sebep',
      paragraphs: [
        'Veriler web sitesindeki formlar aracılığıyla elektronik ortamda toplanır. [DOLDURULACAK: KVKK m.5/2 ve gerekiyorsa m.5/1 dayanakları]',
      ],
    },
    {
      id: 'aktarim',
      heading: '5. Verilerin aktarılması',
      paragraphs: [
        'Yurt içi ve yurt dışındaki hizmet sağlayıcılara (barındırma, veritabanı, görsel dağıtımı, reklam/analitik) aktarım yapılabilir. [DOLDURULACAK: alıcı grupları, amaçlar ve m.9 dayanağı]',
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
        `Başvurular yazılı olarak ${L.address} adresine, KEP üzerinden ${L.kepAddress} adresine veya ${L.requestEmail} adresine iletilebilir. [DOĞRULANACAK: Veri Sorumlusuna Başvuru Usul ve Esasları Hakkında Tebliğ’e uygun başvuru yöntemleri]`,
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
        'Google Ads / pazarlama etiketleri: yalnızca pazarlama izniyle. [DOĞRULANACAK: kullanım]',
        'Meta Pixel: [DOĞRULANACAK: kullanılacak mı?]',
        'Google AdSense: reklam gösterimi için kullanılır. İzin yönetimi Google’ın izin mekanizması üzerinden yürütülür. [DOĞRULANACAK: AdSense izin mesajı (CMP) durumu]',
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
        'Süreler yukarıdaki tabloda belirtilmiştir. [DOĞRULANACAK: tablodaki süreler yayın öncesi Google dokümantasyonuyla kontrol edilecek]',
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
