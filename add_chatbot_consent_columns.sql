-- SQL script to add chatbot consent tracking columns to User table
-- Run this script in your database manager to add the new columns
-- This script includes versions for different database systems

-- =============================================================================
-- FOR POSTGRESQL (recommended for Prisma)
-- =============================================================================
-- Add chatbotConsent column to User table
-- This column tracks user consent status: 'agreed', 'refused', or NULL (never opened chatbot)
ALTER TABLE "User" ADD COLUMN "chatbotConsent" TEXT;

-- Add chatbotConsentAt column to User table  
-- This column tracks when the user made their consent decision
ALTER TABLE "User" ADD COLUMN "chatbotConsentAt" TIMESTAMP(3);

-- Add comments to document the columns
COMMENT ON COLUMN "User"."chatbotConsent" IS 'Tracks user consent for AI chatbot usage: agreed, refused, or NULL for never opened';
COMMENT ON COLUMN "User"."chatbotConsentAt" IS 'Timestamp when user made their chatbot consent decision';

-- =============================================================================
-- FOR SQL SERVER (if using SQL Server)
-- =============================================================================
-- Uncomment these lines if using SQL Server instead:
-- ALTER TABLE [User] ADD [chatbotConsent] NVARCHAR(MAX) NULL;
-- ALTER TABLE [User] ADD [chatbotConsentAt] DATETIME2 NULL;

-- =============================================================================
-- FOR MYSQL (if using MySQL)
-- =============================================================================
-- Uncomment these lines if using MySQL instead:
-- ALTER TABLE `User` ADD COLUMN `chatbotConsent` TEXT NULL;
-- ALTER TABLE `User` ADD COLUMN `chatbotConsentAt` DATETIME(3) NULL;

-- =============================================================================
-- VERIFICATION QUERY
-- =============================================================================
-- Verify the columns were added successfully
SELECT column_name, data_type, is_nullable 
FROM information_schema.columns 
WHERE table_name = 'User' 
  AND column_name IN ('chatbotConsent', 'chatbotConsentAt');
