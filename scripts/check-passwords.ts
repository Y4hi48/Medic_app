// Check user password hashes and fix them
import bcrypt from 'bcryptjs';
import * as dotenv from 'dotenv';
import * as path from 'path';

// Load environment variables
dotenv.config({ path: path.resolve(process.cwd(), '.env') });

async function checkAndFixPasswords() {
  try {
    const { PrismaClient } = await import('@prisma/client');
    const prisma = new PrismaClient();
    
    console.log('🔍 Checking user password hashes...\n');
    
    await prisma.$connect();
    
    // Get all users with password hashes
    const users = await prisma.user.findMany({
      where: {
        passwordHash: {
          not: null
        }
      },
      select: {
        id: true,
        email: true,
        name: true,
        passwordHash: true,
      }
    });
    
    console.log(`📊 Found ${users.length} users with passwords:\n`);
    
    for (const user of users) {
      console.log(`👤 User: ${user.email}`);
      console.log(`   Name: ${user.name}`);
      console.log(`   Password hash length: ${user.passwordHash?.length}`);
      console.log(`   Hash starts with: ${user.passwordHash?.substring(0, 10)}...`);
      
      // Check if it's a bcrypt hash (should start with $2a$, $2b$, or $2y$)
      const isBcrypt = user.passwordHash?.match(/^\$2[aby]\$/);
      console.log(`   Is bcrypt format: ${isBcrypt ? 'Yes' : 'No'}`);
      
      if (!isBcrypt) {
        console.log(`   ⚠️  This hash format might not be compatible`);
      }
      
      console.log('   ---\n');
    }
    
    // Ask which user you want to reset password for
    console.log('🔧 To fix login issues, I can reset the password for your user.');
    console.log('Please tell me:');
    console.log('1. Your email address');
    console.log('2. What password you want to set');
    console.log('\nI\'ll update the password hash to be compatible with local bcrypt.\n');
    
    await prisma.$disconnect();
    
  } catch (error) {
    console.error('❌ Error:', error);
  }
}

checkAndFixPasswords();
