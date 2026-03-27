import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const surveyIds = searchParams.get('surveyIds')

    if (!surveyIds) {
      return NextResponse.json({ error: 'Survey IDs are required' }, { status: 400 })
    }

    const surveyIdArray = surveyIds.split(',').filter(Boolean)

    if (surveyIdArray.length === 0) {
      return NextResponse.json({ emailTasks: {} }, { status: 200 })
    }

    // Fetch email tasks for the specified surveys
    const emailTasks = await prisma.emailTask.findMany({
      where: {
        surveyId: {
          in: surveyIdArray
        }
      },
      select: {
        surveyId: true,
        type: true,
        status: true,
        sentAt: true,
        scheduledFor: true,
        createdAt: true,
      },
      orderBy: [
        { surveyId: 'asc' },
        { type: 'asc' },
        { createdAt: 'desc' }
      ]
    })

    // Group by surveyId for easy lookup
    const groupedTasks = emailTasks.reduce((acc, task) => {
      if (!acc[task.surveyId]) {
        acc[task.surveyId] = []
      }
      acc[task.surveyId].push({
        type: task.type,
        status: task.status,
        sentAt: task.sentAt,
        scheduledFor: task.scheduledFor,
      })
      return acc
    }, {} as Record<string, Array<{
      type: string
      status: string
      sentAt: Date | null
      scheduledFor: Date
    }>>)

    return NextResponse.json({ emailTasks: groupedTasks }, { status: 200 })

  } catch (error) {
    console.error('Error fetching email tasks:', error)
    return NextResponse.json(
      { error: 'Failed to fetch email tasks' },
      { status: 500 }
    )
  }
} 