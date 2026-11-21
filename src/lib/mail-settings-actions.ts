'use server';

import { revalidatePath } from 'next/cache';
import { assertAdmin } from '@/lib/admin-guard';
import { prisma } from '@/lib/prisma';
import { mailIsConfigured } from '@/lib/mail';
import { MAIL_PREVIEWS } from '@/lib/mail-templates';

export type MailSettingsData = {
  teamNotifications: boolean;
  visitorConfirmations: boolean;
  applicantConfirmations: boolean;
  configured: boolean;
  notifyEmail: string;
  /** False when the MailSetting table is missing (migration not applied yet). */
  tableReady: boolean;
};

export async function getMailSettings(): Promise<MailSettingsData> {
  await assertAdmin();
  const base = {
    configured: mailIsConfigured(),
    notifyEmail: process.env.NOTIFY_EMAIL || 'arillasoft@gmail.com',
  };
  try {
    const row = await prisma.mailSetting.findFirst();
    return {
      ...base,
      teamNotifications: row?.teamNotifications === true,
      visitorConfirmations: row?.visitorConfirmations === true,
      applicantConfirmations: row?.applicantConfirmations === true,
      tableReady: true,
    };
  } catch {
    return {
      ...base,
      teamNotifications: false,
      visitorConfirmations: false,
      applicantConfirmations: false,
      tableReady: false,
    };
  }
}

export async function updateMailSettings(data: {
  teamNotifications: boolean;
  visitorConfirmations: boolean;
  applicantConfirmations: boolean;
}): Promise<void> {
  await assertAdmin();
  const values = {
    teamNotifications: data.teamNotifications === true,
    visitorConfirmations: data.visitorConfirmations === true,
    applicantConfirmations: data.applicantConfirmations === true,
  };
  const existing = await prisma.mailSetting.findFirst();
  if (existing) await prisma.mailSetting.update({ where: { id: existing.id }, data: values });
  else await prisma.mailSetting.create({ data: values });
  revalidatePath('/admin/mail');
}

/** Rendered sample of every template. Nothing is sent. */
export async function getMailPreviews(): Promise<{ key: string; label: string; subject: string; html: string }[]> {
  await assertAdmin();
  return MAIL_PREVIEWS.map((p) => {
    const mail = p.build();
    return { key: p.key, label: p.label, subject: mail.subject, html: mail.html };
  });
}
