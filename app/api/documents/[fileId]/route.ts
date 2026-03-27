import { NextRequest, NextResponse } from 'next/server';
import { readFile } from 'fs/promises';

import prisma from '@/lib/prisma';

export async function GET(
  request: NextRequest,
  { params }: { params: { fileId: string } }
): Promise<Response> {
  try {
    const { fileId } = params;

    if (!fileId) {
      return NextResponse.json({ error: 'File ID required' }, { status: 400 });
    }

    // Find the document in database
    const document = await prisma.userDocument.findFirst({
      where: {
        id: fileId,
        deletedAt: null
      }
    });

    if (!document) {
      return NextResponse.json({ error: 'File not found' }, { status: 404 });
    }

    // Read the file from disk
    const fileBuffer = await readFile(document.filePath);

    // Set appropriate headers
    const headers = new Headers();
    headers.set('Content-Type', document.fileType);
    headers.set('Content-Length', document.fileSize.toString());

    // For PDFs and images, allow inline viewing
    if (document.fileType === 'application/pdf' || document.fileType.startsWith('image/')) {
      headers.set('Content-Disposition', `inline; filename="${document.originalFilename}"`);
    } else {
      // For other files, force download
      headers.set('Content-Disposition', `attachment; filename="${document.originalFilename}"`);
    }

    return new Response(new Uint8Array(fileBuffer), {
      status: 200,
      headers
    });

  } catch (error) {
    console.error('Error serving file:', error);
    return NextResponse.json({ error: 'Failed to serve file' }, { status: 500 });
  }
}
