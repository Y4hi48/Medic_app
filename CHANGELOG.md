# Changelog

All notable changes to AI DiagMe will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- **Multi-language Support**: English, French, Spanish, Italian, Portuguese
- **Animal Analysis Feature**: Veterinary diagnostic assistance
- **Admin Dashboard**: Comprehensive analytics and user management
- **Payment System**: Stripe integration with multi-currency support
- **Email Templates**: Localized email content for different languages
- **User Management**: Role-based access control (USER/ADMIN)
- **Document Analysis**: PDF upload and processing capabilities
- **Protected Survey Flow**: New authenticated user survey experience at `/analysis/launch-analysis/`
  - Duplicated existing launch-analysis flow for protected environment
  - Consistent design system matching protected dashboard UI
  - User session integration with pre-populated data
  - Professional card-based layout with meaningful icons
  - Enhanced user experience for logged-in users
- **Survey Design System**: Unified visual design across all protected survey steps
  - 📋 Step 1: ClipboardList icon + Basic Information (reason, gender)
  - 👤 Step 2: User icon + Physical Information (age, height, weight)
  - ❤️ Step 3: Heart icon + Lifestyle Information (smoking, alcohol)
  - 🏃 Step 4: Activity icon + Activity & Diet Information
  - 📄 Step 5: FileText icon + Medical History
  - 🩺 Step 6: Stethoscope icon + Current Health Status (medications, symptoms, allergies)
  - ✅ Success: CheckCircle icon + Survey Summary
- High-performance BullMQ email queue system
- Redis-based job processing
- Automated payment reminder emails
- Feedback collection system
- Initial confirmation email (`email_template_commande`) restored after survey submission
- EmailTask database logging for all direct emails (commande, download)
- New EmailTaskType enum values: `SURVEY_COMMANDE`, `SURVEY_DOWNLOAD`
- Queue Statistics API: Real-time monitoring of email queue performance
- 99.3% reduction in database queries for email processing
- **Real-time Email Status Updates**: Dashboard email columns now update automatically via Server-Sent Events
- Email status change events for all email lifecycle stages (scheduled, sent, failed, cancelled)
- **Smart Feedback Email Scheduling**: Prevents duplicate feedback emails and ensures single feedback per survey
- **Retry Treatment Email Fix**: No emails sent during retry treatment, feedback only scheduled after manual admin approval
- **PDF Processing Documentation**: Comprehensive documentation for poppler-utils dependency and PDF system
  - System requirements and installation instructions for Ubuntu/Debian, macOS, and Windows
  - Complete API endpoint documentation with examples
  - File organization structure and processing pipeline details
  - Security features and troubleshooting guides
  - Performance optimization and monitoring guidelines
- **README Updates**: Enhanced README with comprehensive setup instructions
  - Added Python virtual environment setup requirements
  - Documented poppler-utils and tesseract-ocr dependencies prominently
  - Structured quick start with system dependencies
  - Added system requirements section
  - Updated tech stack with AI and document processing tools

### Features

#### 🏥 Medical Analysis

- Human medical diagnosis with AI-powered analysis
- Animal medical diagnosis for veterinary assistance
- Multi-step survey system for comprehensive data collection
- PDF document analysis and processing
- Symptom analysis with detailed recommendations

#### 💳 Payment & Billing

- Stripe payment integration
- Multi-currency support (EUR, USD)
- Automatic currency detection based on user location
- Payment status tracking and verification
- Promotional code support
- Automated payment reminder system

#### 📧 Email System

- BullMQ-based high-performance email queue
- Automated payment reminders (10 minutes after unpaid survey)
- Feedback collection emails (24 hours after completion)
- SendGrid integration for reliable email delivery
- Multi-language email templates
- Email queue statistics and monitoring

#### 🌍 Internationalization

- Support for 5 languages: EN, FR, ES, IT, PT
- Localized content and pricing
- Dynamic language switching
- Region-specific payment processing
- Localized email templates

#### 👥 User Management

- NextAuth.js authentication system
- Role-based access control (USER/ADMIN)
- Email verification system
- Password recovery functionality
- User activity logging
- Admin user management interface

#### 📊 Admin Dashboard

- Comprehensive analytics dashboard
- User management tools
- Survey statistics and monitoring
- Payment tracking and revenue metrics
- Email queue health monitoring
- System performance metrics
- **Real-time Email Status Tracking**: Live updates of email delivery status without page refresh
- Server-Sent Events integration for instant dashboard updates

#### 🏗️ Technical Infrastructure

- Next.js 15 with App Router
- TypeScript for type safety
- Prisma ORM with PostgreSQL
- Redis for caching and job queues
- Tailwind CSS for styling
- PM2 for production process management

### Changed

- Replaced cron-based email system with BullMQ
- Improved email processing latency from 60 seconds to <1 second
- Extended EmailTask table to track all email types including direct emails
- Database schema updated with new email task types
- Reminder email cancellation now deletes records instead of marking as cancelled (cleaner database)
- Simplified TypeScript configuration
- **Protected Survey Architecture**: Added new survey flow structure for authenticated users
  - Implemented protected route structure at `/analysis/launch-analysis/*`
  - Added user session integration for better UX
  - Enhanced API integration with `isProtectedRoute: true` parameter
  - Integrated with existing authentication and dashboard systems
- **Improved Icon Consistency**: Replaced platform-dependent emojis with custom PNG icons
  - Payment pages now display consistent checkmarks, gift, lock, lightning, and thumbs-up icons across all devices
  - Eliminated visual inconsistencies between Windows, Mac, iOS, and Android platforms
  - Added template variable system for icon replacement ({{checkIcon}}, {{giftIcon}}, etc.)
  - Updated middleware to properly serve icon assets without locale prefixes
- **Email BCC Functionality**: Disabled BCC email functionality for all mails except "New payment" and "Download"

### Technical Improvements

- **Database Performance**: Optimized queries with proper indexing
- **Email Processing**: 60x faster email processing with BullMQ
- **Security**: Enhanced authentication and payment security
- **Scalability**: Horizontal scaling capability for email workers
- **Monitoring**: Real-time system health monitoring
- **Error Handling**: Comprehensive error tracking and logging
- **Protected Survey Components**: Enhanced component architecture for authenticated users
  - Standardized component props and TypeScript interfaces
  - Consistent design system implementation
  - Improved user session integration
  - Enhanced route protection and validation
  - Better error handling for protected survey flow

### API Endpoints

- `/api/survey/*` - Survey management and processing
- `/api/admin/*` - Admin dashboard and user management
- `/api/animal-survey/*` - Animal analysis functionality
- `/api/auth/*` - Authentication endpoints
- `/api/payment/*` - Payment processing
- `/api/email/*` - Email queue management

### Technical Stack

- Next.js 15 with App Router
- TypeScript
- Prisma ORM with PostgreSQL
- NextAuth.js for authentication
- Stripe for payments
- SendGrid for emails
- BullMQ for job queues
- Redis for caching and job processing

### Fixed

- Restored missing initial confirmation email that was sent before AI processing
- Removed non-functional failure email logic that was only logging
- **Fixed duplicate feedback email scheduling**: Prevents multiple feedback emails from being scheduled for the same survey
- **Fixed retry treatment email behavior**: No emails sent during retry treatment; feedback only scheduled after manual admin approval
- **Enhanced email task logging**: All direct emails now properly logged to EmailTask database with real-time status updates
- **Fixed surveys page table**: Email status indicators now display correctly with proper count format ("Result: 1") and real-time updates matching recent-surveys functionality
- **Protected Survey Implementation**: Fixed design and functionality issues in new protected survey flow
  - Implemented consistent design system across all survey steps
  - Added proper TypeScript interfaces with `ValidLocale` parameter support
  - Fixed user session integration and data pre-population
  - Resolved Stripe payment integration for protected routes
  - Added proper navigation between protected survey steps
  - Fixed success page design and navigation to protected dashboard
- **Fixed database connection pool exhaustion**: Corrected Prisma configuration to use process.on instead of prisma.$on for graceful shutdown
- **Fixed SendGrid template escaping errors**: Added proper HTML entity escaping for dynamic template data to prevent "Bad Request" errors with special characters
- **Enhanced error handling**: Improved error logging and database connection timeout handling
- **Fixed Python script database connection errors**: Resolved psycopg2 "invalid URI query parameter" errors by removing Prisma-specific connection pool parameters from DATABASE_URL and using programmatic Prisma configuration instead

### Removed

- Legacy cron job email processing system
- Docker Compose configuration (moved to native Redis)
- Unnecessary tsconfig.json files
- Non-functional failure email sending code
