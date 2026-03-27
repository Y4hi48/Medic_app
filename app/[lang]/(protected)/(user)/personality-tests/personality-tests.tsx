"use client";
import { Typography } from "@/components/ui/typography";
import { Brain } from "lucide-react";
import type { Dictionary } from '@/types/dictionary';

interface PersonalityTestsClientProps {
    dict: Dictionary;
}

export default function PersonalityTests({ dict }: PersonalityTestsClientProps) {
    return (
        <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-6">
            <Brain className="w-16 h-16 text-primary" />
            <Typography variant="h2">{dict.comingSoon.title}</Typography>
            <Typography className="text-center text-lg text-muted-foreground max-w-md">
                {dict.comingSoon.personalityTests.message}
            </Typography>
        </div>
    );
} 