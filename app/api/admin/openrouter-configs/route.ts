import { auth } from '@/lib/auth/auth';
import { prisma } from '@/lib/prisma';
import { NextRequest, NextResponse } from 'next/server';
import { encryptForStorage } from '@/lib/utils/encryption';

interface ModelRanking {
  modelName: string;
  rank: number;
}

export async function GET() {
  try {
    const session = await auth();
    if (!session || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const configs = await prisma.openRouterConfig.findMany({
      include: {
        modelRankings: {
          where: { isActive: true },
          orderBy: { rank: 'asc' },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    // Don't return the encrypted API key
    const sanitizedConfigs = configs.map((config) => ({
      id: config.id,
      description: config.description,
      isEnabled: config.isEnabled,
      createdAt: config.createdAt,
      updatedAt: config.updatedAt,
      modelRankings: config.modelRankings,
    }));

    return NextResponse.json(sanitizedConfigs, { status: 200 });
  } catch (error) {
    console.error('Error fetching OpenRouter configs:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const {
      apiKey,
      description,
      isEnabled,
      modelRankings,
    }: {
      apiKey: string;
      description?: string;
      isEnabled?: boolean;
      modelRankings: ModelRanking[];
    } = body;

    // Basic validation
    if (!apiKey) {
      return NextResponse.json(
        { error: 'API key is required' },
        { status: 400 }
      );
    }

    if (
      !modelRankings ||
      !Array.isArray(modelRankings) ||
      modelRankings.length === 0
    ) {
      return NextResponse.json(
        { error: 'At least one model ranking is required' },
        { status: 400 }
      );
    }

    // Validate model rankings
    const ranks = modelRankings.map((m) => m.rank);
    const uniqueRanks = new Set(ranks);
    if (ranks.length !== uniqueRanks.size) {
      return NextResponse.json(
        { error: 'Model rankings must have unique rank values' },
        { status: 400 }
      );
    }

    // Encrypt the API key
    const encryptedApiKey = encryptForStorage(apiKey);

    // If this config will be enabled, disable all others first
    if (isEnabled) {
      await prisma.openRouterConfig.updateMany({
        where: { isEnabled: true },
        data: { isEnabled: false },
      });
    }

    // Create the new config with model rankings
    const newConfig = await prisma.openRouterConfig.create({
      data: {
        apiKeyEncrypted: encryptedApiKey,
        description,
        isEnabled: isEnabled || false,
        modelRankings: {
          create: modelRankings.map((ranking: ModelRanking) => ({
            modelName: ranking.modelName,
            rank: ranking.rank,
            isActive: true,
          })),
        },
      },
      include: {
        modelRankings: {
          where: { isActive: true },
          orderBy: { rank: 'asc' },
        },
      },
    });

    return NextResponse.json(
      {
        id: newConfig.id,
        description: newConfig.description,
        isEnabled: newConfig.isEnabled,
        createdAt: newConfig.createdAt,
        updatedAt: newConfig.updatedAt,
        modelRankings: newConfig.modelRankings,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Error creating OpenRouter config:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
