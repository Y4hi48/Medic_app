import { PrismaClient } from '@prisma/client'
import * as dotenv from 'dotenv'

// Load environment variables
dotenv.config()

const prisma = new PrismaClient({
  log: ['query', 'info', 'warn', 'error'],
})

interface TableInfo {
  table_name: string
  column_name: string
  data_type: string
  is_nullable: string
  column_default: string | null
}

interface IndexInfo {
  indexname: string
  tablename: string
  indexdef: string
}

async function checkDatabaseSchema() {
  console.log('🔍 Checking current database schema...')
  
  try {
    // Get all tables information
    const tables = await prisma.$queryRaw<TableInfo[]>`
      SELECT 
        table_name,
        column_name,
        data_type,
        is_nullable,
        column_default
      FROM information_schema.columns 
      WHERE table_schema = 'public'
      ORDER BY table_name, ordinal_position;
    `

    console.log('\n📊 Current database tables and columns:')
    let currentTable = ''
    for (const table of tables) {
      if (table.table_name !== currentTable) {
        currentTable = table.table_name
        console.log(`\n🗂️  Table: ${table.table_name}`)
      }
      console.log(`   📝 ${table.column_name} (${table.data_type}) ${table.is_nullable === 'YES' ? 'NULL' : 'NOT NULL'}`)
    }

    // Check for specific important tables
    const importantTables = ['User', 'Profile', 'surveys', 'analysis_results', 'animal_surveys', 'animal_analysis_results']
    console.log('\n🔍 Checking for critical tables:')
    
    for (const tableName of importantTables) {
      const tableExists = tables.some(t => t.table_name === tableName)
      console.log(`   ${tableExists ? '✅' : '❌'} ${tableName}`)
    }

    // Check indexes
    const indexes = await prisma.$queryRaw<IndexInfo[]>`
      SELECT indexname, tablename, indexdef
      FROM pg_indexes 
      WHERE schemaname = 'public'
      AND indexname NOT LIKE '%_pkey'
      ORDER BY tablename, indexname;
    `

    console.log('\n📇 Current indexes:')
    let currentIndexTable = ''
    for (const index of indexes) {
      if (index.tablename !== currentIndexTable) {
        currentIndexTable = index.tablename
        console.log(`\n🗂️  Table: ${index.tablename}`)
      }
      console.log(`   📇 ${index.indexname}`)
    }

    return { tables, indexes }
  } catch (error) {
    console.error('❌ Error checking database schema:', error)
    throw error
  }
}

async function checkMigrationStatus() {
  console.log('\n🔍 Checking migration status...')
  
  try {
    // Check if _prisma_migrations table exists
    const migrationTableExists = await prisma.$queryRaw<any[]>`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      AND table_name = '_prisma_migrations';
    `

    if (migrationTableExists.length === 0) {
      console.log('⚠️  _prisma_migrations table does not exist. Database needs to be baselined.')
      return { needsBaseline: true, appliedMigrations: [] }
    }

    // Get applied migrations
    const appliedMigrations = await prisma.$queryRaw<any[]>`
      SELECT migration_name, applied_steps_count, started_at, finished_at 
      FROM _prisma_migrations 
      ORDER BY started_at;
    `

    console.log('\n📋 Applied migrations:')
    for (const migration of appliedMigrations) {
      console.log(`   ✅ ${migration.migration_name} (${migration.applied_steps_count} steps)`)
    }

    return { needsBaseline: false, appliedMigrations }
  } catch (error) {
    console.error('❌ Error checking migration status:', error)
    return { needsBaseline: true, appliedMigrations: [] }
  }
}

async function checkDataCounts() {
  console.log('\n📊 Checking data counts...')
  
  try {
    const userCount = await prisma.user.count()
    const profileCount = await prisma.profile.count()
    const surveyCount = await prisma.survey.count()
    const analysisResultCount = await prisma.analysisResult.count()
    const animalSurveyCount = await prisma.animalSurvey.count()
    const animalAnalysisResultCount = await prisma.animalAnalysisResult.count()

    console.log(`   👥 Users: ${userCount}`)
    console.log(`   👤 Profiles: ${profileCount}`)
    console.log(`   📋 Surveys: ${surveyCount}`)
    console.log(`   📊 Analysis Results: ${analysisResultCount}`)
    console.log(`   🐾 Animal Surveys: ${animalSurveyCount}`)
    console.log(`   🐾 Animal Analysis Results: ${animalAnalysisResultCount}`)

    // Check for users without profiles
    const usersWithoutProfiles = await prisma.user.findMany({
      where: {
        Profile: null
      },
      select: {
        id: true,
        email: true,
        name: true,
        createdAt: true
      }
    })

    console.log(`\n⚠️  Users without profiles: ${usersWithoutProfiles.length}`)
    if (usersWithoutProfiles.length > 0) {
      console.log('   Users needing profiles:')
      usersWithoutProfiles.slice(0, 5).forEach(user => {
        console.log(`   📧 ${user.email} (${user.name || 'No name'}) - Created: ${user.createdAt.toISOString().split('T')[0]}`)
      })
      if (usersWithoutProfiles.length > 5) {
        console.log(`   ... and ${usersWithoutProfiles.length - 5} more`)
      }
    }

    return {
      userCount,
      profileCount,
      surveyCount,
      analysisResultCount,
      animalSurveyCount,
      animalAnalysisResultCount,
      usersWithoutProfiles
    }
  } catch (error) {
    console.error('❌ Error checking data counts:', error)
    throw error
  }
}

async function createMissingProfiles(usersWithoutProfiles: any[]) {
  if (usersWithoutProfiles.length === 0) {
    console.log('✅ All users already have profiles')
    return
  }

  console.log(`\n🔧 Creating profiles for ${usersWithoutProfiles.length} users...`)
  
  try {
    let created = 0
    for (const user of usersWithoutProfiles) {
      try {
        await prisma.profile.create({
          data: {
            userId: user.id,
            // Set default values for new profiles
            medical_history: {},
            lifestyle_details: {},
            biometric_data: {},
            mental_health: {},
            social_factors: {}
          }
        })
        created++
        console.log(`   ✅ Created profile for ${user.email}`)
      } catch (error) {
        console.error(`   ❌ Failed to create profile for ${user.email}:`, error)
      }
    }
    
    console.log(`\n✅ Successfully created ${created} profiles`)
  } catch (error) {
    console.error('❌ Error creating profiles:', error)
    throw error
  }
}

async function main() {
  console.log('🚀 Starting database synchronization with preprod...')
  console.log('============================================================')

  try {
    // Step 1: Check current schema
    const { tables, indexes } = await checkDatabaseSchema()

    // Step 2: Check migration status
    const { needsBaseline, appliedMigrations } = await checkMigrationStatus()

    // Step 3: Check data counts and missing profiles
    const dataCounts = await checkDataCounts()

    // Step 4: Create missing profiles
    await createMissingProfiles(dataCounts.usersWithoutProfiles)

    // Step 5: Final verification
    console.log('\n🔍 Final verification...')
    const finalCounts = await checkDataCounts()

    console.log('\n============================================================')
    console.log('✅ Database synchronization completed!')
    console.log('\n📊 Final Summary:')
    console.log(`   👥 Users: ${finalCounts.userCount}`)
    console.log(`   👤 Profiles: ${finalCounts.profileCount}`)
    console.log(`   📋 Surveys: ${finalCounts.surveyCount}`)
    console.log(`   📊 Analysis Results: ${finalCounts.analysisResultCount}`)
    console.log(`   🐾 Animal Surveys: ${finalCounts.animalSurveyCount}`)
    console.log(`   🐾 Animal Analysis Results: ${finalCounts.animalAnalysisResultCount}`)
    console.log(`   ⚠️  Users without profiles: ${finalCounts.usersWithoutProfiles.length}`)

    if (needsBaseline) {
      console.log('\n⚠️  MIGRATION RECOMMENDATION:')
      console.log('   The database needs to be baselined. Run these commands:')
      console.log('   1. npx prisma db push --force-reset --accept-data-loss')
      console.log('   2. npx prisma migrate resolve --applied [migration-name]')
      console.log('   3. npx prisma migrate deploy')
    }

  } catch (error) {
    console.error('❌ Database synchronization failed:', error)
    process.exit(1)
  } finally {
    await prisma.$disconnect()
  }
}

main()
  .catch((error) => {
    console.error('❌ Unexpected error:', error)
    process.exit(1)
  })
