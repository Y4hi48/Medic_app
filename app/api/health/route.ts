import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

// Fonction pour vérifier la connexion à la base de données
async function checkDatabaseConnection(): Promise<boolean> {
  try {
    // Vérifie une requête simple pour s'assurer que la base est accessible
    await prisma.$queryRaw`SELECT 1`;
    console.log('Base de données PostgreSQL connectée avec succès.');
    return true;
  } catch (error) {
    console.error('Erreur de connexion à la base de données :', error);
    return false;
  }
}

// Route GET pour vérifier l'état de santé
export async function GET() {
  try {
    // Vérifie l'état de la base de données
    const dbStatus = await checkDatabaseConnection();

    // Réponse avec les détails du statut
    return NextResponse.json({
      status: 'OK',
      database: dbStatus ? 'Connected' : 'Disconnected',
      timestamp: new Date().toISOString(),
      version: process.env.APP_VERSION || '1.0.0',
    });
  } catch (error: unknown) {
    console.error("Erreur lors de la vérification de l'état de santé :", error);

    return NextResponse.json(
      {
        status: 'Error',
        message:
          error instanceof Error ? error.message : 'Unknown error occurred',
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
}
