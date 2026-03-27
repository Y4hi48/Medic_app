import React, { useState, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Upload, X, FileText, CheckCircle, AlertCircle, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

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

interface DocumentUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  userId: string;
  onUploadComplete?: () => void;
}

interface UploadState {
  isUploading: boolean;
  error: string | null;
  success: boolean;
  message: string | null;
}

export function DocumentUploadModal({ isOpen, onClose, userId, onUploadComplete }: DocumentUploadModalProps) {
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

  const handleRemoveFile = () => {
    setSelectedFile(null);
    setDisplayName('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const handleUpload = async () => {
    if (!selectedFile || !userId) {
      setUploadState({ 
        isUploading: false, 
        error: 'Please select a file and ensure you are logged in.', 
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
      formData.append('userId', userId);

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
        
        toast.success('File uploaded successfully!');
        
        // Reset form
        setSelectedFile(null);
        setDisplayName('');
        setDocumentType('OTHER_DOCUMENTS');
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }

        // Call completion callback
        if (onUploadComplete) {
          onUploadComplete();
        }

        // Close modal after a brief delay
        setTimeout(() => {
          onClose();
        }, 1500);
      } else {
        setUploadState({
          isUploading: false,
          error: result.error || 'Upload failed',
          success: false,
          message: null
        });
        toast.error(result.error || 'Upload failed');
      }
    } catch (error) {
      console.error('Upload error:', error);
      setUploadState({
        isUploading: false,
        error: 'An unexpected error occurred',
        success: false,
        message: null
      });
      toast.error('An unexpected error occurred');
    }
  };

  const handleClose = () => {
    if (!uploadState.isUploading) {
      setSelectedFile(null);
      setDisplayName('');
      setDocumentType('OTHER_DOCUMENTS');
      setUploadState({ isUploading: false, error: null, success: false, message: null });
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      onClose();
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Upload Health Document</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4">
          {/* File selection */}
          <div className="space-y-2">
            <Label htmlFor="file-upload">Select File</Label>
            <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-gray-400 transition-colors">
              {selectedFile ? (
                <div className="space-y-2">
                  <FileText className="mx-auto h-8 w-8 text-green-600" />
                  <div className="text-sm font-medium">{selectedFile.name}</div>
                  <div className="text-xs text-gray-500">{formatFileSize(selectedFile.size)}</div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleRemoveFile}
                    className="mt-2"
                  >
                    <X className="h-4 w-4 mr-1" />
                    Remove
                  </Button>
                </div>
              ) : (
                <div className="space-y-2">
                  <Upload className="mx-auto h-8 w-8 text-gray-400" />
                  <div className="text-sm text-gray-600">
                    Click to upload or drag and drop
                  </div>
                  <div className="text-xs text-gray-500">
                    PDF, JPG, PNG, DOC, DOCX (max 10MB)
                  </div>
                </div>
              )}
              <input
                ref={fileInputRef}
                id="file-upload"
                type="file"
                className="sr-only"
                accept=".pdf,.jpg,.jpeg,.png,.gif,.webp,.doc,.docx,.txt"
                onChange={handleFileSelect}
              />
              {!selectedFile && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => fileInputRef.current?.click()}
                  className="mt-2"
                >
                  Choose File
                </Button>
              )}
            </div>
          </div>

          {/* Document type selection */}
          <div className="space-y-2">
            <Label htmlFor="document-type">Document Type</Label>
            <Select value={documentType} onValueChange={(value: DocumentType) => setDocumentType(value)}>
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

          {/* Display name */}
          <div className="space-y-2">
            <Label htmlFor="display-name">Document Name (Optional)</Label>
            <Input
              id="display-name"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Custom name for this document"
            />
          </div>

          {/* Status messages */}
          {uploadState.error && (
            <div className="flex items-center space-x-2 text-red-600 text-sm">
              <AlertCircle className="h-4 w-4" />
              <span>{uploadState.error}</span>
            </div>
          )}

          {uploadState.success && (
            <div className="flex items-center space-x-2 text-green-600 text-sm">
              <CheckCircle className="h-4 w-4" />
              <span>{uploadState.message}</span>
            </div>
          )}

          {/* Action buttons */}
          <div className="flex justify-end space-x-2 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={handleClose}
              disabled={uploadState.isUploading}
            >
              Cancel
            </Button>
            <Button
              onClick={handleUpload}
              disabled={!selectedFile || uploadState.isUploading}
            >
              {uploadState.isUploading ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Uploading...
                </>
              ) : (
                <>
                  <Upload className="h-4 w-4 mr-2" />
                  Upload
                </>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
