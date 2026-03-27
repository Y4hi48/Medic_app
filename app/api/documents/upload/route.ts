import { NextRequest, NextResponse } from 'next/server';
import { writeFile, mkdir, access } from 'fs/promises';
import { join } from 'path';
import { randomUUID } from 'crypto';
import prisma from '@/lib/prisma';

// Define document types mapping
export const DOCUMENT_TYPES = {
  'MEDICAL_REPORTS': 'Medical Reports',
  'PRESCRIPTIONS': 'Prescriptions', 
  'MEDICAL_IMAGING': 'Medical Imaging',
  'LAB_RESULTS': 'Lab Results',
  'MEDICAL_CERTIFICATES': 'Medical Certificates',
  'MEDICAL_BILLS': 'Medical Bills',
  'IMMUNIZATION_RECORDS': 'Immunization Records',
  'REFERRAL_LETTERS': 'Referral Letters',
  'OTHER_DOCUMENTS': 'Other Documents'
} as const;

type DocumentType = keyof typeof DOCUMENT_TYPES;

interface UploadResponse {
  success: boolean;
  fileId?: string;
  fileName?: string;
  originalFileName?: string;
  message?: string;
  error?: string;
}

export async function POST(request: NextRequest): Promise<NextResponse<UploadResponse>> {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File;
    const documentType = formData.get('documentType') as DocumentType;
    const displayName = formData.get('displayName') as string;
    const userId = formData.get('userId') as string;

    if (!file) {
      return NextResponse.json({ success: false, error: 'No file provided' }, { status: 400 });
    }

    if (!userId) {
      return NextResponse.json({ success: false, error: 'User ID required' }, { status: 400 });
    }

    if (!documentType || !(documentType in DOCUMENT_TYPES)) {
      return NextResponse.json({ success: false, error: 'Invalid document type' }, { status: 400 });
    }

    // Validate file size (10MB limit)
    const maxSize = 10 * 1024 * 1024; // 10MB
    if (file.size > maxSize) {
      return NextResponse.json({ 
        success: false, 
        error: 'File size exceeds 10MB limit' 
      }, { status: 400 });
    }

    // Validate file type (common document and image types)
    const allowedTypes = [
      'application/pdf',
      'image/jpeg',
      'image/jpg', 
      'image/png',
      'image/gif',
      'image/webp',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'text/plain'
    ];

    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json({
        success: false,
        error: 'File type not supported. Please upload PDF, images, or document files.'
      }, { status: 400 });
    }

    // Create uploads directory if it doesn't exist
    const uploadsDir = join(process.cwd(), 'uploads', 'documents');
    try {
      await access(uploadsDir);
    } catch {
      await mkdir(uploadsDir, { recursive: true });
    }

    // Generate unique filename to avoid conflicts
    const fileExtension = file.name.split('.').pop();
    const uniqueId = randomUUID();
    const savedFilename = `${uniqueId}.${fileExtension}`;
    const filePath = join(uploadsDir, savedFilename);

    // Check if a file with the same original name exists for this user
    let finalDisplayName = displayName || file.name;
    const existingFile = await prisma.userDocument.findFirst({
      where: {
        userId: userId,
        originalFilename: finalDisplayName,
        deletedAt: null
      }
    });

    if (existingFile) {
      // Rename the file to avoid conflicts
      const nameWithoutExt = finalDisplayName.replace(/\.[^/.]+$/, "");
      const ext = finalDisplayName.split('.').pop();
      const timestamp = new Date().toISOString().slice(0, 16).replace(/[:-]/g, '');
      finalDisplayName = `${nameWithoutExt}_${timestamp}.${ext}`;
    }

    // Write file to disk
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    await writeFile(filePath, buffer);





    // Map document type to categoryId (for current database structure)
    const documentTypeToCategory: Record<DocumentType, string> = {
      'MEDICAL_REPORTS': 'medical-reports',
      'PRESCRIPTIONS': 'prescriptions',
      'MEDICAL_IMAGING': 'medical-imaging',
      'LAB_RESULTS': 'lab-results',
      'MEDICAL_CERTIFICATES': 'medical-certificates',
      'MEDICAL_BILLS': 'medical-bills',
      'IMMUNIZATION_RECORDS': 'immunization-records',
      'REFERRAL_LETTERS': 'referral-letters',
      'OTHER_DOCUMENTS': 'other-documents'
    };

    // Save to database using current schema
    const userDocument = await prisma.userDocument.create({
      data: {
        userId: userId,
        originalFilename: file.name,
        savedFilename: savedFilename,
        filePath: filePath,
        categoryId: documentTypeToCategory[documentType], // Map to categoryId
        fileType: file.type,
        fileSize: file.size,
        // metadata: metadata // Comment out if this field doesn't exist yet
      }
    });

    return NextResponse.json({
      success: true,
      fileId: userDocument.id,
      fileName: savedFilename,
      originalFileName: file.name,
      message: existingFile ? 
        `File uploaded successfully as "${finalDisplayName}" (renamed to avoid conflict)` : 
        'File uploaded successfully'
    });

  } catch (error) {
    console.error('File upload error:', error);
    return NextResponse.json({
      success: false,
      error: 'Failed to upload file'
    }, { status: 500 });
  }
}

export async function GET(request: NextRequest): Promise<NextResponse> {
  try {
    const url = new URL(request.url);
    const userId = url.searchParams.get('userId');

    if (!userId) {
      return NextResponse.json({ error: 'User ID required' }, { status: 400 });
    }

    // Get user's documents
    const documents = await prisma.userDocument.findMany({
      where: {
        userId: userId,
        deletedAt: null
      },
      orderBy: {
        uploadDate: 'desc'
      },
      select: {
        id: true,
        originalFilename: true,
        categoryId: true, // Use categoryId instead of documentType
        fileType: true,
        fileSize: true,
        uploadDate: true,
        filePath: true, // Add filePath to the selection
        // url: true, // Comment out if this field doesn't exist
        // metadata: true // Comment out if this field doesn't exist
      }
    });

    return NextResponse.json({ success: true, documents });

  } catch (error) {
    console.error('Error fetching documents:', error);
    return NextResponse.json({
      success: false,
      error: 'Failed to fetch documents'
    }, { status: 500 });
  }
}
