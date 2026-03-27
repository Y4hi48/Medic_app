"use client";
import { Typography } from "@/components/ui/typography";
import type { Dictionary } from '@/types/dictionary';
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogClose,
} from '@/components/ui/dialog'; // Import Dialog components
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
    DropdownMenuSeparator
} from "@/components/ui/dropdown-menu"; // Import DropdownMenu components
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog"; // Import AlertDialog components
import {
    Search,
    Plus,
    FileText, // Icon for Comptes-rendus
    FileScan, // Icon for Ordonnances
    ImageIcon, // Icon for Imagerie médicale
    ClipboardList, // Icon for Résultats d'analyses
    Award, // Icon for Certificats médicaux
    CreditCard, // Icon for Medical Bills
    Shield, // Icon for Immunization Records
    FileUp, // Fallback for unknown types or general file
    FileImage, // Specific for images
    FileArchive,
    FileJson, // For JSON files (example)
    MoreVertical, // Added icon
    Eye,          // Added icon
    Download,     // Added icon
    Trash2        // Added icon
} from "lucide-react";
import React, { useMemo, useState } from "react";
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from "@/components/ui/card"; // Import Card components
import Link from "next/link"; // For navigation
import { useRouter } from 'next/navigation'; // Added import
import { Badge } from "@/components/ui/badge"; // Import Badge
import { AddDocumentModal } from "@/components/documents/add-document-modal"; // Import the modal
import { DocumentUploadModal } from "@/components/documents/document-upload-modal"; // Import our new upload modal
import type { DocumentItem, DocumentCategory as SharedDocumentCategory } from "@/types/documents"; // Import shared types
import { ValidLocale } from "@/lib/lang/i18n"; // Import ValidLocale
import { toast } from "sonner"; // Import toast

interface DocumentsClientProps {
    dict: Dictionary;
    lang: ValidLocale; // Add lang prop
    userId: string;   // Add userId prop
    userDocuments: DocumentItem[]; // Receive the flat list of documents
}

// This interface defines the structure for categories specifically on this page, including client-side icons
interface PageDisplayCategory extends Omit<SharedDocumentCategory, 'icon' | 'titleKey' | 'items'> {
    icon: React.ElementType;
    titleKey: keyof NonNullable<Dictionary['user_documents_page']>;
    descriptionKey?: keyof NonNullable<Dictionary['user_documents_page']>;
    items: DocumentItem[];
}

// This is the base definition of categories, without the fetched items.
const baseDocumentCategories: Omit<PageDisplayCategory, 'items'>[] = [
    { id: "medical-reports", titleKey: "medicalReports", descriptionKey: "medicalReportsDescription", icon: FileText, href: "/documents/medical-reports", storageKey: "medical-reports" },
    { id: "prescriptions", titleKey: "prescriptions", descriptionKey: "prescriptionsDescription", icon: FileScan, href: "/documents/prescriptions", storageKey: "prescriptions" },
    { id: "medical-imaging", titleKey: "medicalImaging", descriptionKey: "medicalImagingDescription", icon: ImageIcon, href: "/documents/medical-imaging", storageKey: "medical-imaging" },
    { id: "lab-results", titleKey: "labResults", descriptionKey: "labResultsDescription", icon: ClipboardList, href: "/documents/lab-results", storageKey: "lab-results" },
    { id: "medical-certificates", titleKey: "medicalCertificates", descriptionKey: "medicalCertificatesDescription", icon: Award, href: "/documents/medical-certificates", storageKey: "medical-certificates" },
    { id: "medical-bills", titleKey: "medicalBills", descriptionKey: "medicalBillsDescription", icon: CreditCard, href: "/documents/medical-bills", storageKey: "medical-bills" },
    { id: "immunization-records", titleKey: "immunizationRecords", descriptionKey: "immunizationRecordsDescription", icon: Shield, href: "/documents/immunization-records", storageKey: "immunization-records" },
    { id: "referral-letters", titleKey: "referralLetters", descriptionKey: "referralLettersDescription", icon: FileText, href: "/documents/referral-letters", storageKey: "referral-letters" },
    { id: "other-documents", titleKey: "otherDocuments", descriptionKey: "otherDocumentsDescription", icon: FileUp, href: "/documents/other-documents", storageKey: "other-documents" },
];

// Helper function to get an icon based on file type
const getDocumentIconByMimeType = (mimeType?: string): React.ElementType => {
    if (!mimeType) return FileUp; // Default icon if no mimeType

    const type = mimeType.toLowerCase();
    if (type.startsWith("image/")) return FileImage;
    if (type === "application/pdf") return FileText; // Or a more specific PDF icon if available
    if (type === "application/json") return FileJson;
    if (type.startsWith("application/zip") || type.startsWith("application/x-zip-compressed")) return FileArchive;
    // Add more specific types as needed
    // e.g., application/msword, application/vnd.openxmlformats-officedocument.wordprocessingml.document for .doc, .docx
    return FileUp; // Fallback icon
};

// Helper function to get a short label for file type for the badge
const getFileTypeLabel = (mimeType?: string): string => {
    if (!mimeType) return "File";
    const type = mimeType.toLowerCase();
    if (type.startsWith("image/")) return "Image";
    if (type === "application/pdf") return "PDF";
    if (type === "application/json") return "JSON";
    if (type.startsWith("application/zip")) return "ZIP";
    if (type.includes("wordprocessingml")) return "Word";
    if (type.includes("spreadsheetml")) return "Excel";
    if (type.includes("presentationml")) return "PPT";
    if (type.startsWith("text/")) return "Text";
    // Add more specific types as needed
    return "File"; // Fallback label
};

// Placeholder for AddDocumentModal components
// const AddDocumentModal = ({ isOpen, onClose, dict }) => null;

export default function Documents({ dict, lang, userId, userDocuments }: DocumentsClientProps) {
    const router = useRouter(); // Initialized router
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [searchTerm, setSearchTerm] = useState(""); // Added search term state
    const [isPreviewOpen, setIsPreviewOpen] = useState(false); // State for preview dialog
    const [previewUrl, setPreviewUrl] = useState<string | null>(null); // State for preview URL
    const [previewDialogTitle, setPreviewDialogTitle] = useState<string>(""); // State for preview dialog title
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false); // State for delete dialog
    const [documentToDelete, setDocumentToDelete] = useState<string | null>(null); // State for doc to delete
    const [isPreviewingPDF, setIsPreviewingPDF] = useState(false);

    const docLang = dict.user_documents_page || {};
    const commonLang = dict.common || {};

    // Memoize the processing of documents to avoid re-computation on every render
    const processedDocumentCategories: PageDisplayCategory[] = useMemo(() => {
        // Filter documents based on the search term first
        const filteredDocuments = userDocuments.filter(doc =>
            doc.name?.toLowerCase().includes(searchTerm.toLowerCase())
        );

        // Create a mapping from DocumentType enum to storage keys
        const documentTypeToStorageKey: Record<string, string> = {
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

        const docsByStorageKey = filteredDocuments.reduce((acc, doc) => {
            // Support both old categoryId and new documentType
            let key = doc.categoryId; // Legacy support
            
            // If no categoryId, try to derive from documentType
            if (!key && doc.documentType) {
                key = documentTypeToStorageKey[doc.documentType];
            }
            
            // Fallback to other-documents if no valid category
            if (!key) {
                key = 'other-documents';
            }
            
            if (!acc[key]) {
                acc[key] = [];
            }
            acc[key].push(doc);
            return acc;
        }, {} as Record<string, DocumentItem[]>);

        return baseDocumentCategories.map(baseCategory => ({
            ...baseCategory,
            items: docsByStorageKey[baseCategory.storageKey] || [],
        }));
    }, [userDocuments, searchTerm]); // Dependency array for useMemo

    // Define the handler for adding a document
    const handleAddDocument = async (formData: FormData): Promise<DocumentItem> => {
        console.log("handleAddDocument called in documents.tsx with FormData:");
        for (const [key, value] of formData.entries()) {
            console.log(key, value);
        }

        try {
            const response = await fetch("/api/documents/upload", {
                method: "POST",
                body: formData,
            });

            if (!response.ok) {
                let errorMessage = `Upload failed with status: ${response.status}`;
                try {
                    const errorResult = await response.json();
                    errorMessage = errorResult.message || errorMessage;
                } catch {
                    errorMessage = response.statusText || errorMessage;
                }
                throw new Error(errorMessage);
            }

            const result: DocumentItem = await response.json(); // Assert result type
            console.log("Upload successful:", result);
            // TODO: To see the new document immediately, we would need to refresh `userDocuments` from the server
            // or optimistically update the local state. For now, a page refresh would show it.
            router.refresh(); // Added router.refresh()
            return result;

        } catch (error) {
            console.error("Error in handleAddDocument:", error);
            if (error instanceof Error) {
                throw error;
            }
            // Ensure a proper error is thrown if it's not already an Error instance
            throw new Error("An unknown error occurred during upload.");
        }
    };

    const handlePreview = (doc: DocumentItem) => {
        // For PDF files, use the custom viewer that handles passwords automatically
        if (doc.fileType === 'application/pdf') {
            const pdfUrl = `/api/documents/view/${doc.id}`;
            setPreviewUrl(pdfUrl);
            setIsPreviewingPDF(true);
        } else {
            // For non-PDF files, use the standard viewer
            setPreviewUrl(`/api/documents/view/${doc.id}`);
            setIsPreviewingPDF(false);
        }
        setPreviewDialogTitle(doc.name || "Document Preview");
        setIsPreviewOpen(true);
    };

    const handleDownload = (doc: DocumentItem) => {
        window.location.href = `/api/documents/view/${doc.id}?download=true`;
    };

    const handleDeleteInitiate = (documentId: string) => {
        setDocumentToDelete(documentId);
        setShowDeleteConfirm(true);
    };

    const executeDelete = async () => {
        if (!documentToDelete) return;

        // We could add a local loading state for the specific item if desired
        // For now, global refresh will handle UI update post-toast
        console.log(`Attempting to delete document: ${documentToDelete} by user: ${userId} from main page`);
        try {
            const response = await fetch(`/api/documents/delete/${documentToDelete}`, {
                method: 'DELETE',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ userId })
            });

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({ message: docLang.errorDeletingFile || "Failed to delete document" }));
                throw new Error(errorData.message || docLang.errorDeletingFile || "Failed to delete document");
            }

            toast.success(docLang.successDelete || "Document deleted successfully.");
            router.refresh(); // Re-fetch data to update the lists

        } catch (error) {
            console.error("Error deleting document from main page:", error);
            const errorMessage = error instanceof Error ? error.message : docLang.errorDeletingFile;
            toast.error(errorMessage || "Error deleting document.");
        } finally {
            setShowDeleteConfirm(false);
            setDocumentToDelete(null);
        }
    };

    return (
        <div className="space-y-6 p-4 md:p-6 min-h-[calc(100vh-6rem)] flex flex-col">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                    <Typography variant="h2">{dict.navigation?.sidebar?.documents || docLang.title || "Documents"}</Typography>
                    <Typography variant="muted" className="mt-1">{docLang.subtitle || "Gérez et organisez tous vos documents médicaux"}</Typography>
                </div>
                <Button onClick={() => setIsModalOpen(true)} >
                    <Plus className="mr-2 h-4 w-4" /> {docLang.addDocumentButton || "Ajouter un document"}
                </Button>
            </div>

            <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                <Input
                    type="search"
                    placeholder={docLang.searchPlaceholder || "Search documents..."}
                    className="pl-10 w-full md:w-1/3"
                    dict={dict}
                    value={searchTerm} // Bind value to searchTerm
                    onChange={(e) => setSearchTerm(e.target.value)} // Update searchTerm on change
                />
            </div>

            {/* Conditional display: Grid or Search Results List */}
            {searchTerm === "" ? (
                // Original Grid Layout
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 flex-grow overflow-y-auto">
                    {processedDocumentCategories.map((category: PageDisplayCategory) => {
                        const CategoryIcon = category.icon;
                        const lastThreeDocs = category.items.slice(0, 3);
                        const categoryLink = `/${lang}${category.href}`;
                        const totalDocsCount = category.items.length;

                        return (
                            <Card key={category.id} className="hover:shadow-lg transition-shadow h-full flex flex-col bg-card">
                                <CardHeader className="flex flex-row items-start space-x-3 pb-3">
                                    <CategoryIcon className="h-8 w-8 text-primary flex-shrink-0 mt-1" />
                                    <div className="flex-grow min-w-0">
                                        <CardTitle className="text-md font-semibold">{docLang[category.titleKey] || category.titleKey.replace(/([A-Z])/g, ' $1').replace(/^./, (str: string) => str.toUpperCase())}</CardTitle>
                                        {category.descriptionKey && (
                                            <p className="text-xs text-muted-foreground mt-0.5">
                                                {docLang[category.descriptionKey] ?? `View and manage your ${category.titleKey.toLowerCase()}.`}
                                            </p>
                                        )}
                                    </div>
                                </CardHeader>
                                <CardContent className="flex-grow pt-1 pb-3">
                                    {lastThreeDocs.length > 0 ? (
                                        <ul className="space-y-1.5">
                                            {lastThreeDocs.map((doc: DocumentItem) => {
                                                const DocIcon = getDocumentIconByMimeType(doc.fileType);
                                                const fileTypeLabel = getFileTypeLabel(doc.fileType);
                                                return (
                                                    <li key={doc.id}
                                                        className="flex items-center justify-between py-2 pl-2.5 pr-1 bg-muted/40 hover:bg-muted/70 rounded-lg transition-colors">
                                                        <div className="flex items-center min-w-0 mr-2 flex-grow cursor-pointer" onClick={() => handlePreview(doc)}>
                                                            <DocIcon size={18} className="mr-2.5 flex-shrink-0 text-primary/70" />
                                                            <div className="flex-grow min-w-0">
                                                                <span className="truncate text-sm font-medium text-foreground/90" title={doc.name}>
                                                                    {doc.name}
                                                                </span>
                                                                {doc.uploadDate && (
                                                                    <p className="text-xs text-muted-foreground/80 whitespace-nowrap mt-0.5">
                                                                        {new Date(doc.uploadDate).toLocaleDateString(lang, { day: '2-digit', month: 'short', year: 'numeric' })}
                                                                    </p>
                                                                )}
                                                            </div>
                                                        </div>
                                                        <div className="flex items-center flex-shrink-0">
                                                            <Badge variant="secondary" className="mr-1 flex-shrink-0 whitespace-nowrap scale-90 px-2 py-0.5">
                                                                {fileTypeLabel}
                                                            </Badge>
                                                            <DropdownMenu>
                                                                <DropdownMenuTrigger asChild>
                                                                    <Button variant="ghost" size="icon" className="h-8 w-8 flex-shrink-0">
                                                                        <MoreVertical className="h-4 w-4" />
                                                                        <span className="sr-only">{docLang.actionsMenu || "Actions"}</span>
                                                                    </Button>
                                                                </DropdownMenuTrigger>
                                                                <DropdownMenuContent align="end">
                                                                    <DropdownMenuItem onClick={() => handlePreview(doc)}>
                                                                        <Eye className="mr-2 h-4 w-4" />
                                                                        {docLang.viewAction || "Preview"}
                                                                    </DropdownMenuItem>
                                                                    <DropdownMenuItem onClick={() => handleDownload(doc)}>
                                                                        <Download className="mr-2 h-4 w-4" />
                                                                        {docLang.downloadAction || "Download"}
                                                                    </DropdownMenuItem>
                                                                    <DropdownMenuSeparator />
                                                                    <DropdownMenuItem
                                                                        onClick={() => handleDeleteInitiate(doc.id)}
                                                                        className="text-destructive focus:text-destructive focus:bg-destructive/10"
                                                                    >
                                                                        <Trash2 className="mr-2 h-4 w-4" />
                                                                        {docLang.deleteAction || "Delete"}
                                                                    </DropdownMenuItem>
                                                                </DropdownMenuContent>
                                                            </DropdownMenu>
                                                        </div>
                                                    </li>
                                                );
                                            })}
                                        </ul>
                                    ) : (
                                        <div className="flex flex-col items-center justify-center text-center py-6 h-full">
                                            <FileUp className="h-12 w-12 text-muted-foreground/70 mb-2" />
                                            <Typography variant="muted" className="text-sm">
                                                {docLang.noDocumentsInCategory || "Aucun document récent."}
                                            </Typography>
                                        </div>
                                    )}
                                </CardContent>
                                <CardFooter className="pt-2 pb-3 border-t border-border/60 mt-auto">
                                    <Link href={categoryLink} passHref className="w-full">
                                        <Button variant="ghost" size="sm" className="w-full text-primary hover:text-primary">
                                            {docLang.viewAllInCategory || "View All"} ({totalDocsCount})
                                        </Button>
                                    </Link>
                                </CardFooter>
                            </Card>
                        );
                    })}
                </div>
            ) : (
                // Search Results List Layout
                <div className="space-y-6 flex-grow overflow-y-auto pt-2 pb-6">
                    {processedDocumentCategories.filter(category => category.items.length > 0).map(category => {
                        const CategoryIcon = category.icon; // Get icon from category object
                        return (
                            <div key={category.id} className="bg-card p-4 rounded-lg shadow-md">
                                <div className="flex items-center mb-4">
                                    <CategoryIcon className="h-7 w-7 text-primary mr-3 flex-shrink-0" />
                                    <Typography variant="h3" className="text-xl font-semibold text-foreground">
                                        {docLang[category.titleKey] || category.titleKey.replace(/([A-Z])/g, ' $1').replace(/^./, (str: string) => str.toUpperCase())}
                                    </Typography>
                                </div>
                                <ul className="space-y-2">
                                    {category.items.map((doc: DocumentItem) => {
                                        const DocIcon = getDocumentIconByMimeType(doc.fileType);
                                        const fileTypeLabel = getFileTypeLabel(doc.fileType);
                                        return (
                                            <li key={doc.id}
                                                className="flex items-center justify-between py-2.5 pl-3 pr-2 bg-background hover:bg-muted/70 border border-border/70 rounded-md transition-colors shadow-sm">
                                                <div className="flex items-center min-w-0 mr-2 flex-grow cursor-pointer" onClick={() => handlePreview(doc)}>
                                                    <DocIcon size={20} className="mr-3.5 flex-shrink-0 text-primary/80" />
                                                    <div className="flex-grow min-w-0">
                                                        <span className="truncate text-sm font-medium text-foreground" title={doc.name}>
                                                            {doc.name}
                                                        </span>
                                                        {doc.uploadDate && (
                                                            <p className="text-xs text-muted-foreground/90 whitespace-nowrap mt-0.5">
                                                                {new Date(doc.uploadDate).toLocaleDateString(lang, { day: '2-digit', month: 'short', year: 'numeric' })}
                                                            </p>
                                                        )}
                                                    </div>
                                                </div>
                                                <div className="flex items-center flex-shrink-0 ml-2">
                                                    <Badge variant="outline" className="mr-2 flex-shrink-0 whitespace-nowrap scale-90 px-1.5 py-0.5 text-xs font-medium">
                                                        {fileTypeLabel}
                                                    </Badge>
                                                    <DropdownMenu>
                                                        <DropdownMenuTrigger asChild>
                                                            <Button variant="ghost" size="icon" className="h-8 w-8 flex-shrink-0">
                                                                <MoreVertical className="h-4 w-4" />
                                                                <span className="sr-only">{docLang.actionsMenu || "Actions"}</span>
                                                            </Button>
                                                        </DropdownMenuTrigger>
                                                        <DropdownMenuContent align="end">
                                                            <DropdownMenuItem onClick={() => handlePreview(doc)}>
                                                                <Eye className="mr-2 h-4 w-4" />
                                                                {docLang.viewAction || "Preview"}
                                                            </DropdownMenuItem>
                                                            <DropdownMenuItem onClick={() => handleDownload(doc)}>
                                                                <Download className="mr-2 h-4 w-4" />
                                                                {docLang.downloadAction || "Download"}
                                                            </DropdownMenuItem>
                                                            <DropdownMenuSeparator />
                                                            <DropdownMenuItem
                                                                onClick={() => handleDeleteInitiate(doc.id)}
                                                                className="text-destructive focus:text-destructive focus:bg-destructive/10"
                                                            >
                                                                <Trash2 className="mr-2 h-4 w-4" />
                                                                {docLang.deleteAction || "Delete"}
                                                            </DropdownMenuItem>
                                                        </DropdownMenuContent>
                                                    </DropdownMenu>
                                                </div>
                                            </li>
                                        );
                                    })}
                                </ul>
                            </div>
                        );
                    })}
                    {/* Message if no results at all after filtering */}
                    {processedDocumentCategories.every(cat => cat.items.length === 0) && searchTerm !== "" && (
                        <div className="text-center py-12 flex flex-col items-center justify-center flex-grow">
                            <Search className="h-16 w-16 text-muted-foreground/50 mb-4" />
                            <Typography variant="h3" className="mb-1.5 text-xl font-semibold text-foreground">
                                {docLang.noSearchResultsTitle || "No Results Found"}
                            </Typography>
                            <Typography variant="muted" className="text-sm max-w-md mx-auto">
                                {(docLang.noSearchResultsDetail || 'No documents matched your search criteria for "{searchTerm}". Try using different keywords or check for typos.').replace('{searchTerm}', searchTerm)}
                            </Typography>
                        </div>
                    )}
                </div>
            )}

            <AddDocumentModal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                dict={dict}
                documentCategories={baseDocumentCategories.map(cat => ({ ...cat, items: [] }))} // Add empty items array
                onAddDocument={handleAddDocument}
                userId={userId}
            />

            {/* Preview Dialog */}
            <Dialog open={isPreviewOpen} onOpenChange={setIsPreviewOpen}>
                <DialogContent className="sm:max-w-4xl md:max-w-5xl lg:max-w-6xl xl:max-w-7xl w-[95vw] h-[90vh] flex flex-col p-0">
                    <DialogHeader className="p-4 border-b">
                        <DialogTitle className="truncate">{previewDialogTitle}</DialogTitle>
                        <DialogClose className="absolute right-4 top-4 rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:pointer-events-none data-[state=open]:bg-accent data-[state=open]:text-muted-foreground" />
                    </DialogHeader>
                    <div className="flex-1 p-0 overflow-hidden">
                        {previewUrl && (
                            isPreviewingPDF ? (
                                <iframe
                                    src={`${previewUrl}#toolbar=0`} // Hide PDF toolbar for cleaner preview
                                    className="w-full h-full border-0"
                                    title={previewDialogTitle}
                                    allowFullScreen
                                />
                            ) : (
                                <iframe
                                    src={`${previewUrl}#toolbar=0`} // Hide PDF toolbar for cleaner preview
                                    className="w-full h-full border-0"
                                    title={previewDialogTitle}
                                    allowFullScreen
                                />
                            )
                        )}
                    </div>
                </DialogContent>
            </Dialog>

            <AlertDialog open={showDeleteConfirm} onOpenChange={setShowDeleteConfirm}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>{docLang.confirmDeleteTitle || "Confirm Deletion"}</AlertDialogTitle>
                        <AlertDialogDescription>
                            {docLang.confirmDeleteMessage || "Are you sure you want to delete this document? This action cannot be undone."}
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel onClick={() => setDocumentToDelete(null)}>{commonLang.cancelButton || "Cancel"}</AlertDialogCancel>
                        <AlertDialogAction onClick={executeDelete} className={buttonVariants({ variant: "destructive" })}>
                            {docLang.deleteAction || "Delete"}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>

            {/* Document Upload Modal */}
            <DocumentUploadModal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                userId={userId}
                onUploadComplete={() => {
                    // Refresh the page to show the new document
                    router.refresh();
                }}
            />
        </div>
    );
} 