const { PrismaClient } = require('@prisma/client');

async function checkColumn() {
  const prisma = new PrismaClient();
  
  try {
    const result = await prisma.$queryRaw`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'analysis_results' 
      AND column_name = 'used_for_profile_update'
    `;
    
    console.log('Column exists:', result.length > 0);
    console.log('Result:', result);
    
  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

checkColumn();
