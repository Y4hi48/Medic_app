import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth/auth';
import { UserDataService } from '@/lib/services/user-data-service';

/**
 * Document Name Verification API
 * 
 * Checks if a name found in a document matches the authenticated user's name
 * Returns verification result and appropriate messaging
 */

export async function POST(request: NextRequest) {
  try {
    // Check authentication
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { documentName } = await request.json();

    if (!documentName || typeof documentName !== 'string') {
      return NextResponse.json({ 
        error: 'Document name is required' 
      }, { status: 400 });
    }

    // Get user's health context to access their name
    const healthContext = await UserDataService.getUserHealthContext(session.user.id);
    const userName = healthContext.userName;

    // Check name match
    const matchResult = UserDataService.checkNameMatch(userName, documentName);

    return NextResponse.json({
      success: true,
      isMatch: matchResult.isMatch,
      reason: matchResult.reason,
      userName: userName,
      documentName: documentName,
      message: matchResult.isMatch 
        ? 'Document appears to belong to the authenticated user' 
        : matchResult.reason || 'Document appears to belong to someone else'
    });

  } catch (error) {
    console.error('Error in document name verification:', error);
    return NextResponse.json({
      error: 'Internal server error',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  }
}
