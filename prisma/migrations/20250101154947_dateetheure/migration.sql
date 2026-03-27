-- CreateEnum
CREATE TYPE "SurveyStatus" AS ENUM ('PENDING', 'IN_PROGRESS', 'COMPLETED', 'FAILED');

-- CreateEnum
CREATE TYPE "PaymentStatus" AS ENUM ('UNPAID', 'PAID', 'REFUNDED', 'FAILED');

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "name" TEXT,
    "email" TEXT NOT NULL,
    "emailVerified" TIMESTAMP(3),
    "image" TEXT,
    "sendgridContactId" TEXT,
    "passwordHash" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "surveys" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "survey_id" TEXT NOT NULL,
    "filename" TEXT,
    "filepassword" TEXT,
    "email" TEXT,
    "lang" TEXT NOT NULL DEFAULT 'fr',
    "prompt" TEXT,
    "header" TEXT,
    "footer" TEXT,
    "servertype" TEXT,
    "lastname" TEXT,
    "firstname" TEXT,
    "raison" TEXT,
    "sexe" TEXT,
    "age" INTEGER,
    "taille" INTEGER,
    "poids" INTEGER,
    "fume" TEXT,
    "alcool" TEXT,
    "physique" TEXT,
    "regime" TEXT,
    "antecedents_medicaux" TEXT,
    "medicament_en_cours" TEXT,
    "symptomes_actuels" TEXT,
    "result_diag" TEXT,
    "date_creation" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "url_file" TEXT,
    "url_file_result" TEXT,
    "json_data" TEXT,
    "debug_python" TEXT,
    "result_html" TEXT,
    "send_mail_feedback" BOOLEAN NOT NULL DEFAULT false,
    "session_id" TEXT,
    "status" "SurveyStatus" NOT NULL DEFAULT 'PENDING',
    "payment_status" "PaymentStatus" NOT NULL DEFAULT 'UNPAID',

    CONSTRAINT "surveys_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE INDEX "User_email_idx" ON "User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "surveys_survey_id_key" ON "surveys"("survey_id");

-- CreateIndex
CREATE INDEX "surveys_survey_id_idx" ON "surveys"("survey_id");

-- CreateIndex
CREATE INDEX "surveys_userId_idx" ON "surveys"("userId");

-- AddForeignKey
ALTER TABLE "surveys" ADD CONSTRAINT "surveys_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
