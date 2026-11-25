"use server";
import { assertAdmin } from '@/lib/admin-guard';

import { prisma } from "@/lib/prisma";
import { revalidatePath, unstable_cache, updateTag } from "next/cache";

export interface FaqDraft {
  question: string;
  answer: string;
  page: string;
  sortOrder: number;
  isActive: boolean;
}

export interface AdminFaq {
  id: string;
  question: string;
  answer: string;
  page: string;
  sortOrder: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export async function getAdminFaqs(): Promise<AdminFaq[]> {
  await assertAdmin();
  const faqs = await prisma.fAQ.findMany({
    orderBy: [{ page: "asc" }, { sortOrder: "asc" }],
  });
  return (faqs as Array<{ id: string; question: string; answer: string; category: string; page: string; sortOrder: number; isActive: boolean; createdAt: Date; updatedAt: Date }>).map((f) => ({
    ...f,
    createdAt: f.createdAt.toISOString(),
    updatedAt: f.updatedAt.toISOString(),
  }));
}

// Public layout reads this per request: cached per page (tag "faqs"), refreshed
// by the admin write actions below.
const readFaqsByPage = unstable_cache(
  async (page: string): Promise<{ question: string; answer: string }[]> =>
    prisma.fAQ.findMany({
      where: {
        isActive: true,
        OR: [{ page }, { page: "global" }],
      },
      orderBy: { sortOrder: "asc" },
      select: { question: true, answer: true },
    }),
  ["faqs-by-page"],
  { tags: ["faqs"], revalidate: 300 },
);

export async function getFaqsByPage(
  page: string
): Promise<{ question: string; answer: string }[]> {
  return readFaqsByPage(page);
}

export async function createFaq(draft: FaqDraft): Promise<void> {
  await assertAdmin();
  await prisma.fAQ.create({ data: draft });
  updateTag("faqs");
  revalidatePath("/", "layout");
}

export async function updateFaq(id: string, draft: FaqDraft): Promise<void> {
  await assertAdmin();
  await prisma.fAQ.update({ where: { id }, data: draft });
  updateTag("faqs");
  revalidatePath("/", "layout");
}

export async function deleteFaq(id: string): Promise<void> {
  await assertAdmin();
  await prisma.fAQ.delete({ where: { id } });
  updateTag("faqs");
  revalidatePath("/", "layout");
}
