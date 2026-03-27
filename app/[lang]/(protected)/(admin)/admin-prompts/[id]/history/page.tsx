import { auth } from "@/lib/auth/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getDictionary } from "@/lib/lang/getDictionary";
import { ValidLocale } from "@/lib/lang/i18n";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { format } from "date-fns";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import VersionContent from "./VersionContent";

interface PageProps {
    params: {
        lang: ValidLocale;
        id: string;
    };
}

interface Version {
    id: string;
    content: string;
    createdAt: Date;
    isActive: boolean;
    user: {
        name: string | null;
        email: string;
    };
}

interface PromptWithVersions {
    id: string;
    name: string;
    type: string;
    language: string;
    versions: Version[];
}

export default async function PromptHistoryPage({ params }: PageProps) {
    const session = await auth();
    const dict = await getDictionary(params.lang);

    if (!session || session.user.role !== "ADMIN") {
        redirect("/");
    }

    const prompt = await prisma.prompt.findUnique({
        where: { id: params.id },
        include: {
            versions: {
                orderBy: { createdAt: "desc" },
                include: {
                    user: {
                        select: {
                            name: true,
                            email: true,
                        },
                    },
                },
            },
        },
    }) as PromptWithVersions | null;

    if (!prompt) {
        redirect(`/${params.lang}/admin-prompts`);
    }

    return (
        <div className="space-y-4 max-w-6xl mx-auto">
            <div className="flex items-center justify-between">
                <h2 className="text-2xl font-bold tracking-tight">
                    {dict.adminPrompts.history.title}
                </h2>
                <Link href={`/${params.lang}/admin-prompts`}>
                    <Button variant="outline">
                        <ArrowLeft className="mr-2 h-4 w-4" />
                        {dict.adminPrompts.history.back}
                    </Button>
                </Link>
            </div>
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-4">
                        <span>{prompt.name}</span>
                        <Badge>{prompt.type}</Badge>
                        <Badge variant="secondary">{prompt.language}</Badge>
                    </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                    {prompt.versions.map((version: Version) => (
                        <Card key={version.id}>
                            <CardContent className="pt-6">
                                <div className="flex items-center justify-between mb-4">
                                    <div className="flex items-center gap-4">
                                        <div className="text-sm text-muted-foreground">
                                            {format(new Date(new Date(version.createdAt).getTime() + (new Date(version.createdAt).getTimezoneOffset() * 60000) + (60 * 60 * 1000)), "dd/MM/yyyy HH:mm")}
                                        </div>
                                        <div className="text-sm">
                                            {version.user.name || version.user.email}
                                        </div>
                                        {version.isActive && (
                                            <Badge variant="default">Active</Badge>
                                        )}
                                    </div>
                                </div>
                                <VersionContent content={version.content} dict={dict} />
                            </CardContent>
                        </Card>
                    ))}
                </CardContent>
            </Card>
        </div>
    );
} 