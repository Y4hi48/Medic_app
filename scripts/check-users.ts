import { prisma } from '@/lib/prisma';

async function checkAvailableUsers() {
  try {
    const users = await prisma.user.findMany({
      select: {
        id: true,
        email: true,
        name: true,
        createdAt: true
      },
      take: 5
    });
    
    console.log('Available users:');
    users.forEach(user => {
      console.log(`- ID: ${user.id}, Email: ${user.email}, Name: ${user.name}`);
    });
    
    if (users.length > 0) {
      const firstUserId = users[0].id;
      console.log(`\nUsing first user ID for profile creation: ${firstUserId}`);
      
      // @ts-ignore
      const existingProfile = await prisma.profile.findUnique({
        where: { userId: firstUserId }
      });
      
      if (existingProfile) {
        console.log('User already has a profile');
      } else {
        console.log('User does not have a profile - safe to create');
      }
    }
    
  } catch (error) {
    console.error('Error checking users:', error);
  }
}

checkAvailableUsers();
