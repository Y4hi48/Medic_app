"use client";

import { type PropsWithChildren, useEffect } from "react";

function ForceLightMode({ children }: PropsWithChildren) {
    useEffect(() => {
        const originalClassList = document.documentElement.classList.value;
        document.documentElement.classList.remove('dark');
        return () => {
            document.documentElement.className = originalClassList;
        };
    }, []);
    return children;
}

export default function LaunchAnalysisLayout({ children }: PropsWithChildren) {
    return (
        <ForceLightMode>
            <div className="min-h-screen bg-background-survey">
                <main className="container mx-auto py-6">
                    <div className="mx-auto max-w-4xl">
                        {children}
                    </div>
                </main>
            </div>
        </ForceLightMode>
    );
}