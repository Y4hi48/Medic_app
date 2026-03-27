import { NextResponse } from 'next/server';
import { getEmailQueueStats } from '@/lib/queues/email-queue';

export async function GET() {
  try {
    const stats = await getEmailQueueStats();
    
    return NextResponse.json({
      success: true,
      stats,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Failed to get queue stats:', error);
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to retrieve queue statistics',
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
} 