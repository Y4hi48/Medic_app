import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth/auth';
import prisma from '@/lib/prisma';
import fs from 'fs/promises';
import path from 'path';

export async function GET(
  request: Request,
  { params }: { params: { documentId: string } }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }
  const userId = session.user.id;
  const { documentId } = params;

  if (!documentId) {
    return NextResponse.json(
      { message: 'Document ID is required' },
      { status: 400 }
    );
  }

  try {
    const document = await prisma.userDocument.findUnique({
      where: {
        id: documentId,
        userId: userId, // Ensure the user owns the document
      },
    });

    if (!document || !document.filePath || !document.fileType) {
      return NextResponse.json(
        { message: 'Document not found or file path/type is missing' },
        { status: 404 }
      );
    }

    // Standard file serving logic
    const fullPath = path.join(process.cwd(), document.filePath);

    try {
      await fs.access(fullPath); // Check if file exists and is accessible
    } catch (error) {
      console.error('File access error:', error);
      return NextResponse.json(
        { message: 'File not found on server' },
        { status: 404 }
      );
    }

  const fileBuffer = await fs.readFile(fullPath);

    const headers = new Headers();
    headers.set('Content-Type', document.fileType);
    headers.set(
      'Content-Disposition',
      `inline; filename="${
        document.originalFilename || document.savedFilename
      }"`
    );
    // Add password as a custom header if available (for frontend to use)
    if (document.filePassword) {
      headers.set('X-PDF-Password', document.filePassword);
    }

  // Use Uint8Array to satisfy the Web Response BodyInit type across TS/DOM lib versions
  return new Response(new Uint8Array(fileBuffer), {
      status: 200,
      headers: headers,
    });
  } catch (error) {
    console.error('Error fetching document:', error);
    let message = 'Internal server error';
    if (error instanceof Error) {
      message = error.message;
    }
    return NextResponse.json({ message }, { status: 500 });
  }
}
