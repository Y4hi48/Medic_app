import { auth } from "@/lib/auth/auth";
import { redirect } from "next/navigation";
import { getDictionary } from "@/lib/lang/getDictionary";
import { ValidLocale } from "@/lib/lang/i18n";
import TemplateForm from "./template-form";

interface PageProps {
    params: Promise<{
        lang: ValidLocale;
        id: string;
    }>;
}

export default async function EditTemplatePage({ params }: PageProps) {
    const session = await auth();
    const resolvedParams = await params;
    const dict = await getDictionary(resolvedParams.lang);

    if (!session || session.user.role !== "ADMIN") {
        redirect("/");
    }

    // Use Prisma directly instead of fetch to avoid auth issues
    try {
        const { prisma } = await import("@/lib/prisma");
        const template = await prisma.template.findUnique({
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

        if (!template) {
            redirect(`/${resolvedParams.lang}/admin-templates`);
        }

        return <TemplateForm dict={dict} template={template} />;
    } catch (error) {
        console.error("Error fetching template:", error);
        redirect(`/${resolvedParams.lang}/admin-templates`);
    }
} 