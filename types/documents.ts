export interface DocumentItem {
  id: string;
  name: string;
  originalFilename?: string; // Added from schema for potential display
  savedFilename?: string; // Internal
  filePath?: string; // Or URL
  url?: string; // URL reference to access the file
  documentType?: string; // Use documentType instead of categoryId (maps to DocumentType enum)
  categoryId?: string; // Backward compatibility with existing schema
  fileType?: string; // e.g., 'application/pdf', 'image/jpeg'
  fileSize?: number;
  uploadDate?: string | Date; // Allow both string and Date
  metadata?: any; // Additional metadata
  // Add any other relevant document properties here
  // For example, if you want to display a thumbnail:
  // thumbnailUrl?: string;
}

export interface DocumentCategory {
  id: string; // e.g., "medical-reports", "prescriptions"
  titleKey: string; // keyof NonNullable<import('@/types/dictionary').Dictionary['user_documents_page']>;
  descriptionKey?: string; // keyof NonNullable<import('@/types/dictionary').Dictionary['user_documents_page']>;
  icon?: React.ElementType; // For UI display - Client-side components will handle actual icon instances
  items: DocumentItem[]; // Documents belonging to this category
  href?: string; // Navigation link for the category page
  storageKey: string; // For consistent folder naming and linking to fetched DocumentItem.documentType
}

// You might also want a type for what the API returns for a single document
// This often mirrors UserDocument from Prisma, but can be tailored for the frontend
export interface UserDocumentDisplay extends DocumentItem {
  userId: string;
  documentType: string; // Use documentType instead of categoryId
  // uploadDate will be a Date object from Prisma, but often stringified for transfer or display
}
