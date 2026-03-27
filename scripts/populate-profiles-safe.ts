/**
 * Safe Profile Population Script
 * Creates Profile records for all users who don't have one
 * This is safe to run multiple times
 */

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient({
  log: ['query', 'info', 'warn', 'error'],
});

async function populateProfiles() {
  try {
    console.log('🔍 Starting safe profile population...');
    
    // Check current state
    const userCount = await prisma.user.count();
    const profileCount = await prisma.profile.count();
    
    console.log(`📊 Current state:`);
    console.log(`   - Users: ${userCount}`);
    console.log(`   - Profiles: ${profileCount}`);
    
    // Find users without profiles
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
    });
    
    console.log(`\n👥 Users without profiles: ${usersWithoutProfiles.length}`);
    
    if (usersWithoutProfiles.length === 0) {
      console.log('✅ All users already have profiles!');
      return;
    }
    
    // Show users that will get profiles
    console.log('\n📋 Users that will get profiles:');
    usersWithoutProfiles.forEach((user, index) => {
      console.log(`   ${index + 1}. ${user.email} (${user.name || 'No name'}) - Created: ${user.createdAt.toISOString().split('T')[0]}`);
    });
    
    console.log('\n🔄 Creating profiles...');
    
    // Create profiles for users who don't have them
    let created = 0;
    for (const user of usersWithoutProfiles) {
      try {
        await prisma.profile.create({
          data: {
            userId: user.id,
            created_at: new Date(),
            updated_at: new Date(),
            // Set some default values
            age: null,
            sex: null,
            height_cm: null,
            weight_kg: null,
            smoking_status: null,
            alcohol_consumption: null,
            exercise_frequency: null,
            sleep_hours_avg: null,
            diet_type: null,
            water_intake_liters: null,
            stress_level: null,
            screen_time_hours: null,
            medical_history: {},
            lifestyle_details: {},
            biometric_data: {},
            mental_health: {},
            social_factors: {}
          }
        });
        created++;
        console.log(`   ✅ Created profile for ${user.email}`);
      } catch (error) {
        console.error(`   ❌ Failed to create profile for ${user.email}:`, error);
      }
    }
    
    // Final check
    const finalUserCount = await prisma.user.count();
    const finalProfileCount = await prisma.profile.count();
    
    console.log(`\n📊 Final state:`);
    console.log(`   - Users: ${finalUserCount}`);
    console.log(`   - Profiles: ${finalProfileCount}`);
    console.log(`   - Created: ${created} new profiles`);
    
    if (finalUserCount === finalProfileCount) {
      console.log('✅ All users now have profiles!');
    } else {
      console.log('⚠️ Some users still missing profiles');
    }
    
  } catch (error) {
    console.error('❌ Error during profile population:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

// Run the population
populateProfiles()
  .then(() => {
    console.log('\n🎉 Profile population completed');
    process.exit(0);
  })
  .catch((error) => {
    console.error('💥 Fatal error during profile population:', error);
    process.exit(1);
  });