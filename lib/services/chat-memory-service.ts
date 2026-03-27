/**
 * Chat Memory Service
 * Manages conversation history for each user session
 * Memory persists during session and resets on logout
 */

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: Date;
  metadata?: {
    model?: string;
    profileUpdateSuggested?: boolean;
    contextVersion?: string;
  };
}

export interface ChatSession {
  sessionId: string;
  userId: string;
  messages: ChatMessage[];
  startedAt: Date;
  lastActivity: Date;
  contextSnapshot?: string; // User context at session start
}

class ChatMemoryService {
  private static sessions = new Map<string, ChatSession>();
  private static readonly MAX_MESSAGES_PER_SESSION = 20; // Reduced for better memory management
  private static readonly SESSION_TIMEOUT_MS = 30 * 60 * 1000; // 30 minutes (reset on page refresh)

  /**
   * Initialize or get existing chat session for user
   */
  static getOrCreateSession(userId: string, sessionId?: string): ChatSession {
    // Clean up expired sessions first
    this.cleanupExpiredSessions();

    // Generate session ID if not provided
    if (!sessionId) {
      sessionId = `chat_${userId}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }

    // Check if session exists and is valid
    const existingSession = this.sessions.get(sessionId);
    if (existingSession && existingSession.userId === userId) {
      existingSession.lastActivity = new Date();
      return existingSession;
    }

    // Create new session
    const newSession: ChatSession = {
      sessionId,
      userId,
      messages: [],
      startedAt: new Date(),
      lastActivity: new Date()
    };

    this.sessions.set(sessionId, newSession);
    console.log(`Created new chat session ${sessionId} for user ${userId}`);
    
    return newSession;
  }

  /**
   * Add message to session
   */
  static addMessage(
    sessionId: string, 
    role: 'user' | 'assistant' | 'system',
    content: string,
    metadata?: ChatMessage['metadata']
  ): ChatMessage {
    const session = this.sessions.get(sessionId);
    if (!session) {
      throw new Error(`Chat session ${sessionId} not found`);
    }

    const message: ChatMessage = {
      id: `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      role,
      content: content || '', // Ensure content is never undefined
      timestamp: new Date(),
      metadata
    };

    session.messages.push(message);
    session.lastActivity = new Date();

    // Improved memory management - delete oldest messages when limit reached
    if (session.messages.length > this.MAX_MESSAGES_PER_SESSION) {
      // Keep system messages and delete oldest user/assistant messages
      const systemMessages = session.messages.filter(m => m.role === 'system');
      const conversationMessages = session.messages.filter(m => m.role !== 'system');
      
      // Keep only the most recent conversation messages
      const messagesToKeep = this.MAX_MESSAGES_PER_SESSION - systemMessages.length;
      const recentConversationMessages = conversationMessages.slice(-messagesToKeep);
      
      session.messages = [...systemMessages, ...recentConversationMessages];
      
      console.log(`Trimmed session ${sessionId} to ${session.messages.length} messages`);
    }

    return message;
  }

  /**
   * Get conversation history for AI context
   */
  static getConversationHistory(sessionId: string, includeSystem = false): ChatMessage[] {
    const session = this.sessions.get(sessionId);
    if (!session) {
      return [];
    }

    return session.messages.filter(msg => 
      includeSystem || msg.role !== 'system'
    );
  }

  /**
   * Get formatted conversation for AI prompt
   */
  static getConversationForPrompt(sessionId: string, maxMessages = 8): string {
    const messages = this.getConversationHistory(sessionId, false);
    
    if (messages.length === 0) {
      return 'No previous conversation history.';
    }

    // Get recent messages for context (reduced from 10 to 8 for token management)
    const recentMessages = messages.slice(-maxMessages);
    
    const formattedMessages = recentMessages.map(msg => {
      const timestamp = msg.timestamp.toLocaleTimeString();
      // Truncate very long messages to prevent token issues, handle undefined content
      const content = msg.content && msg.content.length > 200 
        ? msg.content.substring(0, 200) + '...' 
        : (msg.content || '[No content]');
      return `[${timestamp}] ${msg.role === 'user' ? 'User' : 'Assistant'}: ${content}`;
    }).join('\n');

    return `Previous Conversation:\n${formattedMessages}\n\nCurrent Message:`;
  }

  /**
   * Update session context snapshot
   */
  static updateSessionContext(sessionId: string, contextSnapshot: string): void {
    const session = this.sessions.get(sessionId);
    if (session) {
      session.contextSnapshot = contextSnapshot;
    }
  }

  /**
   * Clear session (logout)
   */
  static clearSession(sessionId: string): boolean {
    const deleted = this.sessions.delete(sessionId);
    if (deleted) {
      console.log(`Cleared chat session ${sessionId}`);
    }
    return deleted;
  }

  /**
   * Clear all sessions for user (multiple device logout)
   */
  static clearUserSessions(userId: string): number {
    let cleared = 0;
    for (const [sessionId, session] of this.sessions.entries()) {
      if (session.userId === userId) {
        this.sessions.delete(sessionId);
        cleared++;
      }
    }
    
    if (cleared > 0) {
      console.log(`Cleared ${cleared} chat sessions for user ${userId}`);
    }
    
    return cleared;
  }

  /**
   * Get session info
   */
  static getSessionInfo(sessionId: string) {
    const session = this.sessions.get(sessionId);
    if (!session) {
      return null;
    }

    return {
      sessionId: session.sessionId,
      userId: session.userId,
      messageCount: session.messages.length,
      startedAt: session.startedAt,
      lastActivity: session.lastActivity,
      hasContext: !!session.contextSnapshot
    };
  }

  /**
   * Clean up expired sessions
   */
  private static cleanupExpiredSessions(): void {
    const now = Date.now();
    
    for (const [sessionId, session] of this.sessions.entries()) {
      const timeSinceLastActivity = now - session.lastActivity.getTime();
      
      if (timeSinceLastActivity > this.SESSION_TIMEOUT_MS) {
        this.sessions.delete(sessionId);
        console.log(`Cleaned up expired chat session ${sessionId}`);
      }
    }
  }

  /**
   * Get active session count for monitoring
   */
  static getActiveSessionCount(): number {
    this.cleanupExpiredSessions();
    return this.sessions.size;
  }

  /**
   * Get all sessions for a user (for debugging)
   */
  static getUserSessions(userId: string): ChatSession[] {
    return Array.from(this.sessions.values())
      .filter(session => session.userId === userId);
  }

  /**
   * Force create new session (used for page refresh scenarios)
   * Modified to preserve context better
   */
  static forceNewSession(userId: string): ChatSession {
    // Instead of clearing all sessions, just create a new one
    // This preserves other active sessions the user might have
    const sessionId = `chat_${userId}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    console.log(`Creating new session ${sessionId} for user ${userId} (preserving existing sessions)`);
    return this.getOrCreateSession(userId, sessionId);
  }
}

export default ChatMemoryService;
