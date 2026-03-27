import { auth } from '@/lib/auth/auth';
import { prisma } from '@/lib/prisma';
import { NextRequest, NextResponse } from 'next/server';
import { encryptForStorage } from '@/lib/utils/encryption';

export async function GET(request: NextRequest) {
  const session = await auth();

  if (!session || session.user.role !== 'ADMIN') {
    return new NextResponse('Unauthorized', { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '10');
    const search = searchParams.get('search') || '';

    const skip = (page - 1) * limit;

    // Build where clause for search
    const where = search
      ? {
          OR: [
            {
              providerName: { contains: search, mode: 'insensitive' as const },
            },
            { modelName: { contains: search, mode: 'insensitive' as const } },
            { description: { contains: search, mode: 'insensitive' as const } },
          ],
        }
      : {};

    // Get total count for pagination
    const totalItems = await prisma.aIProviderConfig.count({ where });

    // Get configs with pagination
    const configs = await prisma.aIProviderConfig.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        providerName: true,
        modelName: true,
        description: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
        // Don't return the encrypted API key
      },
    });

    const pageCount = Math.ceil(totalItems / limit);

    return NextResponse.json({
      configs,
      pageCount,
      totalItems,
      currentPage: page,
    });
  } catch (error) {
    console.error('Error fetching AI configs:', error);
    return new NextResponse('Internal error', { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const session = await auth();

  if (!session || session.user.role !== 'ADMIN') {
    return new NextResponse('Unauthorized', { status: 401 });
  }

  try {
    const body = await request.json();
    const { providerName, modelName, apiKey, isActive, description } = body;

    // Basic validation
    if (!providerName || !modelName || !apiKey) {
      return new NextResponse('Missing required fields', { status: 400 });
    }

    // Encrypt the API key using the new encryption scheme
    const encryptedApiKey = encryptForStorage(apiKey);

    // Check if this is the first config
    const existingConfigsCount = await prisma.aIProviderConfig.count();
    const shouldBeActive =
      existingConfigsCount === 0 ? true : isActive || false;

    // If this config will be active, deactivate all others first
    if (shouldBeActive) {
      await prisma.aIProviderConfig.updateMany({
        where: { isActive: true },
        data: { isActive: false },
      });
    }

    // Create the new config
    const newConfig = await prisma.aIProviderConfig.create({
      data: {
        providerName,
        modelName,
        apiKeyEncrypted: encryptedApiKey,
        description,
        isActive: shouldBeActive,
      },
    });

    return NextResponse.json(
      {
        id: newConfig.id,
        providerName: newConfig.providerName,
        modelName: newConfig.modelName,
        description: newConfig.description,
        isActive: newConfig.isActive,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Error creating AI config:', error);
    return new NextResponse('Internal error', { status: 500 });
  }
}
