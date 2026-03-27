import { auth } from '@/lib/auth/auth';
import { prisma } from '@/lib/prisma';
import { NextRequest, NextResponse } from 'next/server';
import { encryptForStorage } from '@/lib/utils/encryption';
import { Prisma } from '@prisma/client';

interface ModelRanking {
  modelName: string;
  rank: number;
}

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await auth();
    if (!session || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = params;
    if (!id) {
      return NextResponse.json(
        { error: 'Missing ID parameter' },
        { status: 400 }
      );
    }

    const config = await prisma.openRouterConfig.findUnique({
      where: { id },
      include: {
        modelRankings: {
          where: { isActive: true },
          orderBy: { rank: 'asc' },
        },
      },
    });

    if (!config) {
      return NextResponse.json(
        { error: 'Configuration not found' },
        { status: 404 }
      );
    }

    // Don't return the encrypted API key
    return NextResponse.json(
      {
        id: config.id,
        description: config.description,
        isEnabled: config.isEnabled,
        createdAt: config.createdAt,
        updatedAt: config.updatedAt,
        modelRankings: config.modelRankings,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('Error fetching OpenRouter config:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await auth();
    if (!session || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = params;
    if (!id) {
      return NextResponse.json(
        { error: 'Missing ID parameter' },
        { status: 400 }
      );
    }

    const body = await request.json();
    const {
      apiKey,
      description,
      isEnabled,
      modelRankings,
    }: {
      apiKey?: string;
      description?: string;
      isEnabled?: boolean;
      modelRankings?: ModelRanking[];
    } = body;

    // Get existing config
    const existingConfig = await prisma.openRouterConfig.findUnique({
      where: { id },
      include: {
        modelRankings: {
          where: { isActive: true },
        },
      },
    });

    if (!existingConfig) {
      return NextResponse.json(
        { error: 'Configuration not found' },
        { status: 404 }
      );
    }

    // Prepare update data
    const updateData: Prisma.OpenRouterConfigUpdateInput = {};

    if (description !== undefined) {
      updateData.description = description;
    }

    if (apiKey) {
      updateData.apiKeyEncrypted = encryptForStorage(apiKey);
    }

    // Handle isEnabled toggle
    if (isEnabled !== undefined) {
      if (isEnabled && !existingConfig.isEnabled) {
        // If enabling this config, disable all others first
        await prisma.openRouterConfig.updateMany({
          where: {
            AND: [{ isEnabled: true }, { id: { not: id } }],
          },
          data: { isEnabled: false },
        });
      }
      updateData.isEnabled = isEnabled;
    }

    // Handle model rankings update
    if (modelRankings && Array.isArray(modelRankings)) {
      // Validate model rankings
      const ranks = modelRankings.map((m) => m.rank);
      const uniqueRanks = new Set(ranks);
      if (ranks.length !== uniqueRanks.size) {
        return NextResponse.json(
          { error: 'Model rankings must have unique rank values' },
          { status: 400 }
        );
      }

      // Delete existing rankings and create new ones
      await prisma.openRouterModelRanking.deleteMany({
        where: { openRouterConfigId: id },
      });

      updateData.modelRankings = {
        create: modelRankings.map((ranking: ModelRanking) => ({
          modelName: ranking.modelName,
          rank: ranking.rank,
          isActive: true,
        })),
      };
    }

    // Update the config
    const updatedConfig = await prisma.openRouterConfig.update({
      where: { id },
      data: updateData,
      include: {
        modelRankings: {
          where: { isActive: true },
          orderBy: { rank: 'asc' },
        },
      },
    });

    return NextResponse.json(
      {
        id: updatedConfig.id,
        description: updatedConfig.description,
        isEnabled: updatedConfig.isEnabled,
        createdAt: updatedConfig.createdAt,
        updatedAt: updatedConfig.updatedAt,
        modelRankings: updatedConfig.modelRankings,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('Error updating OpenRouter config:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await auth();
    if (!session || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = params;
    if (!id) {
      return NextResponse.json(
        { error: 'Missing ID parameter' },
        { status: 400 }
      );
    }

    // Get the config to check if it exists
    const config = await prisma.openRouterConfig.findUnique({
      where: { id },
    });

    if (!config) {
      return NextResponse.json(
        { error: 'Configuration not found' },
        { status: 404 }
      );
    }

    // Delete the config (model rankings will be deleted automatically due to cascade)
    await prisma.openRouterConfig.delete({
      where: { id },
    });

    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    console.error('Error deleting OpenRouter config:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
