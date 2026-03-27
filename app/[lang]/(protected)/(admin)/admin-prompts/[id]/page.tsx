import { auth } from "@/lib/auth/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getDictionary } from "@/lib/lang/getDictionary";
import { ValidLocale } from "@/lib/lang/i18n";
import PromptForm from "./prompt-form";

interface PageProps {
    params: {
        lang: ValidLocale;
        id: string;
    };
}

export default async function EditPromptPage({ params }: PageProps) {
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
            },
        },
    });

    if (!prompt) {
        redirect(`/${params.lang}/admin-prompts`);
    }

    return <PromptForm dict={dict} prompt={prompt} />;
} 