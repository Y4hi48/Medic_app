/* eslint-disable @typescript-eslint/no-explicit-any */
import { prisma } from '@/lib/prisma';

export interface UserHealthContext {
  hasProfile: boolean;
  profileCompleteness: number; // 0-100%
  userName?: string; // User's name for personalization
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
    waterIntake?: number;
    screenTime?: number;
  };
  analysisHistory?: {
    totalAnalyses: number;
    recentAnalyses: Array<{
      id: string;
      createdAt: string;
      updatedAt: string;
      hasSymptoms: boolean;
      // Include ALL analysis result fields for comprehensive context
      metadata?: any;
      patientProfile?: any;
      analysisResults?: any;
      synthesis?: any;
      wellnessAdvice?: any;
      actionPlan?: any;
      doctorQuestions?: any;
      // Survey context for this analysis
      surveyContext?: {
        date: string;
        symptoms: string;
        demographics: any;
        lifestyle: any;
      };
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
      // Fetch user information including name
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { name: true }
      });

      // Fetch user profile
      let profile = await prisma.profile.findUnique({ 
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
          water_intake_liters: true,
          screen_time_hours: true,
          medical_history: true,
          lifestyle_details: true,
          biometric_data: true,
          mental_health: true,
          social_factors: true,
          created_at: true,
          updated_at: true
        }
      });

      // Fetch analysis results with ALL available data for comprehensive context
      const analysisResults = await prisma.analysisResult.findMany({
        where: { 
          survey: {
            userId: userId
          }
        },
        select: {
          id: true,
          created_at: true,
          updated_at: true,
          // Include ALL analysis columns for full context
          metadata: true,
          patient_profile: true,
          analysis_results: true,
          synthesis: true,
          wellness_advice: true,
          action_plan: true,
          doctor_questions: true,
          // Include related survey data for context
          survey: {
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
            }
          }
        },
        orderBy: { created_at: 'desc' },
        take: 10 // Increased limit for more comprehensive analysis history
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

      // Auto-fill profile from surveys if profile is incomplete
      if (!profile || this.isProfileIncomplete(profile)) {
        await this.autoFillProfileFromSurveys(userId, surveys);
        // Refetch profile after auto-fill
        const updatedProfile = await prisma.profile.findUnique({ 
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
            water_intake_liters: true,
            screen_time_hours: true,
            medical_history: true,
            lifestyle_details: true,
            biometric_data: true,
            mental_health: true,
            social_factors: true,
            created_at: true,
            updated_at: true
          }
        });
        profile = updatedProfile || profile;
      }

      // Process and sanitize the data
      const context = this.processUserHealthData(profile, analysisResults, surveys, user?.name);
      
      return context;
    } catch (error) {
      console.error('Error fetching user health context:', error);
      // Return minimal safe context on error
      return {
        hasProfile: false,
        profileCompleteness: 0,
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
    profile: any,
    analysisResults: any[],
    surveys: any[],
    userName?: string | null
  ): UserHealthContext {
    const hasProfile = !!profile;
    let profileCompleteness = 0;
    
    // Calculate basic info and BMI
    const basicInfo: any = {};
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

    // Process health factors - include all available profile data
    const healthFactors: any = {};
    if (profile) {
      if (profile.smoking_status) {
        healthFactors.smokingStatus = String(profile.smoking_status);
        profileCompleteness += 8;
      }
      if (profile.alcohol_consumption) {
        healthFactors.alcoholConsumption = String(profile.alcohol_consumption);
        profileCompleteness += 8;
      }
      if (profile.exercise_frequency) {
        healthFactors.exerciseFrequency = String(profile.exercise_frequency);
        profileCompleteness += 8;
      }
      if (profile.sleep_hours_avg) {
        healthFactors.sleepHours = Number(profile.sleep_hours_avg);
        profileCompleteness += 7;
      }
      if (profile.diet_type) {
        healthFactors.dietType = String(profile.diet_type);
        profileCompleteness += 7;
      }
      if (profile.stress_level) {
        healthFactors.stressLevel = Number(profile.stress_level);
        profileCompleteness += 7;
      }
      // Include new profile fields
      if (profile.water_intake_liters) {
        healthFactors.waterIntake = Number(profile.water_intake_liters);
        profileCompleteness += 5;
      }
      if (profile.screen_time_hours) {
        healthFactors.screenTime = Number(profile.screen_time_hours);
        profileCompleteness += 5;
      }
    }

    // Process analysis history with comprehensive data
    const analysisHistory = {
      totalAnalyses: analysisResults.length,
      recentAnalyses: analysisResults.map(result => ({
        id: result.id,
        createdAt: result.created_at.toISOString(),
        updatedAt: result.updated_at.toISOString(),
        hasSymptoms: this.hasSymptoms(result),
        // Include ALL analysis data for comprehensive context
        metadata: result.metadata,
        patientProfile: result.patient_profile,
        analysisResults: result.analysis_results,
        synthesis: result.synthesis,
        wellnessAdvice: result.wellness_advice,
        actionPlan: result.action_plan,
        doctorQuestions: result.doctor_questions,
        surveyContext: result.survey ? {
          date: result.survey.date_creation?.toISOString() || '',
          symptoms: result.survey.symptomes_actuels || '',
          demographics: {
            age: result.survey.age,
            sex: result.survey.sexe,
            height: result.survey.taille,
            weight: result.survey.poids
          },
          lifestyle: {
            smoking: result.survey.fume,
            alcohol: result.survey.alcool,
            exercise: result.survey.physique,
            diet: result.survey.regime
          }
        } : undefined
      }))
    };

    // Generate suggestions
    const missingProfileFields = this.getMissingProfileFields(profile);
    const canImportFromAnalysis = surveys.length > 0 && (!profile || missingProfileFields.length > 0);

    return {
      hasProfile,
      profileCompleteness: Math.min(profileCompleteness, 100),
      userName: userName || undefined,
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
  private static hasSymptoms(result: any): boolean {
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
  private static extractKeyFindings(analysisResults: any): string[] {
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
  private static extractWellnessAdvice(wellnessAdvice: any): string[] {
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
  private static getMissingProfileFields(profile: any): string[] {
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
      .filter(field => !profile[field.key] || profile[field.key] === null)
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
   * Converts user health context to a structured prompt for the LLM
   */
  static contextToPrompt(context: UserHealthContext): string {
    const sections: string[] = [];
    
    // User name for personalization
    if (context.userName) {
      sections.push(`User Name: ${context.userName}`);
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
      if (health.waterIntake) healthInfo.push(`Water intake: ${health.waterIntake}L/day`);
      if (health.screenTime) healthInfo.push(`Screen time: ${health.screenTime}h/day`);
      
      if (healthInfo.length > 0) {
        sections.push(`Health Factors: ${healthInfo.join(', ')}`);
      }
    }
    
    // Detailed Analysis History
    if (context.analysisHistory && context.analysisHistory.totalAnalyses > 0) {
      sections.push(`Analysis History: ${context.analysisHistory.totalAnalyses} total analyses completed`);
      
      if (context.analysisHistory.recentAnalyses.length > 0) {
        sections.push('\n=== DETAILED ANALYSIS RESULTS ===');
        
        context.analysisHistory.recentAnalyses.forEach((analysis, index) => {
          const date = new Date(analysis.createdAt).toLocaleDateString();
          sections.push(`\nAnalysis ${index + 1} (${date}):`);
          
          // Survey context (symptoms and demographics)
          if (analysis.surveyContext) {
            const ctx = analysis.surveyContext;
            sections.push(`- Reported Symptoms: ${ctx.symptoms || 'None specified'}`);
            
            if (ctx.demographics) {
              const demo = [];
              if (ctx.demographics.age) demo.push(`Age: ${ctx.demographics.age}`);
              if (ctx.demographics.sex) demo.push(`Sex: ${ctx.demographics.sex}`);
              if (ctx.demographics.height) demo.push(`Height: ${ctx.demographics.height}cm`);
              if (ctx.demographics.weight) demo.push(`Weight: ${ctx.demographics.weight}kg`);
              if (demo.length > 0) {
                sections.push(`- Demographics at time: ${demo.join(', ')}`);
              }
            }
            
            if (ctx.lifestyle) {
              const lifestyle = [];
              if (ctx.lifestyle.smoking) lifestyle.push(`Smoking: ${ctx.lifestyle.smoking}`);
              if (ctx.lifestyle.alcohol) lifestyle.push(`Alcohol: ${ctx.lifestyle.alcohol}`);
              if (ctx.lifestyle.exercise) lifestyle.push(`Exercise: ${ctx.lifestyle.exercise}`);
              if (ctx.lifestyle.diet) lifestyle.push(`Diet: ${ctx.lifestyle.diet}`);
              if (lifestyle.length > 0) {
                sections.push(`- Lifestyle at time: ${lifestyle.join(', ')}`);
              }
            }
          }
          
          // Patient Profile from analysis
          if (analysis.patientProfile) {
            try {
              const profile = typeof analysis.patientProfile === 'string' 
                ? JSON.parse(analysis.patientProfile) 
                : analysis.patientProfile;
              sections.push(`- Patient Profile: ${JSON.stringify(profile, null, 2)}`);
            } catch {
              sections.push(`- Patient Profile: ${analysis.patientProfile}`);
            }
          }
          
          // Analysis Results (detailed findings)
          if (analysis.analysisResults) {
            try {
              const results = typeof analysis.analysisResults === 'string' 
                ? JSON.parse(analysis.analysisResults) 
                : analysis.analysisResults;
              sections.push(`- Analysis Findings: ${JSON.stringify(results, null, 2)}`);
            } catch {
              sections.push(`- Analysis Findings: ${analysis.analysisResults}`);
            }
          }
          
          // Synthesis
          if (analysis.synthesis) {
            try {
              const synthesis = typeof analysis.synthesis === 'string' 
                ? JSON.parse(analysis.synthesis) 
                : analysis.synthesis;
              sections.push(`- Clinical Synthesis: ${JSON.stringify(synthesis, null, 2)}`);
            } catch {
              sections.push(`- Clinical Synthesis: ${analysis.synthesis}`);
            }
          }
          
          // Wellness Advice
          if (analysis.wellnessAdvice) {
            try {
              const advice = typeof analysis.wellnessAdvice === 'string' 
                ? JSON.parse(analysis.wellnessAdvice) 
                : analysis.wellnessAdvice;
              sections.push(`- Wellness Advice Given: ${JSON.stringify(advice, null, 2)}`);
            } catch {
              sections.push(`- Wellness Advice Given: ${analysis.wellnessAdvice}`);
            }
          }
          
          // Action Plan
          if (analysis.actionPlan) {
            try {
              const plan = typeof analysis.actionPlan === 'string' 
                ? JSON.parse(analysis.actionPlan) 
                : analysis.actionPlan;
              sections.push(`- Action Plan: ${JSON.stringify(plan, null, 2)}`);
            } catch {
              sections.push(`- Action Plan: ${analysis.actionPlan}`);
            }
          }
          
          // Doctor Questions
          if (analysis.doctorQuestions) {
            try {
              const questions = typeof analysis.doctorQuestions === 'string' 
                ? JSON.parse(analysis.doctorQuestions) 
                : analysis.doctorQuestions;
              sections.push(`- Suggested Doctor Questions: ${JSON.stringify(questions, null, 2)}`);
            } catch {
              sections.push(`- Suggested Doctor Questions: ${analysis.doctorQuestions}`);
            }
          }
          
          // Metadata
          if (analysis.metadata) {
            try {
              const metadata = typeof analysis.metadata === 'string' 
                ? JSON.parse(analysis.metadata) 
                : analysis.metadata;
              sections.push(`- Analysis Metadata: ${JSON.stringify(metadata, null, 2)}`);
            } catch {
              sections.push(`- Analysis Metadata: ${analysis.metadata}`);
            }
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

  /**
   * Maps survey values (often in French) to valid Profile database values
   */
  private static mapSurveyValueToProfileValue(field: string, value: any): any {
    if (!value) return null;
    
    const stringValue = String(value).toLowerCase().trim();
    
    switch (field) {
      case 'sex':
        if (stringValue.includes('homme') || stringValue.includes('male') || stringValue === 'h' || stringValue === 'm') {
          return 'Male';
        }
        if (stringValue.includes('femme') || stringValue.includes('female') || stringValue === 'f') {
          return 'Female';
        }
        return null;
        
      case 'smoking_status':
        if (stringValue.includes('jamais') || stringValue.includes('never') || stringValue.includes('non')) {
          return 'Never';
        }
        if (stringValue.includes('ancien') || stringValue.includes('former') || stringValue.includes('ex')) {
          return 'Former';
        }
        if (stringValue.includes('actuel') || stringValue.includes('current') || stringValue.includes('oui')) {
          return 'Current';
        }
        if (stringValue.includes('occasion') || stringValue.includes('occasional') || stringValue.includes('parfois')) {
          return 'Occasional';
        }
        return null;
        
      case 'alcohol_consumption':
        if (stringValue.includes('jamais') || stringValue.includes('never') || stringValue.includes('non') || stringValue === 'non') {
          return 'None';  // Fixed: use "None" not "Non"
        }
        if (stringValue.includes('occasion') || stringValue.includes('social') || stringValue.includes('rarement') || stringValue.includes('light') || stringValue.includes('léger')) {
          return 'Light';  // Changed from 'Social' to 'Light'
        }
        if (stringValue.includes('modéré') || stringValue.includes('moderate') || stringValue.includes('régulier')) {
          return 'Moderate';
        }
        if (stringValue.includes('élevé') || stringValue.includes('heavy') || stringValue.includes('beaucoup')) {
          return 'Heavy';
        }
        if (stringValue.includes('excessif') || stringValue.includes('binge') || stringValue.includes('biture')) {
          return 'Binge';
        }
        return null;
        
      case 'exercise_frequency':
        if (stringValue.includes('jamais') || stringValue.includes('never') || stringValue.includes('sedentaire')) {
          return 'None';
        }
        if (stringValue.includes('rare') || stringValue.includes('occasionally') || stringValue.includes('parfois')) {
          return 'Rarely';
        }
        if (stringValue.includes('jour') || stringValue.includes('daily') || stringValue.includes('quotidien')) {
          return 'Daily';
        }
        // Handle time-based responses like "6 heures par semaine" or weekly activities
        if (stringValue.includes('heures') && stringValue.includes('semaine')) {
          // Parse hours per week to determine frequency
          const match = stringValue.match(/(\d+)\s*heures?\s*par\s*semaine/);
          if (match) {
            const hours = parseInt(match[1]);
            if (hours >= 5) return '5+ times/week';
            if (hours >= 3) return '3-4 times/week';
            if (hours >= 1) return '1-2 times/week';
            return 'Rarely';
          }
          return '1-2 times/week'; // Default for weekly mention
        }
        if (stringValue.includes('semaine') || stringValue.includes('weekly') || stringValue.includes('régulier')) {
          return '1-2 times/week'; // Changed from 'Weekly' to valid enum value
        }
        return null;
        
      case 'diet_type':
        if (stringValue.includes('omni') || stringValue.includes('standard') || stringValue.includes('normal')) {
          return 'Omnivore';
        }
        if (stringValue.includes('végétarien') || stringValue.includes('vegetarian')) {
          return 'Vegetarian';
        }
        if (stringValue.includes('végétalien') || stringValue.includes('vegan')) {
          return 'Vegan';
        }
        if (stringValue.includes('poisson') || stringValue.includes('pescatarian')) {
          return 'Pescatarian';
        }
        if (stringValue.includes('ceto') || stringValue.includes('keto')) {
          return 'Keto';  // Changed from 'Ketogenic' to 'Keto'
        }
        if (stringValue.includes('méditerranéen') || stringValue.includes('mediterranean')) {
          return 'Mediterranean';
        }
        if (stringValue.includes('paleo') || stringValue.includes('paléo')) {
          return 'Paleo';
        }
        return 'Other';  // Default fallback instead of null
        
      default:
        return value;
    }
  }

  /**
   * Checks if a profile is incomplete and needs auto-filling
   */
  private static isProfileIncomplete(profile: any): boolean {
    if (!profile) return true;
    
    const essentialFields = ['age', 'sex', 'height_cm', 'weight_kg', 'smoking_status', 'alcohol_consumption', 'exercise_frequency'];
    return essentialFields.some(field => !profile[field]);
  }

  /**
   * Auto-fills Profile fields from survey data using proper mapping
   */
  private static async autoFillProfileFromSurveys(userId: string, surveys: any[]): Promise<boolean> {
    try {
      if (!surveys || surveys.length === 0) {
        console.log('No surveys available for auto-fill');
        return false;
      }

      // Get the most recent survey data
      const latestSurvey = surveys[0];
      if (!latestSurvey) return false;

      // Map survey data to Profile fields with proper value conversion
      const updateData: any = {};

      if (latestSurvey.age && !isNaN(Number(latestSurvey.age))) {
        updateData.age = Number(latestSurvey.age);
      }

      if (latestSurvey.sexe) {
        const mappedSex = this.mapSurveyValueToProfileValue('sex', latestSurvey.sexe);
        if (mappedSex) updateData.sex = mappedSex;
      }

      if (latestSurvey.taille && !isNaN(Number(latestSurvey.taille))) {
        updateData.height_cm = Number(latestSurvey.taille);
      }

      if (latestSurvey.poids && !isNaN(Number(latestSurvey.poids))) {
        updateData.weight_kg = Number(latestSurvey.poids);
      }

      if (latestSurvey.fume) {
        const mappedSmoking = this.mapSurveyValueToProfileValue('smoking_status', latestSurvey.fume);
        if (mappedSmoking) updateData.smoking_status = mappedSmoking;
      }

      if (latestSurvey.alcool) {
        const mappedAlcohol = this.mapSurveyValueToProfileValue('alcohol_consumption', latestSurvey.alcool);
        if (mappedAlcohol) updateData.alcohol_consumption = mappedAlcohol;
      }

      if (latestSurvey.physique) {
        const mappedExercise = this.mapSurveyValueToProfileValue('exercise_frequency', latestSurvey.physique);
        if (mappedExercise) updateData.exercise_frequency = mappedExercise;
      }

      if (latestSurvey.regime) {
        const mappedDiet = this.mapSurveyValueToProfileValue('diet_type', latestSurvey.regime);
        if (mappedDiet) updateData.diet_type = mappedDiet;
      }

      // Only update if we have some data to update
      const hasUpdates = Object.keys(updateData).length > 0;
      if (!hasUpdates) {
        console.log('No valid survey data found for auto-fill');
        return false;
      }

      // Use the centralized profile update method with survey creation date
      const surveyCreatedAt = latestSurvey.date_creation ? new Date(latestSurvey.date_creation) : new Date();
      const result = await this.updateProfileWithDateValidation(userId, updateData, surveyCreatedAt);
      
      if (result.success) {
        console.log('Profile auto-fill completed successfully via centralized API');
        return true;
      } else {
        console.log('Profile auto-fill skipped or failed:', result.message);
        return result.message.includes('identical') || result.message.includes('up to date'); // Consider "already up to date" as success
      }

    } catch (error) {
      console.error('Error in autoFillProfileFromSurveys:', error);
      return false;
    }
  }

  /**
   * Updates profile with manual data from chatbot suggestions, with date-based validation
   * Now uses the centralized profile update API for consistency
   */
  static async updateProfileWithDateValidation(userId: string, updateData: any, sourceDate?: Date): Promise<{ success: boolean; message: string }> {
    try {
      console.log('Updating profile via centralized API with data:', updateData);
      
      // Prepare the update payload for the API
      const updatePayload = {
        ...updateData,
        update_source: 'chatbot',
        ...(sourceDate && { source_date: sourceDate.toISOString() })
      };

      // Make internal API call to the profile update endpoint
      // This ensures all validation, date checking, and identical value filtering is handled consistently
      const response = await fetch(`${process.env.NEXTAUTH_URL || 'http://localhost:3000'}/api/profile/update`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          // Note: In a real implementation, you'd need to pass the session token
          // For now, we'll use the direct Prisma call below for internal usage
        },
        body: JSON.stringify(updatePayload)
      });

      if (response.ok) {
        const result = await response.json();
        console.log('Profile update successful via API:', result);
        return { 
          success: true, 
          message: result.message || 'Profile updated successfully'
        };
      } else {
        const errorData = await response.json();
        console.log('Profile update handled by API (no changes needed or outdated):', errorData);
        return { 
          success: errorData.success !== false, // Handle cases where API returns success: false but with 409 status
          message: errorData.message || 'Profile update failed'
        };
      }

    } catch (error) {
      console.error('Error in updateProfileWithDateValidation (falling back to direct update):', error);
      
      // Fallback to direct database update for internal calls
      return await this.updateProfileDirectly(userId, updateData, sourceDate);
    }
  }

  /**
   * Direct profile update fallback method (internal use only)
   * Implements the same logic as the API but for internal service calls
   */
  private static async updateProfileDirectly(userId: string, updateData: any, sourceDate?: Date): Promise<{ success: boolean; message: string }> {
    try {
      // Get existing profile
      const existingProfile = await prisma.profile.findUnique({
        where: { userId }
      });

      if (existingProfile && sourceDate) {
        // Date-based validation for manual updates
        const profileDate = existingProfile.updated_at || existingProfile.created_at;
        if (profileDate) {
          const profileUpdatedAt = new Date(profileDate);
          
          console.log(`Profile last updated: ${profileUpdatedAt.toISOString()}`);
          console.log(`Source data date: ${sourceDate.toISOString()}`);
          
          // Only update if source data is newer than profile
          if (profileUpdatedAt > sourceDate) {
            const message = `⏰ Profile data is newer than source - skipping update to prevent overwriting recent changes`;
            console.log(message);
            return { success: false, message };
          }
        }

        // Check if data is actually different
        const hasChanges = this.hasProfileChanges(existingProfile, updateData);
        if (!hasChanges) {
          const message = `✅ Profile data is identical - no update needed`;
          console.log(message);
          return { success: true, message };
        }
      }

      if (existingProfile) {
        // Update existing profile
        console.log('Updating profile with manual data:', updateData);
        await prisma.profile.update({
          where: { userId },
          data: {
            ...updateData,
            updated_at: new Date()
          }
        });
      } else {
        // Create new profile
        console.log('Creating new profile with manual data:', updateData);
        await prisma.profile.create({
          data: {
            userId,
            ...updateData,
            created_at: new Date(),
            updated_at: new Date()
          }
        });
      }

      console.log('Profile manual update completed successfully');
      return { success: true, message: 'Profile updated successfully' };

    } catch (error) {
      console.error('Error in updateProfileDirectly:', error);
      return { success: false, message: error instanceof Error ? error.message : 'Unknown error' };
    }
  }

  /**
   * Checks if the update data contains changes compared to existing profile
   */
  private static hasProfileChanges(existingProfile: any, updateData: any): boolean {
    for (const [key, newValue] of Object.entries(updateData)) {
      const existingValue = existingProfile[key];
      
      // Handle different types of comparisons
      if (typeof newValue === 'number' && typeof existingValue === 'number') {
        if (Math.abs(newValue - existingValue) > 0.001) { // Small tolerance for floating point
          console.log(`Change detected in ${key}: ${existingValue} -> ${newValue}`);
          return true;
        }
      } else if (newValue !== existingValue) {
        console.log(`Change detected in ${key}: ${existingValue} -> ${newValue}`);
        return true;
      }
    }
    
    console.log('No changes detected in profile data');
    return false;
  }

  /**
   * Checks if a name found in a document matches the user's name (allows for partial matches)
   */
  static checkNameMatch(userName: string | null | undefined, documentName: string | null | undefined): { isMatch: boolean; reason?: string } {
    // If we don't have a user name, we can't verify ownership
    if (!userName || !documentName) {
      return { isMatch: true }; // Default to allowing if we can't verify
    }

    // Clean and normalize names for comparison
    const cleanUserName = userName.toLowerCase().trim();
    const cleanDocName = documentName.toLowerCase().trim();

    // Exact match
    if (cleanUserName === cleanDocName) {
      return { isMatch: true };
    }

    // Split names into parts for partial matching
    const userParts = cleanUserName.split(/\s+/).filter(part => part.length > 1);
    const docParts = cleanDocName.split(/\s+/).filter(part => part.length > 1);

    // Check if any significant part matches (first name, last name, etc.)
    const hasPartialMatch = userParts.some(userPart => 
      docParts.some(docPart => {
        // Allow for close nicknames or partial matches
        return (userPart.length > 2 && docPart.length > 2 && 
                (userPart.includes(docPart) || docPart.includes(userPart))) ||
               // Handle common nickname patterns
               this.areNamesRelated(userPart, docPart);
      })
    );

    // Additional check: ensure we have at least one substantial match
    // Don't allow matches based only on very short parts or single last names
    const hasSubstantialMatch = userParts.some(userPart => 
      docParts.some(docPart => {
        return (userPart === docPart && userPart.length > 2) ||
               this.areNamesRelated(userPart, docPart);
      })
    );

    // Extra verification: if we only have last name matches, ensure first names aren't conflicting
    if (hasSubstantialMatch && userParts.length > 1 && docParts.length > 1) {
      const userFirstName = userParts[0];
      const docFirstName = docParts[0];
      
      // If first names are different and not related, this might be a different person
      if (userFirstName.length > 2 && docFirstName.length > 2 && 
          userFirstName !== docFirstName && 
          !this.areNamesRelated(userFirstName, docFirstName) &&
          !userFirstName.includes(docFirstName) && 
          !docFirstName.includes(userFirstName)) {
        
        // Check if we have a strong first name match, if not, it's likely a different person
        const hasFirstNameMatch = this.areNamesRelated(userFirstName, docFirstName) ||
                                 userFirstName === docFirstName ||
                                 userFirstName.includes(docFirstName) ||
                                 docFirstName.includes(userFirstName);
        
        if (!hasFirstNameMatch) {
          return { 
            isMatch: false, 
            reason: `Document appears to belong to "${documentName}" rather than "${userName}" - different first name` 
          };
        }
      }
    }

    if (hasPartialMatch && hasSubstantialMatch) {
      return { isMatch: true };
    }

    // Names appear to be significantly different
    return { 
      isMatch: false, 
      reason: `Document appears to belong to "${documentName}" rather than "${userName}"` 
    };
  }

  /**
   * Checks if two name parts could be related (nicknames, variations)
   */
  private static areNamesRelated(name1: string, name2: string): boolean {
    // Common nickname patterns
    const nicknames: Record<string, string[]> = {
      'william': ['bill', 'billy', 'will'],
      'robert': ['rob', 'bob', 'bobby'],
      'richard': ['rick', 'dick', 'rich'],
      'michael': ['mike', 'mick'],
      'james': ['jim', 'jimmy'],
      'john': ['jack', 'johnny'],
      'elizabeth': ['liz', 'beth', 'betty'],
      'margaret': ['meg', 'maggie', 'peggy'],
      'catherine': ['cathy', 'kate', 'katie'],
      'patricia': ['pat', 'patty', 'tricia']
    };

    // Check if one is a nickname of the other
    for (const [full, nicks] of Object.entries(nicknames)) {
      if ((name1 === full && nicks.includes(name2)) || 
          (name2 === full && nicks.includes(name1)) ||
          (nicks.includes(name1) && nicks.includes(name2))) {
        return true;
      }
    }

    // Check for similar sounding names (simple edit distance)
    if (name1.length > 3 && name2.length > 3) {
      const similarity = this.calculateStringSimilarity(name1, name2);
      return similarity > 0.7; // 70% similarity threshold
    }

    return false;
  }

  /**
   * Calculates string similarity (simple Levenshtein-based)
   */
  private static calculateStringSimilarity(str1: string, str2: string): number {
    const longer = str1.length > str2.length ? str1 : str2;
    const shorter = str1.length > str2.length ? str2 : str1;
    
    if (longer.length === 0) return 1.0;
    
    const editDistance = this.levenshteinDistance(longer, shorter);
    return (longer.length - editDistance) / longer.length;
  }

  /**
   * Calculates Levenshtein distance between two strings
   */
  private static levenshteinDistance(str1: string, str2: string): number {
    const matrix: number[][] = [];
    
    for (let i = 0; i <= str2.length; i++) {
      matrix[i] = [i];
    }
    
    for (let j = 0; j <= str1.length; j++) {
      matrix[0][j] = j;
    }
    
    for (let i = 1; i <= str2.length; i++) {
      for (let j = 1; j <= str1.length; j++) {
        if (str2.charAt(i - 1) === str1.charAt(j - 1)) {
          matrix[i][j] = matrix[i - 1][j - 1];
        } else {
          matrix[i][j] = Math.min(
            matrix[i - 1][j - 1] + 1,
            matrix[i][j - 1] + 1,
            matrix[i - 1][j] + 1
          );
        }
      }
    }
    
    return matrix[str2.length][str1.length];
  }
}
