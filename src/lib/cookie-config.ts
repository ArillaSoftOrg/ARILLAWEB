export const CONSENT_VERSION = 5;
export const CONSENT_STORAGE_KEY = 'cookie-consent';

// Scope: app-level consent for first-party functional preferences (form drafts,
// announcement dismissal, persistent blog reading theme) plus the analytics and marketing
// tags managed through Google Tag Manager (see src/lib/analytics/gtm.ts and
// src/components/cookie/ConsentedScripts.tsx).
//
// AdSense / IAB TCF consent is NOT handled here. It stays with Google's own CMP
// (AdSense > Privacy & messaging) and the AdSense script is not gated on these
// categories.
export type CategoryId = 'required' | 'functional' | 'analytics' | 'marketing';
export type OptionalCategoryId = Exclude<CategoryId, 'required'>;
export type StorageType = 'cookie' | 'localStorage' | 'sessionStorage';

export type CookieEntry = {
  name: string;
  domain: string;
  duration: string;
  description: string;
  category: CategoryId;
  type: StorageType;
};

export type CookieCategory = {
  id: CategoryId;
  label: string;
  description: string;
  required: boolean;
};

export type ConsentCategories = {
  required: true;
  functional: boolean;
  analytics: boolean;
  marketing: boolean;
};

export type ConsentRecord = {
  hasDecided: boolean;
  categories: ConsentCategories;
  savedAt: number;
  version: number;
};

export const DEFAULT_CONSENT: ConsentRecord = {
  hasDecided: false,
  categories: { required: true, functional: false, analytics: false, marketing: false },
  savedAt: 0,
  version: CONSENT_VERSION,
};

export const COOKIE_CATEGORIES: CookieCategory[] = [
  {
    id: 'required',
    label: 'Zorunlu Çerezler',
    description: 'Sitenin temel işlevleri için zorunludur ve devre dışı bırakılamaz.',
    required: true,
  },
  {
    id: 'functional',
    label: 'İşlevsel Çerezler',
    description: 'Form taslakları ve oturum tercihlerinizi hatırlayarak kullanıcı deneyimini iyileştirir.',
    required: false,
  },
  {
    id: 'analytics',
    label: 'Analitik Çerezler',
    description:
      'Siteyi nasıl kullandığınızı anlamamızı sağlar (Google Analytics, Google Tag Manager üzerinden). Siz izin vermeden etkinleşmez.',
    required: false,
  },
  {
    id: 'marketing',
    label: 'Pazarlama Çerezleri',
    description:
      'Reklam performansını ölçmek, ilginize uygun reklamlar göstermek ve siteyi ziyaret etmiş kişilere yeniden pazarlama yapmak için kullanılır (Google Ads, Meta). Form gönderdiğinizde iletişim bilgileriniz şifrelenmiş (hash) olarak Meta’ya iletilir. Siz izin vermeden etkinleşmez.',
    required: false,
  },
];

export const COOKIE_ENTRIES: CookieEntry[] = [
  {
    name: 'admin-auth',
    domain: 'arillasoft.com',
    duration: '8 saat',
    description: 'Yönetim paneli oturum kimlik doğrulaması için kullanılır.',
    category: 'required',
    type: 'cookie',
  },
  {
    name: 'cookie-consent',
    domain: 'Yalnızca bu site',
    duration: 'Kalıcı',
    description: 'Çerez tercihlerinizi ve onay versiyonunu saklar.',
    category: 'required',
    type: 'localStorage',
  },
  {
    name: 'randevuDraft',
    domain: 'Yalnızca bu site',
    duration: 'Oturum süresi',
    description: 'Randevu formundaki seçimlerinizi (hizmet, tarih, saat) sayfa geçişlerinde geçici olarak saklar.',
    category: 'functional',
    type: 'sessionStorage',
  },
  {
    name: 'announcement-dismissed-*',
    domain: 'Yalnızca bu site',
    duration: 'Oturum süresi',
    description: 'Bu oturumda kapattığınız duyuru bildirimlerini tekrar göstermemek için hatırlar.',
    category: 'functional',
    type: 'sessionStorage',
  },
  {
    name: 'NEXT_LOCALE',
    domain: 'arillasoft.com',
    duration: 'Oturum süresi',
    description: 'Seçtiğiniz site dilini (TR/EN) hatırlar. Sitenin dil yönlendirmesi için gereklidir.',
    category: 'required',
    type: 'cookie',
  },
  {
    name: 'support-chat-auto-triggered, support-chat-interacted, support-chat-dismissed',
    domain: 'Yalnızca bu site',
    duration: 'Oturum süresi',
    description: 'Destek sohbet balonunun aynı oturumda tekrar tekrar açılmaması için durumunu tutar. Kişisel veri içermez.',
    category: 'required',
    type: 'sessionStorage',
  },
  {
    name: 'blog-reading-theme',
    domain: 'Yalnızca bu site',
    duration: 'Kalıcı',
    description: 'Blog yazılarında seçtiğiniz okuma temasını (açık/koyu) bir sonraki ziyaretinizde hatırlar.',
    category: 'functional',
    type: 'localStorage',
  },
  {
    name: '_ga, _ga_*',
    domain: 'arillasoft.com',
    duration: '2 yıl',
    description: 'Google Analytics tarafından ziyaretçileri ayırt etmek ve oturum istatistikleri üretmek için kullanılır.',
    category: 'analytics',
    type: 'cookie',
  },
  {
    name: '_gcl_au',
    domain: 'arillasoft.com',
    duration: '3 ay',
    description: 'Google reklam dönüşümlerini ölçmek için kullanılır.',
    category: 'marketing',
    type: 'cookie',
  },
  {
    name: '_gcl_aw',
    domain: 'arillasoft.com',
    duration: '3 ay',
    description: 'Bir Google reklamına tıklayarak geldiğinizde, dönüşümü o reklama bağlamak için tıklama kimliğini saklar.',
    category: 'marketing',
    type: 'cookie',
  },
  {
    name: '_fbp, _fbc',
    domain: 'arillasoft.com',
    duration: '3 ay',
    description: 'Meta (Facebook / Instagram) pikseli tarafından reklam performansını ölçmek ve reklamları ilginize göre göstermek için kullanılır.',
    category: 'marketing',
    type: 'cookie',
  },
  {
    name: 'IDE, fr (üçüncü taraf)',
    domain: 'doubleclick.net, facebook.com',
    duration: 'Sağlayıcıya göre değişir (ör. 3-13 ay)',
    description: 'Google ve Meta tarafından, pazarlama izni verdiğinizde reklam gösterimi ve yeniden pazarlama için yerleştirilebilir.',
    category: 'marketing',
    type: 'cookie',
  },
];
