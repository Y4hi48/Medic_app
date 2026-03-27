import { auth } from "@/lib/auth/auth";
import prisma from "@/lib/prisma";
import { getDictionary } from "@/lib/lang/getDictionary";
import { Analysis } from "./analysis";
import { ValidLocale } from "@/lib/lang/i18n";

interface PageProps {
  params: { lang: ValidLocale } | Promise<{ lang: ValidLocale }>;
}

export default async function AnalysisPage({ params }: PageProps) {
  const resolvedParams = await params;
  const { lang } = resolvedParams;

  const session = await auth();
  const dict = await getDictionary(lang);

  if (!session?.user?.id) {
    return null;
  }

  const surveys = await prisma.survey.findMany({
    where: {
      userId: session.user.id,
    },
    orderBy: {
      date_creation: "desc",
    },
    include: {
      user: {
        select: {
          name: true,
          email: true,
        },
      },
    },
  });

  return <Analysis surveys={surveys} dict={dict} lang={lang} />;
}
