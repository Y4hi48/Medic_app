'use client';

import Image from "next/image";
import AppIcon from "../../public/images/logo.png";
import { TriangleAlert } from "lucide-react";
import { Dictionary } from "@/types/dictionary";
import { useEffect } from "react";

export default function AnimalSurveyHeader({ dict }: { dict: Dictionary }) {
    // Force light mode
    useEffect(() => {
        // Remove dark class to force light mode
        document.documentElement.classList.remove('dark');
    }, []);

    return (
        <div className="z-50 fixed top-0 left-0 w-full flex justify-between items-center p-4 border-b bg-background">
            <div className="max-w-4xl mx-auto w-full flex items-center gap-2">
                <div className="flex items-center gap-2">
                    <Image src={AppIcon} alt="app logo" width={100} priority className="dark:bg-white rounded-md" />
                </div>
                <div className="flex gap-2">
                    <TriangleAlert className="text-orange-500" />
                    <div className="flex flex-col">
                        <p className="text-sm font-semibold md:text-base lg:text-lg text-primary">{dict?.animalAnalysis.survey.surveyHeader.description}</p>
                        <p className="text-xs md:text-sm lg:text-base text-muted-foreground">{dict?.animalAnalysis.survey.surveyHeader.time}</p>
                    </div>
                </div>
            </div>
        </div>
    );
}