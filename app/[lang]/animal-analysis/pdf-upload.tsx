"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dictionary } from "@/types/dictionary";
import { EyeIcon, EyeOffIcon, Trash2, Upload } from "lucide-react";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useLanguage } from "@/lib/lang/language-provider";
import { toast } from "sonner";
import { FileText } from "lucide-react";
import { cleanupData, animalAnalysisLocalStorageKeysToRemove } from '@/app/utils/localStorageCleanup';

interface PDFUploadProps {
    dict: Dictionary;
}

export default function PDFUpload({ dict }: PDFUploadProps) {
    const router = useRouter();
    const { locale } = useLanguage();
    const [isDragging, setIsDragging] = useState(false);
    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const [password, setPassword] = useState("");
    const [hasStoredFile, setHasStoredFile] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [pdfError, setPdfError] = useState("");
    const [passwordError, setPasswordError] = useState("");

    useEffect(() => {
        cleanupData(animalAnalysisLocalStorageKeysToRemove);
    }, []);

    const handleDragOver = (e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(true);
    };

    const handleDragLeave = (e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(false);
    };

    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(false);
        const files = e.dataTransfer.files;
        if (files.length > 0 && files[0].type === "application/pdf") {
            const file = files[0];
            setSelectedFile(file);
            // Store file info in LocalStorage
            try {
                // Store file size in a more reliable way
                const fileSizeInMB = (file.size / (1024 * 1024)).toFixed(2);
                console.log('Setting file size:', file.size, 'bytes,', fileSizeInMB, 'MB');

                localStorage.setItem("animalAnalysis_pdfFileName", file.name);
                localStorage.setItem("animalAnalysis_pdfFileSize", file.size.toString());
                console.log('LocalStorage set successfully');
            } catch (error) {
                console.error('Error setting LocalStorage:', error);
            }

            // Also update the hidden file input
            const fileInput = document.getElementById(
                "animalAnalysis_pdf-upload",
            ) as HTMLInputElement;
            if (fileInput) {
                const dataTransfer = new DataTransfer();
                dataTransfer.items.add(file);
                fileInput.files = dataTransfer.files;
            }
        }
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files?.length) {
            const file = e.target.files[0];
            setSelectedFile(file);
            setHasStoredFile(false); // Reset stored file flag when new file is selected
            setPdfError("");
        }
    };

    const handleRemoveFile = () => {
        setSelectedFile(null);
        setHasStoredFile(false);
        localStorage.removeItem("animalAnalysis_pdfFileName");
        localStorage.removeItem("animalAnalysis_pdfFileSize");
        localStorage.removeItem("animalAnalysis_pdfPassword");
        localStorage.removeItem("animalAnalysis_pdfFileData");
        // Reset the file input value
        const fileInput = document.getElementById("animalAnalysis_pdf-upload") as HTMLInputElement;
        if (fileInput) {
            fileInput.value = "";
        }
    };

    const handlePasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        e.preventDefault();
        setPasswordError("");
        const newPassword = e.target.value;
        setPassword(newPassword);
    };

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setIsLoading(true);
        setPdfError("");
        setPasswordError("");

        if (!selectedFile) {
            toast.error(dict?.animalAnalysis.pdf.errors.selectFile);
            setPdfError(dict?.animalAnalysis.pdf.errors.selectFile);
            setIsLoading(false);
            return;
        }

        try {
            console.log('File size before submission:', selectedFile.size, 'bytes');
            // Clear any existing stored data when submitting new file
            if (!hasStoredFile) {
                localStorage.removeItem("animalAnalysis_pdfFileData");
                localStorage.removeItem("animalAnalysis_pdfPassword");
            }

            // If we have a stored file and stored data, verify password again
            if (hasStoredFile && localStorage.getItem("animalAnalysis_pdfFileData")) {
                const storedPassword = localStorage.getItem("animalAnalysis_pdfPassword");
                // Only verify password if the PDF originally required one
                if (storedPassword) {
                    if (password !== storedPassword) {
                        // If password changed, we need to verify it again
                        const formData = new FormData();
                        formData.append("file", selectedFile);
                        formData.append("password", password);

                        const response = await fetch("/api/pdf/check-password", {
                            method: "POST",
                            body: formData,
                        });

                        const data = await response.json();

                        if (data.requiresPassword && !data.isPasswordCorrect) {
                            toast.error(dict?.animalAnalysis.pdf.errors.wrongPassword || "Incorrect password");
                            setPasswordError(dict?.animalAnalysis.pdf.errors.wrongPassword || "Incorrect password");
                            setIsLoading(false);
                            return;
                        }
                    }
                }
                router.push(`/${locale}/animal-analysis/personal-info`);
                return;
            }

            // If it's a new file or we don't have stored data
            if (selectedFile.size > 0) {
                // Create a FormData object to send the file
                const formData = new FormData();
                formData.append("file", selectedFile);
                if (password) {
                    formData.append("password", password);
                }

                // Check if PDF requires password and verify password if provided
                const response = await fetch("/api/pdf/check-password", {
                    method: "POST",
                    body: formData,
                });

                const data = await response.json();

                if (data.error) {
                    console.error("PDF processing error:", data);
                    toast.error(dict?.animalAnalysis.pdf.errors.processing);
                    setIsLoading(false);
                    return;
                }

                // Handle password verification
                if (data.requiresPassword) {
                    if (!password) {
                        toast.error(dict?.animalAnalysis.pdf.errors.passwordRequired || "This PDF requires a password");
                        setPasswordError(dict?.animalAnalysis.pdf.errors.passwordRequired || "This PDF requires a password");
                        setIsLoading(false);
                        return;
                    }

                    if (!data.isPasswordCorrect) {
                        toast.error(dict?.animalAnalysis.pdf.errors.wrongPassword || "Incorrect password");
                        setPasswordError(dict?.animalAnalysis.pdf.errors.wrongPassword || "Incorrect password");
                        setIsLoading(false);
                        return;
                    }
                }

                // Store all file info together
                const reader = new FileReader();
                reader.readAsDataURL(selectedFile);
                reader.onload = () => {
                    try {
                        // Store file data in localStorage and other info in LocalStorage
                        const fileData = reader.result as string;
                        console.log('PDF Data length:', fileData.length);
                        localStorage.setItem("animalAnalysis_pdfFileData", fileData);

                        localStorage.setItem("animalAnalysis_pdfFileName", selectedFile.name);
                        localStorage.setItem("animalAnalysis_pdfFileSize", selectedFile.size.toString());
                        if (password) {
                            localStorage.setItem("animalAnalysis_pdfPassword", password);
                        }
                        console.log('File data and LocalStorage stored successfully');
                        // Navigate to next step
                        router.push(`/${locale}/animal-analysis/personal-info`);
                    } catch (error) {
                        console.error('Error storing file data:', error);
                        toast.error(dict?.animalAnalysis.pdf.errors.processing);
                        setIsLoading(false);
                    }
                };
            } else {
                // If we get here, we have a stored file but no data - force reupload
                toast.error(dict?.animalAnalysis.pdf.errors.reupload);
                handleRemoveFile();
                setIsLoading(false);
            }
        } catch (error) {
            setIsLoading(false);
            console.error("Error processing PDF:", error);
            toast.error(dict?.animalAnalysis.pdf.errors.processing);
        }
    };

    return (
        <>
            <Card className="bg-card-survey border-border-card-survey border-4">
                <CardHeader>
                    <CardTitle>
                        {dict?.animalAnalysis.pdf.title}
                        <span className="text-red-500"> *</span>
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <form className="space-y-6" onSubmit={handleSubmit}>
                        <div className="space-y-4">
                            {/* PDF Upload Area */}
                            <div
                                className={`relative border-2 border-dashed rounded-lg p-8 text-center transition-colors ${isDragging
                                    ? "border-primary bg-primary/10"
                                    : selectedFile
                                        ? "border-primary/50 bg-primary/5"
                                        : "border-muted-foreground/25"
                                    }`}
                                onDragOver={handleDragOver}
                                onDragLeave={handleDragLeave}
                                onDrop={handleDrop}
                            >
                                <input
                                    id="animalAnalysis_pdf-upload"
                                    type="file"
                                    accept=".pdf"
                                    className="hidden absolute top-0 left-0 w-full h-full"
                                    onChange={handleFileChange}
                                    required={isLoading}
                                />

                                {selectedFile ? (
                                    <div className="flex flex-col items-center gap-2 text-primary">
                                        <FileText className="h-8 w-8" />
                                        <span className="text-sm font-medium">
                                            {selectedFile.name}
                                        </span>
                                        <span className="text-xs text-muted-foreground">
                                            {hasStoredFile
                                                ? "Fichier déjà téléchargé"
                                                : `${(selectedFile.size / 1024 / 1024).toFixed(2)} MB`}
                                        </span>
                                        <label
                                            htmlFor="animalAnalysis_pdf-upload"
                                            className="text-xs text-muted-foreground hover:text-primary hover:font-bold transition-all duration-300 cursor-pointer"
                                        >
                                            {dict?.animalAnalysis.pdf.change}
                                        </label>
                                        <Button variant="ghost" className="absolute top-2 right-2 hover:bg-red-500 hover:text-white transition-all duration-300" size="icon" onClick={handleRemoveFile}>
                                            <Trash2 className="h-4 w-4" />
                                        </Button>
                                    </div>
                                ) : (
                                    <label
                                        htmlFor="animalAnalysis_pdf-upload"
                                        className="flex flex-col items-center gap-2 cursor-pointer text-sm text-primary group"
                                    >
                                        <Upload className="h-8 w-8" />
                                        <span className="group-hover:font-bold transition-all duration-300">{dict?.animalAnalysis.pdf.drag}</span>
                                        {/* <span className="text-xs group-hover:font-bold transition-all duration-300">
                                                {dict?.animalAnalysis.pdf.upload}
                                            </span> */}
                                    </label>
                                )}
                            </div>
                            {pdfError && <p className="text-red-500 text-xs">{pdfError}</p>}

                            {/* Password Input */}
                            <div className="space-y-2">
                                <div className="flex flex-col">
                                    <Label htmlFor="password">
                                        {dict?.animalAnalysis.pdf.passwordLabel}
                                    </Label>
                                    <p className="text-sm text-gray-500">
                                        {dict?.animalAnalysis.pdf.passwordDescription}
                                    </p>
                                </div>
                                <div className="relative">
                                    <Input
                                        id="password"
                                        name="password"
                                        type={showPassword ? "text" : "password"}
                                        value={password}
                                        onChange={handlePasswordChange}
                                        placeholder={dict?.animalAnalysis.pdf.passwordPlaceholder}
                                        onKeyDown={(e) => {
                                            if (e.key === 'Enter') {
                                                e.preventDefault();
                                                handleSubmit(e as unknown as React.FormEvent<HTMLFormElement>);
                                            }
                                        }}
                                    />
                                    {showPassword ? (
                                        <EyeOffIcon className="absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer" onClick={() => setShowPassword(false)} />
                                    ) : (
                                        <EyeIcon className="absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer" onClick={() => setShowPassword(true)} />
                                    )}
                                </div>
                                {passwordError && <p className="text-red-500 text-xs">{passwordError}</p>}
                            </div>
                        </div>

                        <div className="flex justify-end">
                            <Button
                                type="submit"
                                disabled={isLoading}
                            >
                                {isLoading ? dict?.animalAnalysis.pdf.loading : dict?.animalAnalysis.pdf.submit}
                            </Button>
                        </div>
                    </form>
                </CardContent>
            </Card>
        </>
    );
}
