"use client";
import { Typography } from "@/components/ui/typography";
import { Link as LinkIcon } from "lucide-react";
import type { Dictionary } from '@/types/dictionary';

interface ConnectedObjectsClientProps {
    dict: Dictionary;
}

export default function ConnectedObjects({ dict }: ConnectedObjectsClientProps) {
    return (
        <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-6">
            <LinkIcon className="w-16 h-16 text-primary" />
            <Typography variant="h2">{dict.comingSoon.title}</Typography>
            <Typography className="text-center text-lg text-muted-foreground max-w-md">
                {dict.comingSoon.connectedObjects.message}
            </Typography>
        </div>
    );
} 