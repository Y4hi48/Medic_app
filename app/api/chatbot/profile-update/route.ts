import { NextResponse } from 'next/server';
import ProfileUpdateService from '@/lib/services/profile-update-service';

// POST: trigger processing of all pending profile updates
export async function POST() {
  try {
    console.log('🤖 Chatbot triggered profile update process');
    
    const profileService = new ProfileUpdateService();
    await profileService.processAllPendingUpdates();
    
    return NextResponse.json({
      success: true,
      message: 'Profile update process completed successfully'
    });
    
  } catch (error) {
    console.error('Error in profile update API:', error);
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to process profile updates' 
      },
      { status: 500 }
    );
  }
}

// GET: list pending analysis results awaiting profile update
export async function GET() {
  try {
    const profileService = new ProfileUpdateService();
    const pendingResults = await profileService.getPendingAnalysisResults();
    
    return NextResponse.json({
      success: true,
      pendingCount: pendingResults.length,
      pendingResults: pendingResults.map(result => ({
        id: result.id,
        survey_id: result.survey_id,
        created_at: result.created_at,
        userId: result.survey?.userId
      }))
    });
    
  } catch (error) {
    console.error('Error fetching pending updates:', error);
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to fetch pending updates' 
      },
      { status: 500 }
    );
  }
}
