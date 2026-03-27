import { auth } from "@/lib/auth/auth";
import { redirect } from "next/navigation";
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
    params: Promise<{
        lang: ValidLocale;
        id: string;
    }>;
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

interface TemplateWithVersions {
    id: string;
    name: string;
    type: string;
    language: string;
    category: string;
    versions: Version[];
}

export default async function TemplateHistoryPage({ params }: PageProps) {
    const session = await auth();
    const resolvedParams = await params;
    const dict = await getDictionary(resolvedParams.lang);

    if (!session || session.user.role !== "ADMIN") {
        redirect("/");
    }

    // Use Prisma directly instead of fetch to avoid auth issues
    let template: TemplateWithVersions | null = null;

    try {
        const { prisma } = await import("@/lib/prisma");
        template = await prisma.template.findUnique({
            where: { id: resolvedParams.id },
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
        });
    } catch (error) {
        console.error("Error fetching template:", error);
    }

    if (!template) {
        redirect(`/${resolvedParams.lang}/admin-templates`);
    }

    return (
        <div className="space-y-4 max-w-6xl mx-auto">
            <div className="flex items-center justify-between">
                <h2 className="text-2xl font-bold tracking-tight">
                    Template History
                </h2>
                <Link href={`/${resolvedParams.lang}/admin-templates`}>
                    <Button variant="outline">
                        <ArrowLeft className="mr-2 h-4 w-4" />
                        Back to Templates
                    </Button>
                </Link>
            </div>
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-4">
                        <span>{template.name}</span>
                        <Badge>{template.type}</Badge>
                        <Badge variant="secondary">{template.language.toUpperCase()}</Badge>
                        <Badge variant="outline">{template.category}</Badge>
                    </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                    {template.versions.map((version: Version) => (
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