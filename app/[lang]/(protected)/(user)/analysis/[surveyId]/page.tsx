import { getDictionary } from '@/lib/lang/getDictionary';
import type { Dictionary } from '@/types/dictionary';
import { ValidLocale } from '@/lib/lang/i18n';
import SurveyAnalysis from './survey-analysis';

interface SurveyAnalysisPageProps {
    params: { surveyId: string; lang: ValidLocale } | Promise<{ surveyId: string; lang: ValidLocale }>;
}

export default async function SurveyAnalysisPage({ params }: SurveyAnalysisPageProps) {
    const resolvedParams = await params;
    const { surveyId, lang } = resolvedParams;

    const dict: Dictionary = await getDictionary(lang);
    return <SurveyAnalysis lang={lang} surveyId={surveyId} dict={dict} />;
} 