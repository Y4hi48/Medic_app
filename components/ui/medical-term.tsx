'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Info, ExternalLink } from 'lucide-react';

interface MedicalTermProps {
  children: React.ReactNode;
  definition: string;
  className?: string;
}

// Global state to manage only one tooltip visible at a time
let activeTooltipId: string | null = null;
const tooltipCallbacks: Map<string, () => void> = new Map();

export function MedicalTerm({ children, definition, className = '' }: MedicalTermProps) {
  const [isHovered, setIsHovered] = useState(false);
  const [tooltipPosition, setTooltipPosition] = useState<'top' | 'bottom'>('top');
  const [tooltipAlign, setTooltipAlign] = useState<'left' | 'center' | 'right'>('center');
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  const spanRef = useRef<HTMLSpanElement>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);
  const tooltipId = useRef<string>(`tooltip-${Math.random().toString(36).substr(2, 9)}`);

  const hideTooltip = useCallback(() => {
    setIsHovered(false);
    if (activeTooltipId === tooltipId.current) {
      activeTooltipId = null;
    }
    tooltipCallbacks.delete(tooltipId.current);
  }, []);

  // Register this tooltip's hide function
  useEffect(() => {
    const currentTooltipId: string = tooltipId.current;
    tooltipCallbacks.set(currentTooltipId, hideTooltip);
    return () => {
      tooltipCallbacks.delete(currentTooltipId);
    };
  }, [hideTooltip]);

  const handleMouseEnter = () => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }

    // Hide any other active tooltips
    if (activeTooltipId && activeTooltipId !== tooltipId.current) {
      const hideOther = tooltipCallbacks.get(activeTooltipId);
      if (hideOther) {
        hideOther();
      }
    }

    // Set this as the active tooltip
    activeTooltipId = tooltipId.current;
    setIsHovered(true);
  };

  const handleMouseLeave = () => {
    // Add 2-second delay before hiding tooltip
    timeoutRef.current = setTimeout(() => {
      hideTooltip();
    }, 2000);
  };

  const handleTooltipMouseEnter = () => {
    // Keep tooltip visible when hovering over it
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
  };

  const handleTooltipMouseLeave = () => {
    // Add delay when leaving tooltip
    timeoutRef.current = setTimeout(() => {
      hideTooltip();
    }, 2000);
  };

  const calculateTooltipPosition = () => {
    if (!spanRef.current || !tooltipRef.current) return;

    const spanRect = spanRef.current.getBoundingClientRect();
    
    // Get the chatbot window bounds or viewport bounds
    let containerRect = { left: 0, top: 0, right: window.innerWidth, bottom: window.innerHeight };
    
    // Try to find the chatbot container
    const chatbotContainer = spanRef.current.closest('.chatbot-window') || 
                            spanRef.current.closest('[data-chatbot]') ||
                            spanRef.current.closest('.fixed') ||
                            spanRef.current.closest('.absolute');
    
    if (chatbotContainer) {
      containerRect = chatbotContainer.getBoundingClientRect();
    }

    const containerWidth: number = containerRect.right - containerRect.left;
    
    // Determine vertical position (top or bottom)
    const spaceAbove = spanRect.top - containerRect.top;
    const spaceBelow = containerRect.bottom - spanRect.bottom;
    const tooltipHeight = 200; // Approximate tooltip height

    if (spaceAbove >= tooltipHeight && spaceBelow < tooltipHeight) {
      setTooltipPosition('top');
    } else if (spaceBelow >= tooltipHeight && spaceAbove < tooltipHeight) {
      setTooltipPosition('bottom');
    } else {
      // Default to top if both have space, bottom if neither
      setTooltipPosition(spaceAbove >= spaceBelow ? 'top' : 'bottom');
    }

    // Determine horizontal alignment based on container bounds
    const spanCenter = spanRect.left + spanRect.width / 2;
    const tooltipWidth = 320; // w-80 = 320px
    const tooltipHalfWidth = tooltipWidth / 2;
    const padding = 16; // Minimum padding from edges

    // Calculate relative to container
    const spanCenterRelative = spanCenter - containerRect.left;
    
    if (spanCenterRelative - tooltipHalfWidth < padding) {
      // Too close to left edge of container
      setTooltipAlign('left');
    } else if (spanCenterRelative + tooltipHalfWidth > containerWidth - padding) {
      // Too close to right edge of container
      setTooltipAlign('right');
    } else {
      // Enough space for center alignment
      setTooltipAlign('center');
    }
  };

  useEffect(() => {
    if (isHovered) {
      // Small delay to ensure DOM is updated
      const timer = setTimeout(calculateTooltipPosition, 10);
      return () => clearTimeout(timer);
    }
  }, [isHovered]);

  useEffect(() => {
    const currentTooltipId: string = tooltipId.current;
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
      tooltipCallbacks.delete(currentTooltipId);
      if (activeTooltipId === currentTooltipId) {
        activeTooltipId = null;
      }
    };
  }, []);

  // Note: The more info action is handled inline below using Google search.

  const getTooltipClasses = () => {
    let positionClasses = '';
    let arrowClasses = '';

    // Vertical positioning
    if (tooltipPosition === 'top') {
      positionClasses += 'bottom-full mb-3 ';
      arrowClasses = 'absolute top-full border-[6px] border-transparent border-t-gray-900';
    } else {
      positionClasses += 'top-full mt-3 ';
      arrowClasses = 'absolute bottom-full border-[6px] border-transparent border-b-gray-900';
    }

    // Horizontal positioning with better edge handling
    if (tooltipAlign === 'left') {
      positionClasses += 'left-0 ';
      arrowClasses += ' left-6'; // Offset arrow slightly from edge
    } else if (tooltipAlign === 'right') {
      positionClasses += 'right-0 ';
      arrowClasses += ' right-6'; // Offset arrow slightly from edge
    } else {
      positionClasses += 'left-1/2 transform -translate-x-1/2 ';
      arrowClasses += ' left-1/2 transform -translate-x-1/2';
    }

    return { positionClasses, arrowClasses };
  };

  const { positionClasses, arrowClasses } = getTooltipClasses();

  // Safely extract plain text from React children
  const getTextFromChildren = (node: React.ReactNode): string => {
    if (node == null) return '';
    if (typeof node === 'string' || typeof node === 'number') return String(node);
    if (Array.isArray(node)) return node.map(getTextFromChildren).join('');
    if (React.isValidElement(node)) {
      const anyNode = node as React.ReactElement<{ children?: React.ReactNode }>;
      return getTextFromChildren(anyNode.props?.children);
    }
    return '';
  };

  return (
    <span 
      ref={spanRef}
      className={`relative inline-block ${className}`}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      <span className="font-bold text-emerald-700 cursor-help border-b-2 border-dotted border-emerald-500 hover:border-emerald-700 hover:text-emerald-800 transition-all duration-200 bg-emerald-50 hover:bg-emerald-100 px-1.5 py-0.5 rounded-md shadow-sm">
        {children}
      </span>
      
      {isHovered && (
        <div 
          ref={tooltipRef}
          className={`absolute z-[9999] w-80 max-w-[90vw] ${positionClasses}`}
          onMouseEnter={handleTooltipMouseEnter}
          onMouseLeave={handleTooltipMouseLeave}
          style={{
            // Additional safety for very small containers
            maxWidth: 'min(320px, calc(100vw - 32px))'
          }}
        >
          <div className="bg-gray-900 text-white text-sm rounded-lg py-3 px-4 shadow-2xl border border-gray-700">
            <div className="flex items-start gap-2">
              <Info className="w-4 h-4 mt-0.5 flex-shrink-0 text-emerald-400" />
              <div className="flex-1 min-w-0">
                <div className="font-semibold text-emerald-400 mb-2 break-words">
                  {children}
                </div>
                <div className="text-gray-200 text-sm leading-relaxed mb-3 break-words">
                  {definition}
                </div>
                <button
                  onClick={() => {
                    const term = getTextFromChildren(children).trim();
                    const query = encodeURIComponent(`${term} medical definition`);
                    // Use Google search (align with citation behavior)
                    window.open(`https://www.google.com/search?q=${query}`,'_blank');
                  }}
                  className="flex items-center gap-1 text-xs text-emerald-400 hover:text-emerald-300 transition-colors"
                >
                  <ExternalLink className="w-3 h-3" />
                  More info
                </button>
              </div>
            </div>
            {/* Tooltip arrow */}
            <div className={arrowClasses}></div>
          </div>
        </div>
      )}
    </span>
  );
}

export default MedicalTerm;
