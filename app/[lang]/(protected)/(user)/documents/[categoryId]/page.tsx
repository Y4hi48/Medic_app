import { getDictionary } from '@/lib/lang/getDictionary';
import type { Dictionary } from '@/types/dictionary';
import { ValidLocale } from '@/lib/lang/i18n';
import { auth } from "@/lib/auth/auth";
import prisma from "@/lib/prisma";
import type { DocumentItem } from "@/types/documents";
import { Typography } from "@/components/ui/typography";
import CategoryDocumentsDisplay from './category-documents-display';

// Minimal definition of base categories needed for this server component
// This should ideally be sourced from a shared location with the main documents page
const serverSideBaseDocumentCategories: { storageKey: string; titleKey: keyof NonNullable<Dictionary['user_documents_page']>; descriptionKey: keyof NonNullable<Dictionary['user_documents_page']>; }[] = [
    { storageKey: "medical-reports", titleKey: "medicalReports", descriptionKey: "medicalReportsDescription" },
    { storageKey: "prescriptions", titleKey: "prescriptions", descriptionKey: "prescriptionsDescription" },
    { storageKey: "medical-imaging", titleKey: "medicalImaging", descriptionKey: "medicalImagingDescription" },
    { storageKey: "lab-results", titleKey: "labResults", descriptionKey: "labResultsDescription" },
    { storageKey: "medical-certificates", titleKey: "medicalCertificates", descriptionKey: "medicalCertificatesDescription" },
    { storageKey: "medical-bills", titleKey: "medicalBills", descriptionKey: "medicalBillsDescription" },
    { storageKey: "immunization-records", titleKey: "immunizationRecords", descriptionKey: "immunizationRecordsDescription" },
    { storageKey: "referral-letters", titleKey: "referralLetters", descriptionKey: "referralLettersDescription" },
    { storageKey: "other-documents", titleKey: "otherDocuments", descriptionKey: "otherDocumentsDescription" },
];

interface CategoryDocumentsPageProps {
    params: {
        lang: ValidLocale;
        categoryId: string; // This will be the storageKey, e.g., "medical-reports"
    };
}

export default async function CategoryDocumentsPage({ params }: CategoryDocumentsPageProps) {
    const { lang, categoryId } = await params;
    const session = await auth();
    const dict: Dictionary = await getDictionary(lang);
    const docLang = dict.user_documents_page || {};

    if (!session?.user?.id) {
        // Handle not authenticated
        return (
            <div className="p-4 md:p-6">
                <Typography variant="h2">Unauthorized</Typography>
                <Typography variant="muted">Please log in to view documents.</Typography>
            </div>
        );
    }
    const userId = session.user.id;

    const currentCategoryInfo = serverSideBaseDocumentCategories.find(cat => cat.storageKey === categoryId);

    if (!currentCategoryInfo) {
        // Handle category not found
        return (
            <div className="p-4 md:p-6">
                <Typography variant="h2">Category Not Found</Typography>
                <Typography variant="muted">The requested document category does not exist.</Typography>
            </div>
        );
    }

    const categoryTitle = docLang[currentCategoryInfo.titleKey] || categoryId.replace(/-/g, ' ').replace(/^./, str => str.toUpperCase());
    const categoryDescription = docLang[currentCategoryInfo.descriptionKey] || '';

    // Fetch documents for the user and the specific category, ordered by upload date
    const dbUserDocuments = await prisma.userDocument.findMany({
        where: {
            userId: userId,
            categoryId: categoryId, // categoryId from URL param directly matches storageKey and prisma schema
            deletedAt: null, // Only fetch non-deleted documents
        },
        orderBy: { uploadDate: 'desc' },
    });

    // Transform Prisma UserDocument to DocumentItem for client component
    const categoryUserDocuments: DocumentItem[] = dbUserDocuments.map(doc => ({
        id: doc.id,
        name: doc.originalFilename,
        originalFilename: doc.originalFilename,
        savedFilename: doc.savedFilename,
        filePath: doc.filePath,
        fileType: doc.fileType,
        fileSize: doc.fileSize,
        uploadDate: doc.uploadDate,
        categoryId: doc.categoryId,
    }));

    return (
        <CategoryDocumentsDisplay
            dict={dict}
            lang={lang}
            userId={userId}
            documents={categoryUserDocuments}
            categoryTitle={categoryTitle}
            categoryDescription={categoryDescription}
            categoryId={categoryId}
        />
    );
} 