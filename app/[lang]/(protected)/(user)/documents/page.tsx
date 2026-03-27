import { getDictionary } from '@/lib/lang/getDictionary';
import type { Dictionary } from '@/types/dictionary';
import { ValidLocale } from '@/lib/lang/i18n';
import Documents from './documents';
import { auth } from "@/lib/auth/auth";
import prisma from "@/lib/prisma";
import type { DocumentItem } from "@/types/documents"; // Only DocumentItem is needed here

interface DocumentsPageProps {
  params: { lang: ValidLocale };
}

export default async function DocumentsPage({ params }: DocumentsPageProps) {
  const { lang } = await params;
  const session = await auth();
  const dict: Dictionary = await getDictionary(lang);

  if (!session?.user?.id) {
    return null;
  }
  const userId = session.user.id;

  // Fetch all documents for the user, ordered by upload date
  const dbUserDocuments = await prisma.userDocument.findMany({
    where: {
      userId: userId,
      deletedAt: null, // Only fetch non-deleted documents
    },
    orderBy: { uploadDate: 'desc' },
    select: {
      id: true,
      userId: true,
      originalFilename: true,
      savedFilename: true,
      filePath: true,
      fileType: true,
      fileSize: true,
      uploadDate: true,
      // Add categoryId if it exists in the current schema
      categoryId: true,
    },
  });

  // Transform Prisma UserDocument to DocumentItem for client component
  const userDocuments: DocumentItem[] = dbUserDocuments.map(doc => ({
    id: doc.id,
    name: doc.originalFilename, // Use original filename as display name
    originalFilename: doc.originalFilename,
    savedFilename: doc.savedFilename,
    filePath: doc.filePath,
    fileType: doc.fileType,
    fileSize: doc.fileSize,
    uploadDate: doc.uploadDate, // Prisma Date object is fine, DocumentItem allows Date | string
    categoryId: doc.categoryId, // Include categoryId from the database
    url: `/api/documents/${doc.id}`, // Generate URL for accessing the document
  }));

  return <Documents dict={dict} lang={lang} userId={userId} userDocuments={userDocuments} />;
}
