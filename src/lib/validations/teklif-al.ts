import { z } from 'zod';

export const SOLUTION_VALUES = [
  'QR_MENU',
  'RANDEVU_SISTEMI',
  'KUAFOR_RANDEVU',
  'KLINIK_RANDEVU',
  'GUZELLIK_RANDEVU',
  'WEB_GELISTIRME',
  'MOBIL_UYGULAMA',
  'OZEL_YAZILIM',
] as const;

// Same values as the Prisma `BudgetRange` enum / `quoteSchema`, so a short-form lead stores the
// visitor's real answer instead of a constant.
export const BUDGET_VALUES = [
  'UNDER_10K',
  'RANGE_10K_25K',
  'RANGE_25K_50K',
  'RANGE_50K_100K',
  'ABOVE_100K',
  'UNDECIDED',
] as const;

// Stored as free text in `deliveryExpectation` (no schema change needed).
export const TIMELINE_VALUES = ['ASAP', 'ONE_THREE_MONTHS', 'THREE_SIX_MONTHS', 'FLEXIBLE'] as const;

export const SOLUTION_LABELS: Record<(typeof SOLUTION_VALUES)[number], string> = {
  QR_MENU: 'QR Menü Sistemi',
  RANDEVU_SISTEMI: 'Online Randevu Sistemi',
  KUAFOR_RANDEVU: 'Kuaför Randevu Sistemi',
  KLINIK_RANDEVU: 'Klinik Randevu Sistemi',
  GUZELLIK_RANDEVU: 'Güzellik Merkezi Randevu Sistemi',
  // Display label only: the API keeps its own label ("Web Geliştirme") in SOLUTION_MAP.
  WEB_GELISTIRME: 'Web Tasarımı ve Geliştirme',
  MOBIL_UYGULAMA: 'Mobil Uygulama',
  OZEL_YAZILIM: 'Özel Yazılım',
};

export const BUDGET_LABELS: Record<(typeof BUDGET_VALUES)[number], string> = {
  UNDER_10K: '10.000 ₺ altı',
  RANGE_10K_25K: '10.000 – 25.000 ₺',
  RANGE_25K_50K: '25.000 – 50.000 ₺',
  RANGE_50K_100K: '50.000 – 100.000 ₺',
  ABOVE_100K: '100.000 ₺ üzeri',
  UNDECIDED: 'Henüz belli değil',
};

export const TIMELINE_LABELS: Record<(typeof TIMELINE_VALUES)[number], string> = {
  ASAP: 'En kısa sürede',
  ONE_THREE_MONTHS: '1 – 3 ay içinde',
  THREE_SIX_MONTHS: '3 – 6 ay içinde',
  FLEXIBLE: 'Esnek / henüz belli değil',
};

export const teklifAlSchema = z.object({
  fullName: z.string().trim().min(2, 'Ad soyad en az 2 karakter olmalıdır').max(100),
  email: z.string().trim().email('Geçerli bir e-posta adresi girin'),
  phone: z
    .string()
    .trim()
    .min(10, 'Geçerli bir telefon numarası girin')
    .max(20, 'Geçerli bir telefon numarası girin')
    .regex(/^[+()\d\s-]+$/, 'Telefon yalnızca rakam, boşluk, + ve - içerebilir'),
  // Optional: individuals and small shops should not be blocked by this field.
  company: z.string().trim().max(100).optional(),
  solution: z.enum(SOLUTION_VALUES, { message: 'Lütfen ilgilenilen çözümü seçiniz' }),
  // Optional on the server so a cached older client (without these fields) still works.
  budgetRange: z.enum(BUDGET_VALUES).optional(),
  timeline: z.enum(TIMELINE_VALUES).optional(),
  message: z
    .string()
    .trim()
    .max(2000, 'Mesaj en fazla 2000 karakter olabilir')
    .optional()
    .refine((v) => !v || v.length >= 10, 'Mesaj en az 10 karakter olmalıdır (ya da boş bırakın)'),
});

export type TeklifAlFormValues = z.infer<typeof teklifAlSchema>;
