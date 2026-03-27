# Database Setup and Migration Guide

## For Team Members Setting Up the Project

If you encounter errors related to `chatbotConsent` or `chatbotConsentAt` columns, your database schema needs to be updated.

## Quick Schema Check

Run this command to check if your database is compatible:

```bash
npx tsx scripts/check-database-schema.ts
```

## Manual Database Update

If the check fails, you need to add the missing columns:

### Option 1: Use the SQL Script (Recommended)

1. Open your database management tool (pgAdmin, DBeaver, etc.)
2. Connect to your database
3. Run the SQL script: `add_chatbot_consent_columns.sql`

### Option 2: Run SQL Commands Directly

Execute these SQL commands in your database:

```sql
-- Add chatbot consent tracking columns
ALTER TABLE "User" ADD COLUMN "chatbotConsent" TEXT;
ALTER TABLE "User" ADD COLUMN "chatbotConsentAt" TIMESTAMP(3);

-- Add helpful comments
COMMENT ON COLUMN "User"."chatbotConsent" IS 'Tracks user consent for AI chatbot usage: agreed, refused, or NULL for never opened';
COMMENT ON COLUMN "User"."chatbotConsentAt" IS 'Timestamp when user made their chatbot consent decision';
```

### Option 3: Use Prisma Schema Push (Development Only)

**⚠️ WARNING: This will modify your database schema directly**

```bash
npx prisma db push
```

This command will:
- Compare your Prisma schema with your database
- Apply any missing changes
- Generate the Prisma client

## Column Details

- `chatbotConsent`: TEXT (nullable)
  - `null`: User has never opened the chatbot
  - `"agreed"`: User accepted the chatbot terms
  - `"refused"`: User declined the chatbot terms

- `chatbotConsentAt`: TIMESTAMP(3) (nullable)
  - Records when the user made their consent decision
  - `null` if user has never made a decision

## Verification

After updating your database, verify the changes:

```bash
# Check if columns exist
npx tsx scripts/check-database-schema.ts

# Or manually check in your database tool
SELECT column_name, data_type, is_nullable 
FROM information_schema.columns 
WHERE table_name = 'User' 
AND column_name IN ('chatbotConsent', 'chatbotConsentAt');
```

## Production Deployment

For production environments, always:

1. **Backup your database first**
2. **Test the migration on a staging environment**
3. **Use proper database migration tools**
4. **Coordinate with your team before applying changes**

## Troubleshooting

### Error: "Unknown field `chatbotConsent`"
- Your database schema is outdated
- Follow the manual update steps above

### Error: "Column already exists"
- Your database already has the columns
- Run the schema check to verify compatibility

### Error: "Database connection failed"
- Check your `DATABASE_URL` in `.env`
- Ensure the database server is running
- Verify your connection credentials

## Environment-Specific Notes

- **Development**: Use `npx prisma db push` for quick iteration
- **Staging**: Use proper migration files and testing
- **Production**: Always use vetted migration scripts with backups
