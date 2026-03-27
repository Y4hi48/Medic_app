import { getDictionary } from '@/lib/lang/getDictionary';
import type { Dictionary } from '@/types/dictionary';
import { ValidLocale } from '@/lib/lang/i18n';
import ConnectedObjects from './connected-objects';

interface ConnectedObjectsPageProps {
  params: { lang: ValidLocale };
}

export default async function ConnectedObjectsPage({ params }: ConnectedObjectsPageProps) {
  const dict: Dictionary = await getDictionary(params.lang);
  return <ConnectedObjects dict={dict} />;
}
