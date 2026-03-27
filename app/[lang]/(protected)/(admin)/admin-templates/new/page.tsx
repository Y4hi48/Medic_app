import { auth } from "@/lib/auth/auth";
import { redirect } from "next/navigation";
import { getDictionary } from "@/lib/lang/getDictionary";
import { ValidLocale } from "@/lib/lang/i18n";
import TemplateForm from "../[id]/template-form";

interface PageProps {
    params: Promise<{
        lang: ValidLocale;
    }>;
}

export default async function NewTemplatePage({ params }: PageProps) {
    const session = await auth();
    const resolvedParams = await params;
    const dict = await getDictionary(resolvedParams.lang);

    if (!session || session.user.role !== "ADMIN") {
        redirect("/");
    }

    return <TemplateForm dict={dict} />;
} 