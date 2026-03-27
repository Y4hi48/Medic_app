import { NextRequest, NextResponse } from 'next/server';
import { spawn } from 'child_process';
import path from 'path';
import fs from 'fs';
import { auth } from '@/lib/auth/auth';
import { UserDataService } from '@/lib/services/user-data-service-fixed';
import ChatMemoryService from '@/lib/services/chat-memory-service';
import ProfileUpdateService from '@/lib/services/profile-update-service';
import { prisma } from '@/lib/prisma';

/**
 * Chatbot API Endpoint
 * 
 * This endpoint provides a clean interface for chatbot interactions.
 * It uses a Python bridge script to handle AI model communication
 * and user profile personalization.
 * 
 * Features:
 * - Secure authentication via NextAuth
 * - Python environment management (conda)
 * - User profile-based personalization
 * - Direct message-response interface
 * - Error handling and logging
 * 
 * Routes:
 * - POST /api/chatbot - Send message and get AI response
 * - GET /api/chatbot - Get chatbot status (for future extensions)
 */

interface ChatbotRequest {
  message: string;
  sessionId?: string;
  profileId?: string;
  model?: string;
  temperature?: number;
  websiteLanguage?: string;
  documentContext?: {
    id: string;
    name: string;
    filePath: string;
    fileType: string;
  };
}

interface ChatbotResponse {
  response: string;
  sessionId: string;
  messageId: string;
  conversationLength: number;
  error?: string;
  status?: string;
  model_used?: string;
  usage?: {
    prompt_tokens?: number;
    completion_tokens?: number;
    total_tokens?: number;
  };
  context_available?: boolean;
  profile_update_detected?: boolean;
  note?: string;
  profileInfo?: {
    id: string;
    displayName: string;
  };
  // Enhanced search features
  search_results?: Array<{
    title: string;
    url: string;
    description: string;
    domain: string;
    is_trusted: boolean;
  }>;
  hyperlinks?: Record<string, {
    url: string;
    title: string;
    description: string;
  }>;
  medical_terms_found?: string[];
  enhanced_with_search?: boolean;
  search_error?: string;
}

// Python environment configuration
const PYTHON_SCRIPT_PATH = path.join(process.cwd(), 'python', 'chatbot_bridge.py');
const DEFAULT_MODEL = 'google/gemini-2.5-flash-lite'; // Latest Gemini 2.5 Flash Lite model

/**
 * Executes the Python chatbot bridge script with the provided parameters
 * Now includes conversation history for context and optional file attachment
 */
async function executePythonChatbot(
  message: string,
  conversationHistory: string,
  userId?: string,
  profileId?: string,
  model = DEFAULT_MODEL,
  temperature = 0.7,
  userContext = '',
  filePath?: string,
  websiteLanguage?: string
): Promise<ChatbotResponse> {
  return new Promise((resolve, reject) => {
    // Build arguments array safely
    const args = [
      PYTHON_SCRIPT_PATH,
      '--message', message,
      '--model', model,
      '--temperature', temperature.toString()
    ];
    
    if (userId) {
      args.push('--user-id', userId);
    }
    if (profileId) {
      args.push('--profile-id', profileId);
    }
    if (userContext) {
      // Ensure user context is properly escaped
      args.push('--user-context', userContext.replace(/"/g, '\\"'));
    }
    if (conversationHistory && conversationHistory.trim() !== 'No previous conversation history.') {
      // Add conversation history for context
      args.push('--conversation-history', conversationHistory.replace(/"/g, '\\"'));
    }
    if (filePath) {
      // Add file attachment path
      args.push('--file-attachment', filePath);
    }
    if (websiteLanguage) {
      // Add website language from frontend
      args.push('--website-language', websiteLanguage);
    }
    
    console.log('Executing Python with args:', args);
    
    // Use the Python environment configured in .env with fallback to venv
    // For Ubuntu/Linux: use 'bin/python', for Windows: use 'Scripts\\python.exe'
    const isWindows = process.platform === 'win32';
    const isUbuntu = process.cwd().includes('/home/') || process.cwd().includes('/usr/') || process.env.WSL_DISTRO_NAME;
    
    console.log('Platform detection:', {
      platform: process.platform,
      isWindows,
      isUbuntu,
      cwd: process.cwd(),
      wsl: process.env.WSL_DISTRO_NAME
    });
    
    const pythonCommand = process.env.PYTHON_PATH || path.join(process.cwd(), 'venv', isWindows && !isUbuntu ? 'Scripts\\python.exe' : 'bin/python3');
    
    console.log('Using Python command:', pythonCommand);
    console.log('Environment PYTHON_PATH:', process.env.PYTHON_PATH);
    console.log('Current working directory:', process.cwd());
    
    // Try to find a working Python executable
    let finalPythonCommand = pythonCommand;
    
    // If PYTHON_PATH is set but doesn't work, try alternatives
    if (process.env.PYTHON_PATH) {
      console.log('PYTHON_PATH is set, but will try alternatives if it fails');
    }
    
    // For Ubuntu/Linux or when on WSL, try multiple Python paths
    if (isUbuntu || !isWindows) {
      const alternativePaths = [
        path.join(process.cwd(), 'venv', 'bin', 'python3'),
        path.join(process.cwd(), 'venv', 'bin', 'python'),
        '/usr/bin/python3',
        '/usr/bin/python',
        'python3',
        'python'
      ];
      
      // Use the first available path
      for (const altPath of alternativePaths) {
        try {
          if (fs.existsSync(altPath)) {
            console.log(`Found working Python at: ${altPath}`);
            finalPythonCommand = altPath;
            break;
          }
        } catch {
          // If fs.existsSync fails, try the path anyway
          console.log(`Trying Python path: ${altPath}`);
          finalPythonCommand = altPath;
          break;
        }
      }
    }
    
    console.log(`Final Python command: ${finalPythonCommand}`);
    
    // Validate that we have a Python command
    if (!finalPythonCommand) {
      reject(new Error('No valid Python executable found'));
      return;
    }
    
    // Use direct Python execution since we removed complex dependencies
    const pythonProcess = spawn(finalPythonCommand, args, {
      cwd: process.cwd(),
      env: {
        ...process.env,
        // Ensure Python can find the script
        PYTHONPATH: process.cwd(),
        // Force UTF-8 encoding for Unicode handling
        PYTHONIOENCODING: 'utf-8',
        PYTHONUTF8: '1',
        // Additional environment variables for Ubuntu/Linux compatibility
        LANG: 'en_US.UTF-8',
        LC_ALL: 'en_US.UTF-8'
      },
      stdio: ['ignore', 'pipe', 'pipe'] // Explicitly set stdio
    });

    let stdout = '';
    let stderr = '';

    pythonProcess.stdout?.on('data', (data: Buffer) => {
      stdout += data.toString();
    });

    pythonProcess.stderr?.on('data', (data: Buffer) => {
      stderr += data.toString();
    });

    pythonProcess.on('close', (code: number | null) => {
      console.log('Python process finished with code:', code);
      console.log('Python stdout:', stdout);
      console.log('Python stderr:', stderr);
      
      if (code === 0) {
        try {
          // Parse the JSON response from Python script
          const response = JSON.parse(stdout);
          resolve(response);
        } catch (error) {
          console.error('Failed to parse Python response:', stdout);
          reject(new Error(`Failed to parse Python response: ${error}`));
        }
      } else {
        console.error('Python process failed:', { code, stdout, stderr });
        reject(new Error(`Python process failed with code ${code}: ${stderr || 'No error message'}`));
      }
    });

    pythonProcess.on('error', (error: Error) => {
      reject(new Error(`Failed to spawn Python process: ${error.message}`));
    });
  });
}

/**
 * POST /api/chatbot
 * Main chatbot endpoint that handles user messages and returns AI responses
 */
export async function POST(request: NextRequest) {
  try {
    // Check authentication
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Parse request body
    const body: ChatbotRequest = await request.json();
    const { message, sessionId, profileId, model, temperature, documentContext, websiteLanguage } = body;

    // Validate required fields
    if (!message || typeof message !== 'string' || message.trim().length === 0) {
      return NextResponse.json(
        { error: 'Message is required' },
        { status: 400 }
      );
    }

    // Get or create chat session - force new session if sessionId is null (page refresh)
    const chatSession = sessionId 
      ? ChatMemoryService.getOrCreateSession(session.user.id, sessionId)
      : ChatMemoryService.forceNewSession(session.user.id);
    
    // Add user message to conversation history
    ChatMemoryService.addMessage(
      chatSession.sessionId,
      'user',
      message.trim()
    );

    // Fetch user health context securely
    let userContext = '';
    try {
      const healthContext = await UserDataService.getUserHealthContext(session.user.id);
      userContext = UserDataService.contextToPrompt(healthContext);
      
      // Add document context if provided
      if (documentContext) {
        // Check if filePath is provided and valid
        if (!documentContext.filePath) {
          console.warn('Document context provided but filePath is undefined:', documentContext);
          userContext += `\n\nATTACHED DOCUMENT:\nFile Name: ${documentContext.name}\nFile Type: ${documentContext.fileType}\nNote: File path not available`;
        } else {
          // Resolve the file path - ensure it's absolute and accessible
          const resolvedFilePath = path.isAbsolute(documentContext.filePath) 
            ? documentContext.filePath 
            : path.join(process.cwd(), documentContext.filePath);
          
          console.log('Document context provided:', {
            name: documentContext.name,
            fileType: documentContext.fileType,
            originalPath: documentContext.filePath,
            resolvedPath: resolvedFilePath
          });
          
          // Check if file exists
          try {
            const fs = await import('fs');
            const fileExists = fs.existsSync(resolvedFilePath);
            console.log(`File exists check: ${fileExists} for ${resolvedFilePath}`);
            
            if (fileExists) {
              const stats = fs.statSync(resolvedFilePath);
              console.log(`File size: ${stats.size} bytes`);
            }
          } catch (error) {
            console.warn('File accessibility check failed:', error);
          }
          
          userContext += `\n\nATTACHED DOCUMENT:\nFile Name: ${documentContext.name}\nFile Type: ${documentContext.fileType}\nFile Path: ${resolvedFilePath}`;
        }
      }
    } catch (error) {
      console.warn('Failed to fetch user context:', error);
      userContext = 'USER HEALTH CONTEXT: Unable to load user profile data';
      
      // Still add document context if provided, even if health context failed
      if (documentContext) {
        // Check if filePath is provided and valid
        if (!documentContext.filePath) {
          console.warn('Document context provided but filePath is undefined in catch block:', documentContext);
          userContext += `\n\nATTACHED DOCUMENT:\nFile Name: ${documentContext.name}\nFile Type: ${documentContext.fileType}\nNote: File path not available`;
        } else {
          // Resolve the file path - ensure it's absolute and accessible
          const resolvedFilePath = path.isAbsolute(documentContext.filePath) 
            ? documentContext.filePath 
            : path.join(process.cwd(), documentContext.filePath);
          
          userContext += `\n\nATTACHED DOCUMENT:\nFile Name: ${documentContext.name}\nFile Type: ${documentContext.fileType}\nFile Path: ${resolvedFilePath}`;
        }
      }
    }

    // Get latest analysis results for richer context (both used and unused)
    let latestAnalysisResults: Array<{ id: string; created_at: Date; analysis_results: unknown; wellness_advice: unknown; patient_profile: unknown; used_for_profile_update: boolean }> = [];
    try {
      // Get last 10 analysis results regardless of usage status, but prioritize recent ones
      latestAnalysisResults = await prisma.analysisResult.findMany({
        where: {
          survey: { userId: session.user.id },
          // Only include analyses from last 6 months for relevance
          created_at: {
            gte: new Date(Date.now() - 6 * 30 * 24 * 60 * 60 * 1000) // 6 months ago
          }
        },
        orderBy: { created_at: 'desc' },
        take: 10, // Increased from 1 to 10 for better context
        select: {
          id: true,
          created_at: true,
          analysis_results: true,
          wellness_advice: true,
          patient_profile: true,
          used_for_profile_update: true
        }
      });
    } catch (e) {
      console.warn('Failed to fetch latest analysis results:', e);
    }

    if (latestAnalysisResults.length > 0) {
      userContext += '\n\nRECENT ANALYSIS RESULTS:';
      
      // Add each analysis result with clear temporal context
      latestAnalysisResults.forEach((analysis, index) => {
        const isLatest = index === 0;
        const daysSince = Math.floor((Date.now() - analysis.created_at.getTime()) / (1000 * 60 * 60 * 24));
        const timeDescription = daysSince === 0 ? 'today' : daysSince === 1 ? 'yesterday' : `${daysSince} days ago`;
        
        userContext += `\n\n${isLatest ? 'LATEST' : `#${index + 1}`} ANALYSIS (${timeDescription}, ID: ${analysis.id}):`;
        
        if (analysis.patient_profile) {
          userContext += `\n- Patient Profile: ${JSON.stringify(analysis.patient_profile).substring(0, 800)}`;
        }
        if (analysis.analysis_results) {
          userContext += `\n- Key Analysis Data: ${JSON.stringify(analysis.analysis_results).substring(0, 800)}`;
        }
        if (analysis.wellness_advice) {
          userContext += `\n- Wellness Advice: ${JSON.stringify(analysis.wellness_advice).substring(0, 500)}`;
        }
        
        // Add usage status for context
        userContext += `\n- Status: ${analysis.used_for_profile_update ? 'Integrated into profile' : 'Available for profile update'}`;
      });
      
      userContext += '\n\n(When referencing analysis results, specify which date/analysis you\'re discussing. Compare trends across different time periods when relevant.)';
    }

    // Update session context more frequently to keep it fresh
    // Update on first message, every 5th message, or if new analysis results are available
    const shouldUpdateContext = chatSession.messages.length === 1 || 
                                 chatSession.messages.length % 5 === 0 ||
                                 !chatSession.contextSnapshot ||
                                 latestAnalysisResults.length > 0;
    
    if (shouldUpdateContext) {
      ChatMemoryService.updateSessionContext(chatSession.sessionId, userContext);
      console.log(`Updated session context for session ${chatSession.sessionId} (message count: ${chatSession.messages.length}, analyses: ${latestAnalysisResults.length})`);
    }

    // Get conversation history for AI context
    const conversationHistory = ChatMemoryService.getConversationForPrompt(chatSession.sessionId, 10);

    // Execute Python chatbot with conversation history and user context
    const pythonResponse = await executePythonChatbot(
      message.trim(),
      conversationHistory,
      session.user.id,
      profileId,
      model || DEFAULT_MODEL,
      temperature || 0.7,
      userContext,
      documentContext && documentContext.filePath ? (path.isAbsolute(documentContext.filePath) 
        ? documentContext.filePath 
        : path.join(process.cwd(), documentContext.filePath)) : undefined, // Pass resolved file path only if valid
      websiteLanguage // Pass website language from frontend
    );

    // Add assistant response to conversation history
    const assistantMessage = ChatMemoryService.addMessage(
      chatSession.sessionId,
      'assistant',
      pythonResponse.response || 'I apologize, but I encountered an error processing your request.',
      {
        model: pythonResponse.model_used,
        profileUpdateSuggested: pythonResponse.profile_update_detected
      }
    );

    // Check if the AI suggested profile updates
    if (pythonResponse.profile_update_detected) {
      console.log('AI suggested profile updates for user:', session.user.id);
      // Note: Actual profile updates would be handled by the frontend after user confirmation
    }

    // Trigger profile update process in background (every 10th message to avoid performance impact)
    if (chatSession.messages.length % 10 === 0) {
      console.log('🔄 Triggering background profile update process...');
      const profileService = new ProfileUpdateService();
      profileService.processAllPendingUpdates().catch(error => {
        console.error('Background profile update failed:', error);
      });
    }

    // Prepare response with session information
    const chatbotResponse: ChatbotResponse = {
      ...pythonResponse,
      sessionId: chatSession.sessionId,
      messageId: assistantMessage.id,
      conversationLength: chatSession.messages.length
    };

    return NextResponse.json(chatbotResponse);

  } catch (error) {
    console.error('Chatbot API Error:', error);
    
    return NextResponse.json(
      { 
        error: 'Internal server error',
        details: process.env.NODE_ENV === 'development' ? (error as Error).message : undefined
      },
      { status: 500 }
    );
  }
}

/**
 * GET /api/chatbot
 * Returns chatbot status and configuration
 */
export async function GET() {
  try {
    // Check authentication
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    return NextResponse.json({
      status: 'ready',
      userId: session.user.id,
      availableModels: [
        'google/gemini-2.0-flash-lite-001', // Primary Gemini 2 Flash Lite model
        'google/gemini-flash-1.5',         // Fallback Gemini Flash model
        'google/gemini-pro-1.5',           // Fallback Gemini model
        'openai/gpt-4o',                   // OpenAI fallback
        'openai/gpt-4o-mini',              // Faster/cheaper alternative
        'anthropic/claude-3.5-sonnet',
        'anthropic/claude-3-opus',
        'anthropic/claude-3-haiku'
      ],
      defaultModel: DEFAULT_MODEL, // Latest Gemini 2 Flash Lite model
      defaultTemperature: 0.7
    });

  } catch (error) {
    console.error('Chatbot Status API Error:', error);
    
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
