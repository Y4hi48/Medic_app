// Secure user data service - filters and sanitizes data before sending to LLM
import { prisma } from '@/lib/prisma';
import { Decimal } from '@prisma/client/runtime/library';
import { JsonValue } from '@prisma/client/runtime/library';

export interface UserHealthContext {
  hasProfile: boolean;
  profileCompleteness: number; // 0-100%
  userName?: string; // User's display name
  userLanguage?: string; // User's preferred language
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
      // Fetch user basic info (name) and most recent language preference
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: {
          name: true,
          surveys: {
            select: { lang: true },
            orderBy: { date_creation: 'desc' },
            take: 1
          }
        }
      });

      // Fetch user profile using dynamic access to bypass TypeScript issues
      const profile = await prisma.profile.findUnique({ 
        where: { userId },
        select: {
          id: true,
          age: true,
          sex: true,
          height_cm: true,
          weight_kg: true,
          smoking_status: true,
          alcohol_consumption: true,
          exercise_frequency: true,
          sleep_hours_avg: true,
          diet_type: true,
          stress_level: true,
          medical_history: true,
          lifestyle_details: true,
          biometric_data: true,
          mental_health: true,
          social_factors: true,
          created_at: true,
          updated_at: true
        }
      });

      // Fetch analysis results with enhanced selection logic
      const analysisResults = await prisma.analysisResult.findMany({
        where: { 
          survey: {
            userId: userId
          },
          // Include analyses from last 12 months for better historical context
          created_at: {
            gte: new Date(Date.now() - 12 * 30 * 24 * 60 * 60 * 1000) // 12 months ago
          }
        },
        select: {
          id: true,
          created_at: true,
          analysis_results: true,
          wellness_advice: true,
          patient_profile: true,
          used_for_profile_update: true
        },
        orderBy: { created_at: 'desc' },
        take: 15 // Increased from 5 to 15 for better context while maintaining performance
      });

      // Fetch survey data for context
      const surveys = await prisma.survey.findMany({
        where: { userId },
        select: {
          id: true,
          date_creation: true,
          symptomes_actuels: true,
          age: true,
          sexe: true,
          taille: true,
          poids: true,
          fume: true,
          alcool: true,
          physique: true,
          regime: true
        },
        orderBy: { date_creation: 'desc' },
        take: 3 // Limit for privacy
      });

      // Process and sanitize the data
      const context = this.processUserHealthData(profile, analysisResults, surveys, user);
      
      // Add user name and language to context
      if (user) {
        context.userName = user.name || undefined;
        context.userLanguage = user.surveys && user.surveys.length > 0 ? user.surveys[0].lang : undefined;
      }
      
      return context;
    } catch (error) {
      console.error('Error fetching user health context:', error);
      // Return minimal safe context on error
      return {
        hasProfile: false,
        profileCompleteness: 0,
        userName: undefined,
        userLanguage: 'en',
        suggestions: {
          missingProfileFields: ['age', 'sex', 'height', 'weight'],
          canImportFromAnalysis: false
        }
      };
    }
  }

  /**
   * Processes and sanitizes user health data for LLM consumption
   * Only includes safe, relevant data points
   */
  private static processUserHealthData(
    profile: {
      age?: number | null;
      sex?: string | null;
      height_cm?: number | Decimal | null;
      weight_kg?: number | Decimal | null;
      smoking_status?: string | null;
      alcohol_consumption?: string | null;
      exercise_frequency?: string | null;
      sleep_hours_avg?: number | Decimal | null;
      diet_type?: string | null;
      stress_level?: number | null;
      medical_history?: JsonValue;
      lifestyle_details?: JsonValue;
      biometric_data?: JsonValue;
      mental_health?: JsonValue;
      social_factors?: JsonValue;
      created_at?: Date | null;
      updated_at?: Date | null;
    } | null,
    analysisResults: Array<{
      id: string;
      created_at: Date;
      analysis_results: JsonValue;
      wellness_advice: JsonValue;
      patient_profile: JsonValue;
      used_for_profile_update: boolean;
    }>,
    surveys: Array<{
      id: string;
      date_creation: Date;
      symptomes_actuels: string | null;
      age: number | null;
      sexe: string | null;
      taille: number | null;
      poids: number | null;
      fume: string | null;
      alcool: string | null;
      physique: string | null;
      regime: string | null;
    }>,
    user: {
      name: string | null;
      surveys: { lang: string }[];
    } | null
  ): UserHealthContext {
    const hasProfile = !!profile;
    let profileCompleteness = 0;
    
    // Calculate basic info and BMI
    const basicInfo: {
      age?: number;
      sex?: string;
      height?: number;
      weight?: number;
      bmi?: number;
    } = {};
    if (profile) {
      if (profile.age) {
        basicInfo.age = Number(profile.age);
        profileCompleteness += 15;
      }
      if (profile.sex) {
        basicInfo.sex = String(profile.sex).toLowerCase();
        profileCompleteness += 15;
      }
      if (profile.height_cm) {
        basicInfo.height = Number(profile.height_cm);
        profileCompleteness += 15;
      }
      if (profile.weight_kg) {
        basicInfo.weight = Number(profile.weight_kg);
        profileCompleteness += 15;
      }
      
      // Calculate BMI if both height and weight are available
      if (basicInfo.height && basicInfo.weight) {
        const heightM = basicInfo.height / 100;
        basicInfo.bmi = Math.round((basicInfo.weight / (heightM * heightM)) * 10) / 10;
      }
    }

    // Process health factors
    const healthFactors: {
      smokingStatus?: string;
      alcoholConsumption?: string;
      exerciseFrequency?: string;
      sleepHours?: number;
      dietType?: string;
      stressLevel?: number;
    } = {};
    if (profile) {
      if (profile.smoking_status) {
        healthFactors.smokingStatus = String(profile.smoking_status);
        profileCompleteness += 10;
      }
      if (profile.alcohol_consumption) {
        healthFactors.alcoholConsumption = String(profile.alcohol_consumption);
        profileCompleteness += 10;
      }
      if (profile.exercise_frequency) {
        healthFactors.exerciseFrequency = String(profile.exercise_frequency);
        profileCompleteness += 10;
      }
      if (profile.sleep_hours_avg) {
        healthFactors.sleepHours = Number(profile.sleep_hours_avg);
        profileCompleteness += 5;
      }
      if (profile.diet_type) {
        healthFactors.dietType = String(profile.diet_type);
        profileCompleteness += 5;
      }
      if (profile.stress_level) {
        healthFactors.stressLevel = Number(profile.stress_level);
        profileCompleteness += 5;
      }
    }

    // Process analysis history (sanitized) with enhanced information
    const analysisHistory = {
      totalAnalyses: analysisResults.length,
      recentAnalyses: analysisResults.map(result => ({
        id: result.id,
        createdAt: result.created_at.toISOString(),
        hasSymptoms: this.hasSymptoms(result),
        keyFindings: this.extractKeyFindings(result.analysis_results),
        wellnessAdvice: this.extractWellnessAdvice(result.wellness_advice),
        usedForProfile: result.used_for_profile_update || false,
        daysAgo: Math.floor((Date.now() - result.created_at.getTime()) / (1000 * 60 * 60 * 24))
      }))
    };

    // Generate suggestions
    const missingProfileFields = this.getMissingProfileFields(profile);
    const canImportFromAnalysis = surveys.length > 0 && (!profile || missingProfileFields.length > 0);

    return {
      hasProfile,
      profileCompleteness: Math.min(profileCompleteness, 100),
      userName: user?.name || undefined,
      userLanguage: user?.surveys?.[0]?.lang || 'en',
      basicInfo: Object.keys(basicInfo).length > 0 ? basicInfo : undefined,
      healthFactors: Object.keys(healthFactors).length > 0 ? healthFactors : undefined,
      analysisHistory,
      suggestions: {
        missingProfileFields,
        canImportFromAnalysis
      }
    };
  }

  /**
   * Checks if analysis results indicate symptoms
   */
  private static hasSymptoms(result: {
    analysis_results: JsonValue;
  }): boolean {
    if (!result.analysis_results) return false;
    
    try {
      const analysis = typeof result.analysis_results === 'string' 
        ? JSON.parse(result.analysis_results) 
        : result.analysis_results;
      
      // Look for symptom indicators in the analysis
      const text = JSON.stringify(analysis).toLowerCase();
      return text.includes('symptom') || text.includes('symptôme') || 
             text.includes('pain') || text.includes('douleur') ||
             text.includes('fatigue') || text.includes('fever') || text.includes('fièvre');
    } catch {
      return false;
    }
  }

  /**
   * Extracts key findings from analysis results (sanitized)
   */
  private static extractKeyFindings(analysisResults: JsonValue): string[] {
    if (!analysisResults) return [];
    
    try {
      const analysis = typeof analysisResults === 'string' 
        ? JSON.parse(analysisResults) 
        : analysisResults;
      
      const findings: string[] = [];
      
      // Extract findings safely
      if (analysis.findings && Array.isArray(analysis.findings)) {
        findings.push(...analysis.findings.slice(0, 3)); // Limit to 3 findings
      }
      if (analysis.assessment && typeof analysis.assessment === 'string') {
        findings.push(analysis.assessment.substring(0, 200)); // Limit length
      }
      
      return findings.filter(f => f && f.length > 0);
    } catch {
      return [];
    }
  }

  /**
   * Extracts wellness advice (sanitized)
   */
  private static extractWellnessAdvice(wellnessAdvice: JsonValue): string[] {
    if (!wellnessAdvice) return [];
    
    try {
      const advice = typeof wellnessAdvice === 'string' 
        ? JSON.parse(wellnessAdvice) 
        : wellnessAdvice;
      
      if (Array.isArray(advice)) {
        return advice.slice(0, 3).map(a => String(a).substring(0, 150)); // Limit count and length
      }
      if (typeof advice === 'string') {
        return [advice.substring(0, 150)];
      }
      
      return [];
    } catch {
      return [];
    }
  }

  /**
   * Identifies missing profile fields
   */
  private static getMissingProfileFields(profile: {
    age?: number | null;
    sex?: string | null;
    height_cm?: number | Decimal | null;
    weight_kg?: number | Decimal | null;
    smoking_status?: string | null;
    alcohol_consumption?: string | null;
    exercise_frequency?: string | null;
    diet_type?: string | null;
  } | null): string[] {
    const requiredFields = [
      { key: 'age', name: 'age' },
      { key: 'sex', name: 'sex' },
      { key: 'height_cm', name: 'height' },
      { key: 'weight_kg', name: 'weight' },
      { key: 'smoking_status', name: 'smoking status' },
      { key: 'alcohol_consumption', name: 'alcohol consumption' },
      { key: 'exercise_frequency', name: 'exercise frequency' },
      { key: 'diet_type', name: 'diet type' }
    ];
    
    if (!profile) {
      return requiredFields.map(f => f.name);
    }
    
    return requiredFields
      .filter(field => !profile?.[field.key as keyof typeof profile] || profile[field.key as keyof typeof profile] === null)
      .map(field => field.name);
  }

  /**
   * Validates that the context is safe for LLM consumption
   */
  static validateContext(context: UserHealthContext): boolean {
    // Check for any potential PII or sensitive data
    const contextStr = JSON.stringify(context);
    
    // Basic validation - no direct identifiers
    const sensitivePatterns = [
      /\b\d{4}-\d{2}-\d{2}\b/, // dates
      /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/, // emails
      /\b\d{10,}\b/, // long numbers (could be phone/ID)
    ];
    
    for (const pattern of sensitivePatterns) {
      if (pattern.test(contextStr)) {
        console.warn('Potentially sensitive data detected in user context');
        return false;
      }
    }
    
    return true;
  }

  /**
   * Converts user health context to a prompt-friendly string
   */
  static contextToPrompt(context: UserHealthContext): string {
    const sections: string[] = [];
    
    // Add user identification and language preference at the top
    if (context.userName) {
      sections.push(`USER NAME: ${context.userName}`);
    }
    
    if (context.userLanguage) {
      const languageMap: Record<string, string> = {
        'en': 'English',
        'fr': 'French',
        'es': 'Spanish', 
        'it': 'Italian',
        'pt': 'Portuguese'
      };
      const languageName = languageMap[context.userLanguage] || context.userLanguage;
      sections.push(`USER DISPLAY LANGUAGE: ${languageName} (${context.userLanguage})`);
    }
    
    // Profile status
    if (context.hasProfile) {
      sections.push(`User Profile Status: Complete (${context.profileCompleteness}% filled)`);
    } else {
      sections.push('User Profile Status: No profile created');
    }
    
    // Basic information
    if (context.basicInfo) {
      const basic = context.basicInfo;
      const basicInfo = [];
      if (basic.age) basicInfo.push(`Age: ${basic.age}`);
      if (basic.sex) basicInfo.push(`Sex: ${basic.sex}`);
      if (basic.height) basicInfo.push(`Height: ${basic.height}cm`);
      if (basic.weight) basicInfo.push(`Weight: ${basic.weight}kg`);
      if (basic.bmi) basicInfo.push(`BMI: ${basic.bmi}`);
      
      if (basicInfo.length > 0) {
        sections.push(`Basic Information: ${basicInfo.join(', ')}`);
      }
    }
    
    // Health factors
    if (context.healthFactors) {
      const health = context.healthFactors;
      const healthInfo = [];
      if (health.smokingStatus) healthInfo.push(`Smoking: ${health.smokingStatus}`);
      if (health.alcoholConsumption) healthInfo.push(`Alcohol: ${health.alcoholConsumption}`);
      if (health.exerciseFrequency) healthInfo.push(`Exercise: ${health.exerciseFrequency}`);
      if (health.sleepHours) healthInfo.push(`Sleep: ${health.sleepHours}h avg`);
      if (health.dietType) healthInfo.push(`Diet: ${health.dietType}`);
      if (health.stressLevel) healthInfo.push(`Stress level: ${health.stressLevel}/10`);
      
      if (healthInfo.length > 0) {
        sections.push(`Health Factors: ${healthInfo.join(', ')}`);
      }
    }
    
    // Analysis History with enhanced temporal context
    if (context.analysisHistory && context.analysisHistory.totalAnalyses > 0) {
      sections.push(`Analysis History: ${context.analysisHistory.totalAnalyses} total analyses completed`);
      
      if (context.analysisHistory.recentAnalyses.length > 0) {
        sections.push('\n=== RECENT ANALYSIS RESULTS ===');
        
        context.analysisHistory.recentAnalyses.forEach((analysis: {
          id: string;
          createdAt: string;
          hasSymptoms: boolean;
          keyFindings?: string[];
          wellnessAdvice?: string[];
        }, index) => {
          const date = new Date(analysis.createdAt).toLocaleDateString();
          const now = new Date();
          const analysisDate = new Date(analysis.createdAt);
          const daysAgo = Math.floor((now.getTime() - analysisDate.getTime()) / (1000 * 60 * 60 * 24));
          const timeDescription = daysAgo === 0 ? 'today' : 
                                daysAgo === 1 ? 'yesterday' : 
                                `${daysAgo} days ago`;
          const status = 'available for integration';
          
          sections.push(`\nAnalysis ${index + 1} (${date}, ${timeDescription}) - ${status}:`);
          
          if (analysis.hasSymptoms) {
            sections.push(`- Symptoms reported: Yes`);
          }
          
          if (analysis.keyFindings && analysis.keyFindings.length > 0) {
            sections.push(`- Key findings: ${analysis.keyFindings.join(', ')}`);
          }
          
          if (analysis.wellnessAdvice && analysis.wellnessAdvice.length > 0) {
            sections.push(`- Wellness advice: ${analysis.wellnessAdvice.join(', ')}`);
          }
        });
        
        sections.push('\n=== END ANALYSIS RESULTS ===');
      }
    }
    
    // Suggestions and missing data
    if (context.suggestions) {
      if (context.suggestions.missingProfileFields.length > 0) {
        sections.push(`Missing Profile Data: ${context.suggestions.missingProfileFields.join(', ')}`);
      }
      
      if (context.suggestions.canImportFromAnalysis) {
        sections.push('Suggestion: Profile can be enhanced with data from previous analyses');
      }
    }
    
    return sections.join('\n');
  }
}
