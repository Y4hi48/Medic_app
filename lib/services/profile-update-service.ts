import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';

export interface ProfileUpdateData {
  age?: number;
  sex?: string;
  height_cm?: number;
  weight_kg?: number;
  smoking_status?: string;
  alcohol_consumption?: string;
  exercise_frequency?: string;
  sleep_hours_avg?: number;
  diet_type?: string;
  water_intake_liters?: number;
  stress_level?: number;
  screen_time_hours?: number;
  medical_history?: Prisma.JsonValue;
  lifestyle_details?: Prisma.JsonValue;
  biometric_data?: Prisma.JsonValue;
  mental_health?: Prisma.JsonValue;
  social_factors?: Prisma.JsonValue;
}

export class ProfileUpdateService {
  
  /**
   * Get pending analysis results that haven't been used for profile updates
   */
  async getPendingAnalysisResults() {
    return prisma.analysisResult.findMany({
      where: { used_for_profile_update: false },
      include: { survey: { select: { userId: true } } },
  // Get newest first so we can easily pick the latest per user
  orderBy: { created_at: 'desc' }
    });
  }

  /**
   * Extract structured profile data from analysis results
   */
  extractStructuredData(analysisResult: Partial<{
    patient_profile: unknown;
    analysis_results: Prisma.JsonValue;
    wellness_advice: Prisma.JsonValue;
  }>): ProfileUpdateData {
    const profileData: ProfileUpdateData = {};
    
    // Extract from patient_profile if it exists
    if (analysisResult.patient_profile && typeof analysisResult.patient_profile === 'object') {
      const profile = analysisResult.patient_profile as Record<string, unknown>;
      
  if (profile.age !== undefined) profileData.age = parseInt(String(profile.age));
  if (profile.sex !== undefined) profileData.sex = String(profile.sex);
      
      // Handle height conversion (remove units, convert to cm)
      if (profile.height !== undefined) {
        const heightStr = String(profile.height).toLowerCase();
        if (heightStr.includes('cm')) {
          profileData.height_cm = parseFloat(heightStr.replace(/[^0-9.]/g, ''));
        } else if (heightStr.includes('ft') || heightStr.includes('feet')) {
          // Convert feet to cm (1 ft = 30.48 cm)
          const feet = parseFloat(heightStr.replace(/[^0-9.]/g, ''));
          profileData.height_cm = feet * 30.48;
        }
      }
      
      // Handle weight conversion (remove units, convert to kg)
      if (profile.weight !== undefined) {
        const weightStr = String(profile.weight).toLowerCase();
        if (weightStr.includes('kg')) {
          profileData.weight_kg = parseFloat(weightStr.replace(/[^0-9.]/g, ''));
        } else if (weightStr.includes('lb') || weightStr.includes('pounds')) {
          // Convert pounds to kg (1 lb = 0.453592 kg)
          const pounds = parseFloat(weightStr.replace(/[^0-9.]/g, ''));
          profileData.weight_kg = pounds * 0.453592;
        }
      }
      
  if (profile.smoking_status !== undefined) profileData.smoking_status = String(profile.smoking_status);
  if (profile.alcohol_consumption !== undefined) profileData.alcohol_consumption = String(profile.alcohol_consumption);
  if (profile.exercise_frequency !== undefined) profileData.exercise_frequency = String(profile.exercise_frequency);
  if (profile.diet_type !== undefined) profileData.diet_type = String(profile.diet_type);
      
      // Handle sleep hours
      if (profile.sleep_hours !== undefined) {
        const sleepStr = String(profile.sleep_hours);
        const sleepMatch = sleepStr.match(/(\d+(?:\.\d+)?)/);
        if (sleepMatch) {
          profileData.sleep_hours_avg = parseFloat(sleepMatch[1]);
        }
      }
      
      if (profile.stress_level !== undefined) {
        profileData.stress_level = parseInt(String(profile.stress_level));
      }
    }
    
    // Extract biometric data from analysis_results
    if (analysisResult.analysis_results) {
      profileData.biometric_data = analysisResult.analysis_results;
    }
    
    // Extract lifestyle details from wellness_advice
    if (analysisResult.wellness_advice) {
      profileData.lifestyle_details = analysisResult.wellness_advice;
    }
    
    return profileData;
  }

  /**
   * Transform unstructured text data into profile structure using LLM
   */
  async transformUnstructuredData(unstructuredData: unknown): Promise<ProfileUpdateData> {
    const prompt = `
You are a medical data extraction assistant. Extract structured profile information from the following unstructured medical analysis data.

PROFILE TABLE STRUCTURE:
- age: integer (years)
- sex: string (Male/Female/Other)
- height_cm: decimal (height in centimeters)
- weight_kg: decimal (weight in kilograms)
- smoking_status: string (Non-smoker/Former smoker/Current smoker/Social smoker)
- alcohol_consumption: string (None/Occasional/Social drinker/Moderate/Heavy)
- exercise_frequency: string (Sedentary/Light/Moderate/Active/Very active)
- sleep_hours_avg: decimal (average hours of sleep per night)
- diet_type: string (Standard/Mediterranean/Vegetarian/Vegan/Keto/Other)
- water_intake_liters: decimal (daily water intake in liters)
- stress_level: integer (1-10 scale, 1=very low, 10=very high)
- screen_time_hours: decimal (daily screen time in hours)
- medical_history: JSON object (medical conditions, allergies, medications)
- lifestyle_details: JSON object (exercise habits, diet details, work environment)
- biometric_data: JSON object (blood pressure, heart rate, lab results)
- mental_health: JSON object (stress factors, mood, mental health status)
- social_factors: JSON object (social support, living situation, work-life balance)

UNSTRUCTURED DATA TO ANALYZE:
${JSON.stringify(unstructuredData, null, 2)}

Extract ONLY the information that is explicitly mentioned or can be clearly inferred. Do not make assumptions. Return a JSON object with the extracted profile data.

Response format:
{
  "age": number or null,
  "sex": "string" or null,
  "height_cm": number or null,
  "weight_kg": number or null,
  "smoking_status": "string" or null,
  "alcohol_consumption": "string" or null,
  "exercise_frequency": "string" or null,
  "sleep_hours_avg": number or null,
  "diet_type": "string" or null,
  "water_intake_liters": number or null,
  "stress_level": number or null,
  "screen_time_hours": number or null,
  "medical_history": {} or null,
  "lifestyle_details": {} or null,
  "biometric_data": {} or null,
  "mental_health": {} or null,
  "social_factors": {} or null
}
`;

    try {
      // Here we would call the LLM API (OpenRouter in this case)
      const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${process.env.OPEN_ROUTER_API}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'openai/gpt-4o-mini',
          messages: [
            {
              role: 'system',
              content: 'You are a medical data extraction assistant. Extract structured profile information accurately and only include information that is explicitly mentioned.'
            },
            {
              role: 'user',
              content: prompt
            }
          ],
          temperature: 0.1
        })
      });

      if (!response.ok) {
        throw new Error(`LLM API error: ${response.statusText}`);
      }

      const result = await response.json() as {
        choices?: Array<{ message?: { content?: string } }>
      };
      const content: string = result?.choices?.[0]?.message?.content ?? '{}';
      let extractedData: Record<string, unknown> = {};
      try {
        extractedData = JSON.parse(content);
      } catch {
        console.warn('LLM returned non-JSON content, skipping');
      }
      
      // Filter out null values
      const filteredData: ProfileUpdateData = {};
      (Object.entries(extractedData) as Array<[keyof ProfileUpdateData, unknown]>).forEach(([key, value]) => {
        if (value !== null && value !== undefined) {
          (filteredData as Record<string, unknown>)[key] = value;
        }
      });
      
      return filteredData;
    } catch (error) {
      console.error('Error transforming unstructured data:', error);
      return {};
    }
  }

  /**
   * Update user profile with new data, only if data is newer
   */
  async updateProfile(userId: string, newData: ProfileUpdateData, analysisCreatedAt: Date): Promise<boolean> {
    try {
      // Get current profile
      const currentProfile = await prisma.profile.findUnique({
        where: { userId }
      });

      // If no profile exists, create one
      if (!currentProfile) {
        // Use unchecked create to allow direct userId assignment
        const createData: Prisma.ProfileUncheckedCreateInput = { userId, updated_at: new Date() };
        (Object.entries(newData) as Array<[keyof ProfileUpdateData, unknown]>).forEach(([key, value]) => {
          if (value !== undefined) {
            (createData as Record<string, unknown>)[key] = value as unknown;
          }
        });
        await prisma.profile.create({ data: createData });
        return true;
      }

      // Only update if analysis is newer than current profile
      if (currentProfile.updated_at && analysisCreatedAt <= currentProfile.updated_at) {
        console.log(`Profile for user ${userId} is already up to date`);
        return false;
      }

      // Prepare update data - only include fields that have values
  const updateData: Record<string, unknown> = {};
      Object.entries(newData).forEach(([key, value]) => {
        if (value !== null && value !== undefined) {
          updateData[key] = value;
        }
      });

      if (Object.keys(updateData).length === 0) {
        console.log(`No valid data to update for user ${userId}`);
        return false;
      }

      updateData.updated_at = new Date();

      await prisma.profile.update({
        where: { userId },
        data: updateData
      });

      console.log(`Profile updated for user ${userId}`);
      return true;
    } catch (error) {
      console.error(`Error updating profile for user ${userId}:`, error);
      return false;
    }
  }

  /**
   * Mark analysis result as used for profile update
   */
  async markAnalysisAsUsed(analysisId: string): Promise<void> {
    await prisma.analysisResult.update({
      where: { id: analysisId },
      data: { used_for_profile_update: true }
    });
  }

  /**
   * Main function to process all pending analysis results
   */
  async processAllPendingUpdates(): Promise<void> {
    console.log('🔄 Starting profile update process...');
    
    const pendingResults = await this.getPendingAnalysisResults();
    console.log(`📊 Found ${pendingResults.length} pending analysis results`);

    let processedCount = 0;
    let updatedCount = 0;

    // Only consider the latest analysis per user; mark older ones as used (skipped)
    const latestPerUser = new Map<string, typeof pendingResults[number]>();
    const olderPerUserIds: string[] = [];

    for (const result of pendingResults) {
      const userId = result.survey.userId;
      if (!latestPerUser.has(userId)) {
        latestPerUser.set(userId, result); // first seen is latest due to desc order
      } else {
        // Anything beyond the first (latest) is considered older and should not be used
        olderPerUserIds.push(result.id);
      }
    }

    // Mark all older analyses as used to prevent future processing
    for (const analysisId of olderPerUserIds) {
      try {
        await this.markAnalysisAsUsed(analysisId);
        processedCount++;
        console.log(`🗂️ Marked older analysis as used (skipped): ${analysisId}`);
      } catch (e) {
        console.warn(`Failed to mark older analysis as used: ${analysisId}`, e);
      }
    }

    // Process only the latest per user
    for (const [userId, analysisResult] of latestPerUser.entries()) {
      try {
        console.log(`\n📋 Processing latest analysis for user ${userId}: ${analysisResult.id}`);

        // Fetch current profile to pre-check freshness (also validated again in updateProfile)
        const currentProfile = await prisma.profile.findUnique({ where: { userId }, select: { updated_at: true } });
        const isOutdated = !!(currentProfile?.updated_at && analysisResult.created_at <= currentProfile.updated_at);

        if (isOutdated) {
          console.log(`⏭️ Skipping analysis ${analysisResult.id} (created ${analysisResult.created_at.toISOString()}) because profile was updated at ${currentProfile!.updated_at!.toISOString()}`);
          // Mark as used to avoid retrying this same outdated analysis again
          await this.markAnalysisAsUsed(analysisResult.id);
          processedCount++;
          continue;
        }

        let profileData: ProfileUpdateData = {};

        // Try to extract structured data first
        profileData = this.extractStructuredData(analysisResult);

        // If no structured data found, try to transform unstructured data
        if (Object.keys(profileData).length === 0) {
          console.log('📝 No structured data found, attempting to transform unstructured data...');
          profileData = await this.transformUnstructuredData(analysisResult);
        }

        if (Object.keys(profileData).length > 0) {
          console.log(`📊 Extracted data:`, profileData);

          const wasUpdated = await this.updateProfile(userId, profileData, analysisResult.created_at);
          if (wasUpdated) {
            updatedCount++;
          }
        } else {
          console.log('⚠️ No usable profile data found in analysis result');
        }

        // Mark the latest analysis as processed regardless of update outcome
        await this.markAnalysisAsUsed(analysisResult.id);
        processedCount++;
      } catch (error) {
        console.error(`❌ Error processing analysis ${analysisResult.id}:`, error);
        // Mark as processed even on error to avoid infinite retries
        try {
          await this.markAnalysisAsUsed(analysisResult.id);
          processedCount++;
        } catch {}
      }
    }

    console.log(`\n✅ Profile update process completed:`);
    console.log(`   - Processed: ${processedCount} analysis results`);
    console.log(`   - Updated: ${updatedCount} profiles`);
  }
}

export default ProfileUpdateService;
