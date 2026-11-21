"use server";
import { assertAdmin } from '@/lib/admin-guard';

import { prisma } from "@/lib/prisma";

export async function getDesignInquiries() {
  await assertAdmin();
  return prisma.designInquiry.findMany({
    include: {
      project: {
        select: {
          title: true,
          slug: true,
          category: { select: { slug: true } },
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });
}

export async function markDesignInquiryRead(id: string, isRead = true) {
  await assertAdmin();
  return prisma.designInquiry.update({
    where: { id },
    data: { isRead },
  });
}
