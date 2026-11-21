-- CreateTable
CREATE TABLE "MailSetting" (
    "id" TEXT NOT NULL,
    "teamNotifications" BOOLEAN NOT NULL DEFAULT false,
    "visitorConfirmations" BOOLEAN NOT NULL DEFAULT false,
    "applicantConfirmations" BOOLEAN NOT NULL DEFAULT false,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MailSetting_pkey" PRIMARY KEY ("id")
);
