-- Create the DocumentType enum
CREATE TYPE "DocumentType" AS ENUM (
  'MEDICAL_REPORTS',
  'PRESCRIPTIONS', 
  'MEDICAL_IMAGING',
  'LAB_RESULTS',
  'MEDICAL_CERTIFICATES',
  'MEDICAL_BILLS',
  'IMMUNIZATION_RECORDS',
  'REFERRAL_LETTERS',
  'OTHER_DOCUMENTS'
);

-- Create UserDocument table
CREATE TABLE "UserDocument" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "originalFilename" TEXT NOT NULL,
    "savedFilename" TEXT NOT NULL,
    "filePath" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "documentType" "DocumentType" NOT NULL DEFAULT 'OTHER_DOCUMENTS',
    "fileType" TEXT NOT NULL,
    "fileSize" INTEGER NOT NULL,
    "uploadDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "filePassword" TEXT,
    "metadata" JSONB,

    CONSTRAINT "UserDocument_pkey" PRIMARY KEY ("id")
);

-- Create indexes
CREATE INDEX "UserDocument_userId_idx" ON "UserDocument"("userId");
CREATE INDEX "UserDocument_userId_documentType_idx" ON "UserDocument"("userId", "documentType");
CREATE INDEX "UserDocument_userId_uploadDate_idx" ON "UserDocument"("userId", "uploadDate");

-- Add foreign key constraint
ALTER TABLE "UserDocument" ADD CONSTRAINT "UserDocument_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
