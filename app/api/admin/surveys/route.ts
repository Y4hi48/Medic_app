import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { auth } from '@/lib/auth/auth';
import { Prisma } from '@prisma/client';

export async function GET(request: Request) {
  try {
    // Check authentication and admin role
    const session = await auth();

    if (!session?.user || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const page = Number(searchParams.get('page')) || 1;
    const sort = searchParams.get('sort');
    const order = searchParams.get('order') as 'asc' | 'desc' | undefined;
    const search = searchParams.get('search');

    let orderBy: Prisma.SurveyOrderByWithRelationInput = { date_creation: 'desc' };
    if (sort) {
        if (sort === 'user') {
            // Special handling for sorting by user
            orderBy = {
                user: {
                    name: order || 'asc'
                }
            };
        } else {
            orderBy = {
                [sort]: order || 'asc'
            };
        }
    }

    let where: Prisma.SurveyWhereInput = {};
    if (search) {
        where = {
            OR: [
                { survey_id: { contains: search, mode: 'insensitive' } },
                { user: { name: { contains: search, mode: 'insensitive' } } },
                { user: { email: { contains: search, mode: 'insensitive' } } }
            ]
        };
    }

    const itemsPerPage = 10;
    const skip = (page - 1) * itemsPerPage;

    const [surveys, totalSurveys] = await Promise.all([
        prisma.survey.findMany({
            take: itemsPerPage,
            skip,
            orderBy,
            where,
            select: {
                id: true,
                survey_id: true,
                status: true,
                payment_status: true,
                date_creation: true,
                user: {
                    select: {
                        name: true,
                        email: true
                    }
                }
            },
        }),
        prisma.survey.count({ where }),
    ]);

    const pageCount = Math.ceil(totalSurveys / itemsPerPage);

    return NextResponse.json({
        surveys,
        pageCount,
        totalItems: totalSurveys,
    });
  } catch (error) {
    console.error('Error fetching surveys data:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
} 