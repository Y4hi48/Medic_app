"use client";

import React, { useState, ChangeEvent, FormEvent } from "react";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
    DialogClose,
} from "@/components/ui/dialog";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
    SelectLabel,
    SelectGroup
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Dictionary } from '@/types/dictionary';
import { UploadCloud, EyeIcon, EyeOffIcon } from "lucide-react";
import type { DocumentCategory, DocumentItem } from "@/types/documents"; // Import DocumentItem
import { toast } from "sonner"; // Import toast from Sonner

// DocumentItem is not directly used in this component's props or state, so it's not imported here.
// The items are part of DocumentCategory, which is used.

interface AddDocumentModalProps {
    isOpen: boolean;
    onClose: () => void;
    dict: Dictionary;
    documentCategories: DocumentCategory[]; // Use the imported DocumentCategory type
    onAddDocument: (formData: FormData) => Promise<DocumentItem>; // Use DocumentItem for return type
    userId: string; // Ensure userId is here
}

export function AddDocumentModal({
    isOpen,
    onClose,
    dict,
    documentCategories,
    onAddDocument,
    userId, // Ensure userId is destructured
}: AddDocumentModalProps) {
    const [selectedCategory, setSelectedCategory] = useState<string>("");
    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [passwordError, setPasswordError] = useState("");

    const docLang = dict.user_documents_page || {};

    const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
        if (event.target.files && event.target.files[0]) {
            setSelectedFile(event.target.files[0]);
            setPassword(""); // Reset password when file changes
            setPasswordError("");
        } else {
            setSelectedFile(null);
        }
    };

    const handlePasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setPasswordError("");
        setPassword(e.target.value);
    };

    const validatePdfPassword = async (file: File, password: string): Promise<{ requiresPassword: boolean; isPasswordCorrect: boolean }> => {
        const formData = new FormData();
        formData.append("file", file);
        if (password) {
            formData.append("password", password);
        }

        const response = await fetch("/api/documents/check-password", {
            method: "POST",
            body: formData,
        });

        if (!response.ok) {
            throw new Error(docLang.passwordValidationFailed || "Failed to validate PDF password");
        }

        return await response.json();
    };

    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (!selectedFile || !selectedCategory) {
            toast.error(docLang.errorFormValidation || "Please select a category and a file.");
            return;
        }
        setIsSubmitting(true);
        setPasswordError("");

        try {
            // Check password for PDF files
            if (selectedFile.type === "application/pdf") {
                const passwordCheck = await validatePdfPassword(selectedFile, password);

                if (passwordCheck.requiresPassword) {
                    if (!password) {
                        setPasswordError(docLang.passwordRequired || "This PDF requires a password. Please enter the password.");
                        setIsSubmitting(false);
                        return;
                    }

                    if (!passwordCheck.isPasswordCorrect) {
                        setPasswordError(docLang.passwordIncorrect || "The password entered is incorrect. Please try again.");
                        setIsSubmitting(false);
                        return;
                    }
                }
            }

            const categoryObject = documentCategories.find(cat => cat.id === selectedCategory);

            if (!categoryObject || !categoryObject.storageKey) {
                toast.error(docLang.errorCategoryNotFound || "Selected category information is missing. Cannot determine storage path.");
                setIsSubmitting(false);
                return;
            }
            const storageNameForCategory = categoryObject.storageKey;

            const formData = new FormData();
            formData.append("file", selectedFile);
            formData.append("category", storageNameForCategory);
            formData.append("userId", userId); // Use the userId prop
            if (password && selectedFile.type === "application/pdf") {
                formData.append("password", password);
            }

            await onAddDocument(formData);
            setSelectedCategory("");
            setSelectedFile(null);
            setPassword("");
            setPasswordError("");
            onClose(); // Close modal on success
            toast.success(docLang.successUpload || "Document uploaded successfully!");
        } catch (error) {
            console.error("Upload failed in modal:", error);
            // The error is already an Error object from handleAddDocument in documents.tsx
            const errorMessage = error instanceof Error ? error.message : (docLang.errorUploadingFile || "Error uploading file. Please try again.");
            toast.error(errorMessage);
        } finally {
            setIsSubmitting(false);
        }
    };

    if (!isOpen) return null;

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-[480px]">
                <DialogHeader>
                    <DialogTitle>{docLang.uploadModalTitle || "Add a New Document"}</DialogTitle>
                    {/* Add description from dict if needed */}
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4 py-2 pb-4">
                    <div className="space-y-2">
                        <Label htmlFor="category-select">{docLang.selectCategoryLabel || "Category"}</Label>
                        <Select
                            value={selectedCategory}
                            onValueChange={setSelectedCategory}
                            required
                        >
                            <SelectTrigger id="category-select" className="w-full">
                                <SelectValue placeholder={docLang.categoryPlaceholder || "Select a category"} />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectGroup>
                                    <SelectLabel>{docLang.selectCategoryLabel || "Category"}</SelectLabel>
                                    {documentCategories.map((category) => {
                                        const title = docLang[category.titleKey as keyof typeof docLang] || category.titleKey.replace(/([A-Z])/g, ' $1').replace(/^./, (str: string) => str.toUpperCase());
                                        return (
                                            <SelectItem key={category.id} value={category.id}>
                                                {title}
                                            </SelectItem>
                                        );
                                    })}
                                </SelectGroup>
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="file-upload">{docLang.fileSelectionPrompt || "Select a file (PDF, JPEG, PNG)"}</Label>
                        <div className="flex items-center justify-center w-full">
                            <label
                                htmlFor="file-upload"
                                className="flex flex-col items-center justify-center w-full h-40 border-2 border-dashed rounded-lg cursor-pointer bg-card hover:bg-muted border-input"
                            >
                                <div className="flex flex-col items-center justify-center pt-5 pb-6">
                                    <UploadCloud className="w-10 h-10 mb-3 text-muted-foreground" />
                                    {selectedFile ? (
                                        <p className="font-semibold text-primary">{selectedFile.name}</p>
                                    ) : (
                                        <>
                                            <p className="mb-2 text-sm text-muted-foreground">
                                                <span className="font-semibold">{docLang.fileSelectionPrompt || "Click to upload"}</span> or drag and drop
                                            </p>
                                            <p className="text-xs text-muted-foreground">PDF, JPG, PNG (MAX. 5MB - Placeholder)</p>
                                        </>
                                    )}
                                </div>
                                <Input
                                    id="file-upload"
                                    type="file"
                                    className="hidden"
                                    onChange={handleFileChange}
                                    accept=".pdf,.jpg,.jpeg,.png"
                                    required
                                    dict={dict}
                                />
                            </label>
                        </div>
                        {selectedFile && (
                            <p className="text-sm text-muted-foreground mt-1">
                                {docLang.selectedFileLabel || "Selected file:"} {selectedFile.name}
                            </p>
                        )}
                    </div>

                    {/* Password Input - Only show for PDF files */}
                    {selectedFile && selectedFile.type === "application/pdf" && (
                        <div className="space-y-2">
                            <div className="flex flex-col">
                                <Label htmlFor="password">
                                    {docLang.passwordLabel || "PDF Password (if protected)"}
                                </Label>
                                <p className="text-sm text-gray-500">
                                    {docLang.passwordDescription || "If your PDF is password-protected, enter the password here."}
                                </p>
                            </div>
                            <div className="relative">
                                <Input
                                    id="password"
                                    name="password"
                                    type={showPassword ? "text" : "password"}
                                    value={password}
                                    onChange={handlePasswordChange}
                                    placeholder={docLang.passwordPlaceholder || "Enter PDF password (optional)"}
                                />
                                {showPassword ? (
                                    <EyeOffIcon
                                        className="absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer h-4 w-4"
                                        onClick={() => setShowPassword(false)}
                                    />
                                ) : (
                                    <EyeIcon
                                        className="absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer h-4 w-4"
                                        onClick={() => setShowPassword(true)}
                                    />
                                )}
                            </div>
                            {passwordError && <p className="text-red-500 text-xs">{passwordError}</p>}
                        </div>
                    )}

                    <DialogFooter className="pt-4">
                        <DialogClose asChild>
                            <Button type="button" variant="outline" onClick={() => {
                                setSelectedFile(null);
                                setSelectedCategory('');
                                setPassword('');
                                setPasswordError('');
                                onClose();
                            }}>
                                {docLang.cancelButton || "Cancel"}
                            </Button>
                        </DialogClose>
                        <Button type="submit" disabled={isSubmitting || !selectedFile || !selectedCategory}>
                            {isSubmitting ? (docLang.loading || "Uploading...") : (docLang.submitDocumentButton || "Add Document")}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
} 