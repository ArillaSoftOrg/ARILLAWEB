'use client';

import { useEffect, useRef, useState, type ComponentType } from 'react';
import { useForm, useWatch, type FieldPath } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { m, useReducedMotion } from 'framer-motion';
import { useSearchParams } from 'next/navigation';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Braces,
  CalendarCheck,
  CheckCircle2,
  Globe,
  Loader2,
  MessageCircle,
  QrCode,
  Scissors,
  Smartphone,
  Sparkles,
  Stethoscope,
} from 'lucide-react';
import { useSpamTrap } from '@/components/forms/useSpamTrap';
import { HomeButton } from '@/components/home/ui/HomeButton';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { LegalNoticeLink } from '@/components/legal/LegalNoticeLink';
import { createEventId, isSubmissionSuccess, trackLead } from '@/lib/analytics/lead';
import { whatsappUrl } from '@/lib/constants/company';
import {
  BUDGET_LABELS,
  BUDGET_VALUES,
  SOLUTION_LABELS,
  SOLUTION_VALUES,
  TIMELINE_LABELS,
  TIMELINE_VALUES,
  teklifAlSchema,
  type TeklifAlFormValues,
} from '@/lib/validations/teklif-al';
import { cn } from '@/lib/utils';

type Status = 'idle' | 'loading' | 'success' | 'error';
type Solution = (typeof SOLUTION_VALUES)[number];

const SOLUTION_ICONS: Record<Solution, ComponentType<{ className?: string }>> = {
  QR_MENU: QrCode,
  RANDEVU_SISTEMI: CalendarCheck,
  KUAFOR_RANDEVU: Scissors,
  KLINIK_RANDEVU: Stethoscope,
  GUZELLIK_RANDEVU: Sparkles,
  WEB_GELISTIRME: Globe,
  MOBIL_UYGULAMA: Smartphone,
  OZEL_YAZILIM: Braces,
};

const STEPS = [
  { title: 'Çözüm', heading: 'Ne tür bir çözüm arıyorsunuz?' },
  { title: 'Detaylar', heading: 'Proje hakkında biraz bilgi verin' },
  { title: 'İletişim', heading: 'Size nasıl ulaşalım?' },
] as const;

// Fields validated before moving on from each step.
const STEP_FIELDS: FieldPath<TeklifAlFormValues>[][] = [
  ['solution'],
  ['budgetRange', 'timeline', 'message'],
  ['fullName', 'email', 'phone', 'company'],
];

const fieldClass = 'h-12 text-base';
const errorClass = 'font-home-sans mt-1.5 text-[13px] text-red-700';

// `?solution=QR_MENU` (set by the CTAs on service and product pages) pre-selects the solution.
// Anything that is not one of the known values is ignored, so a mistyped or tampered URL just
// opens the form on step 1.
function parseSolution(raw: string | null): Solution | undefined {
  const value = raw?.trim().toUpperCase();
  return SOLUTION_VALUES.find((v) => v === value);
}

const BASE_DEFAULTS: Partial<TeklifAlFormValues> = {
  budgetRange: 'UNDECIDED',
  timeline: 'FLEXIBLE',
  company: '',
  message: '',
};

export default function TeklifAlClient() {
  const searchParams = useSearchParams();
  // Read once: later URL changes must not move the visitor around mid-form.
  const [presetSolution] = useState(() => parseSolution(searchParams.get('solution')));
  // With a pre-selected solution step 1 is already answered, so start on the details step.
  const [step, setStep] = useState(presetSolution ? 1 : 0);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [status, setStatus] = useState<Status>('idle');
  const [errorMessage, setErrorMessage] = useState('');
  const [submittedEmail, setSubmittedEmail] = useState('');
  const { trap, fields } = useSpamTrap();
  const reduceMotion = useReducedMotion();
  const successRef = useRef<HTMLHeadingElement>(null);
  const stepRef = useRef<HTMLHeadingElement>(null);
  const didMount = useRef(false);

  const {
    register,
    handleSubmit,
    reset,
    trigger,
    control,
    formState: { errors },
  } = useForm<TeklifAlFormValues>({
    resolver: zodResolver(teklifAlSchema),
    mode: 'onTouched',
    defaultValues: { ...BASE_DEFAULTS, solution: presetSolution },
  });

  const solution = useWatch({ control, name: 'solution' });
  const message = useWatch({ control, name: 'message' }) ?? '';
  const isLast = step === STEPS.length - 1;
  const loading = status === 'loading';

  // Move focus to the step heading after a step change (not on first render) and to the
  // confirmation message after a successful submit, so keyboard/screen-reader users follow along.
  useEffect(() => {
    if (!didMount.current) {
      didMount.current = true;
      return;
    }
    stepRef.current?.focus({ preventScroll: true });
  }, [step]);
  useEffect(() => {
    if (status === 'success') successRef.current?.focus();
  }, [status]);

  const goNext = async () => {
    const ok = await trigger(STEP_FIELDS[step], { shouldFocus: true });
    if (!ok) return;
    setDirection(1);
    setStep((s) => Math.min(s + 1, STEPS.length - 1));
  };

  const goBack = () => {
    setDirection(-1);
    setStep((s) => Math.max(s - 1, 0));
  };

  const onSubmit = async (data: TeklifAlFormValues) => {
    // A second submit while one is in flight (double click, Enter + click) is ignored.
    if (loading) return;
    setStatus('loading');
    setErrorMessage('');
    const eventId = createEventId();
    try {
      const res = await fetch('/api/quote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...data, ...fields() }),
      });
      const body: unknown = await res.json().catch(() => null);
      if (!isSubmissionSuccess(res.status, body)) {
        if (res.status === 429) {
          setErrorMessage('Kısa sürede çok fazla talep gönderildi. Lütfen biraz bekleyip tekrar deneyin ya da bize WhatsApp’tan yazın.');
        } else if (res.status === 400) {
          setErrorMessage('Girdiğiniz bilgilerde bir sorun var. Lütfen alanları kontrol edip tekrar deneyin.');
        } else {
          setErrorMessage('Talebiniz şu an gönderilemedi. Lütfen tekrar deneyin ya da bize WhatsApp’tan yazın.');
        }
        setStatus('error');
        return;
      }
      // Conversion is recorded only after the server confirmed the request (docs/analytics-gtm.md).
      trackLead({ form_id: 'teklif_al', event_id: eventId, solution: data.solution });
      setSubmittedEmail(data.email);
      setStatus('success');
    } catch {
      setErrorMessage('Bağlantı kurulamadı. İnternetinizi kontrol edip tekrar deneyin.');
      setStatus('error');
    }
  };

  const onFormSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!isLast) {
      void goNext();
      return;
    }
    void handleSubmit(onSubmit)(event);
  };

  const startOver = () => {
    // A new request starts clean: the URL pre-selection applied to the first one only.
    reset({ ...BASE_DEFAULTS, solution: undefined });
    setStep(0);
    setDirection(1);
    setStatus('idle');
    didMount.current = false;
  };

  if (status === 'success') {
    return (
      <div className="text-center" role="status">
        <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-home-lg bg-home-primary-soft">
          <CheckCircle2 className="h-8 w-8 text-home-fg" aria-hidden="true" />
        </div>
        <h3
          ref={successRef}
          tabIndex={-1}
          className="font-home-sans text-2xl font-semibold tracking-[-0.01em] text-home-fg outline-none"
        >
          Teklif talebiniz alındı
        </h3>
        <p className="font-home-sans mx-auto mt-3 max-w-[48ch] text-[16px] leading-6 text-home-text-secondary">
          Bir onay e-postası <strong className="font-semibold text-home-fg">{submittedEmail}</strong> adresine gönderildi.
          1-2 iş günü içinde size detaylı bir teklif ileteceğiz.
        </p>

        <ol className="mx-auto mt-8 max-w-md space-y-3 text-left">
          {[
            'Talebinizi inceleyip gerekirse kısa sorular soracağız.',
            'Kapsam, süre ve bütçeyi içeren yazılı bir teklif hazırlayacağız.',
            'Teklifi birlikte gözden geçirip onayınızla projeye başlayacağız.',
          ].map((text, i) => (
            <li key={text} className="font-home-sans flex gap-3 text-[15px] leading-6 text-home-text-secondary">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-home-full bg-home-primary text-[13px] font-semibold text-home-primary-foreground">
                {i + 1}
              </span>
              {text}
            </li>
          ))}
        </ol>

        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <HomeButton variant="primary" asChild>
            <a href={whatsappUrl('Merhaba, ArillaSoft’a teklif talebi gönderdim.')} target="_blank" rel="noopener noreferrer">
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              WhatsApp’tan yazın
            </a>
          </HomeButton>
          <HomeButton variant="secondary" type="button" onClick={startOver}>
            Yeni talep oluştur
          </HomeButton>
        </div>
      </div>
    );
  }

  const motionProps = reduceMotion
    ? {}
    : {
        initial: { opacity: 0, x: direction * 16 },
        animate: { opacity: 1, x: 0 },
        transition: { duration: 0.22, ease: 'easeOut' as const },
      };

  return (
    <form onSubmit={onFormSubmit} noValidate aria-label="Teklif talep formu">
      {trap}

      {/* Progress */}
      <div className="mb-8">
        <ol className="flex items-center gap-2" aria-label="Form adımları">
          {STEPS.map((s, i) => (
            <li key={s.title} className="flex-1" aria-current={i === step ? 'step' : undefined}>
              <div
                className={cn(
                  'h-1.5 rounded-home-full transition-colors duration-300',
                  i <= step ? 'bg-home-primary' : 'bg-home-border',
                )}
              />
              <span
                className={cn(
                  'font-home-sans mt-2 block text-[13px]',
                  i === step ? 'font-semibold text-home-fg' : 'text-home-text-muted',
                )}
              >
                <span className="sr-only">Adım </span>
                {i + 1}. {s.title}
              </span>
            </li>
          ))}
        </ol>
      </div>

      {status === 'error' && (
        <div role="alert" className="mb-6 flex items-start gap-3 rounded-home-md border border-red-200 bg-red-50 px-4 py-3">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-700" aria-hidden="true" />
          <p className="font-home-sans text-sm text-red-800">{errorMessage}</p>
        </div>
      )}

      <m.div key={step} {...motionProps}>
        <h3
          ref={stepRef}
          tabIndex={-1}
          className="font-home-sans mb-6 text-[22px] font-semibold leading-7 tracking-[-0.01em] text-home-fg outline-none"
        >
          {STEPS[step].heading}
        </h3>

        {/* Step 1: solution */}
        {step === 0 && (
          <fieldset aria-describedby={errors.solution ? 'solution-error' : undefined}>
            <legend className="sr-only">İlgilendiğiniz çözüm</legend>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {SOLUTION_VALUES.map((value) => {
                const Icon = SOLUTION_ICONS[value];
                return (
                  <label key={value} className="relative block cursor-pointer">
                    <input type="radio" value={value} className="peer sr-only" {...register('solution')} />
                    <span
                      className={cn(
                        'font-home-sans flex min-h-[64px] items-center gap-3 rounded-home-lg border bg-home-bg px-4 py-3 text-[15px] font-medium text-home-fg transition-colors',
                        'border-home-border-strong hover:border-home-fg',
                        'peer-checked:border-home-fg peer-checked:bg-home-primary-soft peer-checked:ring-1 peer-checked:ring-home-fg',
                        'peer-focus-visible:ring-2 peer-focus-visible:ring-home-primary peer-focus-visible:ring-offset-2',
                      )}
                    >
                      <span
                        className={cn(
                          'flex h-10 w-10 shrink-0 items-center justify-center rounded-home-md bg-home-surface',
                          solution === value && 'bg-home-primary text-home-primary-foreground',
                        )}
                      >
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      {SOLUTION_LABELS[value]}
                    </span>
                  </label>
                );
              })}
            </div>
            {errors.solution && (
              <p id="solution-error" role="alert" className={errorClass}>
                {errors.solution.message}
              </p>
            )}
          </fieldset>
        )}

        {/* Step 2: details */}
        {step === 1 && (
          <div className="space-y-7">
            {solution && (
              <p className="font-home-sans flex flex-wrap items-center gap-x-2 gap-y-1 rounded-home-md bg-home-surface px-4 py-3 text-[14px] text-home-text-secondary">
                Seçilen çözüm:
                <strong className="font-semibold text-home-fg">{SOLUTION_LABELS[solution]}</strong>
                <button
                  type="button"
                  onClick={goBack}
                  className="font-medium text-home-fg underline underline-offset-4 hover:no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-home-primary focus-visible:ring-offset-2"
                >
                  Değiştir
                </button>
              </p>
            )}
            <fieldset>
              <legend className="font-home-sans mb-3 text-[15px] font-medium text-home-fg">Tahmini bütçe</legend>
              <div className="flex flex-wrap gap-2">
                {BUDGET_VALUES.map((value) => (
                  <ChipRadio key={value} value={value} label={BUDGET_LABELS[value]} {...register('budgetRange')} />
                ))}
              </div>
            </fieldset>

            <fieldset>
              <legend className="font-home-sans mb-3 text-[15px] font-medium text-home-fg">Ne zaman başlamak istersiniz?</legend>
              <div className="flex flex-wrap gap-2">
                {TIMELINE_VALUES.map((value) => (
                  <ChipRadio key={value} value={value} label={TIMELINE_LABELS[value]} {...register('timeline')} />
                ))}
              </div>
            </fieldset>

            <div>
              <Label htmlFor="message" className="font-home-sans text-[15px] font-medium text-home-fg">
                Projenizden kısaca bahsedin <span className="font-normal text-home-text-muted">(isteğe bağlı)</span>
              </Label>
              <Textarea
                id="message"
                rows={4}
                maxLength={2000}
                placeholder="Örn. 3 şubeli bir kafe zinciri için QR menü ve sipariş takibi istiyoruz."
                aria-invalid={errors.message ? true : undefined}
                aria-describedby={errors.message ? 'message-error' : undefined}
                className="mt-2 text-base"
                {...register('message')}
              />
              <div className="mt-1.5 flex items-start justify-between gap-3">
                {errors.message ? (
                  <p id="message-error" role="alert" className={cn(errorClass, 'mt-0')}>
                    {errors.message.message}
                  </p>
                ) : (
                  <span />
                )}
                <span className="font-home-sans text-[12px] tabular-nums text-home-text-muted">{message.length}/2000</span>
              </div>
            </div>
          </div>
        )}

        {/* Step 3: contact */}
        {step === 2 && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <TextField
                id="fullName"
                label="Ad soyad"
                required
                autoComplete="name"
                placeholder="Ahmet Yılmaz"
                error={errors.fullName?.message}
                {...register('fullName')}
              />
              <TextField
                id="email"
                label="E-posta"
                required
                type="email"
                autoComplete="email"
                inputMode="email"
                placeholder="ahmet@sirket.com"
                error={errors.email?.message}
                {...register('email')}
              />
              <TextField
                id="phone"
                label="Telefon"
                required
                type="tel"
                autoComplete="tel"
                inputMode="tel"
                placeholder="+90 500 000 00 00"
                error={errors.phone?.message}
                {...register('phone')}
              />
              <TextField
                id="company"
                label="Şirket / işletme adı"
                optional
                autoComplete="organization"
                placeholder="Şirket adı"
                error={errors.company?.message}
                {...register('company')}
              />
            </div>
          </div>
        )}
      </m.div>

      {/* Actions: sticky on mobile so the primary action is always reachable */}
      <div
        className={cn(
          'mt-8 flex items-center gap-3 border-t border-home-border bg-home-bg/95 pt-4 backdrop-blur',
          'max-sm:sticky max-sm:bottom-0 max-sm:-mx-6 max-sm:px-6 max-sm:pb-4',
        )}
      >
        {step > 0 && (
          <HomeButton type="button" variant="secondary" onClick={goBack} disabled={loading} className="min-h-[48px]">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Geri
          </HomeButton>
        )}
        {isLast ? (
          <HomeButton type="submit" variant="primary" disabled={loading} className="min-h-[48px] flex-1">
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Gönderiliyor...
              </>
            ) : (
              'Teklif talebini gönder'
            )}
          </HomeButton>
        ) : (
          <HomeButton type="submit" variant="primary" className="min-h-[48px] flex-1">
            Devam et
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </HomeButton>
        )}
      </div>

      {isLast && <LegalNoticeLink className="mt-4 text-home-text-muted" />}
    </form>
  );
}

type ChipRadioProps = React.InputHTMLAttributes<HTMLInputElement> & { label: string };

// Radio styled as a selectable chip. The native input stays in the tab order (sr-only), so arrow
// keys and focus rings work like any radio group.
function ChipRadio({ label, ...props }: ChipRadioProps) {
  return (
    <label className="relative cursor-pointer">
      <input type="radio" className="peer sr-only" {...props} />
      <span
        className={cn(
          'font-home-sans inline-flex min-h-[44px] items-center rounded-home-full border border-home-border-strong bg-home-bg px-4 text-[14px] text-home-fg transition-colors',
          'hover:border-home-fg',
          'peer-checked:border-home-fg peer-checked:bg-home-fg peer-checked:text-home-text-inverse',
          'peer-focus-visible:ring-2 peer-focus-visible:ring-home-primary peer-focus-visible:ring-offset-2',
        )}
      >
        {label}
      </span>
    </label>
  );
}

type TextFieldProps = React.InputHTMLAttributes<HTMLInputElement> & {
  id: string;
  label: string;
  error?: string;
  optional?: boolean;
};

function TextField({ id, label, error, optional, required, ...props }: TextFieldProps) {
  return (
    <div>
      <Label htmlFor={id} className="font-home-sans text-[15px] font-medium text-home-fg">
        {label}
        {optional && <span className="font-normal text-home-text-muted"> (isteğe bağlı)</span>}
      </Label>
      <Input
        id={id}
        className={cn(fieldClass, 'mt-2', error && 'border-red-500')}
        aria-required={required || undefined}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        {...props}
      />
      {error && (
        <p id={`${id}-error`} role="alert" className={errorClass}>
          {error}
        </p>
      )}
    </div>
  );
}
