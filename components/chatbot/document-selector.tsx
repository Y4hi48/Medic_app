import React, { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { Search, FileText, Image, File, Loader2 } from 'lucide-react';
import { useSession } from 'next-auth/react';
import { toast } from 'sonner';

interface DocumentItem {
  id: string;
  originalFilename: string;
  categoryId: string;
  fileType: string;
  fileSize: number;
  uploadDate: string;
  filePath: string;
}

interface DocumentSelectorProps {
  isOpen: boolean;
  onClose: () => void;
  onDocumentSelect: (documentId: string, documentName: string, filePath: string, fileType: string) => void;
}

const CATEGORY_LABELS: Record<string, string> = {
  'medical-reports': 'Medical Reports',
  'prescriptions': 'Prescriptions',
  'medical-imaging': 'Medical Imaging',
  'lab-results': 'Lab Results',
  'medical-certificates': 'Medical Certificates',
  'medical-bills': 'Medical Bills',
  'immunization-records': 'Immunization Records',
  'referral-letters': 'Referral Letters',
  'other-documents': 'Other Documents'
};

const getFileIcon = (fileType: string) => {
  if (fileType.startsWith('image/')) return Image;
  if (fileType === 'application/pdf') return FileText;
  return File;
};

const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

const formatDate = (dateString: string): string => {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
};

export function DocumentSelector({ isOpen, onClose, onDocumentSelect }: DocumentSelectorProps) {
  const { data: session } = useSession();
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [filteredDocuments, setFilteredDocuments] = useState<DocumentItem[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(false);

  const fetchDocuments = useCallback(async () => {
    if (!session?.user?.id) return;

    setLoading(true);
    try {
      const response = await fetch(`/api/documents/upload?userId=${session.user.id}`);
      if (!response.ok) {
        throw new Error('Failed to fetch documents');
      }
      
      const result = await response.json();
      if (result.success) {
        console.log('Documents fetched:', result.documents);
        // Check if filePath is present in the documents
        result.documents.forEach((doc: DocumentItem, index: number) => {
          console.log(`Document ${index}:`, {
            id: doc.id,
            name: doc.originalFilename,
            filePath: doc.filePath,
            fileType: doc.fileType
          });
        });
        setDocuments(result.documents);
      } else {
        throw new Error(result.error || 'Failed to fetch documents');
      }
    } catch (error) {
      console.error('Error fetching documents:', error);
      toast.error('Failed to load documents');
    } finally {
      setLoading(false);
    }
  }, [session?.user?.id]);

  // Fetch user's documents
  useEffect(() => {
    if (isOpen && session?.user?.id) {
      fetchDocuments();
    }
  }, [isOpen, session?.user?.id, fetchDocuments]);

  // Filter documents based on search term
  useEffect(() => {
    if (searchTerm.trim() === '') {
      setFilteredDocuments(documents);
    } else {
      const filtered = documents.filter(doc =>
        doc.originalFilename.toLowerCase().includes(searchTerm.toLowerCase()) ||
        CATEGORY_LABELS[doc.categoryId]?.toLowerCase().includes(searchTerm.toLowerCase())
      );
      setFilteredDocuments(filtered);
    }
  }, [documents, searchTerm]);

  const handleDocumentSelect = async (document: DocumentItem) => {
    // Add debugging for document selection
    console.log('Document selected:', {
      id: document.id,
      name: document.originalFilename,
      filePath: document.filePath,
      fileType: document.fileType
    });
    
    // Check if filePath is undefined
    if (!document.filePath) {
      console.error('Document filePath is undefined!', document);
      toast.error('Document file path is missing. Please re-upload the document.');
      return;
    }
    
    // Simply pass the document information without extraction
    onDocumentSelect(document.id, document.originalFilename, document.filePath, document.fileType);
    toast.success(`Selected document: ${document.originalFilename}`);
    onClose();
  };

  const handleClose = () => {
    setSearchTerm('');
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl max-h-[80vh]">
        <DialogHeader>
          <DialogTitle>Select a Document to Analyze</DialogTitle>
          <p className="text-sm text-muted-foreground mt-2">
            Choose a document to analyze with the AI chatbot. 
            Supported formats: PDF, DOCX, Text files, and Images (JPG, PNG, etc.)
          </p>
        </DialogHeader>
        
        <div className="space-y-4">
          {/* Search bar */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Search documents..."
              className="pl-10"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          {/* Loading state */}
          {loading && (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin" />
              <span className="ml-2">Loading documents...</span>
            </div>
          )}

          {/* Documents list */}
          {!loading && (
            <ScrollArea className="h-[400px]">
              <div className="space-y-2">
                {filteredDocuments.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    {documents.length === 0 ? (
                      <div>
                        <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
                        <p>No documents uploaded yet.</p>
                        <p className="text-sm">Upload documents first to analyze them with the chatbot.</p>
                      </div>
                    ) : (
                      <div>
                        <Search className="h-12 w-12 mx-auto mb-4 opacity-50" />
                        <p>No documents found matching your search.</p>
                      </div>
                    )}
                  </div>
                ) : (
                  filteredDocuments.map((document) => {
                    const FileIcon = getFileIcon(document.fileType);
                    
                    return (
                      <Card
                        key={document.id}
                        className="cursor-pointer transition-all hover:shadow-md"
                        onClick={() => handleDocumentSelect(document)}
                      >
                        <CardContent className="p-4">
                          <div className="flex items-start space-x-3">
                            <div className="flex-shrink-0">
                              <FileIcon className="h-6 w-6 text-muted-foreground" />
                            </div>
                            
                            <div className="flex-1 min-w-0">
                              <div className="flex items-start justify-between">
                                <div className="flex-1 min-w-0">
                                  <h4 className="text-sm font-medium text-foreground truncate">
                                    {document.originalFilename}
                                  </h4>
                                  <div className="flex items-center space-x-2 mt-1">
                                    <Badge variant="secondary" className="text-xs">
                                      {CATEGORY_LABELS[document.categoryId] || document.categoryId}
                                    </Badge>
                                    <span className="text-xs text-muted-foreground">
                                      {formatFileSize(document.fileSize)}
                                    </span>
                                  </div>
                                  <p className="text-xs text-muted-foreground mt-1">
                                    Uploaded {formatDate(document.uploadDate)}
                                  </p>
                                </div>
                              </div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })
                )}
              </div>
            </ScrollArea>
          )}

          {/* Footer */}
          <div className="flex justify-between items-center pt-4 border-t">
            <p className="text-xs text-muted-foreground">
              Click on a document to analyze it with the chatbot
            </p>
            <Button variant="outline" onClick={handleClose}>
              Cancel
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
