import { auth } from "@/lib/auth/auth";
import { redirect } from "next/navigation";
import { getDictionary } from "@/lib/lang/getDictionary";
import { ValidLocale } from "@/lib/lang/i18n";
import PromptForm from "../[id]/prompt-form";

interface PageProps {
    params: {
        lang: ValidLocale;
    };
}

export default async function NewPromptPage({ params }: PageProps) {
    const session = await auth();
    const dict = await getDictionary(params.lang);

    if (!session || session.user.role !== "ADMIN") {
        redirect("/");
    }

    return <PromptForm dict={dict} />;
} 