import { auth } from '@/lib/auth/auth';
import { prisma } from '@/lib/prisma';
import { NextRequest, NextResponse } from 'next/server';

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    // Ensure we have a valid session and user is admin
    const session = await auth();
    if (!session || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Validate params
    const { id } = params;
    if (!id) {
      return NextResponse.json(
        { error: 'Missing ID parameter' },
        { status: 400 }
      );
    }

    // Get the current config
    const currentConfig = await prisma.aIProviderConfig.findUnique({
      where: { id },
    });

    if (!currentConfig) {
      return NextResponse.json(
        { error: 'Configuration not found' },
        { status: 404 }
      );
    }

    // Start a transaction to ensure atomicity
    const updatedConfig = await prisma.$transaction(async (tx) => {
      // If we're activating this config, deactivate all others first
      if (!currentConfig.isActive) {
        await tx.aIProviderConfig.updateMany({
          where: {
            AND: [{ isActive: true }, { id: { not: id } }],
          },
          data: { isActive: false },
        });
      }

      // Toggle the current config
      return await tx.aIProviderConfig.update({
        where: { id },
        data: { isActive: !currentConfig.isActive },
      });
    });

    return NextResponse.json(
      {
        success: true,
        config: {
          id: updatedConfig.id,
          providerName: updatedConfig.providerName,
          modelName: updatedConfig.modelName,
          isActive: updatedConfig.isActive,
        },
      },
      { status: 200 }
    );
  } catch (error) {
    // Properly handle error logging
    console.error(
      'Error toggling AI config:',
      error instanceof Error ? error.message : 'Unknown error'
    );
    return NextResponse.json(
      {
        error: 'Internal server error',
        message: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}
