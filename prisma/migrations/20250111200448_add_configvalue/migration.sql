-- AlterTable
ALTER TABLE "surveys" ADD COLUMN     "allergie" TEXT,
ADD COLUMN     "unit_poids" TEXT,
ADD COLUMN     "unit_taille" TEXT;

-- CreateTable
CREATE TABLE "ConfigValue" (
    "id" SERIAL NOT NULL,
    "key" TEXT NOT NULL,
    "language" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "description" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ConfigValue_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Language" (
    "id" SERIAL NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Language_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ConfigValue_key_language_key" ON "ConfigValue"("key", "language");

-- CreateIndex
CREATE UNIQUE INDEX "Language_code_key" ON "Language"("code");
