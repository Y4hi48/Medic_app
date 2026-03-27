import { prisma } from '@/lib/prisma';

async function checkProfileConstraints() {
  try {
    // Query information_schema to see check constraints
    const constraints = await prisma.$queryRaw`
      SELECT 
        constraint_name,
        check_clause
      FROM information_schema.check_constraints 
      WHERE constraint_schema = 'public' 
      AND constraint_name LIKE 'Profile_%'
      ORDER BY constraint_name;
    `;
    
    console.log('Profile table constraints:');
    console.log(constraints);
    
  } catch (error) {
    console.error('Error checking constraints:', error);
  }
}

checkProfileConstraints();
