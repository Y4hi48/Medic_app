"use client";

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button, buttonVariants } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogClose,
} from '@/components/ui/dialog';
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
    DropdownMenuSeparator
} from "@/components/ui/dropdown-menu";
import { Typography } from '@/components/ui/typography';
import type { Dictionary } from '@/types/dictionary';
import type { DocumentItem } from '@/types/documents';
import { ValidLocale } from '@/lib/lang/i18n';
import { toast } from "sonner";
import {
    FileText,
    FileImage,
    FileJson,
    FileUp,
    FileArchive,
    ArrowLeft,
    Eye,
    Download,
    MoreVertical,
    Trash2,
    Loader2
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
// import { ScrollArea } from "@/components/ui/scroll-area"; // Temporarily commented out

// Helper function to get an icon based on file type (copied from documents.tsx, consider moving to a shared util)
const getDocumentIconByMimeType = (mimeType?: string): React.ElementType => {
    if (!mimeType) return FileUp;
    const type = mimeType.toLowerCase();
    if (type.startsWith("image/")) return FileImage;
    if (type === "application/pdf") return FileText;
    if (type === "application/json") return FileJson;
    if (type.startsWith("application/zip") || type.startsWith("application/x-zip-compressed")) return FileArchive;
    return FileUp;
};

interface CategoryDocumentsDisplayProps {
    dict: Dictionary;
    lang: ValidLocale;
    userId: string;
    documents: DocumentItem[];
    categoryTitle: string;
    categoryDescription: string;
    categoryId: string; // storageKey
}

export default function CategoryDocumentsDisplay({
    dict,
    lang,
    documents, // This is the initial list of documents passed as props
    categoryTitle,
    categoryDescription,
    userId,
    // categoryId, // Not directly used in this component yet
}: CategoryDocumentsDisplayProps) {
    const router = useRouter();
    const [isPreviewOpen, setIsPreviewOpen] = useState(false);
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);
    const [previewDialogTitle, setPreviewDialogTitle] = useState<string>("");
    const [documentsState, setDocumentsState] = useState<DocumentItem[]>(documents);
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
    const [documentToDelete, setDocumentToDelete] = useState<string | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);


    const docLang = dict.user_documents_page || {};
    const commonLang = dict.common || {};

    const handlePreview = (doc: DocumentItem) => {
        setPreviewUrl(`/api/documents/view/${doc.id}`);
        setPreviewDialogTitle(doc.name || "Document Preview");
        setIsPreviewOpen(true);
    };

    const handleDownload = (doc: DocumentItem) => {
        // Direct browser to download via the API route
        window.location.href = `/api/documents/view/${doc.id}?download=true`;
    };

    const handleBack = () => {
        router.push(`/${lang}/documents`);
    };

    const handleDelete = async (documentId: string) => {
        setDocumentToDelete(documentId);
        setShowDeleteConfirm(true);
    };

    const executeDelete = async () => {
        if (!documentToDelete) return;

        setIsDeleting(true);
        console.log(`Attempting to delete document: ${documentToDelete} by user: ${userId}`);
        try {
            const response = await fetch(`/api/documents/delete/${documentToDelete}`, {
                method: 'DELETE',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ userId }) // Send userId for backend authorization
            });

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({ message: docLang.errorDeletingFile || "Failed to delete document" }));
                throw new Error(errorData.message || docLang.errorDeletingFile || "Failed to delete document");
            }

            setDocumentsState(prevDocs => prevDocs.filter(doc => doc.id !== documentToDelete));
            toast.success(docLang.successDelete || "Document deleted successfully.");

        } catch (error) {
            console.error("Error deleting document:", error);
            const errorMessage = error instanceof Error ? error.message : docLang.errorDeletingFile;
            toast.error(errorMessage || "Error deleting document.");
        } finally {
            setShowDeleteConfirm(false);
            setDocumentToDelete(null);
            setIsDeleting(false);
        }
    };

    return (
        <div className="relative space-y-6 p-4 md:p-6">
            <div className={`${isDeleting ? 'filter blur-sm pointer-events-none' : ''}`}>
                <Button variant="ghost" className="mb-4 flex items-center gap-2" onClick={handleBack}>
                    <ArrowLeft className="w-4 h-4" />
                    {commonLang.backButton || "Back to All Documents"}
                </Button>

                <Typography variant="h2">{categoryTitle}</Typography>
                <Typography variant="muted" className="mt-1 mb-4">
                    {categoryDescription || docLang.categoryPageSubtitle?.replace("{categoryName}", categoryTitle.toLowerCase()) || `Manage your ${categoryTitle.toLowerCase()} documents.`}
                </Typography>

                {documentsState.length === 0 ? (
                    <Card className="mt-6">
                        <CardContent className="pt-6 flex flex-col items-center justify-center text-center">
                            <FileText className="h-12 w-12 text-muted-foreground" />
                            <Typography variant="h3" className="mt-4">
                                {docLang.noDocumentsInCategoryPage?.replace("{categoryName}", categoryTitle.toLowerCase()) || "No documents here yet"}
                            </Typography>
                            <Typography variant="muted" className="mt-2">
                                {docLang.noDocumentsInCategoryHint || "Upload documents to this category to see them listed."}
                            </Typography>
                        </CardContent>
                    </Card>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 overflow-y-auto">
                        {documentsState.map((doc) => {
                            const DocIcon = getDocumentIconByMimeType(doc.fileType);
                            return (
                                <Card key={doc.id} className="flex flex-col">
                                    <CardHeader className="flex-row items-start gap-4 space-y-0 pb-3">
                                        <div className="bg-muted p-3 rounded-md">
                                            <DocIcon className="h-6 w-6 text-muted-foreground" />
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <CardTitle className="text-base font-medium truncate" title={doc.name}>{doc.name}</CardTitle>
                                            {doc.uploadDate && (
                                                <CardDescription className="text-xs mt-1">
                                                    {docLang.uploadedLabel || "Uploaded:"} {new Date(doc.uploadDate).toLocaleDateString(lang, { year: 'numeric', month: 'short', day: 'numeric' })}
                                                </CardDescription>
                                            )}
                                        </div>
                                        <DropdownMenu>
                                            <DropdownMenuTrigger asChild>
                                                <Button variant="ghost" size="icon" className="ml-auto shrink-0">
                                                    <MoreVertical className="h-4 w-4" />
                                                    <span className="sr-only">{docLang.actionsMenu || "Actions"}</span>
                                                </Button>
                                            </DropdownMenuTrigger>
                                            <DropdownMenuContent align="end">
                                                <DropdownMenuItem onClick={() => handlePreview(doc)}>
                                                    <Eye className="mr-2 h-4 w-4" />
                                                    {docLang.viewAction || "View"}
                                                </DropdownMenuItem>
                                                <DropdownMenuItem onClick={() => handleDownload(doc)}>
                                                    <Download className="mr-2 h-4 w-4" />
                                                    {docLang.downloadAction || "Download"}
                                                </DropdownMenuItem>
                                                <DropdownMenuSeparator />
                                                <DropdownMenuItem
                                                    onClick={() => handleDelete(doc.id)}
                                                    className="text-destructive focus:text-destructive focus:bg-destructive/10"
                                                >
                                                    <Trash2 className="mr-2 h-4 w-4" />
                                                    {docLang.deleteAction || "Delete"}
                                                </DropdownMenuItem>
                                            </DropdownMenuContent>
                                        </DropdownMenu>
                                    </CardHeader>
                                    <CardContent className="flex-grow flex flex-col justify-between pt-0">
                                        <div>
                                        </div>
                                        <div className="flex gap-2 mt-3">
                                            <Button variant="outline" size="sm" className="flex-1" onClick={() => handlePreview(doc)}>
                                                <Eye className="mr-2 h-4 w-4" />
                                                {docLang.viewAction || "View"}
                                            </Button>
                                        </div>
                                    </CardContent>
                                </Card>
                            );
                        })}
                    </div>
                )}
            </div>

            {isDeleting && (
                <div className="fixed inset-0 flex items-center justify-center bg-background/80 z-50">
                    <Loader2 className="h-10 w-10 animate-spin text-primary" />
                </div>
            )}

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

            <Dialog open={isPreviewOpen} onOpenChange={setIsPreviewOpen}>
                <DialogContent className="sm:max-w-4xl md:max-w-5xl lg:max-w-6xl xl:max-w-7xl w-[95vw] h-[90vh] flex flex-col p-0">
                    <DialogHeader className="p-4 border-b">
                        <DialogTitle className="truncate">{previewDialogTitle}</DialogTitle>
                        <DialogClose className="absolute right-4 top-4 rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:pointer-events-none data-[state=open]:bg-accent data-[state=open]:text-muted-foreground" />
                    </DialogHeader>
                    <div className="flex-1 p-0 overflow-hidden">
                        {previewUrl && (
                            <iframe
                                src={`${previewUrl}#toolbar=0`}
                                className="w-full h-full border-0"
                                title={previewDialogTitle}
                                allowFullScreen
                            />
                        )}
                    </div>
                </DialogContent>
            </Dialog>
        </div>
    );
}
