import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth/auth';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';
import { Decimal } from '@prisma/client/runtime/library';

/**
 * Profile Update API Endpoint
 * 
 * Allows the chatbot (and other authenticated services) to update user profile data
 * This enables the AI to modify profile information based on conversations or analysis results
 * 
 * Features:
 * - Date validation: Only updates with newer data
 * - Identical value filtering: Skips updates if values are the same
 * - Comprehensive field mapping: Supports all Prisma Profile fields
 * - Type safety: Proper validation for all field types
 * - Security: Authentication required
 */

// Validation schema for profile updates - matches Prisma Profile model exactly
const profileUpdateSchema = z.object({
  // Basic demographics
  age: z.number().int().min(1).max(120).optional(),
  sex: z.string().max(20).optional(), // VarChar(20) in DB
  height_cm: z.number().min(50).max(300).optional(), // Will be converted to Decimal
  weight_kg: z.number().min(20).max(500).optional(), // Will be converted to Decimal
  
  // Health factors - flexible strings to match VarChar(30) constraints
  smoking_status: z.string().max(30).optional(),
  alcohol_consumption: z.string().max(30).optional(),
  exercise_frequency: z.string().max(30).optional(),
  sleep_hours_avg: z.number().min(0).max(24).optional(), // Will be converted to Decimal(3,1)
  diet_type: z.string().max(50).optional(), // VarChar(50) in DB
  stress_level: z.number().int().min(1).max(10).optional(),
  water_intake_liters: z.number().min(0).max(10).optional(), // Will be converted to Decimal(3,1)
  screen_time_hours: z.number().min(0).max(24).optional(), // Will be converted to Decimal(3,1)
  
  // JSON fields for complex data
  medical_history: z.record(z.any()).optional(),
  lifestyle_details: z.record(z.any()).optional(),
  biometric_data: z.record(z.any()).optional(),
  mental_health: z.record(z.any()).optional(),
  social_factors: z.record(z.any()).optional(),
  
  // Special field to indicate the source of the update
  update_source: z.enum(['chatbot', 'user', 'analysis_import', 'system']).default('chatbot'),
  
  // Optional source date to prevent overwriting newer data
  source_date: z.string().or(z.date()).optional()
});

// Define all valid profile fields from Prisma schema
const VALID_PROFILE_FIELDS = new Set([
  'age', 'sex', 'height_cm', 'weight_kg', 'smoking_status', 'alcohol_consumption',
  'exercise_frequency', 'sleep_hours_avg', 'diet_type', 'stress_level',
  'water_intake_liters', 'screen_time_hours', 'medical_history', 'lifestyle_details',
  'biometric_data', 'mental_health', 'social_factors'
]);

// Fields that need to be converted to Decimal for Prisma
const DECIMAL_FIELDS = new Set(['height_cm', 'weight_kg', 'sleep_hours_avg', 'water_intake_liters', 'screen_time_hours']);

/**
 * Converts numeric values to Decimal for fields that require it
 */
function convertDecimalFields(data: Record<string, unknown>): Record<string, unknown> {
  const converted = { ...data };
  
  for (const [key, value] of Object.entries(converted)) {
    if (DECIMAL_FIELDS.has(key) && typeof value === 'number') {
      converted[key] = new Decimal(value);
    }
  }
  
  return converted;
}

/**
 * Compares two values for equality, handling Decimal types
 */
function valuesAreEqual(current: unknown, incoming: unknown): boolean {
  // Handle Decimal comparison
  if (current instanceof Decimal && typeof incoming === 'number') {
    return current.equals(new Decimal(incoming));
  }
  if (typeof current === 'number' && incoming instanceof Decimal) {
    return new Decimal(current).equals(incoming);
  }
  if (current instanceof Decimal && incoming instanceof Decimal) {
    return current.equals(incoming);
  }
  
  // Handle JSON comparison
  if (typeof current === 'object' && typeof incoming === 'object' && current !== null && incoming !== null) {
    return JSON.stringify(current) === JSON.stringify(incoming);
  }
  
  // Standard equality
  return current === incoming;
}



/**
 * PUT /api/profile/update
 * Updates user profile data securely with comprehensive validation
 */
export async function PUT(request: NextRequest) {
  try {
    // Check authentication
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Parse and validate request body
    const body = await request.json();
    const validationResult = profileUpdateSchema.safeParse(body);
    
    if (!validationResult.success) {
      return NextResponse.json({
        error: 'Invalid profile data',
        details: validationResult.error.errors
      }, { status: 400 });
    }

    const updateData = validationResult.data;
    const userId = session.user.id;

    // Remove processing-only fields from the data
    const { update_source, source_date, ...rawProfileData } = updateData;

    // Filter to only include valid profile fields and remove undefined values
    const profileData: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(rawProfileData)) {
      if (VALID_PROFILE_FIELDS.has(key) && value !== undefined && value !== null) {
        profileData[key] = value;
      }
    }

    // If no valid fields to update, return early
    if (Object.keys(profileData).length === 0) {
      return NextResponse.json({
        success: false,
        message: 'No valid profile fields provided for update',
        validFields: Array.from(VALID_PROFILE_FIELDS)
      }, { status: 400 });
    }

    // Get current profile data for comparison and date validation
    const existingProfile = await prisma.profile.findUnique({
      where: { userId },
      select: { 
        id: true, 
        updated_at: true,
        // Select all profile fields for comparison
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
        social_factors: true
      }
    });

    // Date validation: prevent overwriting newer data
    if (existingProfile && source_date && existingProfile.updated_at) {
      const sourceDateTime = new Date(source_date);
      const lastUpdateTime = existingProfile.updated_at;
      
      if (sourceDateTime < lastUpdateTime) {
        return NextResponse.json({
          success: false,
          message: 'Profile data not updated - source data is older than current profile',
          reason: 'outdated_source',
          sourceDate: sourceDateTime.toISOString(),
          lastUpdate: lastUpdateTime.toISOString()
        }, { status: 409 });
      }
    }

    // Filter out data that's identical to current values
    const filteredProfileData: Record<string, unknown> = {};
    const skippedFields: string[] = [];
    
    if (existingProfile) {
      for (const [key, value] of Object.entries(profileData)) {
        const currentValue = existingProfile[key as keyof typeof existingProfile];
        
        if (!valuesAreEqual(currentValue, value)) {
          filteredProfileData[key] = value;
        } else {
          skippedFields.push(key);
        }
      }
      
      // If no actual changes after filtering, return early
      if (Object.keys(filteredProfileData).length === 0) {
        return NextResponse.json({
          success: true,
          message: 'Profile already up to date - no changes needed',
          profile: existingProfile,
          fieldsUpdated: [],
          fieldsSkipped: skippedFields
        });
      }
    } else {
      // New profile - include all valid data
      Object.assign(filteredProfileData, profileData);
    }

    // Convert numeric fields to Decimal for Prisma compatibility
    const convertedData = convertDecimalFields(filteredProfileData);

    // Perform the database update/create
    let result;
    if (existingProfile) {
      // Update existing profile
      result = await prisma.profile.update({
        where: { userId },
        data: {
          ...convertedData,
          updated_at: new Date()
        },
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
          updated_at: true
        }
      });
    } else {
      // Create new profile
      result = await prisma.profile.create({
        data: {
          userId,
          ...convertedData,
          created_at: new Date(),
          updated_at: new Date()
        },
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
    }

    // Log the update for audit purposes
    console.log(`Profile updated for user ${userId} via ${update_source}`, {
      fieldsUpdated: Object.keys(filteredProfileData),
      fieldsSkipped: skippedFields,
      isNewProfile: !existingProfile,
      timestamp: new Date().toISOString()
    });

    return NextResponse.json({
      success: true,
      message: existingProfile ? 'Profile updated successfully' : 'Profile created successfully',
      profile: result,
      fieldsUpdated: Object.keys(filteredProfileData),
      fieldsSkipped: skippedFields,
      isNewProfile: !existingProfile
    });

  } catch (error) {
    console.error('Profile Update API Error:', error);
    
    return NextResponse.json({
      error: 'Internal server error',
      details: process.env.NODE_ENV === 'development' ? (error as Error).message : undefined
    }, { status: 500 });
  }
}

/**
 * GET /api/profile/update
 * Returns current profile data and available update options
 */
export async function GET() {
  try {
    // Check authentication
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const profile = await prisma.profile.findUnique({
      where: { userId: session.user.id },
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

    const availableFields = {
      demographics: ['age', 'sex', 'height_cm', 'weight_kg'],
      health_factors: ['smoking_status', 'alcohol_consumption', 'exercise_frequency', 'sleep_hours_avg', 'diet_type', 'stress_level'],
      lifestyle: ['water_intake_liters', 'screen_time_hours'],
      complex_data: ['medical_history', 'lifestyle_details', 'biometric_data', 'mental_health', 'social_factors']
    };

    return NextResponse.json({
      profile: profile || null,
      availableFields,
      hasProfile: !!profile,
      lastUpdated: profile?.updated_at || null
    });

  } catch (error) {
    console.error('Profile Get API Error:', error);
    
    return NextResponse.json({
      error: 'Internal server error',
      details: process.env.NODE_ENV === 'development' ? (error as Error).message : undefined
    }, { status: 500 });
  }
}
