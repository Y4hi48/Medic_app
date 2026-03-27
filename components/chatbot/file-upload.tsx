import React, { useState, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Upload, X, FileText, CheckCircle, AlertCircle, Loader2 } from 'lucide-react';
import { useSession } from 'next-auth/react';

const DOCUMENT_TYPES = {
  'MEDICAL_REPORTS': 'Medical Reports',
  'PRESCRIPTIONS': 'Prescriptions', 
  'MEDICAL_IMAGING': 'Medical Imaging',
  'LAB_RESULTS': 'Lab Results',
  'MEDICAL_CERTIFICATES': 'Medical Certificates',
  'MEDICAL_BILLS': 'Medical Bills',
  'IMMUNIZATION_RECORDS': 'Immunization Records',
  'REFERRAL_LETTERS': 'Referral Letters',
  'OTHER_DOCUMENTS': 'Other Documents'
} as const;

type DocumentType = keyof typeof DOCUMENT_TYPES;

interface FileUploadProps {
  onUploadComplete?: (fileId: string, fileName: string, documentType: DocumentType) => void;
  onClose?: () => void;
}

interface UploadState {
  isUploading: boolean;
  error: string | null;
  success: boolean;
  message: string | null;
}

export function FileUpload({ onUploadComplete, onClose }: FileUploadProps) {
  const { data: session } = useSession();
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [documentType, setDocumentType] = useState<DocumentType>('OTHER_DOCUMENTS');
  const [displayName, setDisplayName] = useState('');
  const [uploadState, setUploadState] = useState<UploadState>({
    isUploading: false,
    error: null,
    success: false,
    message: null
  });
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      setDisplayName(file.name);
      setUploadState({ isUploading: false, error: null, success: false, message: null });
    }
  };

  const handleUpload = async () => {
    if (!selectedFile || !session?.user?.id) {
      setUploadState({
        isUploading: false,
        error: 'Please select a file and ensure you are logged in',
        success: false,
        message: null
      });
      return;
    }

    setUploadState({ isUploading: true, error: null, success: false, message: null });

    try {
      const formData = new FormData();
      formData.append('file', selectedFile);
      formData.append('documentType', documentType);
      formData.append('displayName', displayName);
      formData.append('userId', session.user.id);

      const response = await fetch('/api/documents/upload', {
        method: 'POST',
        body: formData,
      });

      const result = await response.json();

      if (result.success) {
        setUploadState({
          isUploading: false,
          error: null,
          success: true,
          message: result.message
        });

        // Call the completion callback
        if (onUploadComplete) {
          onUploadComplete(result.fileId, result.fileName, documentType);
        }

        // Reset form after successful upload
        setTimeout(() => {
          setSelectedFile(null);
          setDisplayName('');
          setDocumentType('OTHER_DOCUMENTS');
          if (fileInputRef.current) {
            fileInputRef.current.value = '';
          }
          if (onClose) {
            onClose();
          }
        }, 2000);

      } else {
        setUploadState({
          isUploading: false,
          error: result.error || 'Upload failed',
          success: false,
          message: null
        });
      }

    } catch (error) {
      console.error('Upload error:', error);
      setUploadState({
        isUploading: false,
        error: 'Network error occurred during upload',
        success: false,
        message: null
      });
    }
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <Card className="w-full max-w-md mx-auto">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg flex items-center gap-2">
            <Upload className="h-5 w-5" />
            Upload Document
          </CardTitle>
          {onClose && (
            <Button variant="ghost" size="sm" onClick={onClose} className="h-8 w-8 p-0">
              <X className="h-4 w-4" />
            </Button>
          )}
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* File Selection */}
        <div className="space-y-2">
          <Label htmlFor="file-upload">Select File</Label>
          <div className="flex items-center gap-2">
            <Input
              id="file-upload"
              type="file"
              ref={fileInputRef}
              onChange={handleFileSelect}
              accept=".pdf,.jpg,.jpeg,.png,.gif,.webp,.doc,.docx,.txt"
              disabled={uploadState.isUploading}
              className="flex-1"
            />
          </div>
          <p className="text-xs text-muted-foreground">
            Supported: PDF, Images, Word documents, Text files (Max 10MB)
          </p>
        </div>

        {/* Selected File Info */}
        {selectedFile && (
          <div className="p-3 bg-muted rounded-lg">
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-muted-foreground" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{selectedFile.name}</p>
                <p className="text-xs text-muted-foreground">
                  {formatFileSize(selectedFile.size)} • {selectedFile.type}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Display Name */}
        <div className="space-y-2">
          <Label htmlFor="display-name">Document Name</Label>
          <Input
            id="display-name"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder="Enter a name for this document"
            disabled={uploadState.isUploading}
          />
        </div>

        {/* Document Type Selection */}
        <div className="space-y-2">
          <Label htmlFor="document-type">Document Type</Label>
          <Select 
            value={documentType} 
            onValueChange={(value: DocumentType) => setDocumentType(value)}
            disabled={uploadState.isUploading}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select document type" />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(DOCUMENT_TYPES).map(([key, label]) => (
                <SelectItem key={key} value={key}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Status Messages */}
        {uploadState.error && (
          <div className="flex items-center gap-2 text-sm text-red-600 bg-red-50 p-3 rounded-lg">
            <AlertCircle className="h-4 w-4" />
            {uploadState.error}
          </div>
        )}

        {uploadState.success && uploadState.message && (
          <div className="flex items-center gap-2 text-sm text-green-600 bg-green-50 p-3 rounded-lg">
            <CheckCircle className="h-4 w-4" />
            {uploadState.message}
          </div>
        )}

        {/* Upload Button */}
        <Button 
          onClick={handleUpload}
          disabled={!selectedFile || !displayName.trim() || uploadState.isUploading}
          className="w-full"
        >
          {uploadState.isUploading ? (
            <>
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              Uploading...
            </>
          ) : (
            <>
              <Upload className="h-4 w-4 mr-2" />
              Upload Document
            </>
          )}
        </Button>
      </CardContent>
    </Card>
  );
}
