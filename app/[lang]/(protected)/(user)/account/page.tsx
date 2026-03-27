import { Typography } from "@/components/ui/typography";
import { AccountForm } from "./account-form";
import { getDictionary } from "@/lib/lang/getDictionary";
import { ValidLocale } from "@/lib/lang/i18n";

interface PageProps {
  params: Promise<{ lang: ValidLocale }>;
}

export default async function AccountPage({ params }: PageProps) {
  const { lang } = await params;
  const dict = await getDictionary(lang);

  return (
    <div className="space-y-6">
      <div className="space-y-0.5">
        <Typography variant="h2">{dict.account.page.title}</Typography>
        <Typography color="muted">
          {dict.account.page.description}
        </Typography>
      </div>
      <AccountForm dict={dict} />
    </div>
  );
}
