"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ChevronDown, ChevronUp } from "lucide-react";
import { Dictionary } from "@/types/dictionary";

interface VersionContentProps {
    content: string;
    dict: Dictionary;
}

export default function VersionContent({ content, dict }: VersionContentProps) {
    const [isExpanded, setIsExpanded] = useState(false);
    const maxLength = 1250;
    const shouldCollapse = content.length > maxLength;

    const displayContent = shouldCollapse && !isExpanded
        ? content.slice(0, maxLength) + "..."
        : content;

    return (
        <div>
            <pre className="p-4 rounded-lg bg-muted font-mono text-sm whitespace-pre-wrap">
                {displayContent}
            </pre>
            {shouldCollapse && (
                <Button
                    variant="ghost"
                    size="sm"
                    className="mt-2"
                    onClick={() => setIsExpanded(!isExpanded)}
                >
                    {isExpanded ? (
                        <div className="flex items-center">
                            {dict.adminPrompts.history.showLess} <ChevronUp className="ml-2 h-4 w-4" />
                        </div>
                    ) : (
                        <div className="flex items-center">
                            {dict.adminPrompts.history.showMore} <ChevronDown className="ml-2 h-4 w-4" />
                        </div>
                    )}
                </Button>
            )}
        </div>
    );
} 