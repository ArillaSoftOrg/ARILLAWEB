import { COMPANY_CONTACT, whatsappUrl } from '@/lib/constants/company';
import { SITE_URL } from '@/lib/constants';

/**
 * Every transactional e-mail the site can send. Pure functions: data in, {subject, html, text} out,
 * so the admin preview page and the real senders render exactly the same markup.
 *
 * Two audiences:
 *  - 'team'    : notification to Arillasoft, Reply-To is the visitor.
 *  - 'visitor' : confirmation to the person who submitted a contact / quote / appointment / design form.
 *  - 'applicant': confirmation to a job applicant (own switch, no phone number in the footer).
 */

export type MailAudience = 'team' | 'visitor' | 'applicant';

export type BuiltMail = {
  audience: MailAudience;
  subject: string;
  html: string;
  text: string;
  replyTo?: string;
  attachments?: { filename: string; content: string }[];
};

type Row = { label: string; value?: string | null };
type Cta = { label: string; href: string };

type Spec = {
  audience: MailAudience;
  subject: string;
  preheader: string;
  title: string;
  intro?: string;
  rows?: Row[];
  /** Longer free text (the visitor's message) shown in its own block. */
  quote?: { label: string; value?: string | null };
  steps?: string[];
  ctas?: Cta[];
  footer?: string;
  replyTo?: string;
};

const INK = '#101010';
const LIME = '#C7F36B';
const MUTED = '#60605C';
const BORDER = '#E8E7E3';

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const filled = (v?: string | null): v is string => !!v && v.trim().length > 0;

/** Turkish mobile numbers -> wa.me digits ("0542…", "+90 542…", "542…" all become "90542…"). */
export function whatsappDigits(phone: string): string | null {
  const d = phone.replace(/\D/g, '');
  if (d.length === 10 && d.startsWith('5')) return `90${d}`;
  if (d.length === 11 && d.startsWith('05')) return `9${d}`;
  if (d.length === 12 && d.startsWith('905')) return d;
  return null;
}

function render(spec: Spec): BuiltMail {
  const rows = (spec.rows ?? []).filter((r) => filled(r.value));
  const rowsHtml = rows
    .map(
      (r) =>
        `<tr><td style="padding:9px 14px 9px 0;color:${MUTED};font-size:13px;vertical-align:top;white-space:nowrap;border-bottom:1px solid ${BORDER}">${escapeHtml(r.label)}</td>` +
        `<td style="padding:9px 0;color:${INK};font-size:14px;line-height:1.5;border-bottom:1px solid ${BORDER};white-space:pre-wrap">${escapeHtml(r.value as string)}</td></tr>`
    )
    .join('');

  const quoteHtml = filled(spec.quote?.value)
    ? `<p style="margin:20px 0 6px;color:${MUTED};font-size:13px">${escapeHtml(spec.quote!.label)}</p>` +
      `<div style="background:#F7F7F7;border-left:3px solid ${LIME};border-radius:6px;padding:14px 16px;color:${INK};font-size:14px;line-height:1.6;white-space:pre-wrap">${escapeHtml(spec.quote!.value as string)}</div>`
    : '';

  const stepsHtml = spec.steps?.length
    ? `<p style="margin:24px 0 8px;color:${INK};font-size:14px;font-weight:700">Sonraki adımlar</p>` +
      `<ol style="margin:0;padding-left:20px;color:${INK};font-size:14px;line-height:1.7">${spec.steps
        .map((s) => `<li>${escapeHtml(s)}</li>`)
        .join('')}</ol>`
    : '';

  const ctasHtml = spec.ctas?.length
    ? `<div style="margin:28px 0 4px">${spec.ctas
        .map((c, i) =>
          i === 0
            ? `<a href="${escapeHtml(c.href)}" style="display:inline-block;background:${INK};color:#ffffff;text-decoration:none;font-size:14px;font-weight:700;padding:12px 22px;border-radius:999px;margin:0 8px 8px 0">${escapeHtml(c.label)}</a>`
            : `<a href="${escapeHtml(c.href)}" style="display:inline-block;background:#ffffff;color:${INK};text-decoration:none;font-size:14px;font-weight:600;padding:11px 20px;border:1px solid ${INK};border-radius:999px;margin:0 8px 8px 0">${escapeHtml(c.label)}</a>`
        )
        .join('')}</div>`
    : '';

  const footer =
    spec.footer ??
    (spec.audience === 'visitor'
      ? `Arillasoft · ${COMPANY_CONTACT.location} · ${COMPANY_CONTACT.email} · ${COMPANY_CONTACT.phoneDisplay}. Bu e-postayı siz talep etmediyseniz yok sayabilirsiniz.`
      : spec.audience === 'applicant'
        ? `Arillasoft · ${COMPANY_CONTACT.location} · ${COMPANY_CONTACT.email}. Bu e-postayı siz talep etmediyseniz yok sayabilirsiniz.`
        : 'Arillasoft web sitesi otomatik bildirimi. Kayıt admin panelinde de görünür.');

  const html =
    `<!doctype html><html lang="tr"><body style="margin:0;padding:0;background:#F7F7F7">` +
    `<span style="display:none;max-height:0;overflow:hidden;opacity:0">${escapeHtml(spec.preheader)}</span>` +
    `<div style="font-family:Arial,Helvetica,sans-serif;max-width:600px;margin:0 auto;padding:24px 16px">` +
    `<div style="background:#ffffff;border:1px solid ${BORDER};border-radius:14px;overflow:hidden">` +
    `<div style="background:${INK};padding:16px 28px"><span style="color:${LIME};font-size:18px;font-weight:700;letter-spacing:-0.01em">Arillasoft</span></div>` +
    `<div style="height:4px;background:${LIME}"></div>` +
    `<div style="padding:28px">` +
    `<h1 style="font-size:22px;line-height:1.3;margin:0 0 12px;color:${INK}">${escapeHtml(spec.title)}</h1>` +
    (spec.intro ? `<p style="margin:0 0 20px;color:${INK};font-size:15px;line-height:1.6">${escapeHtml(spec.intro)}</p>` : '') +
    (rowsHtml ? `<table role="presentation" style="border-collapse:collapse;width:100%">${rowsHtml}</table>` : '') +
    quoteHtml +
    stepsHtml +
    ctasHtml +
    `</div></div>` +
    `<p style="margin:16px 8px 0;color:#858580;font-size:12px;line-height:1.6;text-align:center">${escapeHtml(footer)}</p>` +
    `</div></body></html>`;

  const text = [
    spec.title,
    spec.intro,
    rows.map((r) => `${r.label}: ${r.value}`).join('\n'),
    filled(spec.quote?.value) ? `${spec.quote!.label}:\n${spec.quote!.value}` : '',
    spec.steps?.length ? `Sonraki adımlar:\n${spec.steps.map((s, i) => `${i + 1}. ${s}`).join('\n')}` : '',
    spec.ctas?.map((c) => `${c.label}: ${c.href}`).join('\n'),
    footer,
  ]
    .filter((p) => filled(p))
    .join('\n\n');

  return { audience: spec.audience, subject: spec.subject, html, text, replyTo: spec.replyTo };
}

/* ----------------------------------------------------------------------- helpers */

const adminLink = (path: string): Cta => ({ label: 'Admin panelinde aç', href: `${SITE_URL}/admin/${path}` });

function replyCta(email: string, subject: string): Cta {
  return { label: 'E-posta ile yanıtla', href: `mailto:${email}?subject=${encodeURIComponent(`Re: ${subject}`)}` };
}

function waCta(phone?: string | null): Cta[] {
  const digits = phone ? whatsappDigits(phone) : null;
  return digits ? [{ label: 'WhatsApp ile yaz', href: `https://wa.me/${digits}` }] : [];
}

const contactCtas: Cta[] = [
  { label: `Bizi arayın: ${COMPANY_CONTACT.phoneDisplay}`, href: `tel:${COMPANY_CONTACT.phone.replace(/\s/g, '')}` },
  { label: 'WhatsApp ile yazın', href: whatsappUrl('Merhaba, web sitenizden yazıyorum.') },
];

/* ----------------------------------------------------------------------- data shapes */

export type ContactData = { fullName: string; email: string; phone?: string | null; company?: string | null; subject: string; message: string };
export type QuoteData = { fullName: string; email: string; phone?: string | null; company?: string | null; summary: string };
export type AppointmentData = { name: string; email?: string | null; phone?: string | null; service: string; date: string; time: string; message?: string | null };
export type DesignData = { fullName: string; company: string; email?: string | null; phone?: string | null; message?: string | null; designCode: string; sector: string };
export type NewsletterData = { email: string };

export const CAREER_SUBJECT_PREFIX = 'Kariyer Başvurusu';
export const isCareerSubject = (subject: string) => subject.startsWith(CAREER_SUBJECT_PREFIX);
const careerPosition = (subject: string) => subject.split(':').slice(1).join(':').trim() || 'Genel başvuru';

/* ----------------------------------------------------------------------- templates */

export const mailTemplates = {
  contactTeam(d: ContactData): BuiltMail {
    return render({
      audience: 'team',
      subject: `Yeni mesaj: ${d.subject}`,
      preheader: `${d.fullName} iletişim formundan yazdı.`,
      title: 'Yeni iletişim mesajı',
      rows: [
        { label: 'Ad soyad', value: d.fullName },
        { label: 'E-posta', value: d.email },
        { label: 'Telefon', value: d.phone },
        { label: 'Şirket', value: d.company },
        { label: 'Konu', value: d.subject },
      ],
      quote: { label: 'Mesaj', value: d.message },
      ctas: [replyCta(d.email, d.subject), ...waCta(d.phone), adminLink('contact')],
      replyTo: d.email,
    });
  },

  contactVisitor(d: ContactData): BuiltMail {
    return render({
      audience: 'visitor',
      subject: 'Mesajınızı aldık',
      preheader: 'Mesajınız bize ulaştı, en kısa sürede dönüş yapacağız.',
      title: 'Mesajınızı aldık',
      intro: `Merhaba ${d.fullName}, mesajınız bize ulaştı. Genellikle 24 saat içinde e-posta veya telefonla dönüş yapıyoruz.`,
      rows: [{ label: 'Konu', value: d.subject }],
      quote: { label: 'Gönderdiğiniz mesaj', value: d.message },
      ctas: contactCtas,
      replyTo: COMPANY_CONTACT.email,
    });
  },

  quoteTeam(d: QuoteData): BuiltMail {
    return render({
      audience: 'team',
      subject: `Yeni teklif talebi: ${d.fullName}${d.company ? ` (${d.company})` : ''}`,
      preheader: `${d.fullName} teklif istedi.`,
      title: 'Yeni teklif talebi',
      rows: [
        { label: 'Ad soyad', value: d.fullName },
        { label: 'Şirket', value: d.company },
        { label: 'E-posta', value: d.email },
        { label: 'Telefon', value: d.phone },
      ],
      quote: { label: 'Talep', value: d.summary },
      ctas: [replyCta(d.email, 'Teklif talebiniz'), ...waCta(d.phone), adminLink('quotes')],
      replyTo: d.email,
    });
  },

  quoteVisitor(d: QuoteData): BuiltMail {
    return render({
      audience: 'visitor',
      subject: 'Teklif talebinizi aldık',
      preheader: '1-2 iş günü içinde size detaylı bir teklif ileteceğiz.',
      title: 'Teklif talebinizi aldık',
      intro: `Merhaba ${d.fullName}, talebiniz bize ulaştı. İhtiyacınızı inceleyip 1-2 iş günü içinde size detaylı bir teklif ileteceğiz.`,
      quote: { label: 'Talebiniz', value: d.summary },
      steps: [
        'Talebinizi inceleyip gerekirse size kısa sorular soracağız.',
        'Kapsam, süre ve bütçeyi içeren yazılı bir teklif hazırlayacağız.',
        'Teklifi birlikte gözden geçirip onayınızla projeye başlayacağız.',
      ],
      ctas: contactCtas,
      replyTo: COMPANY_CONTACT.email,
    });
  },

  appointmentTeam(d: AppointmentData): BuiltMail {
    const when = `${d.date} ${d.time}`;
    return render({
      audience: 'team',
      subject: `Yeni randevu talebi: ${when}`,
      preheader: `${d.name} ${when} için randevu istedi.`,
      title: 'Yeni randevu talebi',
      rows: [
        { label: 'Tarih / saat', value: when },
        { label: 'Hizmet', value: d.service },
        { label: 'Ad soyad', value: d.name },
        { label: 'Telefon', value: d.phone },
        { label: 'E-posta', value: d.email },
      ],
      quote: { label: 'Not', value: d.message },
      ctas: [
        ...(d.email ? [replyCta(d.email, `Randevu talebiniz (${when})`)] : []),
        ...waCta(d.phone),
        adminLink('appointments'),
      ],
      replyTo: d.email ?? undefined,
    });
  },

  appointmentVisitor(d: AppointmentData): BuiltMail {
    const when = `${d.date} ${d.time}`;
    return render({
      audience: 'visitor',
      subject: 'Randevu talebinizi aldık',
      preheader: `${when} için randevu talebiniz alındı.`,
      title: 'Randevu talebiniz alındı',
      intro: `Merhaba ${d.name}, randevu talebiniz bize ulaştı. Randevu henüz kesinleşmedi; onay için sizinle iletişime geçeceğiz.`,
      rows: [
        { label: 'Tarih / saat', value: when },
        { label: 'Hizmet', value: d.service },
        { label: 'Telefon', value: d.phone },
      ],
      quote: { label: 'Notunuz', value: d.message },
      steps: ['Ekibimiz talebinizi kontrol eder.', 'Onay veya alternatif saat için size dönüş yapılır.'],
      ctas: contactCtas,
      replyTo: COMPANY_CONTACT.email,
    });
  },

  designTeam(d: DesignData): BuiltMail {
    return render({
      audience: 'team',
      subject: `Yeni tasarım talebi: ${d.designCode}`,
      preheader: `${d.fullName} (${d.company}) ${d.designCode} tasarımını istedi.`,
      title: 'Yeni tasarım talebi',
      rows: [
        { label: 'Tasarım', value: d.designCode },
        { label: 'Sektör', value: d.sector },
        { label: 'Ad soyad', value: d.fullName },
        { label: 'Şirket', value: d.company },
        { label: 'Telefon', value: d.phone },
        { label: 'E-posta', value: d.email },
      ],
      quote: { label: 'Mesaj', value: d.message },
      ctas: [
        ...(d.email ? [replyCta(d.email, `${d.designCode} tasarımı hakkında`)] : []),
        ...waCta(d.phone),
        adminLink('design-inquiries'),
      ],
      replyTo: d.email ?? undefined,
    });
  },

  designVisitor(d: DesignData): BuiltMail {
    return render({
      audience: 'visitor',
      subject: 'Tasarım talebinizi aldık',
      preheader: `${d.designCode} kodlu tasarım için talebiniz alındı.`,
      title: 'Tasarım talebinizi aldık',
      intro: `Merhaba ${d.fullName}, ${d.designCode} kodlu tasarım için talebiniz bize ulaştı. İşletmenize uyarlama ve kapsam için en kısa sürede sizinle iletişime geçeceğiz.`,
      rows: [
        { label: 'Tasarım', value: d.designCode },
        { label: 'Sektör', value: d.sector },
      ],
      ctas: contactCtas,
      replyTo: COMPANY_CONTACT.email,
    });
  },

  careerTeam(d: ContactData): BuiltMail {
    const position = careerPosition(d.subject);
    return render({
      audience: 'team',
      subject: `Yeni iş başvurusu: ${position} · ${d.fullName}`,
      preheader: `${d.fullName}, ${position} için başvurdu.`,
      title: 'Yeni iş başvurusu',
      rows: [
        { label: 'Pozisyon', value: position },
        { label: 'Ad soyad', value: d.fullName },
        { label: 'E-posta', value: d.email },
        { label: 'Telefon', value: d.phone },
      ],
      quote: { label: 'Başvuru', value: d.message },
      ctas: [replyCta(d.email, `${position} başvurunuz`), ...waCta(d.phone), adminLink('contact')],
      replyTo: d.email,
    });
  },

  careerApplicant(d: ContactData): BuiltMail {
    const position = careerPosition(d.subject);
    return render({
      audience: 'applicant',
      subject: 'Başvurunuzu aldık',
      preheader: `${position} başvurunuz alındı.`,
      title: 'Başvurunuzu aldık',
      intro: `Merhaba ${d.fullName}, ${position} başvurunuz bize ulaştı. Başvurunuzu inceleyip uygun olursa e-posta veya telefonla sizinle iletişime geçeceğiz.`,
      rows: [{ label: 'Pozisyon', value: position }],
      steps: [
        'Ekibimiz başvurunuzu ve paylaştığınız bağlantıları inceler.',
        'Uygun görülürse ilk görüşme için sizinle iletişime geçilir.',
      ],
      replyTo: COMPANY_CONTACT.email,
    });
  },

  newsletterWelcome(d: NewsletterData): BuiltMail {
    return render({
      audience: 'visitor',
      subject: 'Bültenimize hoş geldiniz',
      preheader: 'Arillasoft bültenine abone oldunuz.',
      title: 'Bültene abone oldunuz',
      intro: `${d.email} adresiyle Arillasoft bültenine abone oldunuz. Yeni projeler, hizmet güncellemeleri ve blog yazıları e-posta kutunuza gelecek. Abonelikten çıkmak için bu e-postayı "çıkmak istiyorum" diyerek yanıtlamanız yeterli.`,
      ctas: [{ label: 'Blog yazılarını oku', href: `${SITE_URL}/tr/kurumsal/blog` }],
      replyTo: COMPANY_CONTACT.email,
    });
  },
};

/* ----------------------------------------------------------------------- admin preview */

const sampleContact: ContactData = {
  fullName: 'Ayşe Yılmaz',
  email: 'ayse@ornek.com',
  phone: '0542 111 22 33',
  company: 'Örnek Kafe',
  subject: 'Dijital menü hakkında bilgi',
  message: 'Merhaba,\n3 şubemiz için QR menü sistemi kurmak istiyoruz. Fiyat ve kurulum süresi hakkında bilgi alabilir miyiz?',
};

export const MAIL_PREVIEWS: { key: string; label: string; build: () => BuiltMail }[] = [
  { key: 'contactTeam', label: 'İletişim · ekibe bildirim', build: () => mailTemplates.contactTeam(sampleContact) },
  { key: 'contactVisitor', label: 'İletişim · ziyaretçiye onay', build: () => mailTemplates.contactVisitor(sampleContact) },
  {
    key: 'quoteTeam',
    label: 'Teklif · ekibe bildirim',
    build: () => mailTemplates.quoteTeam({ ...sampleContact, summary: '[QR Menü Sistemi] 3 şubeli kafe zinciri için kurulum ve eğitim.' }),
  },
  {
    key: 'quoteVisitor',
    label: 'Teklif · ziyaretçiye onay',
    build: () => mailTemplates.quoteVisitor({ ...sampleContact, summary: '[QR Menü Sistemi] 3 şubeli kafe zinciri için kurulum ve eğitim.' }),
  },
  {
    key: 'appointmentTeam',
    label: 'Randevu · ekibe bildirim',
    build: () => mailTemplates.appointmentTeam({ name: 'Ayşe Yılmaz', email: 'ayse@ornek.com', phone: '0542 111 22 33', service: 'Tanışma görüşmesi', date: '2026-12-03', time: '14:00', message: 'Online görüşmeyi tercih ederim.' }),
  },
  {
    key: 'appointmentVisitor',
    label: 'Randevu · ziyaretçiye onay',
    build: () => mailTemplates.appointmentVisitor({ name: 'Ayşe Yılmaz', email: 'ayse@ornek.com', phone: '0542 111 22 33', service: 'Tanışma görüşmesi', date: '2026-12-03', time: '14:00', message: 'Online görüşmeyi tercih ederim.' }),
  },
  {
    key: 'designTeam',
    label: 'Tasarım talebi · ekibe bildirim',
    build: () => mailTemplates.designTeam({ fullName: 'Ayşe Yılmaz', company: 'Örnek Kafe', email: 'ayse@ornek.com', phone: '0542 111 22 33', message: 'Bu tasarımı logomuza göre uyarlayabilir misiniz?', designCode: 'CAFE-03', sector: 'Kafe & Restoran' }),
  },
  {
    key: 'designVisitor',
    label: 'Tasarım talebi · ziyaretçiye onay',
    build: () => mailTemplates.designVisitor({ fullName: 'Ayşe Yılmaz', company: 'Örnek Kafe', email: 'ayse@ornek.com', designCode: 'CAFE-03', sector: 'Kafe & Restoran' }),
  },
  {
    key: 'careerTeam',
    label: 'İş başvurusu · ekibe bildirim',
    build: () => mailTemplates.careerTeam({ ...sampleContact, subject: `${CAREER_SUBJECT_PREFIX}: Frontend Developer (React/Next.js)`, message: 'Pozisyon: Frontend Developer (React/Next.js)\nPortfolyo / LinkedIn / GitHub: https://github.com/ornek\n\n4 yıldır React ile ürün geliştiriyorum.' }),
  },
  {
    key: 'careerApplicant',
    label: 'İş başvurusu · başvurana onay',
    build: () => mailTemplates.careerApplicant({ ...sampleContact, subject: `${CAREER_SUBJECT_PREFIX}: Frontend Developer (React/Next.js)` }),
  },
  { key: 'newsletterWelcome', label: 'Bülten · karşılama', build: () => mailTemplates.newsletterWelcome({ email: 'ayse@ornek.com' }) },
];
