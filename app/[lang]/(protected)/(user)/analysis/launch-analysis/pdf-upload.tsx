"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dictionary } from "@/types/dictionary";
import { EyeIcon, EyeOffIcon, Trash2, Upload } from "lucide-react";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { FileText } from "lucide-react";
import { cleanupData, localStorageKeysToRemove } from '@/app/utils/localStorageCleanup';
import { ValidLocale } from "@/lib/lang/i18n";
import { useSession } from "next-auth/react";

interface PDFUploadProps {
    dict: Dictionary;
    lang: ValidLocale;
}

export default function PDFUpload({ dict, lang }: PDFUploadProps) {
    const router = useRouter();
    const { data: session } = useSession();
    const [isDragging, setIsDragging] = useState(false);
    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const [password, setPassword] = useState("");
    const [hasStoredFile, setHasStoredFile] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [pdfError, setPdfError] = useState("");
    const [passwordError, setPasswordError] = useState("");

    useEffect(() => {
        cleanupData(localStorageKeysToRemove);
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
                const fileSizeInMB = (file.size / (1024 * 1024)).toFixed(2);
                console.log('Setting file size:', file.size, 'bytes,', fileSizeInMB, 'MB');

                localStorage.setItem("pdfFileName", file.name);
                localStorage.setItem("pdfFileSize", file.size.toString());
                console.log('LocalStorage set successfully');
            } catch (error) {
                console.error('Error setting LocalStorage:', error);
            }

            // Also update the hidden file input
            const fileInput = document.getElementById(
                "pdf-upload",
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
            setHasStoredFile(false);
            setPdfError("");
        }
    };

    const handleRemoveFile = () => {
        setSelectedFile(null);
        setHasStoredFile(false);
        localStorage.removeItem("pdfFileName");
        localStorage.removeItem("pdfFileSize");
        localStorage.removeItem("pdfPassword");
        localStorage.removeItem("pdfFileData");
        // Reset the file input value
        const fileInput = document.getElementById("pdf-upload") as HTMLInputElement;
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
            toast.error(dict?.launchAnalysis.pdf.errors.selectFile);
            setPdfError(dict?.launchAnalysis.pdf.errors.selectFile);
            setIsLoading(false);
            return;
        }

        if (!session?.user?.email) {
            toast.error("User session not found. Please log in again.");
            setIsLoading(false);
            return;
        }

        try {
            console.log('File size before submission:', selectedFile.size, 'bytes');
            // Clear any existing stored data when submitting new file
            if (!hasStoredFile) {
                localStorage.removeItem("pdfFileData");
                localStorage.removeItem("pdfPassword");
            }

            // If we have a stored file and stored data, verify password again
            if (hasStoredFile && localStorage.getItem("pdfFileData")) {
                const storedPassword = localStorage.getItem("pdfPassword");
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
                            toast.error(dict?.launchAnalysis.pdf.errors.wrongPassword || "Incorrect password");
                            setPasswordError(dict?.launchAnalysis.pdf.errors.wrongPassword || "Incorrect password");
                            setIsLoading(false);
                            return;
                        }
                    }
                }
                // Navigate to protected route
                router.push(`/${lang}/analysis/launch-analysis/personal-info`);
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
                    toast.error("PDF processing error:" + dict?.launchAnalysis.pdf.errors.processing);
                    setIsLoading(false);
                    return;
                }

                // Handle password verification
                if (data.requiresPassword) {
                    if (!password) {
                        toast.error(dict?.launchAnalysis.pdf.errors.passwordRequired || "This PDF requires a password");
                        setPasswordError(dict?.launchAnalysis.pdf.errors.passwordRequired || "This PDF requires a password");
                        setIsLoading(false);
                        return;
                    }

                    if (!data.isPasswordCorrect) {
                        toast.error(dict?.launchAnalysis.pdf.errors.wrongPassword || "Incorrect password");
                        setPasswordError(dict?.launchAnalysis.pdf.errors.wrongPassword || "Incorrect password");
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
                        localStorage.setItem("pdfFileData", fileData);

                        localStorage.setItem("pdfFileName", selectedFile.name);
                        localStorage.setItem("pdfFileSize", selectedFile.size.toString());
                        if (password) {
                            localStorage.setItem("pdfPassword", password);
                        }
                        console.log('File data and LocalStorage stored successfully');
                        // Navigate to protected route
                        router.push(`/${lang}/analysis/launch-analysis/personal-info`);
                    } catch (error) {
                        console.error('Error storing file data:', error);
                        toast.error(dict?.launchAnalysis.pdf.errors.processing + ":" + error);
                        setIsLoading(false);
                    }
                };
            } else {
                // If we get here, we have a stored file but no data - force reupload
                toast.error(dict?.launchAnalysis.pdf.errors.reupload);
                handleRemoveFile();
                setIsLoading(false);
            }
        } catch (error) {
            setIsLoading(false);
            console.error("Error processing PDF:", error);
            toast.error(dict?.launchAnalysis.pdf.errors.processing + ":2 " + error);
        }
    };

    return (
        <div className="space-y-6">
            <div className="space-y-2">
                <h1 className="text-2xl font-bold">
                    {dict?.analysis.page.launchAnalysis.title}
                </h1>
                <p className="text-muted-foreground">
                    {dict?.analysis.page.launchAnalysis.description}
                </p>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <FileText className="h-5 w-5" />
                        {dict?.launchAnalysis.pdf.title}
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
                                    id="pdf-upload"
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
                                                ? "File already uploaded"
                                                : `${(selectedFile.size / 1024 / 1024).toFixed(2)} MB`}
                                        </span>
                                        <label
                                            htmlFor="pdf-upload"
                                            className="text-xs text-muted-foreground hover:text-primary hover:font-bold transition-all duration-300 cursor-pointer"
                                        >
                                            {dict?.launchAnalysis.pdf.change}
                                        </label>
                                        <Button
                                            variant="ghost"
                                            className="absolute top-2 right-2 hover:bg-destructive hover:text-destructive-foreground transition-all duration-300"
                                            size="icon"
                                            onClick={handleRemoveFile}
                                            type="button"
                                        >
                                            <Trash2 className="h-4 w-4" />
                                        </Button>
                                    </div>
                                ) : (
                                    <label
                                        htmlFor="pdf-upload"
                                        className="flex flex-col items-center gap-2 cursor-pointer text-sm text-primary group"
                                    >
                                        <Upload className="h-8 w-8" />
                                        <span className="group-hover:font-bold transition-all duration-300">
                                            {dict?.launchAnalysis.pdf.drag}
                                        </span>
                                    </label>
                                )}
                            </div>
                            {pdfError && <p className="text-destructive text-sm">{pdfError}</p>}

                            {/* Password Input */}
                            <div className="space-y-2">
                                <div className="flex flex-col">
                                    <Label htmlFor="password">
                                        {dict?.launchAnalysis.pdf.passwordLabel}
                                    </Label>
                                    <p className="text-sm text-muted-foreground">
                                        {dict?.launchAnalysis.pdf.passwordDescription}
                                    </p>
                                </div>
                                <div className="relative">
                                    <Input
                                        id="password"
                                        name="password"
                                        type={showPassword ? "text" : "password"}
                                        value={password}
                                        onChange={handlePasswordChange}
                                        placeholder={dict?.launchAnalysis.pdf.passwordPlaceholder}
                                        onKeyDown={(e) => {
                                            if (e.key === 'Enter') {
                                                e.preventDefault();
                                                handleSubmit(e as unknown as React.FormEvent<HTMLFormElement>);
                                            }
                                        }}
                                    />
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="sm"
                                        className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                                        onClick={() => setShowPassword(!showPassword)}
                                    >
                                        {showPassword ? (
                                            <EyeOffIcon className="h-4 w-4" />
                                        ) : (
                                            <EyeIcon className="h-4 w-4" />
                                        )}
                                    </Button>
                                </div>
                                {passwordError && <p className="text-destructive text-sm">{passwordError}</p>}
                            </div>
                        </div>

                        <div className="flex justify-end">
                            <Button
                                type="submit"
                                disabled={isLoading}
                            >
                                {isLoading ? dict?.launchAnalysis.pdf.loading : dict?.launchAnalysis.pdf.submit}
                            </Button>
                        </div>
                    </form>
                </CardContent>
            </Card>
        </div>
    );
} 