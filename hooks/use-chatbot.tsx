import { useState, useCallback } from 'react';

/**
 * Chatbot Hook
 * 
 * Custom hook for managing chatbot interactions.
 * Provides easy-to-use interface for sending messages,
 * managing state, and handling responses.
 * 
 * Features:
 * - Message history management
 * - Loading states
 * - Error handling
 * - Model and temperature configuration
 * - Profile selection support
 */

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  profileInfo?: {
    id: string;
    displayName: string;
  };
}

export interface ChatbotConfig {
  model?: string;
  temperature?: number;
  profileId?: string;
}

export interface ChatbotState {
  messages: ChatMessage[];
  sessionId: string | null;
  conversationLength: number;
  isLoading: boolean;
  error: string | null;
  config: ChatbotConfig;
}

export function useChatbot() {
  const [state, setState] = useState<ChatbotState>({
    messages: [
      {
        id: 'welcome',
        role: 'assistant',
        content: 'Hello! I\'m your AI health assistant. How can I help you today?',
        timestamp: new Date()
      }
    ],
    sessionId: null,
    conversationLength: 0,
    isLoading: false,
    error: null,
    config: {
      model: 'openai/gpt-4o',
      temperature: 0.7
    }
  });

  /**
   * Send a message to the chatbot
   */
  const sendMessage = useCallback(async (content: string) => {
    if (!content.trim()) return;

    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: content.trim(),
      timestamp: new Date()
    };

    // Add user message to chat
    setState(prev => ({
      ...prev,
      messages: [...prev.messages, userMessage],
      isLoading: true,
      error: null
    }));

    try {
      // Get website language from URL path (e.g. /fr-fr/page -> French)
      const getWebsiteLanguage = (): string => {
        if (typeof window === 'undefined') return 'English';
        
        const pathSegment = window.location.pathname.split('/')[1];
        const languageMap: Record<string, string> = {
          'fr-fr': 'French',
          'en-us': 'English', 
          'en-gb': 'English',
          'es-es': 'Spanish',
          'it-it': 'Italian',
          'pt-pt': 'Portuguese'
        };
        
        return languageMap[pathSegment] || 'English';
      };

      // Send message to API
      const response = await fetch('/api/chatbot', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          message: content.trim(),
          sessionId: state.sessionId, // Include sessionId to maintain continuity
          model: state.config.model,
          temperature: state.config.temperature,
          profileId: state.config.profileId,
          websiteLanguage: getWebsiteLanguage() // Pass website language
        })
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      
      if (data.response) {
        const assistantMessage: ChatMessage = {
          id: data.messageId || (Date.now().toString() + '-response'),
          role: 'assistant',
          content: data.response,
          timestamp: new Date(),
          profileInfo: data.profileInfo
        };

        setState(prev => ({
          ...prev,
          messages: [...prev.messages, assistantMessage],
          isLoading: false,
          conversationLength: data.conversationLength || prev.conversationLength + 1,
          sessionId: data.sessionId || prev.sessionId
        }));
      } else {
        throw new Error(data.error || 'Failed to get response');
      }
    } catch (error) {
      console.error('Chatbot API error:', error);
      
      const errorMessage: ChatMessage = {
        id: Date.now().toString() + '-error',
        role: 'assistant',
        content: 'Sorry, I encountered an error. Please try again.',
        timestamp: new Date()
      };

      setState(prev => ({
        ...prev,
        messages: [...prev.messages, errorMessage],
        isLoading: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      }));
    }
  }, [state.config.model, state.config.temperature, state.config.profileId]);

  /**
   * Update chatbot configuration
   */
  const updateConfig = useCallback((newConfig: Partial<ChatbotConfig>) => {
    setState(prev => ({
      ...prev,
      config: { ...prev.config, ...newConfig }
    }));
  }, []);

  /**
   * Clear chat messages and reset session
   */
  const clearMessages = useCallback(async () => {
    // Clear session on server if exists
    if (state.sessionId) {
      try {
        await fetch('/api/chatbot/session', {
          method: 'DELETE'
        });
      } catch (error) {
        console.warn('Failed to clear server session:', error);
      }
    }

    setState(prev => ({
      ...prev,
      messages: [
        {
          id: 'welcome',
          role: 'assistant',
          content: 'Hello! I\'m your AI health assistant. How can I help you today?',
          timestamp: new Date()
        }
      ],
      sessionId: null,
      conversationLength: 0,
      error: null
    }));
  }, [state.sessionId]);

  /**
   * Clear error state
   */
  const clearError = useCallback(() => {
    setState(prev => ({ ...prev, error: null }));
  }, []);

  return {
    // State
    messages: state.messages,
    isLoading: state.isLoading,
    error: state.error,
    sessionInfo: {
      sessionId: state.sessionId,
      conversationLength: state.conversationLength
    },
    config: state.config,
    
    // Actions
    sendMessage,
    updateConfig,
    clearMessages,
    clearError
  };
}
