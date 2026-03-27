# PDF Processing System Documentation

AI DiagMe includes a sophisticated PDF processing system for handling medical documents, test results, and other health-related files. This system provides secure upload, password protection, text extraction, and AI-powered analysis capabilities.

## System Requirements

### Poppler Utils Dependency

The PDF processing system requires **poppler-utils** to be installed on the server. This is a critical dependency that enables:

- PDF metadata extraction and validation
- Password-protected PDF handling
- PDF to image conversion for AI analysis
- Text extraction from medical documents

### Installation

#### Ubuntu/Debian

```bash
sudo apt update
sudo apt-get install -y poppler-utils tesseract-ocr

# Verify installation
pdfinfo --version
pdftoppm --version
tesseract --version
```

#### macOS

```bash
brew install poppler tesseract

# Verify installation
pdfinfo --version
pdftoppm --version
tesseract --version
```

#### Windows

```bash
# With chocolatey
choco install poppler tesseract

# With conda
conda install -c conda-forge poppler tesseract

# Verify installation
pdfinfo --version
pdftoppm --version
tesseract --version
```

### System Tools Used

| Tool          | Purpose                           | Used In                   | Package       |
| ------------- | --------------------------------- | ------------------------- | ------------- |
| `pdfinfo`     | PDF metadata and encryption check | Password verification API | poppler-utils |
| `pdftoppm`    | PDF to image conversion           | AI visual analysis        | poppler-utils |
| `pdftotext`   | Text extraction                   | Document content analysis | poppler-utils |
| `pdfseparate` | Page extraction                   | Document processing       | poppler-utils |
| `tesseract`   | OCR text extraction from images   | Medical document OCR      | tesseract-ocr |

## API Endpoints

### 1. Upload Single File

**Endpoint**: `POST /api/pdf/uploadSingleFile`

Securely upload PDF files to the system with organized storage.

```bash
curl -X POST http://localhost:3000/api/pdf/uploadSingleFile \
  -F "file=@medical-report.pdf"
```

**Features**:

- Automatic directory creation
- File validation and security checks
- Organized storage by analysis type (patient/animal)
- Support for files up to 20MB

### 2. Check Password Protection

**Endpoint**: `POST /api/pdf/check-password`

Verify PDF encryption status and password validity.

```bash
curl -X POST http://localhost:3000/api/pdf/check-password \
  -F "file=@encrypted-report.pdf" \
  -F "password=secret123"
```

**Response Examples**:

```json
// PDF not encrypted
{
  "requiresPassword": false
}

// PDF encrypted, correct password
{
  "requiresPassword": true,
  "isPasswordCorrect": true
}

// PDF encrypted, wrong password
{
  "requiresPassword": true,
  "isPasswordCorrect": false
}
```

**Implementation Details**:

```typescript
// Uses pdfinfo command to check encryption
const { stderr } = await execAsync(`pdfinfo "${tempFilePath}"`);
if (!stderr.includes("Encrypted")) {
  return { requiresPassword: false };
}

// Verify password with pdfinfo
await execAsync(`pdfinfo -upw "${password}" "${tempFilePath}"`);
```

### 3. Download File

**Endpoint**: `GET /api/pdf/download-file?uuid={surveyId}`

Download processed analysis results or original files.

```bash
curl -O http://localhost:3000/api/pdf/download-file?uuid=abc123
```

**Features**:

- Support for legacy and new file structures
- Automatic path detection
- Secure file serving with proper headers

### 4. Get Survey File

**Endpoint**: `GET /api/pdf/get-survey-file?surveyId={id}&type={original|result}`

Retrieve specific survey files with password support.

```bash
# Get original uploaded file
curl http://localhost:3000/api/pdf/get-survey-file?surveyId=abc123&type=original

# Get analysis result file
curl http://localhost:3000/api/pdf/get-survey-file?surveyId=abc123&type=result
```

**Features**:

- Password included in custom header if available
- Support for both patient and animal analysis
- Fallback to legacy file structures

### 5. Check Files Status

**Endpoint**: `POST /api/pdf/get-surveys-files-status`

Bulk check availability of analysis result files.

```bash
curl -X POST http://localhost:3000/api/pdf/get-surveys-files-status \
  -H "Content-Type: application/json" \
  -d '{"surveyIds": ["abc123", "def456", "ghi789"]}'
```

**Response**:

```json
{
  "abc123": { "hasResult": true },
  "def456": { "hasResult": false },
  "ghi789": { "hasResult": true }
}
```

## File Organization Structure

### Storage Hierarchy

```
uploads/
├── patientAnalysis/          # Human medical analysis
│   └── {survey_id}/
│       ├── {survey_id}.pdf   # Original uploaded file
│       └── result/
│           └── {survey_id}.pdf  # Generated analysis report
├── animalAnalysis/           # Veterinary analysis
│   └── {survey_id}/
│       ├── {survey_id}.pdf
│       └── result/
│           └── {survey_id}.pdf
└── temp/                     # Temporary processing files
    └── temp-{uuid}.pdf
```

### Legacy Support

The system maintains backward compatibility with legacy file structures:

```
uploads/
└── {survey_id}/              # Legacy structure
    ├── {survey_id}.pdf
    └── result/
        └── {survey_id}.pdf
```

## PDF Processing Pipeline

### 1. Upload and Validation

```typescript
// File validation pipeline
1. Check file type (must be PDF)
2. Validate file size (max 20MB)
3. Create secure temp file with UUID
4. Scan for malware/security issues
5. Store in organized directory structure
```

### 2. Password Handling

```typescript
// Password verification flow
1. Check if PDF is encrypted using pdfinfo
2. If encrypted and no password provided → request password
3. If password provided → verify with pdfinfo -upw
4. Store password securely for later processing
5. Provide feedback on password validity
```

### 3. Content Extraction

```python
# Python processing pipeline
1. PDF text extraction using pdfplumber
2. Table extraction from PDF pages
3. Image conversion using pdf2image
4. OCR processing for scanned documents
5. Medical content recognition
6. Data anonymization and cleanup
```

### 4. AI Analysis Integration

```python
# AI processing flow
1. Extract structured text and tables
2. Convert pages to images for visual analysis
3. Combine text and visual data
4. Send to AI providers (OpenRouter, Claude, Gemini)
5. Process AI response and generate report
6. Save analysis results as new PDF
```

## Security Features

### File Security

- **Secure Upload**: Files stored in protected directories
- **Temporary Files**: Automatic cleanup of temp files
- **File Validation**: MIME type and content validation
- **Size Limits**: Configurable file size restrictions
- **Password Protection**: Secure handling of PDF passwords

### Data Privacy

- **Name Anonymization**: Personal names replaced in extracted text
- **Temporary Storage**: Processing files automatically deleted
- **Encrypted Storage**: Sensitive data encrypted at rest
- **Access Control**: Role-based file access permissions

## Troubleshooting

### Common Issues

#### System Dependencies Not Installed

**Error**: `pdfinfo: command not found` or `tesseract: command not found`

**Solution**:

```bash
# Ubuntu/Debian
sudo apt-get install -y poppler-utils tesseract-ocr

# macOS
brew install poppler tesseract

# Test installation
pdfinfo --version
tesseract --version
```

#### PDF Processing Failures

**Error**: PDF processing or password checking fails

**Debug Steps**:

```bash
# Test poppler tools directly
pdfinfo /path/to/test.pdf
pdftoppm -png /path/to/test.pdf output

# Check API logs
tail -f logs/application.log | grep -i pdf

# Test API endpoint
curl -X POST http://localhost:3000/api/pdf/check-password \
  -F "file=@test.pdf" \
  -F "password=testpass"
```

#### File Not Found Errors

**Error**: Survey file not found

**Debug Steps**:

```bash
# Check file structure
ls -la uploads/patientAnalysis/{survey_id}/
ls -la uploads/animalAnalysis/{survey_id}/
ls -la uploads/{survey_id}/  # Legacy structure

# Check database for file info
# Query Survey or AnimalSurvey tables for file paths
```

#### Permission Issues

**Error**: File permission denied

**Solution**:

```bash
# Fix upload directory permissions
sudo chown -R www-data:www-data uploads/
sudo chmod -R 755 uploads/

# For development
sudo chown -R $USER:$USER uploads/
chmod -R 755 uploads/
```

## Performance Optimization

### File Processing

- **Async Processing**: Background PDF processing
- **Queue Management**: BullMQ job queue for large files
- **Caching**: Processed text cached for reuse
- **Cleanup**: Automatic temporary file removal

### Storage Optimization

- **Compression**: PDF compression for storage efficiency
- **Archival**: Automatic old file archival
- **CDN Integration**: Optional CDN for file serving
- **Backup**: Regular backup of critical files

## Monitoring and Logs

### Error Tracking

- **PDF Processing Errors**: Poppler command failures
- **File Upload Issues**: Size, type, security errors
- **Password Failures**: Invalid or missing passwords
- **AI Processing Errors**: Analysis pipeline failures

### Performance Metrics

- **Processing Times**: PDF to text/image conversion times
- **File Sizes**: Upload and processed file statistics
- **Success Rates**: PDF processing success/failure rates
- **Queue Status**: Background job processing metrics

### Log Examples

```bash
# Successful PDF processing
[INFO] PDF processing completed: survey_id=abc123, size=2.5MB, pages=15

# Password verification
[INFO] PDF password verified: survey_id=abc123, encrypted=true

# Processing error
[ERROR] PDF processing failed: survey_id=abc123, error=pdfinfo command failed
```

This PDF processing system provides robust, secure, and scalable document handling capabilities essential for medical document analysis in the AI DiagMe platform.
