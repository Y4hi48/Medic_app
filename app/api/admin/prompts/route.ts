import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { auth } from '@/lib/auth/auth';
import { Prisma } from '@prisma/client';

// GET /api/admin/prompts
export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session || session.user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const page = parseInt(searchParams.get('page') || '1', 10);
  const pageSize = parseInt(searchParams.get('pageSize') || '10', 10);
  const sort = searchParams.get('sort');
  const order = searchParams.get('order') || 'desc';
  const search = searchParams.get('search');
  const type = searchParams.get('type');
  const server = searchParams.get('server');

  const where: Prisma.PromptWhereInput = {
    ...(server && { server }),
    ...(type && type !== 'all' && { type }),
    ...(search && {
      OR: [{ name: { contains: search, mode: 'insensitive' } }],
    }),
  };

  const skip = (page - 1) * pageSize;

  try {
    const [prompts, totalPrompts] = await Promise.all([
      prisma.prompt.findMany({
        take: pageSize,
        skip,
        orderBy: sort ? { [sort]: order } : { updatedAt: 'desc' },
        where,
        include: {
          versions: {
            where: { isActive: true },
            take: 1,
            orderBy: { createdAt: 'desc' },
            include: {
              user: {
                select: {
                  name: true,
                  email: true,
                },
              },
            },
          },
        },
      }),
      prisma.prompt.count({ where }),
    ]);

    const pageCount = Math.ceil(totalPrompts / pageSize);

    return NextResponse.json({
      data: prompts,
      pageCount,
      totalItems: totalPrompts,
    });
  } catch (error) {
    console.error('Failed to fetch prompts:', error);
    return NextResponse.json(
      { error: 'Failed to fetch prompts' },
      { status: 500 }
    );
  }
}

// POST /api/admin/prompts
export async function POST(req: Request) {
  try {
    const session = await auth();
    if (!session || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { name, language, type, content, format, server } = await req.json();

    if (!name || !language || !content || !format || !server) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    const prompt = await prisma.prompt.create({
      data: {
        name,
        language,
        type: type || 'patient',
        format: format,
        server,
        versions: {
          create: {
            content,
            createdBy: session.user.id,
            isActive: true,
          },
        },
      },
      include: {
        versions: {
          where: { isActive: true },
          take: 1,
        },
      },
    });

    return NextResponse.json(prompt);
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    ) {
      return NextResponse.json(
        {
          error:
            'A prompt with this name, language, type, and server already exists.',
        },
        { status: 409 }
      );
    }
    console.error('[PROMPTS_POST]', error);
    return NextResponse.json(
      { error: 'Internal Server Error' },
      { status: 500 }
    );
  }
}
