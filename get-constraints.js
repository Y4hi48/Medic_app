// Get complete constraint information
const { PrismaClient } = require('@prisma/client');

async function getConstraints() {
  require('dotenv').config({ path: '.env' });
  
  const prisma = new PrismaClient({
    log: ['error'],
    datasources: {
      db: {
        url: process.env.DATABASE_URL,
      },
    },
  });

  try {
    await prisma.$connect();
    
    const constraints = await prisma.$queryRaw`
      SELECT constraint_name, check_clause 
      FROM information_schema.check_constraints 
      WHERE constraint_name LIKE 'Profile_%_check'
    `;
    
    console.log('📋 Database Constraints:');
    constraints.forEach(constraint => {
      console.log(`\n${constraint.constraint_name}:`);
      console.log(constraint.check_clause);
    });
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

getConstraints().catch(console.error);
