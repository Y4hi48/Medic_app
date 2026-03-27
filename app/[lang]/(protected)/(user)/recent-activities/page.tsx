import { auth } from "@/lib/auth/auth";
import prisma from "@/lib/prisma";
import { getDictionary } from "@/lib/lang/getDictionary";
import { RecentActivities, CombinedActivity } from "./recent-activities";
import { ValidLocale } from "@/lib/lang/i18n";
// import type { UserDocument } from "@prisma/client"; // Removed unused import
import type { ActivityLog as PrismaActivityLog, SurveyStatus, Survey, AnimalSurvey, Prisma } from "@prisma/client";

interface PageProps {
  params: { lang: ValidLocale };
}

// Explicitly define EnrichedActivityLog based on PrismaActivityLog fields and included relations
interface EnrichedActivityLog extends Omit<PrismaActivityLog, 'survey' | 'animalSurvey'> { // Omit Prisma's default relation types if any conflict
  survey?: Pick<Survey, "survey_id" | "status"> | null;
  animalSurvey?: Pick<AnimalSurvey, "survey_id" | "status"> | null;
  // Ensure all fields from PrismaActivityLog are available, e.g. surveyId, animalSurveyId
  surveyId: string | null;
  animalSurveyId: string | null;
}

export default async function RecentActivitiesPage({ params }: PageProps) {
  const { lang } = await params;
  const session = await auth();
  const dict = await getDictionary(lang);

  if (!session?.user?.id) {
    return null;
  }

  const userId = session.user.id;

  // Explicitly type the include object
  const includePayload: Prisma.ActivityLogInclude = {
    survey: {
      select: {
        survey_id: true,
        status: true,
      }
    },
    animalSurvey: {
      select: {
        survey_id: true,
        status: true,
      }
    }
  };

  let activityLogs: EnrichedActivityLog[] = [];
  
  try {
    const activityLogsFromPrisma = await prisma.activityLog.findMany({
      where: {
        userId: userId,
        type: {
          in: [
            'document_uploaded',
            'document_deleted',
            'survey',
            'animal_survey'
          ]
        }
      },
      orderBy: {
        createdAt: "desc",
      },
      take: 20,
      include: includePayload // Use the typed include object
    });

    // Cast to our EnrichedActivityLog for stricter type checking in map
    activityLogs = activityLogsFromPrisma as unknown as EnrichedActivityLog[];
  } catch (error) {
    console.error('Database connection error:', error);
    // Return empty activities list if database is not accessible
    activityLogs = [];
  }

  const mappedActivities: (CombinedActivity | null)[] = activityLogs.map((log) => {
    const baseActivity = {
      id: log.id,
      activityDate: new Date(log.createdAt),
      rawType: log.type
    };

    if (log.type === 'document_uploaded') {
      return {
        ...baseActivity,
        documentName: log.documentName || dict.recentActivities.page.document?.defaultName || 'Document',
        uploadDate: new Date(log.createdAt),
        type: 'document_upload' as const,
      };
    } else if (log.type === 'document_deleted') {
      return {
        ...baseActivity,
        documentName: log.documentName || dict.recentActivities.page.document?.defaultName || 'Document',
        deletedDate: new Date(log.createdAt),
        type: 'document_deleted' as const,
      };
    } else if (log.type === 'survey' || log.type === 'animal_survey') {
      const isAnimal = log.type === 'animal_survey';
      const surveyData = isAnimal ? log.animalSurvey : log.survey;

      const status: SurveyStatus = surveyData?.status || 'PENDING';

      return {
        ...baseActivity,
        survey_id: surveyData?.survey_id || (isAnimal ? log.animalSurveyId : log.surveyId) || 'N/A',
        status: status,
        date_creation: new Date(log.createdAt),
        type: 'survey' as const,
        surveyType: isAnimal ? 'animal' : 'patient'
      };
    }
    return null;
  });

  const filteredActivities = mappedActivities.filter(Boolean) as CombinedActivity[];

  // Sort and slice - ensure 'a' and 'b' are typed correctly
  const sortedActivities = filteredActivities.sort((a, b) => {
    // It's good practice to ensure a and b are not null if filter(Boolean) wasn't perfect,
    // though in this case, filter(Boolean) should handle it.
    if (!a || !b) return 0;
    return b.activityDate.getTime() - a.activityDate.getTime();
  }).slice(0, 15);

  // Pass the correctly typed activities to the component
  return <RecentActivities activities={sortedActivities} dict={dict} />;
}
