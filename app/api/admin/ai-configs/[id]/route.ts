import { auth } from '@/lib/auth/auth';
import { prisma } from '@/lib/prisma';
import { NextRequest, NextResponse } from 'next/server';

export async function GET(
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

    // Get the config
    const config = await prisma.aIProviderConfig.findUnique({
      where: { id },
      select: {
        id: true,
        providerName: true,
        modelName: true,
        description: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!config) {
      return NextResponse.json(
        { error: 'Configuration not found' },
        { status: 404 }
      );
    }

    return NextResponse.json(config, { status: 200 });
  } catch (error) {
    console.error(
      'Error fetching AI config:',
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

// NEW PATCH route for updating description only
export async function PATCH(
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

    const body = await request.json();
    const { description } = body;

    // Description should be provided (can be null)
    if (description === undefined) {
      return NextResponse.json(
        { error: 'Description field is required' },
        { status: 400 }
      );
    }

    // Check if config exists
    const config = await prisma.aIProviderConfig.findUnique({
      where: { id },
    });

    if (!config) {
      return NextResponse.json(
        { error: 'Configuration not found' },
        { status: 404 }
      );
    }

    // Update only the description
    const updatedConfig = await prisma.aIProviderConfig.update({
      where: { id },
      data: { description },
    });

    return NextResponse.json(
      {
        success: true,
        config: {
          id: updatedConfig.id,
          providerName: updatedConfig.providerName,
          modelName: updatedConfig.modelName,
          description: updatedConfig.description,
          isActive: updatedConfig.isActive,
        },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error(
      'Error updating AI config description:',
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

export async function DELETE(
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

    // Get the config to check if it exists and if it's active
    const config = await prisma.aIProviderConfig.findUnique({
      where: { id },
    });

    if (!config) {
      return NextResponse.json(
        { error: 'Configuration not found' },
        { status: 404 }
      );
    }

    // Delete the config
    await prisma.aIProviderConfig.delete({
      where: { id },
    });

    // If the deleted config was active, we need to activate another one if available
    if (config.isActive) {
      const nextConfig = await prisma.aIProviderConfig.findFirst({
        orderBy: { createdAt: 'desc' },
      });

      if (nextConfig) {
        await prisma.aIProviderConfig.update({
          where: { id: nextConfig.id },
          data: { isActive: true },
        });
      }
    }

    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    console.error(
      'Error deleting AI config:',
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

export async function PUT(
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

    const body = await request.json();
    const { providerName, modelName, apiKey, isActive, description } = body;

    // Check if the config exists
    const config = await prisma.aIProviderConfig.findUnique({
      where: { id },
    });

    if (!config) {
      return NextResponse.json(
        { error: 'Configuration not found' },
        { status: 404 }
      );
    }

    // Prepare update data
    const updateData = {
      providerName,
      modelName,
      description,
    } as {
      providerName: string;
      modelName: string;
      description: string | null;
      apiKeyEncrypted?: string;
      isActive?: boolean;
    };

    // Only update API key if provided
    if (apiKey) {
      const { encryptForStorage } = await import('@/lib/utils/encryption');
      updateData.apiKeyEncrypted = encryptForStorage(apiKey);
    }

    // If we're activating this config, deactivate all others first
    if (isActive && !config.isActive) {
      await prisma.aIProviderConfig.updateMany({
        where: {
          AND: [{ isActive: true }, { id: { not: id } }],
        },
        data: { isActive: false },
      });
      updateData.isActive = true;
    } else if (isActive === false && config.isActive) {
      // If we're deactivating the only active config, verify there's another one we can activate
      const configsCount = await prisma.aIProviderConfig.count();

      if (configsCount > 1) {
        // Find another config to activate
        const nextConfig = await prisma.aIProviderConfig.findFirst({
          where: { id: { not: id } },
          orderBy: { createdAt: 'desc' },
        });

        if (nextConfig) {
          await prisma.aIProviderConfig.update({
            where: { id: nextConfig.id },
            data: { isActive: true },
          });
        }
        updateData.isActive = false;
      }
      // Otherwise, don't allow deactivating the only config
    }

    // Update the config
    const updatedConfig = await prisma.aIProviderConfig.update({
      where: { id },
      data: updateData,
    });

    return NextResponse.json(
      {
        success: true,
        config: {
          id: updatedConfig.id,
          providerName: updatedConfig.providerName,
          modelName: updatedConfig.modelName,
          description: updatedConfig.description,
          isActive: updatedConfig.isActive,
        },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error(
      'Error updating AI config:',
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
