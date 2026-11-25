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

export type PublicFaq = { page: string; question: string; answer: string };

// Every active FAQ in one cached query (tag "faqs"), ordered by sortOrder. The public
// layout is prerendered once for all paths, so it hands this list to the client chrome,
// which picks `page === <current page> || page === "global"`.
const readAllActiveFaqs = unstable_cache(
  async (): Promise<PublicFaq[]> =>
    prisma.fAQ.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
      select: { page: true, question: true, answer: true },
    }),
  ["faqs-all-active"],
  { tags: ["faqs"], revalidate: 300 },
);

export async function getAllActiveFaqs(): Promise<PublicFaq[]> {
  return readAllActiveFaqs();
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
