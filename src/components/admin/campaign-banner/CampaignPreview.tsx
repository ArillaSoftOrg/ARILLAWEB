'use client';

import { useEffect, useRef, useState } from 'react';
import { Monitor, Smartphone } from 'lucide-react';
import CampaignBannerView from '@/components/campaign-banner/CampaignBannerView';
import { computeCountdown, type AnnouncementConfig, type CampaignFormValues } from '@/lib/campaign-banner/model';
import { C, Segmented } from './controls';

const FRAME = { desktop: 1280, mobile: 375 } as const;
type Device = keyof typeof FRAME;

/**
 * Live preview using the real banner component (mode="preview": links never navigate, no
 * analytics callbacks run, nothing is stored). The frame is rendered at a real device width and
 * scaled to fit, so the banner's container queries switch exactly as on a phone or desktop.
 */
export default function CampaignPreview({ form }: { form: CampaignFormValues }) {
  const [device, setDevice] = useState<Device>('desktop');
  const [reducedMotion, setReducedMotion] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const wrapRef = useRef<HTMLDivElement>(null);
  const [available, setAvailable] = useState(800);

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => setAvailable(el.clientWidth));
    ro.observe(el);
    setAvailable(el.clientWidth);
    return () => ro.disconnect();
  }, []);

  const width = FRAME[device];
  const scale = Math.min(1, available / width);
  const asConfig = { ...form, id: 'preview', updatedAt: '', version: 1, scrollSpeed: 'normal' } as AnnouncementConfig;
  const cd = form.countdownEnabled ? computeCountdown(asConfig, now) : null;
  const countdown = cd ? cd.display ?? '00:00:00' : null;
  const frameHeight = form.bannerHeight + (device === 'mobile' ? 56 : 84) + 70;

  return (
    <div className="rounded-xl" style={{ background: C.surface, border: `1px solid ${C.border}` }}>
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3" style={{ borderBottom: `1px solid ${C.border}` }}>
        <div className="flex items-center gap-2">
          <span className="text-[13px] font-semibold" style={{ color: C.ink }}>
            Canlı önizleme
          </span>
          {cd?.hide && (
            <span className="text-[11px] px-2 py-0.5 rounded-full" style={{ background: C.warnBg, color: C.warn }}>
              Bu tarihlerde sitede görünmez
            </span>
          )}
        </div>
        <div className="flex items-center gap-3">
          <label className="flex items-center gap-1.5 text-xs cursor-pointer" style={{ color: C.muted }}>
            <input type="checkbox" checked={reducedMotion} onChange={(e) => setReducedMotion(e.target.checked)} />
            Azaltılmış hareket
          </label>
          <Segmented<Device>
            ariaLabel="Önizleme cihazı"
            value={device}
            onChange={setDevice}
            options={[
              { value: 'desktop', label: 'Masaüstü' },
              { value: 'mobile', label: 'Mobil' },
            ]}
          />
        </div>
      </div>

      <div ref={wrapRef} className="p-4">
        <div className="mx-auto overflow-hidden" style={{ width: width * scale, height: frameHeight * scale }}>
          <div
            aria-label={`${device === 'desktop' ? 'Masaüstü' : 'Mobil'} önizleme`}
            style={{
              width,
              height: frameHeight,
              transform: `scale(${scale})`,
              transformOrigin: 'top left',
              borderRadius: 12,
              overflow: 'hidden',
              border: `1px solid ${C.border}`,
              background: '#f6f1ea',
            }}
          >
            <CampaignBannerView
              config={form}
              countdown={countdown}
              reducedMotion={reducedMotion}
              locale="tr"
              mode="preview"
              position="inline"
            />
            {/* Navbar mock: shows that the navbar keeps its own colours under the banner. */}
            <div
              className="flex items-center justify-between"
              style={{
                height: device === 'mobile' ? 56 : 84,
                padding: device === 'mobile' ? '0 16px' : '0 40px',
                background: 'rgba(255,255,255,0.84)',
                borderBottom: '1px solid rgba(15,23,42,0.08)',
              }}
            >
              <span style={{ fontWeight: 700, fontSize: device === 'mobile' ? 16 : 20, color: C.ink }}>ArillaSoft</span>
              {device === 'mobile' ? (
                <Smartphone size={18} color={C.muted} aria-hidden />
              ) : (
                <span style={{ display: 'flex', gap: 24, fontSize: 14, color: C.text }}>
                  <span>Hizmetler</span>
                  <span>Çözümler</span>
                  <span>Kurumsal</span>
                  <Monitor size={16} color={C.muted} aria-hidden />
                </span>
              )}
            </div>
            <div style={{ padding: device === 'mobile' ? 16 : 40 }}>
              <div style={{ height: 14, width: '55%', borderRadius: 6, background: 'rgba(16,16,16,0.12)' }} />
              <div style={{ height: 10, width: '35%', borderRadius: 6, background: 'rgba(16,16,16,0.08)', marginTop: 10 }} />
            </div>
          </div>
        </div>
        <p className="text-[11px] mt-3 text-center" style={{ color: C.muted }}>
          Önizleme gerçek banner bileşenini kullanır. Bağlantılar burada çalışmaz ve analitik olayı gönderilmez.
          {!form.enabled && ' Kampanya şu an pasif.'}
        </p>
      </div>
    </div>
  );
}
