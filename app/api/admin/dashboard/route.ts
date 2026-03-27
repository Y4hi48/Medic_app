import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { auth } from '@/lib/auth/auth';

export async function GET() {
  try {
    // Check authentication and admin role
    const session = await auth();

    if (!session?.user || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get total users count
    const totalUsers = await prisma.user.count();

    // Get users by role
    const usersByRole = await prisma.user.groupBy({
      by: ['role'],
      _count: true,
    });

    // Get surveys by status
    const surveysByStatus = await prisma.survey.groupBy({
      by: ['status'],
      _count: true,
    });

    // Get surveys by payment status
    const surveysByPayment = await prisma.survey.groupBy({
      by: ['payment_status'],
      _count: true,
    });

    // Get recent surveys
    const recentSurveys = await prisma.survey.findMany({
      take: 10,
      orderBy: {
        date_creation: 'desc',
      },
      include: {
        user: {
          select: {
            name: true,
            email: true,
          },
        },
      },
    });

    // Get surveys created in the last 30 days
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const surveysLast30Days = await prisma.survey.groupBy({
      by: ['date_creation'],
      where: {
        date_creation: {
          gte: thirtyDaysAgo,
        },
      },
      _count: true,
    });

    return NextResponse.json({
      totalUsers,
      usersByRole,
      surveysByStatus,
      surveysByPayment,
      recentSurveys,
      surveysLast30Days,
    });
  } catch (error) {
    console.error('Error fetching dashboard data:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
