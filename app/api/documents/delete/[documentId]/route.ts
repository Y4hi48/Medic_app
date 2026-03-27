import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth/auth';
import prisma from '@/lib/prisma'; // Import Prisma client
// import fs from 'fs/promises'; // For file system operations - Not needed for soft delete of file itself
// import path from 'path'; // For path manipulation - Not needed for soft delete of file itself

// Placeholder for actual cloud storage delete function if you migrate later
// import { deleteFromCloudStorage } from '@/lib/cloud-storage';

export async function DELETE(
  request: Request,
  { params }: { params: { documentId: string } }
) {
  const session = await auth();
  const { documentId } = params;

  if (!session?.user?.id) {
    return NextResponse.json(
      { message: 'User not authenticated' },
      { status: 401 }
    );
  }
  const authenticatedUserId = session.user.id;

  if (!documentId) {
    return NextResponse.json(
      { message: 'Document ID is required' },
      { status: 400 }
    );
  }

  try {
    const body = await request.json();
    const { userId: requestUserId } = body;

    if (requestUserId !== authenticatedUserId) {
      return NextResponse.json(
        { message: 'Forbidden: User ID mismatch' },
        { status: 403 }
      );
    }

    // 1. Fetch document metadata from your database
    const document = await prisma.userDocument.findUnique({
      where: { id: documentId },
    });

    if (!document) {
      return NextResponse.json(
        { message: 'Document not found' },
        { status: 404 }
      );
    }

    // 2. Verify that the authenticated user is authorized to delete this document
    if (document.userId !== authenticatedUserId) {
      return NextResponse.json(
        { message: 'Forbidden: You do not own this document' },
        { status: 403 }
      );
    }

    // 3. Delete the actual file from the file system
    //    The document.filePath should store the path relative to the workspace root or an absolute path.
    //    If it stores a relative path like 'uploads/documents/userId/filename.ext'
    //    If document.filePath already contains the absolute path, you can use it directly.
    //    Make sure document.filePath has the correct path to the file.

    // For soft delete, we don't delete the file from the file system immediately.
    // The file can be cleaned up later by a cron job or if a hard delete feature is implemented.
    // try {
    //   await fs.unlink(fullPath);
    //   console.log(`File deleted from file system: ${fullPath}`);
    // } catch (fileError: unknown) {
    //   // Log the error but don't necessarily block DB deletion if file is already gone or other issue
    //   console.error(
    //     `Error deleting file from file system: ${fullPath}`,
    //     fileError
    //   );
    //   // If file not found, it might have been deleted manually or in a previous attempt, so we can proceed.
    //   // However, if it's a permissions error, we might want to stop and alert.
    //   // For now, we'll log and continue to attempt DB record deletion.
    //   if (
    //     fileError instanceof Error &&
    //     (fileError as NodeJS.ErrnoException).code !== 'ENOENT'
    //   ) {
    //     // Optionally, you could re-throw or return an error if critical
    //     // return NextResponse.json({ message: `Failed to delete file from storage: ${(fileError as Error).message}` }, { status: 500 });
    //   }
    // }

    // 4. Update the document's metadata in the database to mark it as deleted
    const softDeletedDocument = await prisma.userDocument.update({
      where: { id: documentId },
      data: { deletedAt: new Date() },
    });
    console.log(`Document metadata soft-deleted in database: ${documentId}`);

    // Create an activity log entry for document deletion
    if (softDeletedDocument) {
      await prisma.activityLog.create({
        data: {
          userId: authenticatedUserId,
          type: 'document_deleted', // Standardized type
          documentId: softDeletedDocument.id,
          documentName: softDeletedDocument.originalFilename, // Store the name for display
          details: `Document '${softDeletedDocument.originalFilename}' was soft-deleted.`,
        },
      });
    }

    return NextResponse.json(
      { message: 'Document soft-deleted successfully' }, // Updated message
      { status: 200 }
    );
  } catch (error) {
    console.error('Error soft-deleting document:', error); // Updated log message
    let errorMessage = 'Internal server error while soft-deleting document.'; // Updated message
    if (error instanceof Error) {
      errorMessage = error.message;
    }
    return NextResponse.json({ message: errorMessage }, { status: 500 });
  }
}
