'use client';

import { useState } from 'react';
import { CheckCircle, AlertCircle, Loader2, Send, Paperclip } from 'lucide-react';
import { HomeButton } from '@/components/home/ui/HomeButton';
import { LegalNoticeLink } from '@/components/legal/LegalNoticeLink';
import { useSpamTrap } from '@/components/forms/useSpamTrap';
import '@/lib/home-fonts';

const GENERAL = 'Genel başvuru';

const fieldBase =
  'font-home-sans w-full rounded-home-md border border-home-border-strong bg-home-bg px-4 py-3 text-sm text-home-fg placeholder-home-text-muted outline-none transition focus:border-home-primary focus:ring-2 focus:ring-home-primary-soft';
const labelBase = 'font-home-sans mb-1.5 block text-xs font-medium text-home-text-muted';

const CV_MAX_BYTES = 3 * 1024 * 1024;
const CV_EXT = /\.(pdf|docx?)$/i;

function readBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1] ?? '');
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

type Status = 'idle' | 'loading' | 'success' | 'error';

export default function CareerApplicationForm({ positions }: { positions: string[] }) {
  const [status, setStatus] = useState<Status>('idle');
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [cvError, setCvError] = useState<string | null>(null);
  const [cvName, setCvName] = useState<string | null>(null);
  const { trap, fields } = useSpamTrap();

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFieldError(null);
    const form = e.currentTarget;
    const fd = new FormData(form);
    const position = String(fd.get('position') ?? GENERAL);
    const link = String(fd.get('link') ?? '').trim();
    const note = String(fd.get('note') ?? '').trim();

    if (note.length < 10) {
      setFieldError('Kendinizden en az birkaç cümleyle bahsedin.');
      return;
    }

    const cvFile = fd.get('cv');
    let cv: { name: string; data: string } | undefined;
    if (cvFile instanceof File && cvFile.size > 0) {
      if (!CV_EXT.test(cvFile.name)) {
        setFieldError(null);
        setCvError('CV dosyası PDF veya Word (.doc, .docx) olmalıdır.');
        return;
      }
      if (cvFile.size > CV_MAX_BYTES) {
        setCvError('CV dosyası en fazla 3 MB olabilir.');
        return;
      }
    }
    setCvError(null);

    setStatus('loading');
    try {
      if (cvFile instanceof File && cvFile.size > 0) {
        cv = { name: cvFile.name, data: await readBase64(cvFile) };
      }
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: String(fd.get('fullName') ?? '').trim(),
          email: String(fd.get('email') ?? '').trim(),
          phone: String(fd.get('phone') ?? '').trim() || undefined,
          subject: `Kariyer Başvurusu: ${position}`,
          message: `Pozisyon: ${position}\nPortfolyo / LinkedIn / GitHub: ${link || '-'}\n\n${note}`,
          ...(cv ? { cv } : {}),
          ...fields(),
        }),
      });
      if (!res.ok) throw new Error();
      setStatus('success');
      form.reset();
      setCvName(null);
    } catch {
      setStatus('error');
    }
  }

  if (status === 'success') {
    return (
      <div className="flex flex-col items-center rounded-home-lg border border-home-border bg-home-surface px-8 py-14 text-center">
        <CheckCircle className="h-10 w-10 text-home-fg" aria-hidden="true" />
        <h3 className="font-home-sans mt-4 text-xl font-semibold text-home-fg">Başvurunuz alındı</h3>
        <p className="font-home-sans mt-2 max-w-md text-home-text-secondary">
          Başvurunuzu inceleyip uygun olursa e-posta veya telefonla size dönüş yapacağız. Onay e-postası kutunuza gönderildi.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="relative space-y-5 rounded-home-lg border border-home-border bg-home-bg p-6 sm:p-8">
      {trap}
      {status === 'error' && (
        <div className="flex items-center gap-3 rounded-home-md border border-red-200 bg-red-50 p-3" role="alert">
          <AlertCircle className="h-4 w-4 shrink-0 text-red-500" aria-hidden="true" />
          <p className="font-home-sans text-sm text-red-600">
            Başvurunuz gönderilemedi. Lütfen tekrar deneyin veya doğrudan e-posta ile yazın.
          </p>
        </div>
      )}

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="career-name" className={labelBase}>Ad soyad</label>
          <input id="career-name" name="fullName" required minLength={2} maxLength={100} autoComplete="name" className={fieldBase} />
        </div>
        <div>
          <label htmlFor="career-email" className={labelBase}>E-posta</label>
          <input id="career-email" name="email" type="email" required autoComplete="email" className={fieldBase} />
        </div>
        <div>
          <label htmlFor="career-phone" className={labelBase}>Telefon (isteğe bağlı)</label>
          <input id="career-phone" name="phone" type="tel" autoComplete="tel" className={fieldBase} />
        </div>
        <div>
          <label htmlFor="career-position" className={labelBase}>Pozisyon</label>
          <select id="career-position" name="position" defaultValue={GENERAL} className={fieldBase}>
            <option value={GENERAL}>{GENERAL}</option>
            {positions.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label htmlFor="career-link" className={labelBase}>Portfolyo, LinkedIn veya GitHub bağlantısı</label>
        <input id="career-link" name="link" type="url" placeholder="https://" maxLength={300} className={fieldBase} />
      </div>

      <div>
        <label htmlFor="career-cv" className={labelBase}>CV (isteğe bağlı · PDF veya Word, en fazla 3 MB)</label>
        <label
          htmlFor="career-cv"
          className="font-home-sans flex cursor-pointer items-center gap-3 rounded-home-md border border-dashed border-home-border-strong bg-home-bg px-4 py-3 text-sm text-home-text-secondary transition hover:border-home-primary"
        >
          <Paperclip className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="truncate">{cvName ?? 'CV dosyası seç'}</span>
        </label>
        <input
          id="career-cv"
          name="cv"
          type="file"
          accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
          className="sr-only"
          onChange={(e) => {
            setCvName(e.target.files?.[0]?.name ?? null);
            setCvError(null);
          }}
        />
        {cvError && <p className="font-home-sans mt-1.5 text-xs text-red-500" role="alert">{cvError}</p>}
      </div>

      <div>
        <label htmlFor="career-note" className={labelBase}>Kendinizden bahsedin</label>
        <textarea id="career-note" name="note" required rows={5} maxLength={4000} className={fieldBase} />
        {fieldError && <p className="font-home-sans mt-1.5 text-xs text-red-500">{fieldError}</p>}
      </div>

      <HomeButton type="submit" variant="primary" disabled={status === 'loading'} className="w-full sm:w-auto">
        {status === 'loading' ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Gönderiliyor
          </>
        ) : (
          <>
            Başvuruyu gönder <Send size={16} aria-hidden="true" />
          </>
        )}
      </HomeButton>
      <LegalNoticeLink className="text-home-text-muted" />
    </form>
  );
}
