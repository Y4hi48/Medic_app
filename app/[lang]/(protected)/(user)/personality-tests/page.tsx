import { getDictionary } from '@/lib/lang/getDictionary';
import type { Dictionary } from '@/types/dictionary';
import { ValidLocale } from '@/lib/lang/i18n';
import PersonalityTests from './personality-tests';

interface PersonalityTestsPageProps {
  params: { lang: ValidLocale };
}

export default async function PersonalityTestsPage({ params }: PersonalityTestsPageProps) {
  const dict: Dictionary = await getDictionary(params.lang);
  return <PersonalityTests dict={dict} />;
}
