import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth/auth';
import { prisma } from '@/lib/prisma';
import { Prisma } from '@prisma/client';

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
  const category = searchParams.get('category');
  const server = searchParams.get('server');

  const where: Prisma.TemplateWhereInput = {
    ...(server && { server }),
    ...(category && category !== 'all' && { category }),
    ...(search && {
      OR: [{ name: { contains: search, mode: 'insensitive' } }],
    }),
  };

  const skip = (page - 1) * pageSize;

  try {
    const [templates, totalTemplates] = await Promise.all([
      prisma.template.findMany({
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
      prisma.template.count({ where }),
    ]);

    const pageCount = Math.ceil(totalTemplates / pageSize);

    return NextResponse.json({
      data: templates,
      pageCount,
      totalItems: totalTemplates,
    });
  } catch (error) {
    console.error('Failed to fetch templates:', error);
    return NextResponse.json(
      { error: 'Failed to fetch templates' },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const session = await auth();

    if (!session?.user || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const { name, language, category, type, content, server } = body;

    if (!name || !language || !category || !type || !content || !server) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    // Create template with initial version
    const template = await prisma.template.create({
      data: {
        name,
        language,
        category,
        type,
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
    });

    return NextResponse.json(
      {
        message: 'Template created successfully',
        template,
      },
      { status: 201 }
    );
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    ) {
      return NextResponse.json(
        {
          error:
            'A template with this name, language, category, type, and server already exists.',
        },
        { status: 409 }
      );
    }
    console.error('Error creating template:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
