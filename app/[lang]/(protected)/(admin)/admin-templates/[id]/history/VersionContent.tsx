"use client";

import React, { useState } from "react";
import { Dictionary } from "@/types/dictionary";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { Copy } from "lucide-react";

interface VersionContentProps {
    content: string;
    dict: Dictionary;
}

export default function VersionContent({ content }: VersionContentProps) {
    const [showMore, setShowMore] = useState(false);
    const maxLength = 500;
    const shouldTruncate = content.length > maxLength;

    const displayContent = shouldTruncate && !showMore
        ? content.substring(0, maxLength) + "..."
        : content;

    const copyToClipboard = async () => {
        try {
            await navigator.clipboard.writeText(content);
            toast.success("Content copied to clipboard!");
        } catch (error) {
            console.error("Failed to copy:", error);
            toast.error("Failed to copy content");
        }
    };

    return (
        <div className="space-y-2">
            <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Template Content</span>
                <Button
                    variant="outline"
                    size="sm"
                    onClick={copyToClipboard}
                >
                    <Copy className="w-4 h-4 mr-2" />
                    Copy
                </Button>
            </div>
            <div className="bg-muted rounded-lg p-4 overflow-hidden">
                <pre className="text-sm overflow-x-auto whitespace-pre-wrap font-mono">
                    {displayContent}
                </pre>
            </div>
            {shouldTruncate && (
                <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowMore(!showMore)}
                    className="text-primary hover:text-primary/80"
                >
                    {showMore ? "Show Less" : "Show More"}
                </Button>
            )}
        </div>
    );
} 