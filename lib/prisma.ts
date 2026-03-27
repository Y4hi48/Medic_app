import { PrismaClient } from "@prisma/client"

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["query", "error", "warn"] : ["error"],
    datasources: {
      db: {
        url: process.env.DATABASE_URL,
      },
    },
    errorFormat: 'pretty',
  })

// Handle graceful shutdown
process.on('beforeExit', async () => {
  await prisma.$disconnect()
})

// Additional connection pool settings via environment variables
// Set these in your .env file:
// DATABASE_CONNECTION_LIMIT=20
// DATABASE_POOL_TIMEOUT=30

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma

export default prisma 