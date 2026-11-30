'use client';

import { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, BarChart3, KeyRound, RefreshCw, Settings2 } from 'lucide-react';
import {
  getCampaignAnalytics,
  type CampaignAnalyticsRange,
  type CampaignAnalyticsResult,
  type CampaignMetrics,
} from '@/lib/campaign-analytics-actions';
import { C, Segmented } from './controls';

const nf = new Intl.NumberFormat('tr-TR');
const pf = new Intl.NumberFormat('tr-TR', { style: 'percent', minimumFractionDigits: 1, maximumFractionDigits: 1 });

/** Ratio, or null when the denominator is 0 (shown as "—", never as 0%). */
const ratio = (num: number, den: number): number | null => (den > 0 ? num / den : null);

const DEVICE_LABEL: Record<string, string> = { desktop: 'Masaüstü', mobile: 'Mobil', tablet: 'Tablet', unknown: 'Bilinmiyor', '(not set)': 'Bilinmiyor' };

function derived(m: CampaignMetrics) {
  const clicks = m.bannerClicks + m.ctaClicks;
  return {
    clicks,
    ctr: ratio(clicks, m.impressions),
    dismissRate: ratio(m.dismissals, m.impressions),
    leadRate: ratio(m.leads, clicks),
  };
}

export default function CampaignAnalyticsPanel({ campaignId, campaignName }: { campaignId: string; campaignName: string }) {
  const [range, setRange] = useState<CampaignAnalyticsRange>(28);
  const [state, setState] = useState<{ loading: boolean; result: CampaignAnalyticsResult | null; failed?: string }>({ loading: true, result: null });

  const load = useCallback(() => {
    setState((s) => ({ ...s, loading: true, failed: undefined }));
    getCampaignAnalytics(campaignId, range)
      .then((result) => setState({ loading: false, result }))
      .catch((e: Error) => setState({ loading: false, result: null, failed: e?.message ?? 'İstek başarısız' }));
  }, [campaignId, range]);

  useEffect(load, [load]);

  const { loading, result, failed } = state;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-[15px] font-semibold" style={{ color: C.ink }}>
            {campaignName} — kampanya performansı
          </h2>
          <p className="text-xs mt-1" style={{ color: C.muted }}>
            Kaynak: GA4 Data API. Yalnızca çerez izni veren ziyaretçiler ölçülür; GA4 verileri 24–48 saat gecikmeyle kesinleşir.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Segmented<'7' | '28' | '90'>
            ariaLabel="Tarih aralığı"
            value={String(range) as '7' | '28' | '90'}
            onChange={(v) => setRange(Number(v) as CampaignAnalyticsRange)}
            options={[
              { value: '7', label: '7 gün' },
              { value: '28', label: '28 gün' },
              { value: '90', label: '90 gün' },
            ]}
          />
          <button
            type="button"
            onClick={load}
            disabled={loading}
            aria-label="Yenile"
            className="h-10 w-10 inline-grid place-items-center rounded-lg border disabled:opacity-50 focus:outline-none focus-visible:ring-2"
            style={{ borderColor: C.border, color: C.ink, '--tw-ring-color': C.ink } as React.CSSProperties}
          >
            <RefreshCw size={16} className={loading ? 'animate-spin' : undefined} />
          </button>
        </div>
      </div>

      <div aria-live="polite" aria-busy={loading}>
        {loading && !result ? (
          <Skeleton />
        ) : failed ? (
          <Notice icon={<AlertTriangle size={18} />} title="Analitik verisi alınamadı" tone="error">
            {failed}
            <RetryButton onClick={load} />
          </Notice>
        ) : result ? (
          <ResultView result={result} onRetry={load} />
        ) : null}
      </div>
    </div>
  );
}

function ResultView({ result, onRetry }: { result: CampaignAnalyticsResult; onRetry: () => void }) {
  switch (result.status) {
    case 'not_configured':
      return (
        <Notice icon={<KeyRound size={18} />} title="GA4 Data API erişimi yapılandırılmamış" tone="info">
          <p>Gerçek verileri göstermek için sunucu ortamında şu değişkenler eksik:</p>
          <ul className="list-disc pl-5 mt-2 space-y-1">
            {result.missing.map((m) => (
              <li key={m}>
                <code className="text-xs">{m}</code>
              </li>
            ))}
          </ul>
          <ol className="list-decimal pl-5 mt-3 space-y-1">
            <li>Google Cloud&apos;da Google Analytics Data API&apos;yi etkinleştirin ve bir servis hesabı anahtarı (JSON) oluşturun.</li>
            <li>GA4 &gt; Yönetici &gt; Mülk erişim yönetimi: servis hesabı e-postasına <strong>Görüntüleyici</strong> rolü verin.</li>
            <li>Vercel ortam değişkenlerine <code className="text-xs">GA4_PROPERTY_ID</code> (sayısal mülk kimliği) ve anahtarı ekleyin, yeniden deploy edin.</li>
          </ol>
          <p className="mt-3">Banner olayları yapılandırmadan bağımsız olarak toplanmaya devam eder (GTM etiketleri yayınlandıysa).</p>
        </Notice>
      );
    case 'auth_error':
      return (
        <Notice icon={<KeyRound size={18} />} title="GA4 yetkilendirmesi başarısız" tone="error">
          <p>Servis hesabının GA4 mülkünde Görüntüleyici yetkisi olduğundan ve anahtarın geçerli olduğundan emin olun.</p>
          <p className="mt-2 text-xs opacity-80">{result.message}</p>
          <RetryButton onClick={onRetry} />
        </Notice>
      );
    case 'setup_required':
      return (
        <Notice icon={<Settings2 size={18} />} title="GA4 kurulumu tamamlanmamış" tone="info">
          <p>{result.message}</p>
        </Notice>
      );
    case 'error':
      return (
        <Notice icon={<AlertTriangle size={18} />} title="GA4 isteği başarısız" tone="error">
          <p className="text-xs">{result.message}</p>
          <RetryButton onClick={onRetry} />
        </Notice>
      );
    case 'ok': {
      if (!result.hasData) {
        return (
          <Notice icon={<BarChart3 size={18} />} title="Bu aralıkta veri yok" tone="info">
            <p>
              GA4, son {result.rangeDays} günde bu kampanya için hiçbir banner olayı kaydetmemiş. Bu &quot;0&quot; anlamına gelmez:
              kampanya bu aralıkta yayında olmamış, GTM etiketleri henüz yayınlanmamış ya da veriler henüz işlenmemiş olabilir.
            </p>
          </Notice>
        );
      }
      const t = result.totals;
      const d = derived(t);
      return (
        <div className="space-y-5">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <Kpi label="Toplam gösterim" value={nf.format(t.impressions)} />
            <Kpi label="Benzersiz kullanıcı" value={t.uniqueUsers === null ? '—' : nf.format(t.uniqueUsers)} hint={t.uniqueUsers === null ? 'GA4 kullanıcı sayısı döndürmedi' : 'Gösterim gören'} />
            <Kpi label="Toplam tıklama" value={nf.format(d.clicks)} hint={`Banner ${nf.format(t.bannerClicks)} · CTA ${nf.format(t.ctaClicks)}`} />
            <Kpi label="CTA tıklaması" value={nf.format(t.ctaClicks)} />
            <Kpi label="CTR" value={d.ctr === null ? '—' : pf.format(d.ctr)} hint="Tıklama / gösterim" />
            <Kpi label="Kapatma" value={nf.format(t.dismissals)} hint={d.dismissRate === null ? 'Oran: —' : `Oran: ${pf.format(d.dismissRate)}`} />
            <Kpi label="Form dönüşümü" value={nf.format(t.leads)} hint="Kampanyaya tıklayıp başarılı gönderilen form" />
            <Kpi label="Form dönüşüm oranı" value={d.leadRate === null ? '—' : pf.format(d.leadRate)} hint="Form / kampanya tıklaması" />
          </div>

          <div className="rounded-xl overflow-x-auto" style={{ border: `1px solid ${C.border}`, background: C.surface }}>
            <table className="w-full text-sm">
              <caption className="text-left px-4 pt-4 pb-2 text-[13px] font-semibold" style={{ color: C.ink }}>
                Cihaz kırılımı
              </caption>
              <thead>
                <tr style={{ background: C.page, color: C.muted }}>
                  {['Cihaz', 'Gösterim', 'Kullanıcı', 'Tıklama', 'CTR', 'Kapatma', 'Form', 'Form oranı'].map((h, i) => (
                    <th key={h} scope="col" className={`px-4 py-2 text-xs font-semibold ${i === 0 ? 'text-left' : 'text-right'}`}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {result.byDevice.map(({ device, metrics: m }) => {
                  const dd = derived(m);
                  return (
                    <tr key={device} style={{ borderTop: `1px solid ${C.border}`, color: C.ink }}>
                      <th scope="row" className="px-4 py-2.5 text-left font-medium">
                        {DEVICE_LABEL[device] ?? device}
                      </th>
                      <Td>{nf.format(m.impressions)}</Td>
                      <Td>{m.uniqueUsers === null ? '—' : nf.format(m.uniqueUsers)}</Td>
                      <Td>{nf.format(dd.clicks)}</Td>
                      <Td>{dd.ctr === null ? '—' : pf.format(dd.ctr)}</Td>
                      <Td>{nf.format(m.dismissals)}</Td>
                      <Td>{nf.format(m.leads)}</Td>
                      <Td>{dd.leadRate === null ? '—' : pf.format(dd.leadRate)}</Td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="text-[11px]" style={{ color: C.muted }}>
            Son güncelleme: {new Date(result.fetchedAt).toLocaleString('tr-TR')} (5 dk önbellek). WhatsApp/telefon tıklamaları
            görüşme sayılmaz; form dönüşümü yalnızca sunucuya kaydedilen başarılı gönderimdir. &quot;—&quot; = hesaplanamaz (payda 0).
          </p>
        </div>
      );
    }
  }
}

function Td({ children }: { children: React.ReactNode }) {
  return <td className="px-4 py-2.5 text-right tabular-nums">{children}</td>;
}

function Kpi({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-xl px-4 py-3.5" style={{ background: C.surface, border: `1px solid ${C.border}` }}>
      <div className="text-xs" style={{ color: C.muted }}>
        {label}
      </div>
      <div className="text-2xl font-semibold mt-1 tabular-nums" style={{ color: C.ink }}>
        {value}
      </div>
      {hint && (
        <div className="text-[11px] mt-1" style={{ color: C.muted }}>
          {hint}
        </div>
      )}
    </div>
  );
}

function Notice({ icon, title, tone, children }: { icon: React.ReactNode; title: string; tone: 'info' | 'error'; children: React.ReactNode }) {
  const palette = tone === 'error' ? { bg: '#fef2f2', border: '#fecaca', fg: '#7f1d1d' } : { bg: C.surface, border: C.border, fg: C.text };
  return (
    <div className="rounded-xl px-5 py-4 flex gap-3 text-sm" style={{ background: palette.bg, border: `1px solid ${palette.border}`, color: palette.fg }}>
      <span className="mt-0.5 flex-none">{icon}</span>
      <div>
        <p className="font-semibold mb-1">{title}</p>
        {children}
      </div>
    </div>
  );
}

function RetryButton({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold underline">
      <RefreshCw size={12} /> Tekrar dene
    </button>
  );
}

function Skeleton() {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3" aria-label="Yükleniyor">
      {Array.from({ length: 8 }, (_, i) => (
        <div key={i} className="rounded-xl h-[92px] animate-pulse" style={{ background: '#efeeea' }} />
      ))}
    </div>
  );
}
