import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth/auth';
import ChatMemoryService from '@/lib/services/chat-memory-service';

/**
 * Chat Session Management API
 * Handles chat session operations like clearing memory on logout
 */

/**
 * DELETE /api/chatbot/session
 * Clear chat sessions for current user (called on logout)
 */
export async function DELETE() {
  try {
    // Check authentication
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Clear all sessions for the user
    const clearedCount = ChatMemoryService.clearUserSessions(session.user.id);

    return NextResponse.json({
      success: true,
      message: `Cleared ${clearedCount} chat sessions`,
      clearedSessions: clearedCount
    });

  } catch (error) {
    console.error('Clear Chat Sessions API Error:', error);
    
    return NextResponse.json({
      error: 'Internal server error',
      details: process.env.NODE_ENV === 'development' ? (error as Error).message : undefined
    }, { status: 500 });
  }
}

/**
 * GET /api/chatbot/session
 * Get information about current chat sessions
 */
export async function GET() {
  try {
    // Check authentication
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get user sessions
    const userSessions = ChatMemoryService.getUserSessions(session.user.id);
    const sessionInfos = userSessions.map(s => ({
      sessionId: s.sessionId,
      messageCount: s.messages.length,
      startedAt: s.startedAt,
      lastActivity: s.lastActivity
    }));

    return NextResponse.json({
      sessions: sessionInfos,
      totalSessions: sessionInfos.length,
      totalActiveMemory: ChatMemoryService.getActiveSessionCount()
    });

  } catch (error) {
    console.error('Get Chat Sessions API Error:', error);
    
    return NextResponse.json({
      error: 'Internal server error',
      details: process.env.NODE_ENV === 'development' ? (error as Error).message : undefined
    }, { status: 500 });
  }
}
