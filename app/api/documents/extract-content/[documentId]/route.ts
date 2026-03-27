import { NextRequest, NextResponse } from 'next/server';
import { readFile } from 'fs/promises';
import prisma from '@/lib/prisma';

// Extract text from PDF - fallback to basic extraction if pdf-parse is not available
async function extractPdfText(buffer: Buffer): Promise<string> {
  try {
    // Try to import pdf-parse dynamically
    const pdfParse = await import('pdf-parse');
    const pdfData = await pdfParse.default(buffer);
    return pdfData.text;
  } catch (error) {
    console.error('PDF parsing error or pdf-parse not installed:', error);
    // Return a fallback message indicating PDF extraction is not available
    return '[PDF content extraction not available - pdf-parse library is not installed. Please install it with: npm install pdf-parse]';
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: { documentId: string } }
): Promise<NextResponse> {
  try {
    const { documentId } = params;
    const { userId } = await request.json();

    if (!documentId) {
      return NextResponse.json({ error: 'Document ID required' }, { status: 400 });
    }

    if (!userId) {
      return NextResponse.json({ error: 'User ID required' }, { status: 400 });
    }

    // Find the document in database and verify ownership
    const document = await prisma.userDocument.findFirst({
      where: {
        id: documentId,
        userId: userId,
        deletedAt: null
      }
    });

    if (!document) {
      return NextResponse.json({ error: 'Document not found or access denied' }, { status: 404 });
    }

    // Read the file from disk
    const fileBuffer = await readFile(document.filePath);
    let extractedContent = '';

    try {
      // Extract content based on file type
      if (document.fileType === 'application/pdf') {
        // Extract text from PDF
        extractedContent = await extractPdfText(fileBuffer);
      } else if (document.fileType.startsWith('text/')) {
        // Read plain text files
        extractedContent = fileBuffer.toString('utf-8');
      } else if (document.fileType.includes('wordprocessingml')) {
        // For Word documents, we'll need a different library
        // For now, return a message indicating the file type isn't fully supported
        extractedContent = `[Document: ${document.originalFilename}]\nThis is a Word document. Content extraction is limited. The chatbot can reference this document but may not be able to analyze its full content.`;
      } else if (document.fileType.startsWith('image/')) {
        // For images, we could use OCR, but for now just indicate it's an image
        extractedContent = `[Image: ${document.originalFilename}]\nThis is an image file. The chatbot can reference this image but cannot extract text content without OCR capabilities.`;
      } else {
        // Unsupported file type
        extractedContent = `[Document: ${document.originalFilename}]\nThis file type (${document.fileType}) is not supported for content extraction. The chatbot can reference this document but cannot analyze its content.`;
      }

      // Limit content length to prevent token limits
      const maxLength = 10000; // Adjust based on your needs
      if (extractedContent.length > maxLength) {
        extractedContent = extractedContent.substring(0, maxLength) + '\n\n[Content truncated due to length...]';
      }

      return NextResponse.json({
        success: true,
        content: extractedContent,
        documentName: document.originalFilename,
        fileType: document.fileType
      });

    } catch (extractionError) {
      console.error('Content extraction error:', extractionError);
      
      // Return partial success with a message about extraction failure
      return NextResponse.json({
        success: true,
        content: `[Document: ${document.originalFilename}]\nContent extraction failed, but the document is available for reference.`,
        documentName: document.originalFilename,
        fileType: document.fileType,
        extractionError: true
      });
    }

  } catch (error) {
    console.error('Error extracting document content:', error);
    return NextResponse.json({
      success: false,
      error: 'Failed to extract document content'
    }, { status: 500 });
  }
}
