'use client';

import React, { useState } from 'react';
import { ExternalLink, Info } from 'lucide-react';
import { getWebsiteTitle } from '@/lib/utils/citation-utils';

interface MedicalLinkProps {
  children: React.ReactNode;
  url: string;
  className?: string;
}

export function MedicalLink({ children, url, className = '' }: MedicalLinkProps) {
  const [isHovered, setIsHovered] = useState(false);
  const websiteTitle = getWebsiteTitle(url);

  return (
    <div 
      className={`relative inline-block ${className}`}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className="text-blue-600 hover:text-blue-800 underline decoration-dotted underline-offset-2 cursor-pointer inline-flex items-center gap-1"
      >
        {children}
        <ExternalLink className="w-3 h-3 opacity-70" />
      </a>
      
      {isHovered && (
        <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 z-50 w-64">
          <div className="bg-gray-900 text-white text-sm rounded-lg py-2 px-3 shadow-xl">
            <div className="flex items-start gap-2">
              <Info className="w-4 h-4 mt-0.5 flex-shrink-0 text-blue-300" />
              <div>
                <div className="font-semibold text-blue-300 mb-1">
                  {websiteTitle}
                </div>
                <div className="text-gray-200 text-xs break-all">
                  {url}
                </div>
                <div className="text-green-300 text-xs mt-1 flex items-center gap-1">
                  <span className="w-2 h-2 bg-green-400 rounded-full"></span>
                  Trusted Medical Source
                </div>
              </div>
            </div>
            {/* Tooltip arrow */}
            <div className="absolute top-full left-1/2 transform -translate-x-1/2">
              <div className="border-4 border-transparent border-t-gray-900"></div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default MedicalLink;
