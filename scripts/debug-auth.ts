// Authentication debugging script
import { prisma } from '../lib/prisma';
import bcrypt from 'bcryptjs';

async function debugAuth() {
  try {
    console.log('🔍 Starting authentication debug...\n');
    
    // Test database connection
    await prisma.$connect();
    console.log('✅ Database connected successfully\n');
    
    // Get user count
    const userCount = await prisma.user.count();
    console.log(`📊 Total users in database: ${userCount}\n`);
    
    // Show first few users and their login status
    const users = await prisma.user.findMany({
      take: 10,
      select: {
        email: true,
        name: true,
        passwordHash: true,
        emailVerified: true,
        role: true,
        createdAt: true,
      },
      orderBy: {
        createdAt: 'desc'
      }
    });
    
    console.log('📋 Users in database:');
    console.log('=====================================');
    users.forEach((user, i) => {
      console.log(`${i + 1}. Email: ${user.email}`);
      console.log(`   Name: ${user.name || 'No name'}`);
      console.log(`   Has Password: ${user.passwordHash ? '✅ Yes' : '❌ No'}`);
      console.log(`   Email Verified: ${user.emailVerified ? '✅ Yes' : '❌ No'}`);
      console.log(`   Role: ${user.role}`);
      console.log(`   Created: ${user.createdAt.toISOString()}`);
      console.log('   ---');
    });
    
    console.log('\n🔧 Authentication Requirements:');
    console.log('- User must exist in database');
    console.log('- User must have a passwordHash');
    console.log('- Password must match the hash');
    console.log('- Email verification is not required for credentials login\n');
    
    // Test specific user if you know the email
    const testEmail = process.env.TEST_EMAIL || 'your-email@example.com';
    console.log(`🔍 Testing specific user: ${testEmail}`);
    
    const testUser = await prisma.user.findUnique({
      where: { email: testEmail },
      select: {
        id: true,
        email: true,
        name: true,
        passwordHash: true,
        emailVerified: true,
        role: true,
      },
    });
    
    if (testUser) {
      console.log('✅ User found');
      console.log(`   Has password hash: ${testUser.passwordHash ? 'Yes' : 'No'}`);
      console.log(`   Email verified: ${testUser.emailVerified}`);
      console.log(`   Role: ${testUser.role}`);
      
      if (testUser.passwordHash) {
        // Test password comparison (you'd need to know the original password)
        const testPassword = process.env.TEST_PASSWORD || 'test123';
        const isValid = await bcrypt.compare(testPassword, testUser.passwordHash);
        console.log(`   Password "${testPassword}" matches: ${isValid ? 'Yes' : 'No'}`);
      }
    } else {
      console.log(`❌ User not found: ${testEmail}`);
      console.log('💡 This user needs to be created or email might be different');
    }
    
    console.log('\n🚀 Next steps if login fails:');
    console.log('1. Check if your email exists in the database above');
    console.log('2. Verify the user has a password hash');
    console.log('3. Check browser console for specific error messages');
    console.log('4. Create a new user if needed');
    
  } catch (error) {
    console.error('❌ Debug failed:', error);
  } finally {
    await prisma.$disconnect();
  }
}

debugAuth();
