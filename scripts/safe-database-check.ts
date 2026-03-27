/**
 * Safe Database Check Script
 * Checks the current state of the database without making any destructive changes
 */

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient({
  log: ['query', 'info', 'warn', 'error'],
});

async function checkDatabaseSafely() {
  try {
    console.log('🔍 Checking database connection and state...');
    console.log('Database URL:', process.env.DATABASE_URL?.replace(/:[^:@]+@/, ':***@'));
    
    // Test basic connection
    console.log('\n📡 Testing database connection...');
    await prisma.$connect();
    console.log('✅ Database connection successful');

    // Check if tables exist by trying to count records
    console.log('\n📊 Checking table existence and data...');
    
    try {
      const userCount = await prisma.user.count();
      console.log(`✅ Users table exists with ${userCount} records`);
    } catch (e) {
      console.log('❌ Users table does not exist or is not accessible');
    }

    try {
      const profileCount = await prisma.profile.count();
      console.log(`✅ Profile table exists with ${profileCount} records`);
    } catch (e) {
      console.log('❌ Profile table does not exist or is not accessible');
    }

    try {
      const surveyCount = await prisma.survey.count();
      console.log(`✅ Survey table exists with ${surveyCount} records`);
    } catch (e) {
      console.log('❌ Survey table does not exist or is not accessible');
    }

    try {
      const analysisCount = await prisma.analysisResult.count();
      console.log(`✅ AnalysisResult table exists with ${analysisCount} records`);
    } catch (e) {
      console.log('❌ AnalysisResult table does not exist or is not accessible');
    }

    // Check migration status
    console.log('\n🔄 Checking migration status...');
    try {
      // This will show us what migrations Prisma thinks have been applied
      const result = await prisma.$queryRaw`
        SELECT table_name, column_name, data_type 
        FROM information_schema.columns 
        WHERE table_schema = 'public' 
        ORDER BY table_name, ordinal_position
      ` as any[];

      console.log('\n📋 Current database schema:');
      const tableColumns: { [key: string]: any[] } = {};
      
      result.forEach((row: any) => {
        if (!tableColumns[row.table_name]) {
          tableColumns[row.table_name] = [];
        }
        tableColumns[row.table_name].push({
          column: row.column_name,
          type: row.data_type
        });
      });

      Object.keys(tableColumns).forEach(tableName => {
        console.log(`\n📝 Table: ${tableName}`);
        tableColumns[tableName].forEach(col => {
          console.log(`   - ${col.column} (${col.type})`);
        });
      });

    } catch (e) {
      console.log('❌ Could not check schema:', e);
    }

    // Check for specific columns we care about
    console.log('\n🔍 Checking for recent schema changes...');
    try {
      const userWithConsent = await prisma.$queryRaw`
        SELECT column_name 
        FROM information_schema.columns 
        WHERE table_name = 'User' 
        AND column_name IN ('chatbotConsent', 'chatbotConsentAt')
      ` as any[];

      if (userWithConsent.length > 0) {
        console.log('✅ Chatbot consent columns exist in User table');
        userWithConsent.forEach((col: any) => {
          console.log(`   - ${col.column_name}`);
        });
      } else {
        console.log('❌ Chatbot consent columns missing from User table');
      }
    } catch (e) {
      console.log('❌ Could not check for consent columns:', e);
    }

    console.log('\n✅ Database check completed successfully');
    
  } catch (error) {
    console.error('❌ Database check failed:', error);
  } finally {
    await prisma.$disconnect();
  }
}

// Run the check
checkDatabaseSafely()
  .then(() => {
    console.log('\n🎉 Safe database check completed');
    process.exit(0);
  })
  .catch((error) => {
    console.error('💥 Fatal error during database check:', error);
    process.exit(1);
  });
