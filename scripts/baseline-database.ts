import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function baselineDatabase() {
  try {
    console.log('🚀 Starting database baseline process...\n');
    
    // First, let's check what tables actually exist in the database
    const tableQuery = `
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      AND table_type = 'BASE TABLE'
      ORDER BY table_name;
    `;
    
    const tables = await prisma.$queryRawUnsafe(tableQuery) as any[];
    console.log('📋 Current tables in database:');
    tables.forEach((table: any) => console.log(`  - ${table.table_name}`));
    console.log('');
    
    // Check if key tables from migrations exist
    const expectedTables = [
      'animal_surveys',
      'animal_analysis_result', 
      'verification_tokens',
      'config_value',
      'reminders'
    ];
    
    const existingTables = tables.map((t: any) => t.table_name);
    
    console.log('🔍 Migration impact analysis:');
    expectedTables.forEach(table => {
      const exists = existingTables.includes(table);
      console.log(`  ${exists ? '✅' : '❌'} ${table} ${exists ? 'exists' : 'missing'}`);
    });
    console.log('');
    
    // Check columns that should be added by migrations
    console.log('🔧 Checking schema changes:');
    
    // Check User table for migration columns
    const userColumns = await prisma.$queryRawUnsafe(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'users' 
      AND table_schema = 'public'
      ORDER BY column_name;
    `) as any[];
    
    const userColumnNames = userColumns.map((c: any) => c.column_name);
    const expectedUserColumns = ['taille', 'poids', 'antecedantfam'];
    
    expectedUserColumns.forEach(col => {
      const exists = userColumnNames.includes(col);
      console.log(`  ${exists ? '✅' : '❌'} User.${col} ${exists ? 'exists' : 'missing'}`);
    });
    
    // Check Survey table for dateEtHeure column
    const surveyColumns = await prisma.$queryRawUnsafe(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'surveys' 
      AND table_schema = 'public'
      ORDER BY column_name;
    `) as any[];
    
    const surveyColumnNames = surveyColumns.map((c: any) => c.column_name);
    const hasDateEtHeure = surveyColumnNames.includes('dateetheure');
    console.log(`  ${hasDateEtHeure ? '✅' : '❌'} Survey.dateEtHeure ${hasDateEtHeure ? 'exists' : 'missing'}`);
    
    console.log('\n📊 Summary:');
    const missingTables = expectedTables.filter(table => !existingTables.includes(table));
    const missingUserColumns = expectedUserColumns.filter(col => !userColumnNames.includes(col));
    
    if (missingTables.length === 0 && missingUserColumns.length === 0 && hasDateEtHeure) {
      console.log('✅ Database appears to be fully migrated already!');
      console.log('   The migration tracking just needs to be initialized.');
      
      // Try to create the _prisma_migrations table and mark all migrations as applied
      console.log('\n🎯 Recommendation: Use migrate resolve to mark migrations as applied');
      console.log('   Run these commands in order:');
      console.log('   1. npx prisma migrate resolve --applied "20240318000000_add_animal_survey"');
      console.log('   2. npx prisma migrate resolve --applied "20250101154947_dateetheure"');
      console.log('   3. Continue for all migrations...');
      
    } else {
      console.log('⚠️  Database needs migrations applied:');
      if (missingTables.length > 0) {
        console.log(`   Missing tables: ${missingTables.join(', ')}`);
      }
      if (missingUserColumns.length > 0) {
        console.log(`   Missing User columns: ${missingUserColumns.join(', ')}`);
      }
      if (!hasDateEtHeure) {
        console.log('   Missing Survey.dateEtHeure column');
      }
      
      console.log('\n🎯 Recommendation: Run migrations normally');
      console.log('   Use: npx prisma migrate deploy');
    }
    
  } catch (error) {
    console.error('❌ Error during baseline check:', error);
  } finally {
    await prisma.$disconnect();
  }
}

baselineDatabase().catch(console.error);
