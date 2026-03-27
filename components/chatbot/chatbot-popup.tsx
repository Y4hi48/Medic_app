'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { MessageCircle, X, Send, Loader2, Maximize2, Minimize2, ExternalLink, BookOpen, Move, RotateCcw, Paperclip, FolderOpen } from 'lucide-react';
import { usePathname } from 'next/navigation';
import { MedicalLink } from '@/components/ui/medical-tooltip';
import { MedicalTerm } from '@/components/ui/medical-term';
import { processAIResponse } from '@/lib/utils/citation-utils';
import { extractMedicalTerms } from '@/lib/utils/medical-content-utils';
import { FileUpload } from './file-upload';
import { DocumentSelector } from './document-selector';
import { useLanguage } from '@/lib/lang/language-provider';

interface ChatbotPopupProps {
  className?: string;
}

// Window position and size interface
interface WindowState {
  x: number;
  y: number;
  width: number;
  height: number;
  isFullscreen: boolean;
}

// Default window state - position from top-left for normal behavior
const getDefaultWindowState = (): WindowState => {
  // Use a try-catch to handle SSR vs client-side safely
  try {
    if (typeof window !== 'undefined' && window.innerWidth && window.innerHeight) {
      return {
        x: window.innerWidth - 420, // 20px from right edge
        y: window.innerHeight - 620, // 20px from bottom edge  
        width: 400,
        height: 600,
        isFullscreen: false
      };
    }
  } catch {
    // Handle any window access errors during SSR
    console.debug('Window not available during SSR, using fallback position');
  }
  
  // Fallback for SSR or when window is not available
  return {
    x: 16,
    y: 16,
    width: 400,
    height: 600,
    isFullscreen: false
  };
};

// Multilingual welcome messages
const getWelcomeMessage = (locale: string): string => {
  const messages = {
    'fr-fr': 'Bonjour, je suis votre assistant personnalisé, medic. Je suis là pour vous aider à comprendre vos rapports AI, symptômes, ou toute autre question de santé que vous pourriez avoir. Par où souhaitez-vous commencer ?',
    'en-us': 'Hello, I\'m your personalized assistant, medic. I\'m here to help you understand your AI reports, symptoms, or any other health questions you may have. Where would you like to begin?',
    'en-gb': 'Hello, I\'m your personalized assistant, medic. I\'m here to help you understand your AI reports, symptoms, or any other health questions you may have. Where would you like to begin?',
    'es-es': 'Hola, soy tu asistente personalizado, medic. Estoy aquí para ayudarte a entender tus informes de AI, síntomas, o cualquier otra pregunta de salud que puedas tener. ¿Por dónde te gustaría comenzar?',
    'it-it': 'Ciao, sono il tuo assistente personalizzato, medic. Sono qui per aiutarti a capire i tuoi rapporti AI, sintomi, o qualsiasi altra domanda sulla salute che potresti avere. Da dove vorresti iniziare?',
    'pt-pt': 'Olá, eu sou seu assistente personalizado, medic. Estou aqui para ajudá-lo a entender seus relatórios de AI, sintomas, ou qualquer outra pergunta de saúde que você possa ter. Por onde gostaria de começar?'
  };
  
  return messages[locale as keyof typeof messages] || messages['en-us'];
};

// Multilingual initial chat welcome messages
const getInitialWelcomeMessage = (locale: string): string => {
  const messages = {
    'fr-fr': 'Bonjour ! Je suis votre Assistant Santé IA, medic. Mon rôle est de vous aider à comprendre vos données de santé et d\'explorer avec vous des options de bien-être personnalisées.',
    'en-us': 'Hello! I\'m your AI Health Assistant, medic. My role is to help you understand your health data and explore personalized wellness options with you.',
    'en-gb': 'Hello! I\'m your AI Health Assistant, medic. My role is to help you understand your health data and explore personalized wellness options with you.',
    'es-es': '¡Hola! Soy tu Asistente de Salud IA, medic. Mi función es ayudarte a entender tus datos de salud y explorar contigo opciones de bienestar personalizadas.',
    'it-it': 'Ciao! Sono il tuo Assistente Sanitario IA, medic. Il mio ruolo è aiutarti a comprendere i tuoi dati sulla salute ed esplorare con te opzioni di benessere personalizzate.',
    'pt-pt': 'Olá! Eu sou seu Assistente de Saúde IA, medic. Meu papel é ajudá-lo a entender seus dados de saúde e explorar opções de bem-estar personalizadas com você.'
  };
  
  return messages[locale as keyof typeof messages] || messages['en-us'];
};

// Multilingual chatbot titles/headers
const getChatbotTitle = (locale: string): string => {
  const titles = {
    'fr-fr': 'Assistant Santé IA',
    'en-us': 'AI Health Assistant',
    'en-gb': 'AI Health Assistant',
    'es-es': 'Asistente de Salud IA',
    'it-it': 'Assistente Sanitario IA',
    'pt-pt': 'Assistente de Saúde IA'
  };
  
  return titles[locale as keyof typeof titles] || titles['en-us'];
};

// Multilingual footer messages
const getFooterMessage = (locale: string): string => {
  const messages = {
    'fr-fr': 'À des fins éducatives seulement. Ne remplace pas les conseils médicaux. Consultez toujours votre médecin.',
    'en-us': 'For educational purposes only. Not a substitute for medical advice. Always consult your doctor.',
    'en-gb': 'For educational purposes only. Not a substitute for medical advice. Always consult your doctor.',
    'es-es': 'Solo con fines educativos. No es un sustituto del consejo médico. Siempre consulte a su médico.',
    'it-it': 'Solo a scopo educativo. Non sostituisce il consiglio medico. Consulta sempre il tuo medico.',
    'pt-pt': 'Apenas para fins educacionais. Não substitui o conselho médico. Sempre consulte seu médico.'
  };
  
  return messages[locale as keyof typeof messages] || messages['en-us'];
};

// Multilingual input placeholders
const getInputPlaceholder = (locale: string): string => {
  const placeholders = {
    'fr-fr': 'Posez-moi des questions sur votre santé...',
    'en-us': 'Ask me about your health...',
    'en-gb': 'Ask me about your health...',
    'es-es': 'Pregúntame sobre tu salud...',
    'it-it': 'Chiedimi della tua salute...',
    'pt-pt': 'Pergunte-me sobre sua saúde...'
  };
  
  return placeholders[locale as keyof typeof placeholders] || placeholders['en-us'];
};

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: Date;
  isStreaming?: boolean; // New property for streaming state
  // Legacy properties for backward compatibility
  searchResults?: Array<{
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
  medicalTermsFound?: string[];
}

// Dictionary type for multilingual support
interface Dictionary {
  chatbot?: {
    consent?: {
      title: string;
      message: string;
      agree: string;
      refuse: string;
      refusalMessage: string;
    };
  };
}

interface ChatbotState {
  messages: ChatMessage[];
  sessionId: string | null;
  conversationLength: number;
  isLoading: boolean;

  streamingMessageId?: string; // Track which message is currently streaming
  documentContext?: {
    id: string;
    name: string;
    filePath: string;
    fileType: string;
  };
}

/**
 * Process message content to handle markdown formatting and medical terms
 * Converts **bold** and *italic* to HTML and creates medical term tooltips
 */
const processMessageContent = (content: string): React.ReactNode => {
  // Process the AI response to extract citations and medical links
  const processed = processAIResponse(content);
  
  // Extract medical terms for tooltips
  const medicalTerms = extractMedicalTerms(content);
  const medicalTermsMap = new Map(medicalTerms.map(term => [term.term.toLowerCase(), term.definition]));
  
  // Remove PROFILE_UPDATE_SUGGESTION from user-facing content (both old and new formats)
  const cleanContent = processed.content
    .replace(/<!--PROFILE_UPDATE_SUGGESTION_JSON:\s*[\s\S]*?-->/g, '')
    .replace(/PROFILE_UPDATE_SUGGESTION:\s*\{[^}]*\}/g, '')
    .replace(/<!--PROFILE_UPDATE_SUGGESTION:\s*\{[^}]*\}-->/g, '')
    .trim();
  
  // Split by lines and process each line
  const lines = cleanContent.split('\n').map((line, lineIndex) => {
    if (line.trim() === '') {
      return <div key={lineIndex} className="h-2" />;
    }
    
    // Process medical terms and links in the line
    const lineElements: React.ReactNode[] = [];
    let lastIndex = 0;
    
    // Find all medical terms **term** and links [text](url)
    const patterns = [
      { regex: /\*\*(.*?)\*\*/g, type: 'medical' as const },
      { regex: /\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g, type: 'link' as const }
    ];
    
    const matches: Array<{ start: number; end: number; type: 'medical' | 'link'; text: string; url?: string; }> = [];
    
    patterns.forEach(pattern => {
      let match;
      while ((match = pattern.regex.exec(line)) !== null) {
        if (match.index !== undefined) {
          matches.push({
            start: match.index,
            end: match.index + match[0].length,
            type: pattern.type,
            text: match[1],
            url: pattern.type === 'link' ? match[2] : undefined
          });
        }
      }
    });
    
    // Sort matches by start position
    matches.sort((a, b) => a.start - b.start);
    
    // Process matches
    matches.forEach((match, matchIndex) => {
      // Add text before the match
      if (match.start > lastIndex) {
        const beforeText = line.slice(lastIndex, match.start);
        if (beforeText) {
          lineElements.push(
            <span 
              key={`before-${lineIndex}-${matchIndex}`}
              dangerouslySetInnerHTML={{ __html: beforeText }}
            />
          );
        }
      }
      
      // Add the match element
      if (match.type === 'medical') {
        const definition = medicalTermsMap.get(match.text.toLowerCase());
        if (definition) {
          lineElements.push(
            <MedicalTerm 
              key={`medical-${lineIndex}-${matchIndex}`}
              definition={definition}
            >
              <strong>{match.text}</strong>
            </MedicalTerm>
          );
        } else {
          lineElements.push(
            <strong key={`bold-${lineIndex}-${matchIndex}`}>
              {match.text}
            </strong>
          );
        }
      } else if (match.type === 'link' && match.url) {
        lineElements.push(
          <MedicalLink 
            key={`link-${lineIndex}-${matchIndex}`}
            url={match.url}
          >
            {match.text}
          </MedicalLink>
        );
      }
      
      lastIndex = match.end;
    });
    
    // Add remaining text after all matches
    if (lastIndex < line.length) {
      const remainingText = line.slice(lastIndex);
      if (remainingText) {
        lineElements.push(
          <span 
            key={`after-${lineIndex}`}
            dangerouslySetInnerHTML={{ __html: remainingText }}
          />
        );
      }
    }
    
    // If no matches were processed, handle as simple text
    if (lineElements.length === 0) {
      // Process basic markdown for italic
      const processedLine = line.replace(/\*(.*?)\*/g, '<em>$1</em>');
      
      if (processedLine.includes('<em>')) {
        return (
          <div 
            key={lineIndex} 
            dangerouslySetInnerHTML={{ __html: processedLine }}
            className="leading-relaxed"
          />
        );
      }
      
      return (
        <div key={lineIndex} className="leading-relaxed">
          {line}
        </div>
      );
    }
    
    return (
      <div key={lineIndex} className="leading-relaxed">
        {lineElements}
      </div>
    );
  });
  
  return <div className="space-y-1">{lines}</div>;
};

/**
 * Render citations section for assistant messages
 */
const renderCitations = (content: string): React.ReactNode => {
  const processed = processAIResponse(content);
  
  if (processed.citations.length === 0) {
    return null;
  }
  
  return (
    <div className="mt-3 pt-3 border-t border-border/30">
      <div className="text-xs text-muted-foreground mb-2 flex items-center gap-1">
        <BookOpen className="w-3 h-3" />
        Sources & References:
      </div>
      <div className="space-y-2">
        {processed.citations.map((citation, index) => (
          <div key={index} className="text-xs">
            <a
              href={citation.url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-600 hover:text-blue-800 underline font-medium"
            >
              {citation.title}
            </a>
            {citation.description && (
              <div className="text-muted-foreground mt-1">
                {citation.description}
              </div>
            )}
            {citation.source && (
              <div className="text-green-600 text-xs font-medium mt-1 flex items-center gap-1">
                <span className="w-2 h-2 bg-green-400 rounded-full"></span>
                {citation.source}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

/**
 * Chatbot Popup Component
 * 
 * Original clean design with memory functionality
 */
export function ChatbotPopup({ className }: ChatbotPopupProps) {
  const { locale } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);
  const [inputMessage, setInputMessage] = useState('');
  const [showWelcomeTooltip, setShowWelcomeTooltip] = useState(false);
  const [sessionStarted, setSessionStarted] = useState(false);
  const [welcomeMessageDismissed, setWelcomeMessageDismissed] = useState(false);
  const [chatInitialized, setChatInitialized] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [isResizing, setIsResizing] = useState(false);
  const [isClient, setIsClient] = useState(false);
  const [showFileUpload, setShowFileUpload] = useState(false);
  const [showDocumentSelector, setShowDocumentSelector] = useState(false);
  
  // Consent state
  const [showConsentPopup, setShowConsentPopup] = useState(false);
  const [userConsent, setUserConsent] = useState<string | null>(null); // 'agreed', 'refused', or null
  const [consentLoading, setConsentLoading] = useState(false);
  const [dictionary, setDictionary] = useState<Dictionary | null>(null);
  const [dictionaryLoading, setDictionaryLoading] = useState(true);
  
  // Window state with SSR-safe initialization
  const [windowState, setWindowState] = useState<WindowState>(() => {
    // Always return the same default state during SSR
    return {
      x: 16,
      y: 16,
      width: 400,
      height: 600,
      isFullscreen: false
    };
  });

  // Load saved window state on client-side only to avoid hydration mismatch
  useEffect(() => {
    setIsClient(true);
    
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('chatbot-window-state');
      if (saved) {
        try {
          const parsedState = { ...getDefaultWindowState(), ...JSON.parse(saved) };
          setWindowState(parsedState);
        } catch (error) {
          console.error('Error parsing saved window state:', error);
          setWindowState(getDefaultWindowState());
        }
      } else {
        setWindowState(getDefaultWindowState());
      }
    }
  }, []);
  
  const pathname = usePathname();
  const streamingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const welcomeIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const dragRef = useRef<{ offsetX: number; offsetY: number } | null>(null);
  const resizeRef = useRef<{ startX: number; startY: number; startWidth: number; startHeight: number } | null>(null);
  
  // Save window state to localStorage
  const saveWindowState = useCallback((newState: WindowState) => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('chatbot-window-state', JSON.stringify(newState));
    }
    setWindowState(newState);
  }, []);
  
  // Handle drag start
  const handleDragStart = useCallback((e: React.MouseEvent) => {
    if (windowState.isFullscreen) return;
    setIsDragging(true);
    dragRef.current = {
      offsetX: e.clientX - windowState.x,
      offsetY: e.clientY - windowState.y
    };
  }, [windowState.isFullscreen, windowState.x, windowState.y]);
  
  // Handle resize start
  const handleResizeStart = useCallback((e: React.MouseEvent) => {
    if (windowState.isFullscreen) return;
    e.stopPropagation();
    setIsResizing(true);
    resizeRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      startWidth: windowState.width,
      startHeight: windowState.height
    };
  }, [windowState.isFullscreen, windowState.width, windowState.height]);
  
  // Handle mouse move for dragging and resizing
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (isDragging && dragRef.current) {
        const newX = Math.max(0, Math.min(window.innerWidth - windowState.width, e.clientX - dragRef.current.offsetX));
        const newY = Math.max(0, Math.min(window.innerHeight - windowState.height, e.clientY - dragRef.current.offsetY));
        
        setWindowState(prev => ({ ...prev, x: newX, y: newY }));
      } else if (isResizing && resizeRef.current) {
        // Top-left resize: mouse movement in negative direction increases size
        const deltaX = resizeRef.current.startX - e.clientX; // Inverted for top-left
        const deltaY = resizeRef.current.startY - e.clientY; // Inverted for top-left
        
        const newWidth = Math.max(350, Math.min(800, resizeRef.current.startWidth + deltaX));
        const newHeight = Math.max(400, Math.min(window.innerHeight - 100, resizeRef.current.startHeight + deltaY));
        
        // Also need to adjust position so the bottom-right corner stays in place
        const widthDiff = newWidth - windowState.width;
        const heightDiff = newHeight - windowState.height;
        
        setWindowState(prev => ({ 
          ...prev, 
          width: newWidth, 
          height: newHeight,
          x: Math.max(0, prev.x - widthDiff),
          y: Math.max(0, prev.y - heightDiff)
        }));
      }
    };
    
    const handleMouseUp = () => {
      if (isDragging || isResizing) {
        saveWindowState(windowState);
      }
      setIsDragging(false);
      setIsResizing(false);
      dragRef.current = null;
      resizeRef.current = null;
    };
    
    if (isDragging || isResizing) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
      
      return () => {
        document.removeEventListener('mousemove', handleMouseMove);
        document.removeEventListener('mouseup', handleMouseUp);
      };
    }
  }, [isDragging, isResizing, windowState, saveWindowState]);

  // Toggle fullscreen
  const toggleFullscreen = useCallback(() => {
    const newState = {
      ...windowState,
      isFullscreen: !windowState.isFullscreen
    };
    saveWindowState(newState);
  }, [windowState, saveWindowState]);

  // Reset to default position
  const resetPosition = useCallback(() => {
    saveWindowState(getDefaultWindowState());
  }, [saveWindowState]);
  
  // Get current locale from URL
  const getCurrentLocale = (): string => {
    if (!pathname) return 'en-us';
    const segments = pathname.split('/');
    return segments[1] || 'en-us';
  };

  // Chat state with memory - maintain session unless explicitly reset
  const [chatState, setChatState] = useState<ChatbotState>({
    messages: [], // Start with empty messages array
    sessionId: null, // Will be set after first message
    conversationLength: 0,
    isLoading: false,
    
      });
  
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatState.messages]);

  // Show welcome tooltip on hover - no auto-hide, stays until manually closed
  useEffect(() => {
    // No automatic timeout - tooltip stays visible until manually closed
    // This ensures the call to action remains visible as requested
  }, [showWelcomeTooltip]);

  // Show welcome tooltip periodically when chatbot is closed and session started
  useEffect(() => {
    if (sessionStarted && !isOpen && welcomeMessageDismissed) {
      welcomeIntervalRef.current = setInterval(() => {
        setShowWelcomeTooltip(true);
      }, 10 * 60 * 1000); // Every 10 minutes
    } else {
      if (welcomeIntervalRef.current) {
        clearInterval(welcomeIntervalRef.current);
        welcomeIntervalRef.current = null;
      }
    }
    
    return () => {
      if (welcomeIntervalRef.current) {
        clearInterval(welcomeIntervalRef.current);
      }
    };
  }, [sessionStarted, isOpen, welcomeMessageDismissed]);

  // Auto-show welcome message on component mount (when user logs in) - resets for each new session
  useEffect(() => {
    // Reset welcome message state for new session and show tooltip after a short delay
    setWelcomeMessageDismissed(false); // Reset dismissal state for new session
    const timer = setTimeout(() => {
      setSessionStarted(true);
      setShowWelcomeTooltip(true);
    }, 2000); // Show after 2 seconds of page load

    return () => clearTimeout(timer);
  }, []); // Empty dependency array means this runs once on mount

  // Show welcome tooltip briefly on first session start (legacy behavior)
  useEffect(() => {
    if (sessionStarted && !welcomeMessageDismissed) {
      setTimeout(() => {
        setShowWelcomeTooltip(true);
      }, 1000);
    }
  }, [sessionStarted, welcomeMessageDismissed]);

  // Cleanup streaming timeout on unmount
  useEffect(() => {
    return () => {
      if (streamingTimeoutRef.current) {
        clearTimeout(streamingTimeoutRef.current);
      }
      if (welcomeIntervalRef.current) {
        clearInterval(welcomeIntervalRef.current);
      }
    };
  }, []);

  // Function to parse and execute profile updates
  const handleProfileUpdate = async (responseText: string) => {
    // Safety check for undefined or null responseText
    if (!responseText || typeof responseText !== 'string') {
      return;
    }
    
    // Preferred format: JSON payload in HTML comment.
    const profileUpdateJsonMatch = responseText.match(/<!--PROFILE_UPDATE_SUGGESTION_JSON:\s*([\s\S]*?)-->/);

    if (profileUpdateJsonMatch) {
      try {
        const parsed = JSON.parse(profileUpdateJsonMatch[1].trim()) as Record<string, unknown>;
        const updates: Record<string, unknown> = { ...parsed };

        // Optional ergonomic wrapper to keep room for future extensibility.
        if (
          updates.profile &&
          typeof updates.profile === 'object' &&
          updates.profile !== null &&
          !Array.isArray(updates.profile)
        ) {
          Object.assign(updates, updates.profile as Record<string, unknown>);
          delete updates.profile;
        }
        
        if (Object.keys(updates).length > 0) {
          const response = await fetch('/api/profile/update', {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              ...updates,
              update_source: 'chatbot'
            }),
          });
          
          if (response.ok) {
            // Profile updated successfully - no feedback message needed
            console.log('Profile updated:', Object.keys(updates));
          }
        }
      } catch (error) {
        console.error('Error parsing JSON profile updates:', error);
      }
      return;
    }

    // Legacy format fallback for backward compatibility.
    const profileUpdateMatch = responseText.match(/PROFILE_UPDATE_SUGGESTION:\s*\{([^}]+)\}/) ||
                               responseText.match(/<!--PROFILE_UPDATE_SUGGESTION:\s*\{([^}]+)\}-->/);

    if (profileUpdateMatch) {
      try {
        const updateString = profileUpdateMatch[1];
        const updates: Record<string, unknown> = {};

        const pairs = updateString.split(',');
        for (const pair of pairs) {
          const [key, value] = pair.split(':').map(s => s.trim());
          if (key && value) {
            const cleanKey = key.replace(/["']/g, '');
            let cleanValue: unknown = value.replace(/["']/g, '');

            if (!isNaN(Number(cleanValue))) {
              cleanValue = Number(cleanValue);
            }

            updates[cleanKey] = cleanValue;
          }
        }

        if (Object.keys(updates).length > 0) {
          const response = await fetch('/api/profile/update', {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              ...updates,
              update_source: 'chatbot'
            }),
          });

          if (response.ok) {
            console.log('Profile updated (legacy marker):', Object.keys(updates));
          }
        }
      } catch (error) {
        console.error('Error parsing legacy profile updates:', error);
      }
    }
  };

  // Function to simulate streaming response word by word
  const streamResponse = (fullResponse: string, messageId: string, onComplete?: () => void) => {
    const words = fullResponse.split(' ');
    let currentWordIndex = 0;
    let currentText = '';

    const streamNextWord = () => {
      if (currentWordIndex < words.length) {
        currentText += (currentWordIndex > 0 ? ' ' : '') + words[currentWordIndex];
        
        setChatState(prev => ({
          ...prev,
          messages: prev.messages.map(msg => 
            msg.id === messageId 
              ? { ...msg, content: currentText, isStreaming: true }
              : msg
          )
        }));

        currentWordIndex++;
        
        // Scroll to bottom as content updates
        setTimeout(() => {
          messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
        }, 50);

        // Continue streaming with variable delay (20-80ms per word)
        const delay = Math.random() * 60 + 20;
        streamingTimeoutRef.current = setTimeout(streamNextWord, delay);
      } else {
        // Streaming complete
        setChatState(prev => ({
          ...prev,
          messages: prev.messages.map(msg => 
            msg.id === messageId 
              ? { ...msg, isStreaming: false }
              : msg
          ),
          streamingMessageId: undefined
        }));
        
        // Call completion callback
        if (onComplete) {
          onComplete();
        }
      }
    };

    // Start streaming
    setChatState(prev => ({ ...prev, streamingMessageId: messageId }));
    streamNextWord();
  };

  const sendMessage = async () => {
    // Check if user has agreed to consent
    if (userConsent !== 'agreed') {
      setShowConsentPopup(true);
      return;
    }
    
    const message = inputMessage.trim();
    if (!message || chatState.isLoading || chatState.streamingMessageId) return;

    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: message,
      timestamp: new Date()
    };

    setChatState(prev => ({
      ...prev,
      messages: [...prev.messages, userMessage],
      isLoading: true,
      
    }));

    setInputMessage('');

    try {
      const requestBody: {
        message: string;
        sessionId: string | null;
        model: string;
        temperature: number;
        websiteLanguage?: string;
        documentContext?: {
          id: string;
          name: string;
          filePath: string;
          fileType: string;
        };
      } = {
        message: message,
        sessionId: chatState.sessionId, // Use existing session to maintain history
        model: 'google/gemini-2.5-flash-lite',
        temperature: 0.7
      };

      // Include document context if available
      if (chatState.documentContext) {
        requestBody.documentContext = chatState.documentContext;
      }

      // Include website language derived from current locale for strict language enforcement
      try {
        const localeToLanguage = (loc: string): string => {
          const map: Record<string, string> = {
            'fr-fr': 'French',
            'en-us': 'English',
            'en-gb': 'English',
            'es-es': 'Spanish',
            'it-it': 'Italian',
            'pt-pt': 'Portuguese'
          };
          return map[loc] || 'English';
        };
        requestBody.websiteLanguage = localeToLanguage(locale);
      } catch {
        // Fallback silently; backend defaults to English if missing
      }

      const response = await fetch('/api/chatbot', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to send message');
      }

      const data = await response.json();
      
      // Debug logging to see what we're getting from the API
      console.log('API Response:', data);

      // Create assistant message with empty content initially for streaming
      const assistantMessageId = `assistant-${Date.now()}`;
      const assistantMessage: ChatMessage = {
        id: assistantMessageId,
        role: 'assistant',
        content: '', // Start empty for streaming
        timestamp: new Date(),
        isStreaming: true,
        searchResults: data.search_results || [],
        hyperlinks: data.hyperlinks || {},
        medicalTermsFound: data.medical_terms_found || []
      };

      setChatState(prev => ({
        ...prev,
        messages: [...prev.messages, assistantMessage],
        sessionId: data.sessionId,
        conversationLength: data.conversationLength || prev.conversationLength + 1,
        isLoading: false
      }));

      // Start streaming the response with profile update callback
      if (data.response) {
        streamResponse(data.response, assistantMessageId, () => {
          // Handle profile updates after streaming completes
          handleProfileUpdate(data.response);
        });
      }

    } catch (error) {
      console.error('Chatbot error:', error);
      
      const errorMessage: ChatMessage = {
        id: `error-${Date.now()}`,
        role: 'assistant',
        content: 'I apologize, but I encountered an error. Please try again.',
        timestamp: new Date()
      };

      setChatState(prev => ({
        ...prev,
        messages: [...prev.messages, errorMessage],
        isLoading: false,

      }));
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const handleOpen = () => {
    handleOpenChatbot();
    setShowWelcomeTooltip(false);
  };

  const handleWelcomeTooltipClose = () => {
    setShowWelcomeTooltip(false);
    setWelcomeMessageDismissed(true);
  };

  // Load dictionary and check user consent
  useEffect(() => {
    const loadDictionaryAndConsent = async () => {
      if (!isClient || !locale) return;
      
      setDictionaryLoading(true);
      
      try {
        // Load dictionary - extract language code from locale (e.g., 'fr-fr' -> 'fr')
        const languageCode = locale.split('-')[0].toLowerCase();
        const dict = await import(`@/lib/lang/dictionaries/${languageCode}.json`);
        setDictionary(dict.default);
        
        // Check user consent status from API only if not already loaded
        const response = await fetch('/api/user/consent');
        if (response.ok) {
          const data = await response.json();
          // API returns boolean/null; map to string state used in component
            if (data.chatbotConsent === true) {
              setUserConsent('agreed');
            } else if (data.chatbotConsent === false) {
              setUserConsent('refused');
            } else {
              setUserConsent(null);
            }
        }
      } catch (error) {
        console.error('Error loading dictionary or consent:', error);
        // Fallback to English dictionary
        try {
          const enDict = await import('@/lib/lang/dictionaries/en.json');
          setDictionary(enDict.default);
        } catch (fallbackError) {
          console.error('Error loading fallback dictionary:', fallbackError);
        }
      } finally {
        setDictionaryLoading(false);
      }
    };
    
    loadDictionaryAndConsent();
  }, [isClient, locale]); // userConsent removed from condition to avoid dependency issue

  // Handle opening chatbot with consent check
  const handleOpenChatbot = useCallback(() => {
    if (!dictionary || dictionaryLoading) return;
    
  if (userConsent !== 'agreed') {
      // Show consent popup if user hasn't agreed
      setShowConsentPopup(true);
      return;
    }
    
    // User has agreed, open chatbot normally
    setIsOpen(true);
    setWelcomeMessageDismissed(true);
    
    // Initialize chat if not already done
    if (!chatInitialized) {
      const initialMessage: ChatMessage = {
        id: `assistant-welcome-${Date.now()}`,
        role: 'assistant',
        content: getInitialWelcomeMessage(locale),
        timestamp: new Date()
      };
      
      setChatState(prev => ({
        ...prev,
        messages: [initialMessage]
      }));
      setChatInitialized(true);
    }
  }, [dictionary, dictionaryLoading, userConsent, chatInitialized, locale]);

  // Handle consent decision
  const handleConsentDecision = async (agreed: boolean) => {
    if (!dictionary) return;
    
    setConsentLoading(true);
    
    try {
      const response = await fetch('/api/user/consent', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          chatbotConsent: agreed ? 'agreed' : 'refused'
        }),
      });

      if (response.ok) {
        const newConsent = agreed ? 'agreed' : 'refused';
        setUserConsent(newConsent);
        
        if (agreed) {
          // User agreed, immediately close popup and open chatbot
          setShowConsentPopup(false);
          setConsentLoading(false);
          
          // Small delay to ensure smooth transition
          setTimeout(() => {
            setIsOpen(true);
            setWelcomeMessageDismissed(true);
            
            // Initialize chat if not already done
            if (!chatInitialized) {
              const initialMessage: ChatMessage = {
                id: `assistant-welcome-${Date.now()}`,
                role: 'assistant',
                content: getInitialWelcomeMessage(locale),
                timestamp: new Date()
              };
              
              setChatState(prev => ({
                ...prev,
                messages: [initialMessage]
              }));
              setChatInitialized(true);
            }
          }, 100);
        } else {
          // User refused, show refusal message then close
          setConsentLoading(false);
          setTimeout(() => {
            setShowConsentPopup(false);
          }, 3000); // Show refusal message for 3 seconds then close
        }
      } else {
        console.error('Failed to save consent');
        setConsentLoading(false);
      }
    } catch (error) {
      console.error('Error saving consent:', error);
      setConsentLoading(false);
    }
  };

  // Render consent popup
  const renderConsentPopup = () => {
    if (!showConsentPopup || !dictionary?.chatbot?.consent) return null;

    const consent = dictionary.chatbot.consent;
    const consentTitle = consent.title.replace(/AI\s*DiagMe|AIDiagMe|AIDIAGME/gi, 'medic');
    const consentMessage = consent.message.replace(/AI\s*DiagMe|AIDiagMe|AIDIAGME/gi, 'medic');
    
    return (
      <div 
        className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
      >
        <Card className="max-w-2xl w-full max-h-[90vh] overflow-y-auto">
          <CardHeader className="pb-4">
            <CardTitle className="text-lg font-semibold">
              {consentTitle}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div 
              className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed text-justify"
              dangerouslySetInnerHTML={{ __html: consentMessage }}
            />
            <div className="flex gap-3 pt-4">
              <Button
                onClick={() => handleConsentDecision(true)}
                disabled={consentLoading}
                className="flex-1"
              >
                {consentLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                ) : null}
                {consent.agree}
              </Button>
              <Button
                variant="outline"
                onClick={() => handleConsentDecision(false)}
                disabled={consentLoading}
                className="flex-1"
              >
                {consent.refuse}
              </Button>
            </div>
            {userConsent === 'refused' && (
              <div className="text-sm text-red-600 dark:text-red-400 text-center mt-2">
                {consent.refusalMessage}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    );
  };

  return (
    <>
      {/* Welcome Tooltip - Only show when session started */}
      {!isOpen && showWelcomeTooltip && sessionStarted && (
        <div className="fixed bottom-20 right-20 max-w-md w-80 animate-in slide-in-from-bottom-2 fade-in duration-200 z-40">
          <div className="bg-primary text-primary-foreground p-3 rounded-lg shadow-xl text-sm font-medium relative border-2 border-primary-foreground/20">
            <div className="absolute bottom-[-8px] right-6 w-0 h-0 border-l-[8px] border-r-[8px] border-t-[8px] border-l-transparent border-r-transparent border-t-primary"></div>
            <div className="flex justify-between items-start gap-2">
              <span className="flex-1 leading-relaxed text-justify">{getWelcomeMessage(getCurrentLocale())}</span>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleWelcomeTooltipClose}
                className="h-5 w-5 p-0 shrink-0 text-primary-foreground hover:bg-primary-foreground/20"
              >
                <X className="h-3 w-3" />
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Floating Action Button - Fixed bottom-right position */}
      {!isOpen && (
        <Button
          onClick={handleOpen}
          onMouseEnter={() => setShowWelcomeTooltip(true)}
          onMouseLeave={() => setShowWelcomeTooltip(false)}
          disabled={dictionaryLoading}
          size="lg"
          className="fixed bottom-4 right-4 rounded-full h-14 w-14 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105 animate-in fade-in zoom-in duration-200 z-40"
        >
          {dictionaryLoading ? (
            <Loader2 className="h-6 w-6 animate-spin" />
          ) : (
            <MessageCircle className="h-6 w-6" />
          )}
        </Button>
      )}

      {/* Chat Popup - With smooth transitions and fullscreen support */}
      {isOpen && (
        <div 
          className={`fixed z-50 ${className}`}
          style={windowState.isFullscreen ? 
            { inset: 0 } : 
            (isClient ? {
              left: `${windowState.x}px`, 
              top: `${windowState.y}px`,
              width: `${windowState.width}px`,
              height: `${windowState.height}px`
            } : {
              left: '16px',
              top: '16px', 
              width: '400px',
              height: '600px'
            })
          }
        >
        <Card 
          className={`${windowState.isFullscreen ? 'w-full h-full' : ''} shadow-xl border-0 ring-1 ring-border animate-in slide-in-from-bottom-4 fade-in duration-300 ease-out ${windowState.isFullscreen ? 'rounded-none' : ''}`}
          style={!windowState.isFullscreen ? { width: '100%', height: '100%' } : undefined}
        >
          {/* Header - Enhanced with drag handle and controls */}
          <CardHeader 
            className={`flex flex-row items-center justify-between space-y-0 pb-3 ${!windowState.isFullscreen ? 'cursor-move' : ''}`}
            onMouseDown={handleDragStart}
          >
            <div className="flex items-center gap-2 flex-1">
              {!windowState.isFullscreen && (
                <Move className="h-4 w-4 text-muted-foreground" />
              )}
              <CardTitle className="text-lg font-semibold">
                {getChatbotTitle(locale)}
              </CardTitle>
              {/* Document Context Indicator */}
              {chatState.documentContext && (
                <div className="flex items-center gap-1 px-2 py-1 bg-blue-100 text-blue-800 rounded-full text-xs font-medium">
                  <BookOpen className="h-3 w-3" />
                  <span className="max-w-[120px] truncate">
                    {chatState.documentContext.name}
                  </span>
                </div>
              )}
            </div>
            <div className="flex gap-1">
              {!windowState.isFullscreen && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={resetPosition}
                  className="h-8 w-8 p-0"
                  title="Reset position"
                >
                  <RotateCcw className="h-4 w-4" />
                </Button>
              )}
              <Button
                variant="ghost"
                size="sm"
                onClick={toggleFullscreen}
                className="h-8 w-8 p-0"
                title={windowState.isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
              >
                {windowState.isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setIsOpen(false)}
                className="h-8 w-8 p-0"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          </CardHeader>

          <CardContent 
            className={`flex flex-col p-4 pt-0 relative`}
            style={{ 
              height: windowState.isFullscreen ? 'calc(100vh - 4rem)' : `${windowState.height - 100}px`
            }}
          >
            {/* Resize handle - Top-left corner */}
            {!windowState.isFullscreen && (
              <div
                className="absolute top-0 left-0 w-4 h-4 cursor-nw-resize opacity-50 hover:opacity-100"
                onMouseDown={handleResizeStart}
                style={{
                  background: 'linear-gradient(45deg, transparent 30%, currentColor 30%, currentColor 40%, transparent 40%, transparent 60%, currentColor 60%, currentColor 70%, transparent 70%)'
                }}
              />
            )}
            {/* Messages - Improved formatting */}
            <ScrollArea className="flex-1 pr-4">
              <div className="space-y-4">
                {chatState.messages.map((message) => (
                  <div
                    key={message.id}
                    className={`flex ${
                      message.role === 'user' ? 'justify-end' : 'justify-start'
                    }`}
                  >
                    <div
                      className={`max-w-[80%] p-4 rounded-lg text-sm leading-relaxed ${
                        message.role === 'user'
                          ? 'bg-primary text-primary-foreground ml-4'
                          : message.role === 'system'
                          ? 'bg-green-100 text-green-800 border border-green-200 mr-4'
                          : 'bg-muted mr-4'
                      }`}
                    >
                      <div className="whitespace-pre-wrap space-y-2 text-justify">
                        {processMessageContent(message.content)}
                      </div>
                      {/* Show typing indicator for streaming messages */}
                      {message.isStreaming && (
                        <span className="inline-block w-2 h-4 bg-current ml-1 animate-pulse">|</span>
                      )}
                      
                      {/* Show citations for assistant messages using new system */}
                      {message.role === 'assistant' && !message.isStreaming && renderCitations(message.content)}
                      
                      {/* Fallback: Show legacy search results if no citations found */}
                      {message.role === 'assistant' && message.searchResults && message.searchResults.length > 0 && !message.isStreaming && !processAIResponse(message.content).citations.length && (
                        <div className="mt-3 pt-3 border-t border-border/30">
                          <div className="text-xs text-muted-foreground mb-2 flex items-center gap-1">
                            <ExternalLink className="w-3 h-3" />
                            Related medical sources:
                          </div>
                          <div className="space-y-2">
                            {message.searchResults.slice(0, 2).map((result, index) => (
                              <div key={index} className="text-xs">
                                <a
                                  href={result.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-blue-600 hover:text-blue-800 underline font-medium"
                                >
                                  {result.title}
                                </a>
                                <div className="text-muted-foreground mt-1">
                                  {result.description.slice(0, 80)}...
                                </div>
                                {result.is_trusted && (
                                  <div className="text-green-600 text-xs font-medium mt-1">
                                    ✓ Trusted medical source
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
                
                {/* Loading indicator */}
                {chatState.isLoading && (
                  <div className="flex justify-start">
                    <div className="bg-muted p-3 rounded-lg mr-4">
                      <Loader2 className="h-4 w-4 animate-spin" />
                    </div>
                  </div>
                )}
                
                <div ref={messagesEndRef} />
              </div>
            </ScrollArea>

            {/* Input - Enhanced with file upload and document selector */}
            <div className="flex gap-2 mt-4">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowFileUpload(true)}
                disabled={chatState.isLoading || !!chatState.streamingMessageId}
                className="px-3"
                title="Upload new document"
              >
                <Paperclip className="h-4 w-4" />
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowDocumentSelector(true)}
                disabled={chatState.isLoading || !!chatState.streamingMessageId}
                className="px-3"
                title="Select from my documents"
              >
                <FolderOpen className="h-4 w-4" />
              </Button>
              <Input
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder={getInputPlaceholder(locale)}
                disabled={chatState.isLoading || !!chatState.streamingMessageId}
                className="flex-1"
              />
              <Button
                onClick={sendMessage}
                disabled={!inputMessage.trim() || chatState.isLoading || !!chatState.streamingMessageId}
                size="sm"
              >
                <Send className="h-4 w-4" />
              </Button>
            </div>

            {/* File Upload Modal */}
            {showFileUpload && (
              <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[60]">
                <FileUpload
                  onUploadComplete={(fileId, fileName, documentType) => {
                    // Add a message to the chat about the uploaded file
                    const uploadMessage: ChatMessage = {
                      id: `upload-${Date.now()}`,
                      role: 'system',
                      content: `✅ Document uploaded successfully: "${fileName}" (${documentType.replace(/_/g, ' ').toLowerCase()})`,
                      timestamp: new Date()
                    };
                    
                    setChatState(prev => ({
                      ...prev,
                      messages: [...prev.messages, uploadMessage]
                    }));
                    
                    setShowFileUpload(false);
                  }}
                  onClose={() => setShowFileUpload(false)}
                />
              </div>
            )}

            {/* Document Selector Modal */}
            {showDocumentSelector && (
              <DocumentSelector
                isOpen={showDocumentSelector}
                onClose={() => setShowDocumentSelector(false)}
                onDocumentSelect={(documentId, documentName, filePath, fileType) => {
                  // Add a user-visible message about the selected document
                  const documentMessage: ChatMessage = {
                    id: `document-${Date.now()}`,
                    role: 'assistant',
                    content: `📄 I've loaded the document "${documentName}" and can now analyze it. What would you like to know about this document?`,
                    timestamp: new Date()
                  };
                  
                  // Store document info in the state for file attachment
                  setChatState(prev => ({
                    ...prev,
                    messages: [...prev.messages, documentMessage],
                    documentContext: {
                      name: documentName,
                      filePath: filePath,
                      fileType: fileType,
                      id: documentId
                    }
                  }));
                }}
              />
            )}

            {/* Footer - Updated branding */}
            <div className="text-xs text-muted-foreground mt-2 text-center text-justify">
              Powered by medic AI • {getFooterMessage(locale)}
            </div>
          </CardContent>
        </Card>
        </div>
      )}

      {/* Consent Popup - New feature for user consent */}
      {renderConsentPopup()}
    </>
  );
}
