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
  ChevronDown,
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
import { createEventId, isRecordedSubmission, isSubmissionSuccess, trackFunnel, trackLead, metaCapiFields } from '@/lib/analytics/lead';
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

// Logical grouping of the same eight solutions. Web design leads (first, full width).
const SOLUTION_GROUPS: { id: 'web' | 'sector'; title: string; values: readonly Solution[] }[] = [
  { id: 'web', title: 'Web ve yazılım', values: ['WEB_GELISTIRME', 'MOBIL_UYGULAMA', 'OZEL_YAZILIM'] },
  {
    id: 'sector',
    title: 'Sektörel hazır çözümler',
    values: ['QR_MENU', 'RANDEVU_SISTEMI', 'KUAFOR_RANDEVU', 'KLINIK_RANDEVU', 'GUZELLIK_RANDEVU'],
  },
];

// Sub-line for the lead card (mirrors the services page copy).
const SOLUTION_HINTS: Partial<Record<Solution, string>> = {
  WEB_GELISTIRME: 'Kurumsal site, e-ticaret, açılış sayfası',
};

// Optional quick questions per solution. Answers stay on the client and are written into the
// existing `message` field on submit, so the API contract does not change. Ids are unique per
// group; labels are what the team reads in the request.
type DetailQuestion = { id: string; label: string; options: readonly string[] };

const SECTOR_QUESTIONS: DetailQuestion[] = [
  { id: 'sec_branches', label: 'Şube sayısı', options: ['1', '2-5', '6 ve üzeri'] },
  { id: 'sec_system', label: 'Mevcut sistem', options: ['Kullanıyorum', 'Kullanmıyorum'] },
];

const DETAIL_QUESTIONS: Record<Solution, DetailQuestion[]> = {
  WEB_GELISTIRME: [
    { id: 'web_type', label: 'Proje türü', options: ['Kurumsal site', 'E-ticaret', 'Açılış sayfası', 'Mevcut siteyi yenileme'] },
    { id: 'web_existing', label: 'Mevcut web siteniz', options: ['Var', 'Yok'] },
  ],
  MOBIL_UYGULAMA: [
    { id: 'mob_platform', label: 'Platform', options: ['iOS', 'Android', 'iOS ve Android'] },
    { id: 'mob_stage', label: 'Proje aşaması', options: ['Fikir aşamasında', 'Tasarımı hazır', 'Mevcut uygulamayı geliştirme'] },
  ],
  OZEL_YAZILIM: [
    { id: 'cus_type', label: 'Yazılım türü', options: ['Yönetim paneli', 'Entegrasyon / otomasyon', 'Mevcut sistemi geliştirme', 'Diğer'] },
  ],
  QR_MENU: SECTOR_QUESTIONS,
  RANDEVU_SISTEMI: SECTOR_QUESTIONS,
  KUAFOR_RANDEVU: SECTOR_QUESTIONS,
  KLINIK_RANDEVU: SECTOR_QUESTIONS,
  GUZELLIK_RANDEVU: SECTOR_QUESTIONS,
};

const MESSAGE_MAX = 2000;

/** Quick-question answers (only those that apply to the chosen solution) + the free text. */
function buildMessage(solution: Solution, details: Record<string, string>, freeText?: string): string | undefined {
  const lines = DETAIL_QUESTIONS[solution].flatMap((q) => (details[q.id] ? [`${q.label}: ${details[q.id]}`] : []));
  const head = lines.join('\n');
  const room = MESSAGE_MAX - head.length - (head ? 2 : 0);
  const free = (freeText ?? '').trim().slice(0, Math.max(room, 0));
  const out = [head, free].filter(Boolean).join('\n\n');
  return out || undefined;
}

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

const CONTACT_FIELD_LABELS = {
  fullName: 'Ad soyad',
  email: 'E-posta',
  phone: 'Telefon',
  company: 'Şirket',
} as const;

const fieldClass = 'h-12 text-base';
const errorClass = 'font-home-sans mt-1.5 text-[13px] text-red-700';
const chipBase =
  'font-home-sans inline-flex min-h-[44px] items-center rounded-home-full border border-home-border-strong bg-home-bg px-4 text-[14px] text-home-fg transition-colors hover:border-home-fg';
const chipOn = 'border-home-fg bg-home-fg text-home-text-inverse';
const chipFocus = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-home-primary focus-visible:ring-offset-2';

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
  const [submittedSolution, setSubmittedSolution] = useState<Solution | null>(null);
  // Quick-question answers. They live here (not in the step markup), so going back and forth keeps them.
  const [details, setDetails] = useState<Record<string, string>>({});
  const { trap, fields } = useSpamTrap();
  const reduceMotion = useReducedMotion();
  const successRef = useRef<HTMLHeadingElement>(null);
  const stepRef = useRef<HTMLHeadingElement>(null);
  const didMount = useRef(false);
  // Synchronous in-flight guard: a state flag can lag behind a fast double click or Enter + click.
  const inFlight = useRef(false);

  const {
    register,
    handleSubmit,
    reset,
    trigger,
    control,
    formState: { errors, submitCount },
  } = useForm<TeklifAlFormValues>({
    resolver: zodResolver(teklifAlSchema),
    mode: 'onTouched',
    // Values of fields that are not on screen (other steps) are kept, so "Geri" never loses data.
    shouldUnregister: false,
    defaultValues: { ...BASE_DEFAULTS, solution: presetSolution },
  });

  const solution = useWatch({ control, name: 'solution' });
  const message = useWatch({ control, name: 'message' }) ?? '';
  const budgetRange = useWatch({ control, name: 'budgetRange' });
  const timeline = useWatch({ control, name: 'timeline' });
  const isLast = step === STEPS.length - 1;
  const loading = status === 'loading';
  const questions = solution ? DETAIL_QUESTIONS[solution] : [];
  const contactErrors = (Object.keys(CONTACT_FIELD_LABELS) as (keyof typeof CONTACT_FIELD_LABELS)[]).filter(
    (key) => errors[key],
  );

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

  // --- funnel tracking (no personal data; no-op without cookie consent) ---
  // Latest values for the pagehide handler, which must not re-subscribe on every keystroke.
  const funnel = useRef({ step, solution, started: false, abandonSent: false, done: false, contactTyped: false });
  useEffect(() => {
    funnel.current.step = step;
    funnel.current.solution = solution;
    funnel.current.done = status === 'success';
  }, [step, solution, status]);

  const trackStart = () => {
    if (funnel.current.started) return;
    funnel.current.started = true;
    trackFunnel('lead_form_start', {
      form_id: 'teklif_al',
      step: funnel.current.step + 1,
      step_name: STEPS[funnel.current.step].title,
      solution: funnel.current.solution,
    });
  };

  // Leaving the page after starting but before a confirmed submission (or a WhatsApp handoff)
  // counts as an abandon, once per page load. `pagehide` rather than `visibilitychange`, so
  // switching tabs and coming back to submit is not reported as abandoned.
  useEffect(() => {
    const onPageHide = () => {
      const f = funnel.current;
      if (!f.started || f.done || f.abandonSent) return;
      f.abandonSent = true;
      trackFunnel('lead_form_abandon', {
        form_id: 'teklif_al',
        step: f.step + 1,
        step_name: STEPS[f.step].title,
        solution: f.solution,
        reached_contact: f.contactTyped,
      });
    };
    window.addEventListener('pagehide', onPageHide);
    return () => window.removeEventListener('pagehide', onPageHide);
  }, []);

  const goNext = async () => {
    const ok = await trigger(STEP_FIELDS[step], { shouldFocus: true });
    if (!ok) return;
    trackStart();
    const nextStep = Math.min(step + 1, STEPS.length - 1);
    trackFunnel('lead_form_step', {
      form_id: 'teklif_al',
      step: nextStep + 1,
      step_name: STEPS[nextStep].title,
      solution: solution,
    });
    setDirection(1);
    setStep(nextStep);
  };

  // Text the visitor sends themselves from the WhatsApp handoff: the choices made so far.
  const whatsappContinueText = () => {
    const parts = ['Merhaba, teklif almak istiyorum.'];
    if (solution) {
      parts.push(`İlgilendiğim çözüm: ${SOLUTION_LABELS[solution]}`);
      const extra = buildMessage(solution, details, undefined);
      if (extra) parts.push(extra);
    }
    return parts.join('\n');
  };

  const goBack = () => {
    setDirection(-1);
    setStep((s) => Math.max(s - 1, 0));
  };

  const toggleDetail = (id: string, value: string) => {
    trackStart();
    setDetails((current) => {
      const next = { ...current };
      if (next[id] === value) delete next[id];
      else next[id] = value;
      return next;
    });
  };

  const onSubmit = async (data: TeklifAlFormValues) => {
    // A second submit while one is in flight (double click, Enter + click) is ignored.
    if (inFlight.current) return;
    inFlight.current = true;
    setStatus('loading');
    setErrorMessage('');
    const eventId = createEventId();
    try {
      const res = await fetch('/api/quote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...data,
          message: buildMessage(data.solution, details, data.message),
          ...fields(),
          ...metaCapiFields(eventId),
        }),
      });
      const body: unknown = await res.json().catch(() => null);
      if (!isSubmissionSuccess(res.status, body)) {
        if (res.status === 429) {
          setErrorMessage('Kısa sürede çok fazla talep gönderildi. Lütfen biraz bekleyip tekrar deneyin ya da bize WhatsApp’tan yazın.');
        } else if (res.status === 400) {
          setErrorMessage('Girdiğiniz bilgilerde bir sorun var. Lütfen alanları kontrol edip tekrar deneyin.');
        } else {
          setErrorMessage('Talebiniz şu an gönderilemedi. Bilgileriniz korundu, tekrar deneyebilir ya da bize WhatsApp’tan yazabilirsiniz.');
        }
        setStatus('error');
        return;
      }
      // Conversion is recorded only after the server confirmed the request (docs/analytics-gtm.md).
      // A submission dropped as spam looks successful to the visitor but is not counted.
      if (isRecordedSubmission(res.status, body)) {
        trackLead({ form_id: 'teklif_al', event_id: eventId, solution: data.solution });
      }
      setSubmittedEmail(data.email);
      setSubmittedSolution(data.solution);
      setStatus('success');
    } catch {
      setErrorMessage('Bağlantı kurulamadı. Bilgileriniz korundu; internetinizi kontrol edip tekrar deneyin.');
      setStatus('error');
    } finally {
      inFlight.current = false;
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
    setDetails({});
    setSubmittedSolution(null);
    funnel.current = { ...funnel.current, started: false, abandonSent: false, contactTyped: false };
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
        {submittedSolution && (
          <p className="font-home-sans mx-auto mt-3 inline-flex rounded-home-full bg-home-surface px-4 py-1.5 text-[14px] text-home-text-secondary">
            Seçilen çözüm:&nbsp;
            <strong className="font-semibold text-home-fg">{SOLUTION_LABELS[submittedSolution]}</strong>
          </p>
        )}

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
    <form
      onSubmit={onFormSubmit}
      onChange={(event) => {
        // First real interaction (not the pre-selected solution) starts the funnel. Only the
        // field NAME is inspected, never its value.
        trackStart();
        const target = event.target;
        if (target instanceof HTMLInputElement && ['fullName', 'email', 'phone', 'company'].includes(target.name)) {
          funnel.current.contactTyped = true;
        }
      }}
      noValidate
      aria-label="Teklif talep formu"
      aria-busy={loading}
    >
      {trap}

      {/* Progress */}
      <div className="mb-5">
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
        <div role="alert" className="mb-5 rounded-home-md border border-red-200 bg-red-50 px-4 py-3">
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-700" aria-hidden="true" />
            <div>
              <p className="font-home-sans text-sm text-red-800">{errorMessage}</p>
              <a
                href={whatsappUrl('Merhaba, teklif formunu gönderemedim. Yardımcı olabilir misiniz?')}
                target="_blank"
                rel="noopener noreferrer"
                className="font-home-sans mt-1.5 inline-flex items-center gap-1.5 text-sm font-semibold text-red-900 underline underline-offset-4 hover:no-underline"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                WhatsApp’tan yazın
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Fields are locked while the request is in flight; the values themselves are untouched. */}
      <fieldset disabled={loading} className="contents">
        <m.div key={step} {...motionProps}>
          <h3
            ref={stepRef}
            tabIndex={-1}
            className="font-home-sans mb-3 text-[20px] font-semibold leading-7 tracking-[-0.01em] text-home-fg outline-none sm:text-[22px]"
          >
            {STEPS[step].heading}
          </h3>

          {/* Step 1: solution, grouped */}
          {step === 0 && (
            <fieldset aria-describedby={errors.solution ? 'solution-error' : undefined}>
              <legend className="sr-only">İlgilendiğiniz çözüm</legend>
              <div className="space-y-3">
                {SOLUTION_GROUPS.map((group) => (
                  <div key={group.id}>
                    <p className="font-home-sans mb-2 text-[12px] font-semibold uppercase tracking-[0.06em] text-home-text-muted">
                      {group.title}
                    </p>
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      {group.values.map((value, index) => (
                        <SolutionCard
                          key={value}
                          value={value}
                          selected={solution === value}
                          hint={SOLUTION_HINTS[value]}
                          className={group.id === 'web' && index === 0 ? 'sm:col-span-2' : undefined}
                          {...register('solution')}
                        />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
              {errors.solution && (
                <p id="solution-error" role="alert" className={errorClass}>
                  {errors.solution.message}
                </p>
              )}
            </fieldset>
          )}

          {/* Step 2: details, shaped by the chosen solution. Nothing here is required. */}
          {step === 1 && (
            <div className="space-y-6">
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

              {questions.map((q) => (
                <fieldset key={q.id}>
                  <legend className="font-home-sans mb-2 text-[15px] font-medium text-home-fg">
                    {q.label} <span className="font-normal text-home-text-muted">(isteğe bağlı)</span>
                  </legend>
                  <div className="flex flex-wrap gap-2">
                    {q.options.map((option) => (
                      <button
                        key={option}
                        type="button"
                        aria-pressed={details[q.id] === option}
                        onClick={() => toggleDetail(q.id, option)}
                        className={cn(chipBase, chipFocus, details[q.id] === option && chipOn)}
                      >
                        {option}
                      </button>
                    ))}
                  </div>
                </fieldset>
              ))}

              <div>
                <Label htmlFor="message" className="font-home-sans text-[15px] font-medium text-home-fg">
                  Eklemek istedikleriniz <span className="font-normal text-home-text-muted">(isteğe bağlı)</span>
                </Label>
                <Textarea
                  id="message"
                  rows={3}
                  maxLength={MESSAGE_MAX}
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
                  <span className="font-home-sans text-[12px] tabular-nums text-home-text-muted">
                    {message.length}/{MESSAGE_MAX}
                  </span>
                </div>
              </div>

              {/* Budget and timeline stay available (they qualify the lead) but out of the way. */}
              <details className="group rounded-home-md border border-home-border">
                <summary className="font-home-sans flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 [&::-webkit-details-marker]:hidden">
                  <span>
                    <span className="block text-[15px] font-medium text-home-fg">
                      Bütçe ve zamanlama <span className="font-normal text-home-text-muted">(isteğe bağlı)</span>
                    </span>
                    <span className="mt-0.5 block text-[13px] text-home-text-muted">
                      {BUDGET_LABELS[budgetRange ?? 'UNDECIDED']} · {TIMELINE_LABELS[timeline ?? 'FLEXIBLE']}
                    </span>
                  </span>
                  <ChevronDown
                    aria-hidden="true"
                    className="h-4 w-4 shrink-0 text-home-text-muted transition-transform duration-200 group-open:rotate-180"
                  />
                </summary>
                <div className="space-y-5 px-4 pb-4">
                  <fieldset>
                    <legend className="font-home-sans mb-2 text-[14px] font-medium text-home-fg">Tahmini bütçe</legend>
                    <div className="flex flex-wrap gap-2">
                      {BUDGET_VALUES.map((value) => (
                        <ChipRadio key={value} value={value} label={BUDGET_LABELS[value]} {...register('budgetRange')} />
                      ))}
                    </div>
                  </fieldset>
                  <fieldset>
                    <legend className="font-home-sans mb-2 text-[14px] font-medium text-home-fg">Ne zaman başlamak istersiniz?</legend>
                    <div className="flex flex-wrap gap-2">
                      {TIMELINE_VALUES.map((value) => (
                        <ChipRadio key={value} value={value} label={TIMELINE_LABELS[value]} {...register('timeline')} />
                      ))}
                    </div>
                  </fieldset>
                </div>
              </details>
            </div>
          )}

          {/* Step 3: contact */}
          {step === 2 && (
            <div className="space-y-5">
              {submitCount > 0 && contactErrors.length > 0 && (
                <div role="alert" className="rounded-home-md border border-red-200 bg-red-50 px-4 py-3">
                  <p className="font-home-sans text-sm font-medium text-red-800">
                    Lütfen şu alanları kontrol edin: {contactErrors.map((key) => CONTACT_FIELD_LABELS[key]).join(', ')}
                  </p>
                </div>
              )}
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
                  hint="Teklifi bu adrese göndereceğiz."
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
                  hint="Gerekirse WhatsApp veya telefonla ulaşırız."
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
      </fieldset>

      {/* Actions: sticky on mobile so the primary action is always reachable */}
      <div
        className={cn(
          'mt-5 flex items-center gap-3 border-t border-home-border bg-home-bg/95 pt-4 backdrop-blur',
          'max-sm:sticky max-sm:bottom-0 max-sm:-mx-5 max-sm:px-5 max-sm:pb-4',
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
            ) : status === 'error' ? (
              'Tekrar dene'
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

      {/* Handoff for visitors who would rather not fill in the rest: they choose to message us,
          with what they picked so far prefilled. Counted as contact_click, not as an abandon. */}
      {step > 0 && (
        <p className="font-home-sans mt-3 text-[13px] text-home-text-muted">
          Formu doldurmak istemiyor musunuz?{' '}
          <a
            href={whatsappUrl(whatsappContinueText())}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => {
              funnel.current.abandonSent = true;
            }}
            className="font-medium text-home-fg underline underline-offset-4 hover:no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-home-primary focus-visible:ring-offset-2"
          >
            WhatsApp’ta devam edin
          </a>
        </p>
      )}

      {isLast && <LegalNoticeLink className="mt-4 text-home-text-muted" />}
    </form>
  );
}

type SolutionCardProps = Omit<React.InputHTMLAttributes<HTMLInputElement>, 'value'> & {
  value: Solution;
  selected: boolean;
  hint?: string;
};

// Same card look as before (icon tile, ring on selection), tightened to fit the first viewport.
function SolutionCard({ value, selected, hint, className, ...props }: SolutionCardProps) {
  const Icon = SOLUTION_ICONS[value];
  return (
    <label className={cn('relative block cursor-pointer', className)}>
      <input type="radio" value={value} className="peer sr-only" {...props} />
      <span
        className={cn(
          'font-home-sans flex min-h-[52px] items-center gap-3 rounded-home-lg border bg-home-bg px-3.5 py-2 text-[15px] font-medium text-home-fg transition-colors',
          'border-home-border-strong hover:border-home-fg',
          'peer-checked:border-home-fg peer-checked:bg-home-primary-soft peer-checked:ring-1 peer-checked:ring-home-fg',
          'peer-focus-visible:ring-2 peer-focus-visible:ring-home-primary peer-focus-visible:ring-offset-2',
        )}
      >
        <span
          className={cn(
            'flex h-9 w-9 shrink-0 items-center justify-center rounded-home-md bg-home-surface',
            selected && 'bg-home-primary text-home-primary-foreground',
          )}
        >
          <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
        </span>
        <span>
          {SOLUTION_LABELS[value]}
          {hint && <span className="mt-0.5 block text-[13px] font-normal text-home-text-secondary">{hint}</span>}
        </span>
      </span>
    </label>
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
          chipBase,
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
  hint?: string;
  optional?: boolean;
};

function TextField({ id, label, error, hint, optional, required, ...props }: TextFieldProps) {
  // The hint is replaced by the error text, so only the one that is on screen is referenced.
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;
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
        aria-describedby={describedBy}
        {...props}
      />
      {hint && !error && (
        <p id={`${id}-hint`} className="font-home-sans mt-1.5 text-[13px] text-home-text-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} role="alert" className={errorClass}>
          {error}
        </p>
      )}
    </div>
  );
}
