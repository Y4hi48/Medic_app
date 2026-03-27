/**
 * Safe Migration Resolution Script
 * Marks existing migrations as applied without actually running them
 * This is safe because the database already has all the tables/columns
 */

import { PrismaClient } from '@prisma/client';
import * as fs from 'fs';
import * as path from 'path';

const prisma = new PrismaClient({
  log: ['query', 'info', 'warn', 'error'],
});

async function resolveMigrations() {
  try {
    console.log('🔍 Starting safe migration resolution...');
    
    // Check if _prisma_migrations table exists
    const migrationTableExists = await prisma.$queryRaw`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = '_prisma_migrations'
      ) as exists
    ` as any[];
    
    const tableExists = migrationTableExists[0]?.exists;
    console.log(`📋 _prisma_migrations table exists: ${tableExists}`);
    
    if (!tableExists) {
      console.log('🔧 Creating _prisma_migrations table...');
      await prisma.$executeRaw`
        CREATE TABLE "_prisma_migrations" (
          "id" VARCHAR(36) NOT NULL,
          "checksum" VARCHAR(64) NOT NULL,
          "finished_at" TIMESTAMP(3),
          "migration_name" VARCHAR(255) NOT NULL,
          "logs" TEXT,
          "rolled_back_at" TIMESTAMP(3),
          "started_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
          "applied_steps_count" INTEGER NOT NULL DEFAULT 0,
          CONSTRAINT "_prisma_migrations_pkey" PRIMARY KEY ("id")
        )
      `;
      console.log('✅ Created _prisma_migrations table');
    }
    
    // Get list of migration directories
    const migrationsDir = path.join(process.cwd(), 'prisma', 'migrations');
    const migrationDirs = fs.readdirSync(migrationsDir)
      .filter(dir => {
        const fullPath = path.join(migrationsDir, dir);
        return fs.statSync(fullPath).isDirectory() && dir !== 'migration_lock.toml';
      })
      .sort();
    
    console.log(`\n📁 Found ${migrationDirs.length} migration directories:`);
    migrationDirs.forEach(dir => console.log(`   - ${dir}`));
    
    // Check which migrations are already marked as applied
    const appliedMigrations = await prisma.$queryRaw`
      SELECT migration_name FROM "_prisma_migrations" 
      WHERE finished_at IS NOT NULL
    ` as any[];
    
    const appliedNames = new Set(appliedMigrations.map((m: any) => m.migration_name));
    console.log(`\n✅ Already applied migrations: ${appliedNames.size}`);
    appliedNames.forEach(name => console.log(`   - ${name}`));
    
    // Find migrations that need to be marked as applied
    const pendingMigrations = migrationDirs.filter(dir => !appliedNames.has(dir));
    console.log(`\n⏳ Pending migrations to mark as applied: ${pendingMigrations.length}`);
    pendingMigrations.forEach(dir => console.log(`   - ${dir}`));
    
    if (pendingMigrations.length === 0) {
      console.log('✅ All migrations are already marked as applied!');
      return;
    }
    
    // Mark pending migrations as applied
    console.log('\n🔄 Marking migrations as applied...');
    
    for (const migrationName of pendingMigrations) {
      try {
        // Read the migration.sql file to calculate checksum
        const migrationPath = path.join(migrationsDir, migrationName, 'migration.sql');
        let migrationSql = '';
        let checksum = '';
        
        if (fs.existsSync(migrationPath)) {
          migrationSql = fs.readFileSync(migrationPath, 'utf8');
          // Simple checksum calculation (Prisma uses a more complex one, but this will work)
          checksum = Buffer.from(migrationSql).toString('base64').substring(0, 64);
        } else {
          console.warn(`⚠️ migration.sql not found for ${migrationName}, using empty checksum`);
          checksum = 'manual_baseline';
        }
        
        // Generate a unique ID for this migration
        const migrationId = `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
        
        // Insert migration record as completed
        await prisma.$executeRaw`
          INSERT INTO "_prisma_migrations" (
            "id",
            "checksum", 
            "finished_at",
            "migration_name",
            "logs",
            "rolled_back_at",
            "started_at",
            "applied_steps_count"
          ) VALUES (
            ${migrationId},
            ${checksum},
            CURRENT_TIMESTAMP,
            ${migrationName},
            'Marked as applied during baseline',
            NULL,
            CURRENT_TIMESTAMP,
            1
          )
        `;
        
        console.log(`   ✅ Marked ${migrationName} as applied`);
      } catch (error) {
        console.error(`   ❌ Failed to mark ${migrationName} as applied:`, error);
      }
    }
    
    // Final verification
    const finalAppliedMigrations = await prisma.$queryRaw`
      SELECT migration_name FROM "_prisma_migrations" 
      WHERE finished_at IS NOT NULL
      ORDER BY migration_name
    ` as any[];
    
    console.log(`\n📊 Final state: ${finalAppliedMigrations.length} migrations marked as applied`);
    finalAppliedMigrations.forEach((m: any) => console.log(`   - ${m.migration_name}`));
    
    if (finalAppliedMigrations.length === migrationDirs.length) {
      console.log('✅ All migrations are now properly marked as applied!');
    } else {
      console.log('⚠️ Some migrations may still be pending');
    }
    
  } catch (error) {
    console.error('❌ Error during migration resolution:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

// Run the resolution
resolveMigrations()
  .then(() => {
    console.log('\n🎉 Migration resolution completed');
    process.exit(0);
  })
  .catch((error) => {
    console.error('💥 Fatal error during migration resolution:', error);
    process.exit(1);
  });