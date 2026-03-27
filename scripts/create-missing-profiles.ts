import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function createMissingProfiles() {
  console.log('🔄 Creating missing profiles for existing users...');
  
  try {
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

    console.log(`📊 Found ${usersWithoutProfiles.length} users without profiles`);

    if (usersWithoutProfiles.length === 0) {
      console.log('✅ All users already have profiles!');
      return;
    }

    let createdCount = 0;

    // Create profiles for users who don't have one
    for (const user of usersWithoutProfiles) {
      try {
        await prisma.profile.create({
          data: {
            userId: user.id,
            created_at: new Date(),
            updated_at: new Date(),
            // Initialize with empty values - will be populated later from surveys/analysis
          }
        });

        console.log(`✅ Created profile for: ${user.email} (${user.name || 'No name'})`);
        createdCount++;
      } catch (error) {
        console.error(`❌ Failed to create profile for ${user.email}:`, error);
      }
    }

    console.log(`🎉 Successfully created ${createdCount} profiles`);

    // Verify the result
    const totalUsers = await prisma.user.count();
    const totalProfiles = await prisma.profile.count();
    
    console.log('\n📊 Final counts:');
    console.log(`   Users: ${totalUsers}`);
    console.log(`   Profiles: ${totalProfiles}`);
    
    if (totalUsers === totalProfiles) {
      console.log('✅ Perfect! All users now have profiles');
    } else {
      console.log('⚠️  Mismatch detected - some profiles may still be missing');
    }

  } catch (error) {
    console.error('❌ Error creating missing profiles:', error);
  } finally {
    await prisma.$disconnect();
  }
}

createMissingProfiles().catch(console.error);
