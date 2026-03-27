# AI DiagMe - Project Overview

AI DiagMe is a comprehensive AI-powered medical diagnostic platform that provides preliminary medical guidance for both humans and animals. The platform combines advanced AI models with secure document processing to deliver personalized health assessments.

## Core Features

### 🩺 Medical Analysis System

- **Human Diagnostic Analysis**: Comprehensive questionnaire covering symptoms, medical history, lifestyle factors
- **Veterinary Analysis**: Specialized diagnostic tool for animals with species-specific parameters
- **PDF Document Analysis**: AI-powered analysis of medical documents, test results, and reports
- **Real-time Processing**: Background processing with live status updates
- **Multi-provider AI**: Fallback system using OpenRouter, Claude, and Gemini models

### 👨‍⚕️ AI Provider Management

- **Dynamic AI Configuration**: Switch between different AI providers seamlessly
- **Model Ranking System**: Automatic fallback to backup models if primary fails
- **OpenRouter Integration**: Access to 50+ AI models with intelligent routing
- **Custom Prompt Management**: Version-controlled prompts for different analysis types
- **Performance Monitoring**: Track AI provider response times and success rates

### 📄 Document Processing

- **PDF Upload & Analysis**: Secure file handling with password protection
- **Image Conversion**: PDF to image conversion for visual analysis
- **Medical Document Recognition**: Specialized processing for lab results, reports, imaging
- **File Organization**: Structured storage by analysis type and user

### 💳 Payment & Subscription

- **Stripe Integration**: Secure payment processing
- **Multi-currency Support**: Automatic pricing based on user location
- **Promotion Codes**: Support for discount codes and special offers
- **Payment Verification**: Automated payment status tracking
- **Refund Management**: Built-in refund processing capabilities

### 📧 Communication System

- **Email Queue Processing**: BullMQ-based email system
- **Automated Reminders**: Smart reminder system for incomplete analyses
- **Feedback Collection**: Post-analysis feedback requests
- **Multi-language Templates**: Email templates in 5 languages
- **Delivery Tracking**: Monitor email delivery success rates

### 🌐 Multi-language Support

- **5 Languages**: English, French, Spanish, Italian, Portuguese
- **Dynamic Content**: Language-specific prompts and email templates
- **Localized UI**: Complete interface translation
- **Regional Pricing**: Currency and pricing adapted to user location

### 🔐 Security & Authentication

- **NextAuth.js Integration**: Secure authentication system
- **Role-based Access**: Admin, user, and guest roles
- **Magic Link Authentication**: Passwordless login option
- **Data Encryption**: Encrypted storage for sensitive information
- **Session Management**: Secure session handling with automatic expiration

### 📊 Admin Dashboard

- **Analytics Overview**: User statistics, survey completion rates
- **User Management**: View, edit, and manage user accounts
- **AI Configuration**: Manage AI providers and model settings
- **Prompt Management**: Create and version control analysis prompts
- **Queue Monitoring**: Real-time job queue statistics
- **System Health**: Monitor application performance and errors

### 👤 User Dashboard Features

- **Analysis History**: View past diagnostic reports
- **Document Management**: Organize uploaded medical documents
- **Health Chatbot**: AI-powered health questions and guidance
- **Virtual Coach**: Personalized health recommendations
- **Personality Tests**: Psychological assessment tools
- **Teleconsultation**: Integration for remote medical consultations
- **Connected Objects**: IoT device data integration
- **Radiography**: Medical imaging analysis tools
- **Premium Features**: Advanced analysis options

## Technical Architecture

### Backend Infrastructure

- **Next.js 15**: Modern React framework with App Router
- **Prisma ORM**: Type-safe database operations
- **PostgreSQL**: Primary database for user data and analyses
- **Redis & BullMQ**: Job queue system for background processing
- **Python Scripts**: AI processing and document analysis

### AI Processing Pipeline

1. **Document Upload**: Secure file handling with validation
2. **Pre-processing**: PDF conversion, text extraction, image processing
3. **AI Analysis**: Multiple provider fallback system
4. **Post-processing**: Result formatting and storage
5. **Notification**: Email delivery with queue management

### File Processing System

- **Upload Management**: Organized file structure by analysis type
- **Security**: File validation, password protection, secure storage
- **Processing**: Background conversion and analysis
- **Cleanup**: Automatic temporary file removal

### Email System Architecture

- **Queue-based Processing**: BullMQ job scheduling
- **Template Management**: Multi-language email templates
- **Delivery Tracking**: Monitor success/failure rates
- **Retry Logic**: Automatic retry for failed deliveries
- **Analytics**: Email campaign performance metrics

## Database Schema

### Core Tables

- **Users**: Authentication and profile information
- **Surveys**: Human diagnostic analyses
- **AnimalSurveys**: Veterinary diagnostic analyses
- **AIProviderConfig**: AI model configurations
- **Prompts**: Versioned analysis prompts
- **ConfigValues**: Multi-language configuration
- **EmailJobs**: Queue job tracking

### Security Features

- **Encrypted Fields**: Sensitive data encryption at rest
- **Audit Logs**: Track all data modifications
- **Role Permissions**: Granular access control
- **Data Retention**: Automated cleanup policies

## API Endpoints

### Public APIs

- `POST /api/auth/*` - Authentication endpoints
- `GET /api/health` - System health check
- `POST /api/survey/initial` - Start new analysis

### Protected APIs

- `POST /api/survey/traitment` - Process medical analysis
- `POST /api/animal-survey/traitment` - Process veterinary analysis
- `POST /api/survey/payment` - Handle payments
- `POST /api/pdf/uploadSingleFile` - File upload

### Admin APIs

- `GET /api/admin/dashboard` - Dashboard statistics
- `GET|POST /api/admin/ai-configs` - AI configuration management
- `GET|POST /api/admin/prompts` - Prompt management
- `GET /api/admin/queue-stats` - Queue monitoring

## Performance Features

### Optimization

- **Background Processing**: Non-blocking analysis processing
- **Caching**: Redis caching for frequently accessed data
- **Database Optimization**: Indexed queries and connection pooling
- **File Compression**: Optimized file storage and transfer

### Monitoring

- **Winston Logging**: Comprehensive application logging
- **Error Tracking**: Structured error handling and reporting
- **Performance Metrics**: Response time and throughput monitoring
- **Queue Statistics**: Real-time job processing metrics

## Development Workflow

### Environment Setup

1. **Dependencies**: pnpm for package management
2. **Database**: PostgreSQL with Prisma migrations
3. **Redis**: Background job processing
4. **Python Environment**: Virtual environment for AI scripts
5. **Environment Variables**: Comprehensive .env configuration

### Deployment Architecture

- **PM2 Process Management**: Multi-process deployment
- **Web Server**: Next.js application server
- **Background Workers**: Email and analysis processing
- **Database**: PostgreSQL with connection pooling
- **File Storage**: Organized uploads directory structure

This architecture provides a robust, scalable platform for AI-powered medical diagnostics with comprehensive security, multi-language support, and advanced administrative capabilities for the AI DiagMe platform.
