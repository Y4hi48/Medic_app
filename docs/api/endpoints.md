# API Endpoints Documentation

AI DiagMe provides a comprehensive REST API for medical analysis, user management, payment processing, and administrative functions. All endpoints follow RESTful conventions and return JSON responses.

## External API Access

For external services and integrations, we provide a dedicated API with simplified authentication:

### External Survey Processing

```typescript
// Process survey with API key authentication
POST /api/external/survey/process
Headers: {
  "X-API-Key": "your-api-key"
}
Body: FormData {
  file: PDF file,
  profile: JSON string with patient data
}
Response: JSON analysis results only
```

**Features:**

- Simple API key authentication
- JSON-only responses (no HTML/PDF generation)
- Same AI processing pipeline as web interface
- Automatic file cleanup after processing

For detailed documentation, see [External API Documentation](./external-api.md).

## Authentication Endpoints

### NextAuth.js Integration (`/api/auth/`)

#### Core Authentication

```typescript
// NextAuth.js handlers
GET|POST /api/auth/[...nextauth]
// Handles sign-in, sign-out, callbacks, and session management

// Token verification
POST /api/auth/check-token
{
  "token": "jwt-verification-token"
}
```

#### Magic Link Authentication

```typescript
// Send magic link email
POST /api/auth/magic-link
{
  "email": "user@example.com",
  "language": "en"
}

// Verify sign-in token
POST /api/auth/verify-signin
{
  "token": "magic-link-token",
  "identifier": "user@example.com"
}
```

#### User Registration

```typescript
// Create new user account
POST /api/auth/register
{
  "email": "user@example.com",
  "name": "John Doe",
  "password": "secure-password",
  "language": "en"
}

// Set password (for magic link users)
POST /api/auth/set-password
{
  "token": "verification-token",
  "password": "new-password"
}
```

## Medical Analysis Endpoints

### Human Medical Analysis

#### Survey Management

```typescript
// Initialize new survey
POST /api/survey/initial
{
  "email": "patient@example.com",
  "language": "en",
  "personalInfo": {
    "age": "35",
    "gender": "male",
    "weight": "75",
    "height": "180"
  }
}

// Submit survey for processing
POST /api/survey/traitment
{
  "survey_id": "uuid-survey-id",
  "email": "patient@example.com",
  "age": "35",
  "sexe": "male",
  "symptomes_actuels": "Persistent headache and fatigue",
  "antecedents_medicaux": "Hypertension",
  "medicament_en_cours": "Lisinopril 10mg daily",
  "lang": "en"
}

// Check survey status
POST /api/survey/check-status
{
  "survey_id": "uuid-survey-id"
}

// Update survey data
POST /api/survey/update
{
  "survey_id": "uuid-survey-id",
  "data": {
    "symptomes_actuels": "Updated symptoms"
  }
}
```

#### Survey Operations

```typescript
// Check for ongoing surveys
POST /api/survey/check-ongoing
{
  "email": "patient@example.com"
}

// Interrupt processing
POST /api/survey/interrupt-treatment
{
  "survey_id": "uuid-survey-id"
}

// Retry failed analysis
POST /api/survey/retry-treatment
{
  "survey_id": "uuid-survey-id"
}

// Copy prompt for reuse
POST /api/survey/copy-prompt
{
  "survey_id": "uuid-survey-id",
  "target_survey_id": "new-uuid"
}
```

### Animal Medical Analysis

#### Veterinary Survey Management

```typescript
// Animal survey processing
POST /api/animal-survey/traitment
{
  "survey_id": "uuid-animal-survey-id",
  "email": "owner@example.com",
  "animal": "dog",
  "race": "Golden Retriever",
  "age": 5,
  "weight": 30,
  "symptoms": "Limping on left front leg",
  "medicalHistory": "Previous hip surgery",
  "lang": "en"
}

// Check animal survey status
POST /api/animal-survey/check-status
{
  "survey_id": "uuid-animal-survey-id"
}

// Update animal survey
POST /api/animal-survey/update
{
  "survey_id": "uuid-animal-survey-id",
  "data": {
    "symptoms": "Updated symptoms observation"
  }
}

// Check ongoing animal surveys
POST /api/animal-survey/check-ongoing
{
  "email": "owner@example.com"
}

// Animal survey payment
POST /api/animal-survey/payment
{
  "email": "owner@example.com",
  "surveyId": "uuid-animal-survey-id",
  "locale": "en-us"
}
```

## Payment System Endpoints

### Stripe Integration

#### Payment Processing

```typescript
// Create payment session
POST /api/survey/payment
{
  "email": "user@example.com",
  "surveyId": "uuid-survey-id",
  "locale": "en-us",
  "personalInfo": {
    "name": "John Doe",
    "phone": "+1234567890"
  }
}

// Verify payment completion
POST /api/survey/verify-payment
{
  "session_id": "stripe-session-id",
  "survey_id": "uuid-survey-id"
}

// Update payment status
POST /api/survey/update-payment
{
  "survey_id": "uuid-survey-id",
  "payment_status": "PAID",
  "session_id": "stripe-session-id"
}
```

## File Processing Endpoints

### PDF and Document Upload

#### File Upload Operations

```typescript
// Upload PDF for human analysis
POST /api/pdf/uploadSingleFile
Content-Type: multipart/form-data
{
  "file": File, // PDF file
  "survey_id": "uuid-survey-id"
}

// Upload PDF for animal analysis
POST /api/pdf/uploadAnimalSingleFile
Content-Type: multipart/form-data
{
  "file": File, // PDF file
  "survey_id": "uuid-animal-survey-id"
}

// Check PDF password protection
POST /api/pdf/check-password
{
  "survey_id": "uuid-survey-id",
  "password": "pdf-password"
}

// Download processed file
GET /api/pdf/download-file?survey_id=uuid-survey-id&file=result.pdf

// Get survey files status
GET /api/pdf/get-surveys-files-status?survey_id=uuid-survey-id

// Get specific survey file
GET /api/pdf/get-survey-file?survey_id=uuid-survey-id&file=analysis.pdf
```

## Communication Endpoints

### Email System

#### Email Operations

```typescript
// Send general email
POST /api/send-email
{
  "to": "recipient@example.com",
  "subject": "Email Subject",
  "templateId": "sendgrid-template-id",
  "dynamicTemplateData": {
    "name": "John Doe",
    "content": "Email content"
  }
}

// Send survey completion email
POST /api/survey/send-email
{
  "survey_id": "uuid-survey-id",
  "email": "user@example.com",
  "templateType": "completion"
}

// Send mail reminder
POST /api/survey/mail-reminder
{
  "survey_id": "uuid-survey-id",
  "reminderType": "payment_due"
}

// Get mail feedback
GET /api/survey/mail-feedback
```

## User Management Endpoints

### User Profile Operations

```typescript
// Update user profile
POST /api/user/update
{
  "name": "Updated Name",
  "email": "new-email@example.com",
  "language": "fr"
}

// Update user password
POST /api/user/update-password
{
  "currentPassword": "current-password",
  "newPassword": "new-secure-password"
}
```

## Administrative Endpoints

### Admin Dashboard

#### Dashboard Analytics

```typescript
// Get dashboard statistics
GET /api/admin/dashboard
// Returns: user counts, survey statistics, payment analytics

// Get dashboard events
GET /api/admin/dashboard/events?page=1&limit=50
// Returns: recent system events and activities
```

### AI Configuration Management

#### AI Provider Configuration

```typescript
// Get AI configurations
GET /api/admin/ai-configs?page=1&limit=10&search=openrouter

// Create AI configuration
POST /api/admin/ai-configs
{
  "providerName": "OpenRouter",
  "modelName": "anthropic/claude-3-sonnet",
  "apiKey": "sk-or-...",
  "description": "Primary medical analysis model",
  "isActive": true
}

// Update AI configuration
PUT /api/admin/ai-configs/[id]
{
  "description": "Updated description",
  "isActive": false
}

// Delete AI configuration
DELETE /api/admin/ai-configs/[id]

// Toggle AI configuration status
POST /api/admin/ai-configs/[id]/toggle
```

#### OpenRouter Specific Management

```typescript
// Get OpenRouter models
GET /api/admin/openrouter-models

// Get OpenRouter configurations
GET /api/admin/openrouter-configs

// Create OpenRouter configuration
POST /api/admin/openrouter-configs
{
  "name": "Medical Analysis Config",
  "apiKey": "sk-or-...",
  "modelRankings": [
    {
      "modelName": "anthropic/claude-3-sonnet",
      "rank": 1,
      "isActive": true
    }
  ]
}

// Update OpenRouter configuration
PUT /api/admin/openrouter-configs/[id]

// Delete OpenRouter configuration
DELETE /api/admin/openrouter-configs/[id]
```

### Prompt Management

#### Prompt Operations

```typescript
// Get prompts with filtering
GET /api/admin/prompts?type=human_analysis&language=en&page=1

// Create new prompt
POST /api/admin/prompts
{
  "type": "human_analysis",
  "language": "en",
  "name": "Medical Analysis Prompt v2.0",
  "content": "You are a medical AI assistant...",
  "isActive": true
}

// Get specific prompt
GET /api/admin/prompts/[id]

// Update prompt
PUT /api/admin/prompts/[id]
{
  "name": "Updated Prompt Name",
  "content": "Updated prompt content",
  "isActive": true
}

// Delete prompt
DELETE /api/admin/prompts/[id]
```

### Template Management

#### Template Operations

```typescript
// Get templates
GET /api/admin/templates?type=email&language=en

// Create template
POST /api/admin/templates
{
  "type": "email",
  "language": "en",
  "name": "Survey Completion Email",
  "content": "Email template content",
  "isActive": true
}

// Get specific template
GET /api/admin/templates/[id]

// Update template
PUT /api/admin/templates/[id]
{
  "name": "Updated Template Name",
  "content": "Updated template content"
}
```

### Survey Management

#### Admin Survey Operations

```typescript
// Get all surveys with filtering
GET /api/admin/surveys?status=COMPLETED&payment_status=PAID&page=1&limit=25

// Search surveys
GET /api/admin/surveys?search=john.doe@example.com

// Filter by date range
GET /api/admin/surveys?start_date=2024-01-01&end_date=2024-01-31
```

### System Monitoring

#### Queue and System Health

```typescript
// Get queue statistics
GET / api / admin / queue - stats;
// Returns: waiting, active, completed, failed, delayed job counts

// Check process status
GET / api / admin / check - process - status;
// Returns: system health indicators and service status
```

## System Health Endpoints

### Health Checks

```typescript
// System health check
GET / api / health;
// Returns: database connectivity, system status

// Detailed system analysis
GET / api / analysis / health;
// Returns: comprehensive system analysis
```

## Response Formats

### Standard Success Response

```json
{
  "success": true,
  "data": {
    // Response data
  },
  "message": "Operation completed successfully"
}
```

### Standard Error Response

```json
{
  "success": false,
  "error": "Error description",
  "code": "ERROR_CODE",
  "details": {
    // Additional error information
  }
}
```

### Pagination Response

```json
{
  "success": true,
  "data": [
    // Array of items
  ],
  "pagination": {
    "page": 1,
    "limit": 10,
    "totalItems": 150,
    "totalPages": 15,
    "hasNext": true,
    "hasPrev": false
  }
}
```

## Rate Limiting and Security

### Authentication Requirements

- **Public Endpoints**: Health checks, authentication
- **User Endpoints**: Require valid user session
- **Admin Endpoints**: Require ADMIN role

### Rate Limiting

- **General API**: 100 requests per minute per IP
- **Analysis Endpoints**: 10 requests per minute per user
- **Upload Endpoints**: 5 requests per minute per user
- **Admin Endpoints**: 200 requests per minute per admin

### Security Headers

All API responses include security headers:

- CORS configuration
- Content-Type validation
- Request size limits
- Input sanitization

This comprehensive API provides full access to AI DiagMe's medical analysis, user management, and administrative capabilities with robust security and monitoring features.
