'use client';

import { useEffect, useMemo, useState, useTransition } from 'react';
import { BarChart3, ChevronLeft, Save, SlidersHorizontal, X } from 'lucide-react';
import {
  createCampaignBar,
  getCampaignBarById,
  updateCampaignBar,
} from '@/lib/announcement-actions';
import {
  DEFAULT_FORM_VALUES,
  LIMITS,
  validateCampaign,
  type CampaignFormValues,
  type CtaFormTarget,
  type CtaLinkType,
} from '@/lib/campaign-banner/model';
import { WHATSAPP_NUMBER } from '@/lib/constants/company';
import CampaignPreview from './CampaignPreview';
import CampaignAnalyticsPanel from './CampaignAnalyticsPanel';
import { C, ColorInput, Field, NumberInput, Section, Segmented, Toggle, inputClass, inputStyle } from './controls';

// datetime-local works in the admin's LOCAL time. (V1 used toISOString().slice(), i.e. UTC,
// which shifted the stored time by the UTC offset on every save.)
const pad = (n: number) => String(n).padStart(2, '0');
const isoToLocal = (iso: string | null): string => {
  if (!iso) return '';
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? ''
    : `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};
const localToISO = (val: string): string | null => (val ? new Date(val).toISOString() : null);

const LINK_TYPES: { value: CtaLinkType; label: string }[] = [
  { value: 'form', label: 'Teklif / iletişim formu' },
  { value: 'internal', label: 'Site içi sayfa' },
  { value: 'external', label: 'Harici URL' },
  { value: 'whatsapp', label: 'WhatsApp' },
  { value: 'phone', label: 'Telefon araması' },
];

const LINK_DEFAULTS: Record<CtaLinkType, string> = {
  form: 'teklif-al',
  internal: '/hizmetler',
  external: 'https://',
  whatsapp: WHATSAPP_NUMBER,
  phone: `+${WHATSAPP_NUMBER}`,
};

type Tab = 'settings' | 'analytics';

export default function CampaignForm({
  editingId,
  onSaved,
  onCancel,
}: {
  editingId: string | null;
  onSaved: () => void;
  onCancel: () => void;
}) {
  const [form, setForm] = useState<CampaignFormValues | null>(null);
  const [savedName, setSavedName] = useState('');
  const [loadError, setLoadError] = useState<string | null>(null);
  const [serverErrors, setServerErrors] = useState<Record<string, string[]>>({});
  const [serverMessage, setServerMessage] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [saved, setSaved] = useState(false);
  const [tab, setTab] = useState<Tab>('settings');
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    if (!editingId) {
      setForm({ ...DEFAULT_FORM_VALUES });
      return;
    }
    getCampaignBarById(editingId)
      .then((config) => {
        if (!config) return setLoadError('Kampanya bulunamadı');
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const { id, updatedAt, version, scrollSpeed, ...rest } = config;
        setForm(rest);
        setSavedName(config.name);
      })
      .catch(() => setLoadError('Kampanya yüklenemedi'));
  }, [editingId]);

  const validation = useMemo(() => (form ? validateCampaign(form) : { errors: [], warnings: [] }), [form]);

  const set = <K extends keyof CampaignFormValues>(key: K, value: CampaignFormValues[K]) => {
    setForm((prev) => (prev ? { ...prev, [key]: value } : prev));
    setSaved(false);
    if (serverErrors[key as string]) {
      setServerErrors((e) => {
        const next = { ...e };
        delete next[key as string];
        return next;
      });
    }
  };

  /** Client errors appear after the first save attempt; server errors always. */
  const errorFor = (field: string): string | undefined =>
    serverErrors[field]?.[0] ?? (submitted ? validation.errors.find((e) => e.field === field)?.message : undefined);
  const warningFor = (field: string): string | undefined => validation.warnings.find((w) => w.field === field)?.message;

  const handleSave = () => {
    if (!form) return;
    setSubmitted(true);
    setServerMessage(null);
    if (validation.errors.length) {
      document.querySelector('[role="alert"]')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    startTransition(async () => {
      const payload: CampaignFormValues = {
        ...form,
        description: form.description?.trim() ? form.description : null,
        ctaWhatsappMessage: form.ctaWhatsappMessage?.trim() ? form.ctaWhatsappMessage : null,
      };
      try {
        const result = editingId ? await updateCampaignBar(editingId, payload) : await createCampaignBar(payload);
        if (result.success) {
          setSaved(true);
          setTimeout(onSaved, 800);
        } else {
          setServerErrors(result.errors ?? {});
          setServerMessage(result.message ?? result.formErrors?.[0] ?? (result.errors ? 'Bazı alanlar geçersiz.' : 'Kaydedilemedi.'));
        }
      } catch {
        setServerMessage('Sunucuya ulaşılamadı. Oturumunuzun açık olduğundan emin olun.');
      }
    });
  };

  if (loadError) {
    return (
      <Shell onCancel={onCancel} title="Kampanya">
        <p className="text-sm" style={{ color: C.error }}>
          {loadError}
        </p>
      </Shell>
    );
  }

  if (!form) {
    return (
      <Shell onCancel={onCancel} title={editingId ? 'Kampanyayı Düzenle' : 'Yeni Kampanya'}>
        <div className="h-40 rounded-xl animate-pulse" style={{ background: '#efeeea' }} />
      </Shell>
    );
  }

  const linkActive = form.ctaEnabled || form.bannerClickable;
  const errorCount = submitted ? validation.errors.length : 0;

  return (
    <Shell
      onCancel={onCancel}
      title={editingId ? 'Kampanyayı Düzenle' : 'Yeni Kampanya'}
      tabs={
        editingId ? (
          <div role="tablist" aria-label="Kampanya görünümü" className="flex gap-1 mt-5" style={{ borderBottom: `1px solid ${C.border}` }}>
            {([
              ['settings', 'Ayarlar', SlidersHorizontal],
              ['analytics', 'Analitik', BarChart3],
            ] as const).map(([key, label, Icon]) => (
              <button
                key={key}
                role="tab"
                type="button"
                aria-selected={tab === key}
                onClick={() => setTab(key)}
                className="inline-flex items-center gap-1.5 px-3 h-10 text-sm font-medium -mb-px focus:outline-none focus-visible:ring-2"
                style={{
                  color: tab === key ? C.ink : C.muted,
                  borderBottom: `2px solid ${tab === key ? C.ink : 'transparent'}`,
                  '--tw-ring-color': C.ink,
                } as React.CSSProperties}
              >
                <Icon size={15} /> {label}
              </button>
            ))}
          </div>
        ) : null
      }
    >
      {tab === 'analytics' && editingId ? (
        <CampaignAnalyticsPanel campaignId={editingId} campaignName={savedName || form.name} />
      ) : (
        <>
          <div className="sticky top-0 z-20 -mx-1 px-1 pt-1 pb-4" style={{ background: C.page }}>
            <CampaignPreview form={form} />
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-2 gap-5 items-start">
            <div className="space-y-5">
              <Section title="Kimlik ve durum">
                <Toggle checked={form.enabled} onChange={(v) => set('enabled', v)} label="Kampanya aktif" description="Pasif kampanyalar sitede hiç gösterilmez." />
                <Field label="Kampanya adı *" error={errorFor('name')} htmlFor="cb-name" hint="Yönetimde ve GA4 raporlarında görünür; ziyaretçiye gösterilmez.">
                  <input id="cb-name" className={inputClass} style={inputStyle(!!errorFor('name'))} value={form.name} maxLength={100} onChange={(e) => set('name', e.target.value)} placeholder="Örn: Web Tasarım Kasım 2026" />
                </Field>
                <Field label="Öncelik (0–9999)" error={errorFor('priority')} htmlFor="cb-priority" hint="Aynı sayfayı hedefleyen kampanyalardan en yüksek öncelikli olan gösterilir.">
                  <NumberInput id="cb-priority" value={form.priority} min={0} max={9999} onChange={(v) => set('priority', Math.round(v))} hasError={!!errorFor('priority')} />
                </Field>
              </Section>

              <Section title="İçerik" description="Ayırıcı (|, —) ve emojileri metne kendiniz ekleyin; otomatik eklenmez.">
                <Field label="Kampanya metni *" error={errorFor('text')} htmlFor="cb-text" hint={`${form.text.length}/${LIMITS.textMax}`}>
                  <input id="cb-text" className={inputClass} style={inputStyle(!!errorFor('text'))} value={form.text} maxLength={LIMITS.textMax} onChange={(e) => set('text', e.target.value)} placeholder="Web Tasarım Paketlerinde %30 İndirim |" />
                </Field>
                <Field label="Ek metin (isteğe bağlı)" error={errorFor('description')} htmlFor="cb-desc" hint="Metnin hemen ardından, biraz daha soluk gösterilir.">
                  <input id="cb-desc" className={inputClass} style={inputStyle(!!errorFor('description'))} value={form.description ?? ''} maxLength={LIMITS.descriptionMax} onChange={(e) => set('description', e.target.value || null)} />
                </Field>
              </Section>

              <Section title="Arka plan ve renkler">
                <Field label="Arka plan türü">
                  <Segmented
                    ariaLabel="Arka plan türü"
                    value={form.backgroundType}
                    onChange={(v) => set('backgroundType', v)}
                    options={[
                      { value: 'solid', label: 'Düz renk' },
                      { value: 'gradient', label: 'Linear gradient' },
                    ]}
                  />
                </Field>
                {form.backgroundType === 'solid' ? (
                  <Field label="Arka plan rengi" error={errorFor('backgroundColor')} htmlFor="cb-bg">
                    <ColorInput id="cb-bg" value={form.backgroundColor} onChange={(v) => set('backgroundColor', v)} hasError={!!errorFor('backgroundColor')} />
                  </Field>
                ) : (
                  <>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <Field label="Başlangıç rengi" error={errorFor('gradientFrom')} htmlFor="cb-gf">
                        <ColorInput id="cb-gf" value={form.gradientFrom} onChange={(v) => set('gradientFrom', v)} hasError={!!errorFor('gradientFrom')} />
                      </Field>
                      <Field label="Bitiş rengi" error={errorFor('gradientTo')} htmlFor="cb-gt">
                        <ColorInput id="cb-gt" value={form.gradientTo} onChange={(v) => set('gradientTo', v)} hasError={!!errorFor('gradientTo')} />
                      </Field>
                    </div>
                    <Field label={`Gradyan açısı: ${form.gradientAngle}°`} error={errorFor('gradientAngle')} htmlFor="cb-ga" hint="0° aşağıdan yukarı, 90° soldan sağa.">
                      <div className="flex items-center gap-3">
                        <input id="cb-ga" type="range" min={0} max={360} step={1} value={form.gradientAngle} onChange={(e) => set('gradientAngle', Number(e.target.value))} className="flex-1" />
                        <div className="w-28">
                          <NumberInput value={form.gradientAngle} min={0} max={360} suffix="°" onChange={(v) => set('gradientAngle', Math.round(v))} hasError={!!errorFor('gradientAngle')} />
                        </div>
                      </div>
                    </Field>
                  </>
                )}
                <Field label="Metin rengi" error={errorFor('textColor')} warning={warningFor('textColor')} htmlFor="cb-fg" hint="Kontrast, gradyanın iki ucuna göre de kontrol edilir.">
                  <ColorInput id="cb-fg" value={form.textColor} onChange={(v) => set('textColor', v)} hasError={!!errorFor('textColor')} />
                </Field>
              </Section>

              <Section title="Yazı ve boyut">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Field label="Banner yüksekliği" error={errorFor('bannerHeight')} htmlFor="cb-h">
                    <NumberInput id="cb-h" value={form.bannerHeight} min={LIMITS.bannerHeight.min} max={LIMITS.bannerHeight.max} suffix="px" onChange={(v) => set('bannerHeight', Math.round(v))} hasError={!!errorFor('bannerHeight')} />
                  </Field>
                  <Field label="Yazı kalınlığı" htmlFor="cb-fw" error={errorFor('fontWeight')}>
                    <select id="cb-fw" className={inputClass} style={inputStyle()} value={form.fontWeight} onChange={(e) => set('fontWeight', Number(e.target.value))}>
                      <option value={400}>Normal (400)</option>
                      <option value={500}>Orta (500)</option>
                      <option value={600}>Yarı kalın (600)</option>
                      <option value={700}>Kalın (700)</option>
                      <option value={800}>Ekstra kalın (800)</option>
                    </select>
                  </Field>
                  <Field label="Masaüstü yazı boyutu" error={errorFor('fontSizeDesktop')} htmlFor="cb-fsd">
                    <NumberInput id="cb-fsd" value={form.fontSizeDesktop} min={LIMITS.fontSizeDesktop.min} max={LIMITS.fontSizeDesktop.max} suffix="px" onChange={(v) => set('fontSizeDesktop', Math.round(v))} hasError={!!errorFor('fontSizeDesktop')} />
                  </Field>
                  <Field label="Mobil yazı boyutu" error={errorFor('fontSizeMobile')} htmlFor="cb-fsm" hint="768px altındaki genişliklerde.">
                    <NumberInput id="cb-fsm" value={form.fontSizeMobile} min={LIMITS.fontSizeMobile.min} max={LIMITS.fontSizeMobile.max} suffix="px" onChange={(v) => set('fontSizeMobile', Math.round(v))} hasError={!!errorFor('fontSizeMobile')} />
                  </Field>
                </div>
              </Section>

              <Section
                title="Kaydırma (marquee)"
                right={<Toggle compact checked={form.scrollEnabled} onChange={(v) => set('scrollEnabled', v)} label="Kaydırmayı etkinleştir" />}
                description={form.scrollEnabled ? 'Hareket azaltma tercihi olan ziyaretçilere sabit metin gösterilir.' : 'Kapalıyken metin ortalanır, sığmazsa "…" ile kısaltılır.'}
              >
                {form.scrollEnabled ? (
                  <>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <Field label="Döngü süresi" error={errorFor('scrollDurationSec')} htmlFor="cb-dur" hint="Metnin bir tekrarının tamamen geçme süresi. Küçük = hızlı.">
                        <NumberInput id="cb-dur" value={form.scrollDurationSec} min={LIMITS.scrollDurationSec.min} max={LIMITS.scrollDurationSec.max} step={0.5} suffix="sn" onChange={(v) => set('scrollDurationSec', Math.round(v * 10) / 10)} hasError={!!errorFor('scrollDurationSec')} />
                      </Field>
                      <Field label="Tekrarlar arası boşluk" error={errorFor('scrollGapPx')} htmlFor="cb-gap">
                        <NumberInput id="cb-gap" value={form.scrollGapPx} min={LIMITS.scrollGapPx.min} max={LIMITS.scrollGapPx.max} suffix="px" onChange={(v) => set('scrollGapPx', Math.round(v))} hasError={!!errorFor('scrollGapPx')} />
                      </Field>
                    </div>
                    <Field label="Yön">
                      <Segmented
                        ariaLabel="Kaydırma yönü"
                        value={form.scrollDirection}
                        onChange={(v) => set('scrollDirection', v)}
                        options={[
                          { value: 'rtl', label: 'Sağdan sola ←' },
                          { value: 'ltr', label: 'Soldan sağa →' },
                        ]}
                      />
                    </Field>
                    <Toggle checked={form.scrollPauseOnHover} onChange={(v) => set('scrollPauseOnHover', v)} label="Fareyle üzerine gelince duraklat" description="Klavye odağında her zaman duraklar." />
                  </>
                ) : null}
              </Section>

              <Section
                title="Geri sayım"
                right={<Toggle compact checked={form.countdownEnabled} onChange={(v) => set('countdownEnabled', v)} label="Geri sayımı göster" />}
                description="Metnin sonunda yalnızca rakamlar (SS:DD:SS) gösterilir; ikon, tire veya etiket eklenmez."
              >
                {form.countdownEnabled ? (
                  <>
                    <Field label="Mod">
                      <select className={inputClass} style={inputStyle()} value={form.countdownMode} onChange={(e) => set('countdownMode', e.target.value as 'fixed' | 'daily')}>
                        <option value="fixed">Sabit bitiş (belirli bir tarihe kadar)</option>
                        <option value="daily">Günlük sıfırlama (her gün belirli saate kadar)</option>
                      </select>
                    </Field>
                    {form.countdownMode === 'daily' && (
                      <div className="grid grid-cols-2 gap-4">
                        <Field label="Sıfırlama saati (0–23)" error={errorFor('dailyResetHour')}>
                          <NumberInput value={form.dailyResetHour} min={0} max={23} onChange={(v) => set('dailyResetHour', Math.min(23, Math.max(0, Math.round(v))))} />
                        </Field>
                        <Field label="Dakika (0–59)" error={errorFor('dailyResetMinute')}>
                          <NumberInput value={form.dailyResetMinute} min={0} max={59} onChange={(v) => set('dailyResetMinute', Math.min(59, Math.max(0, Math.round(v))))} />
                        </Field>
                      </div>
                    )}
                    <p className="text-xs" style={{ color: C.muted }}>
                      Tarihler &quot;Zamanlama ve hedefleme&quot; bölümündedir. Günlük sıfırlama ziyaretçinin yerel saatine göre çalışır.
                    </p>
                  </>
                ) : null}
              </Section>
            </div>

            <div className="space-y-5">
              <Section title="CTA ve bağlantı" description="Buton ve tıklanabilir metin aynı hedefe gider; ikisi ayrı ölçülür ve aynı tıklama iki kez sayılmaz.">
                <Toggle checked={form.ctaEnabled} onChange={(v) => set('ctaEnabled', v)} label="CTA butonunu göster" description="Sağda, kapatma butonunun solunda sabit durur." />
                <Toggle checked={form.bannerClickable} onChange={(v) => set('bannerClickable', v)} label="Banner metnini tıklanabilir yap" />

                <div className="space-y-5 pt-1" style={linkActive ? undefined : { opacity: 0.5 }} aria-disabled={!linkActive || undefined}>
                  <Field label="Bağlantı türü">
                    <select
                      className={inputClass}
                      style={inputStyle()}
                      disabled={!linkActive}
                      value={form.ctaLinkType}
                      onChange={(e) => {
                        const t = e.target.value as CtaLinkType;
                        set('ctaLinkType', t);
                        set('ctaLinkValue', LINK_DEFAULTS[t]);
                      }}
                    >
                      {LINK_TYPES.map((t) => (
                        <option key={t.value} value={t.value}>
                          {t.label}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <LinkValueField form={form} set={set} error={errorFor('ctaLinkValue')} disabled={!linkActive} />
                  {form.ctaLinkType !== 'phone' && (
                    <Toggle checked={form.ctaNewTab} onChange={(v) => set('ctaNewTab', v)} label="Yeni sekmede aç" disabled={!linkActive} />
                  )}
                </div>
              </Section>

              <Section title="CTA butonu görünümü" disabled={!form.ctaEnabled} description={form.ctaEnabled ? undefined : 'CTA butonu kapalı.'}>
                <Field label="Buton metni *" error={errorFor('ctaText')} htmlFor="cb-ctat" hint={`${form.ctaText.length}/${LIMITS.ctaTextMax} — dar ekranlarda gerekirse "…" ile kısalır.`}>
                  <input id="cb-ctat" className={inputClass} style={inputStyle(!!errorFor('ctaText'))} value={form.ctaText} maxLength={LIMITS.ctaTextMax} onChange={(e) => set('ctaText', e.target.value)} disabled={!form.ctaEnabled} />
                </Field>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Field label="Arka plan" error={errorFor('ctaBgColor')} warning={warningFor('ctaBgColor')}>
                    <ColorInput value={form.ctaBgColor} onChange={(v) => set('ctaBgColor', v)} hasError={!!errorFor('ctaBgColor')} disabled={!form.ctaEnabled} />
                  </Field>
                  <Field label="Metin rengi" error={errorFor('ctaTextColor')} warning={warningFor('ctaTextColor')}>
                    <ColorInput value={form.ctaTextColor} onChange={(v) => set('ctaTextColor', v)} hasError={!!errorFor('ctaTextColor')} disabled={!form.ctaEnabled} />
                  </Field>
                  <Field label="Kenarlık rengi" error={errorFor('ctaBorderColor')}>
                    <ColorInput value={form.ctaBorderColor} onChange={(v) => set('ctaBorderColor', v)} hasError={!!errorFor('ctaBorderColor')} disabled={!form.ctaEnabled} />
                  </Field>
                  <Field label="Köşe yuvarlaklığı" error={errorFor('ctaRadius')} hint="999 = tam yuvarlak (hap).">
                    <NumberInput value={form.ctaRadius} min={0} max={999} suffix="px" onChange={(v) => set('ctaRadius', Math.round(v))} hasError={!!errorFor('ctaRadius')} disabled={!form.ctaEnabled} />
                  </Field>
                </div>
                <Toggle checked={form.ctaShowArrow} onChange={(v) => set('ctaShowArrow', v)} label="Ok ikonunu göster (→)" disabled={!form.ctaEnabled} />
              </Section>

              <Section title="Kapatma butonu" right={<Toggle compact checked={form.dismissible} onChange={(v) => set('dismissible', v)} label="Kullanıcılar kapatabilsin" />} description="Kapatılan kampanya, çerez tercihlerinde işlevsel çerezlere izin verildiyse oturum boyunca tekrar gösterilmez.">
                {form.dismissible ? (
                  <>
                    <Toggle checked={form.closeButtonColor === null} onChange={(v) => set('closeButtonColor', v ? null : form.textColor)} label="Metin rengini kullan" />
                    {form.closeButtonColor !== null && (
                      <Field label="Buton rengi" error={errorFor('closeButtonColor')}>
                        <ColorInput value={form.closeButtonColor} onChange={(v) => set('closeButtonColor', v)} hasError={!!errorFor('closeButtonColor')} />
                      </Field>
                    )}
                    {form.closeButtonColor === null && errorFor('closeButtonColor') && (
                      <p className="text-xs" role="alert" style={{ color: C.error }}>
                        {errorFor('closeButtonColor')}
                      </p>
                    )}
                  </>
                ) : null}
              </Section>

              <Section title="Zamanlama ve hedefleme">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Field label="Başlangıç (isteğe bağlı)" error={errorFor('startsAt')} hint="Yerel saatinize göre.">
                    <input type="datetime-local" className={inputClass} style={inputStyle(!!errorFor('startsAt'))} value={isoToLocal(form.startsAt)} onChange={(e) => set('startsAt', localToISO(e.target.value))} />
                  </Field>
                  <Field
                    label={`Bitiş${form.countdownEnabled && form.countdownMode === 'fixed' ? ' *' : ''}`}
                    error={errorFor('expiresAt')}
                    hint={
                      form.countdownMode === 'daily'
                        ? 'Günlük modda kampanyanın son günü (isteğe bağlı).'
                        : form.countdownEnabled
                          ? 'Bu tarihte kampanya gizlenir.'
                          : 'Not: geri sayım kapalıyken bitiş tarihi kampanyayı gizlemez (mevcut davranış).'
                    }
                  >
                    <input type="datetime-local" className={inputClass} style={inputStyle(!!errorFor('expiresAt'))} value={isoToLocal(form.expiresAt)} onChange={(e) => set('expiresAt', localToISO(e.target.value))} />
                  </Field>
                </div>
                <Field label="Nerede gösterilsin?" error={errorFor('targetMode')}>
                  <select className={inputClass} style={inputStyle()} value={form.targetMode} onChange={(e) => set('targetMode', e.target.value)}>
                    <option value="all">Tüm sayfalarda</option>
                    <option value="sectoral">Sektörel yazılım sayfalarında</option>
                    <option value="selected">Seçilen sayfalarda</option>
                    <option value="exclude">Seçilen sayfalar hariç</option>
                  </select>
                </Field>
                {(form.targetMode === 'selected' || form.targetMode === 'exclude') && (
                  <RoutesField routes={form.targetRoutes} onChange={(r) => set('targetRoutes', r)} error={errorFor('targetRoutes')} />
                )}
              </Section>
            </div>
          </div>

          <div
            className="sticky bottom-0 z-20 mt-6 -mx-1 px-4 py-3 rounded-xl flex flex-wrap items-center justify-between gap-3"
            style={{ background: C.surface, border: `1px solid ${C.border}`, boxShadow: '0 -6px 20px rgba(16,16,16,0.06)' }}
          >
            <div className="text-sm" aria-live="polite">
              {saved ? (
                <span style={{ color: '#065f46' }}>✓ Kampanya kaydedildi</span>
              ) : serverMessage ? (
                <span style={{ color: C.error }}>{serverMessage}</span>
              ) : errorCount > 0 ? (
                <span style={{ color: C.error }}>{errorCount} alan düzeltilmeli</span>
              ) : validation.warnings.length > 0 ? (
                <span style={{ color: C.warn }}>{validation.warnings.length} uyarı (kaydı engellemez)</span>
              ) : (
                <span style={{ color: C.muted }}>Değişiklikler kaydedilince sitede yayına girer.</span>
              )}
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={onCancel} className="h-10 px-5 rounded-lg text-sm font-semibold" style={{ background: C.page, color: C.text, border: `1px solid ${C.border}` }}>
                İptal
              </button>
              <button
                type="button"
                onClick={handleSave}
                disabled={isPending}
                className="inline-flex items-center gap-2 h-10 px-5 rounded-lg text-sm font-semibold disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
                style={{ background: C.ink, color: '#fff', '--tw-ring-color': C.ink } as React.CSSProperties}
              >
                <Save size={16} />
                {isPending ? 'Kaydediliyor…' : 'Kaydet'}
              </button>
            </div>
          </div>
        </>
      )}
    </Shell>
  );
}

function Shell({ title, onCancel, tabs, children }: { title: string; onCancel: () => void; tabs?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="min-h-screen p-5 lg:p-8" style={{ background: C.page }}>
      <div className="max-w-[1240px] mx-auto">
        <div className="mb-5">
          <button type="button" onClick={onCancel} className="inline-flex items-center gap-1.5 text-sm mb-3 hover:opacity-70" style={{ color: C.ink }}>
            <ChevronLeft size={16} /> Kampanya listesine dön
          </button>
          <h1 className="text-2xl font-bold" style={{ color: C.ink }}>
            {title}
          </h1>
          {tabs}
        </div>
        {children}
      </div>
    </div>
  );
}

function LinkValueField({
  form,
  set,
  error,
  disabled,
}: {
  form: CampaignFormValues;
  set: <K extends keyof CampaignFormValues>(key: K, value: CampaignFormValues[K]) => void;
  error?: string;
  disabled: boolean;
}) {
  switch (form.ctaLinkType) {
    case 'form':
      return (
        <Field label="Form" error={error}>
          <select className={inputClass} style={inputStyle(!!error)} disabled={disabled} value={form.ctaLinkValue} onChange={(e) => set('ctaLinkValue', e.target.value as CtaFormTarget)}>
            <option value="teklif-al">Teklif Al (/teklif-al)</option>
            <option value="iletisim">İletişim (/kurumsal/iletisim)</option>
          </select>
        </Field>
      );
    case 'internal':
      return (
        <Field label="Sayfa yolu" error={error} hint='Dil öneki otomatik eklenir: "/hizmetler" → "/tr/hizmetler".'>
          <input className={`${inputClass} font-mono`} style={inputStyle(!!error)} disabled={disabled} value={form.ctaLinkValue} onChange={(e) => set('ctaLinkValue', e.target.value)} placeholder="/hizmetler" />
        </Field>
      );
    case 'external':
      return (
        <Field label="URL" error={error} hint="Yalnızca http:// ve https:// kabul edilir.">
          <input type="url" className={`${inputClass} font-mono`} style={inputStyle(!!error)} disabled={disabled} value={form.ctaLinkValue} onChange={(e) => set('ctaLinkValue', e.target.value)} placeholder="https://" />
        </Field>
      );
    case 'whatsapp':
      return (
        <>
          <Field label="WhatsApp numarası" error={error} hint="Ülke koduyla, yalnızca rakam (ör. 905xxxxxxxxx).">
            <input inputMode="tel" className={`${inputClass} font-mono`} style={inputStyle(!!error)} disabled={disabled} value={form.ctaLinkValue} onChange={(e) => set('ctaLinkValue', e.target.value)} />
          </Field>
          <Field label="Hazır mesaj (isteğe bağlı)" hint="Ziyaretçinin WhatsApp'ında önceden yazılı gelir. Kişisel veri içermemeli.">
            <input className={inputClass} style={inputStyle()} disabled={disabled} maxLength={500} value={form.ctaWhatsappMessage ?? ''} onChange={(e) => set('ctaWhatsappMessage', e.target.value || null)} placeholder="Merhaba, kampanya hakkında bilgi almak istiyorum." />
          </Field>
        </>
      );
    case 'phone':
      return (
        <Field label="Telefon numarası" error={error} hint="Ülke koduyla (ör. +90 5xx xxx xx xx).">
          <input inputMode="tel" className={`${inputClass} font-mono`} style={inputStyle(!!error)} disabled={disabled} value={form.ctaLinkValue} onChange={(e) => set('ctaLinkValue', e.target.value)} />
        </Field>
      );
  }
}

function RoutesField({ routes, onChange, error }: { routes: string[]; onChange: (r: string[]) => void; error?: string }) {
  const [draft, setDraft] = useState('');
  const add = () => {
    const v = draft.trim();
    if (!v) return;
    onChange(Array.from(new Set([...routes, v.startsWith('/') ? v : `/${v}`])));
    setDraft('');
  };
  return (
    <Field label="Sayfalar (rotalar) *" error={error} hint='Dil öneki olmadan girin (ör. "/kurumsal/blog"); alt sayfalar da eşleşir.'>
      <div className="flex gap-2">
        <input
          className={`${inputClass} font-mono`}
          style={inputStyle(!!error)}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ',') {
              e.preventDefault();
              add();
            }
          }}
          placeholder="/kurumsal/blog"
        />
        <button type="button" onClick={add} className="h-10 px-4 rounded-lg text-sm font-semibold" style={{ background: C.ink, color: '#fff' }}>
          Ekle
        </button>
      </div>
      {routes.length > 0 && (
        <ul className="flex flex-wrap gap-2 mt-3">
          {routes.map((r) => (
            <li key={r} className="inline-flex items-center gap-1 pl-3 pr-1 h-7 rounded-full text-xs font-mono" style={{ background: C.page, border: `1px solid ${C.border}`, color: C.ink }}>
              {r}
              <button type="button" aria-label={`${r} rotasını kaldır`} onClick={() => onChange(routes.filter((x) => x !== r))} className="w-5 h-5 inline-grid place-items-center rounded-full hover:bg-black/5">
                <X size={12} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </Field>
  );
}
