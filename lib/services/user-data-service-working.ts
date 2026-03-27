// Secure user data service - filters and sanitizes data before sending to LLM
import { prisma } from '@/lib/prisma';

export interface UserHealthContext {
  hasProfile: boolean;
  profileCompleteness: number; // 0-100%
  basicInfo?: {
    age?: number;
    sex?: string;
    height?: number;
    weight?: number;
    bmi?: number;
  };
  healthFactors?: {
    smokingStatus?: string;
    alcoholConsumption?: string;
    exerciseFrequency?: string;
    sleepHours?: number;
    dietType?: string;
    stressLevel?: number;
  };
  analysisHistory?: {
    totalAnalyses: number;
    recentAnalyses: Array<{
      id: string;
      createdAt: string;
      hasSymptoms: boolean;
      keyFindings?: string[];
      wellnessAdvice?: string[];
    }>;
  };
  suggestions?: {
    missingProfileFields: string[];
    canImportFromAnalysis: boolean;
  };
}

export class UserDataService {
  /**
   * Securely fetches and processes user health data
   * This is the ONLY function that should access the database
   * All data is filtered and sanitized before being passed to LLM
   */
  static async getUserHealthContext(userId: string): Promise<UserHealthContext> {
    try {
      // Fetch recent analysis results (last 5) - this works fine
      const recentAnalyses = await prisma.survey.findMany({
        where: { userId },
        include: {
          analysisResult: {
            select: {
              id: true,
              created_at: true,
              patient_profile: true,
              analysis_results: true,
              wellness_advice: true,
              synthesis: true,
            },
          },
        },
        orderBy: { date_creation: 'desc' },
        take: 5,
      });

      // Process analysis results (sanitize and extract key info)
      const processedAnalyses = recentAnalyses
        .filter(survey => survey.analysisResult)
        .map(survey => {
          const analysis = survey.analysisResult!;
          
          // Extract key findings safely
          const keyFindings: string[] = [];
          const wellnessAdvice: string[] = [];
          
          try {
            if (analysis.analysis_results && typeof analysis.analysis_results === 'object') {
              const results = analysis.analysis_results as {
                keyFindings?: string[];
              };
              if (results.keyFindings && Array.isArray(results.keyFindings)) {
                keyFindings.push(...results.keyFindings.slice(0, 3));
              }
            }
            
            if (analysis.wellness_advice && typeof analysis.wellness_advice === 'object') {
              const advice = analysis.wellness_advice as {
                recommendations?: string[];
              };
              if (advice.recommendations && Array.isArray(advice.recommendations)) {
                wellnessAdvice.push(...advice.recommendations.slice(0, 3));
              }
            }
          } catch (error) {
            console.warn('Error processing analysis data:', error);
          }

          return {
            id: analysis.id,
            createdAt: analysis.created_at.toISOString().split('T')[0],
            hasSymptoms: survey.symptomes_actuels ? survey.symptomes_actuels.length > 0 : false,
            keyFindings: keyFindings.length > 0 ? keyFindings : undefined,
            wellnessAdvice: wellnessAdvice.length > 0 ? wellnessAdvice : undefined,
          };
        });

      // Check if we can import data from analysis
      const canImportFromAnalysis = recentAnalyses.some(survey => 
        survey.age || survey.sexe || survey.taille || survey.poids
      );

      // For now, return context focusing on analysis data
      // TODO: Add profile data once TypeScript Profile model access is fixed
      const context: UserHealthContext = {
        hasProfile: false, // Will be true once profile access is fixed
        profileCompleteness: 0,
        analysisHistory: {
          totalAnalyses: recentAnalyses.length,
          recentAnalyses: processedAnalyses,
        },
        suggestions: {
          missingProfileFields: ['age', 'sex', 'height', 'weight', 'smoking', 'alcohol'],
          canImportFromAnalysis,
        },
      };

      return context;
    } catch (error) {
      console.error('Error fetching user health context:', error);
      
      // Return safe fallback data
      return {
        hasProfile: false,
        profileCompleteness: 0,
        analysisHistory: {
          totalAnalyses: 0,
          recentAnalyses: [],
        },
        suggestions: {
          missingProfileFields: [],
          canImportFromAnalysis: false,
        },
      };
    }
  }

  /**
   * Converts user context to LLM-friendly prompt context
   * This sanitizes the data further for LLM consumption
   */
  static contextToPrompt(context: UserHealthContext): string {
    const parts: string[] = [];

    parts.push("USER HEALTH CONTEXT:");
    
    if (!context.hasProfile) {
      parts.push("- No health profile found");
      if (context.suggestions?.canImportFromAnalysis) {
        parts.push("- Suggestion: User has previous analyses that could populate their profile");
      }
    }

    if (context.analysisHistory && context.analysisHistory.totalAnalyses > 0) {
      parts.push(`\nPREVIOUS ANALYSES: ${context.analysisHistory.totalAnalyses} total`);
      
      context.analysisHistory.recentAnalyses.forEach((analysis, index) => {
        parts.push(`Analysis ${index + 1} (${analysis.createdAt}):`);
        if (analysis.keyFindings) {
          parts.push(`  Key findings: ${analysis.keyFindings.join(', ')}`);
        }
        if (analysis.wellnessAdvice) {
          parts.push(`  Previous advice: ${analysis.wellnessAdvice.join(', ')}`);
        }
      });
    } else {
      parts.push("\nNo previous analyses found");
    }

    if (context.suggestions?.missingProfileFields.length) {
      parts.push(`\nSUGGESTIONS:`);
      parts.push("- Suggest user completes their health profile for better personalized advice");
      if (context.suggestions.canImportFromAnalysis) {
        parts.push("- Offer to import data from previous analyses to populate profile");
      }
    }

    return parts.join('\n');
  }
}
