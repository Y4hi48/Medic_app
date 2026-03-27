# AI DiagMe Documentation

Welcome to the comprehensive documentation for AI DiagMe, a powerful AI-powered medical diagnostic platform that provides preliminary medical guidance for both humans and animals.

## 📋 Table of Contents

### 🎯 Getting Started

- [Project Overview](overview.md) - Comprehensive project overview with features and architecture
- [Installation Guide](setup/installation.md) - Complete setup instructions
- [Email Queue Setup](setup/queue-setup.md) - BullMQ email system configuration

### ⚕️ Core Features

- [Medical Analysis System](features/medical-analysis.md) - Human and veterinary AI analysis
- [User Features](features/user-features.md) - Complete user dashboard and tools
- [Email System](features/email-system.md) - BullMQ-based communication system
- [Admin System](features/admin-system.md) - Administrative dashboard and management

### 🔧 Technical Documentation

- [API Endpoints](api/endpoints.md) - Complete REST API documentation
- [PDF Processing System](technical/pdf-processing.md) - Document processing and poppler-utils setup
- [Database Schema](technical/database.md) - Database structure and relationships
- [Security Features](technical/security.md) - Authentication and data protection

### 🚀 Deployment & Operations

- [Production Deployment](deployment/production.md) - VPS deployment with PM2
- [Environment Configuration](deployment/environment.md) - Environment variables and settings
- [Monitoring & Logging](deployment/monitoring.md) - System monitoring and maintenance

### 🔍 Troubleshooting

- [Common Issues](troubleshooting/common-issues.md) - Frequent problems and solutions
- [Performance Tuning](troubleshooting/performance.md) - Optimization guidelines
- [Error Handling](troubleshooting/errors.md) - Error codes and resolution steps

## 🌟 Key Features Overview

### Medical Analysis

- **Human Diagnostic Analysis**: Comprehensive health questionnaires and AI analysis
- **Veterinary Analysis**: Specialized animal health assessments
- **Document Processing**: PDF analysis of medical documents and test results
- **Multi-provider AI**: OpenRouter, Claude, and Gemini integration with failover

### User Experience

- **Multi-language Support**: 5 languages (EN, FR, ES, IT, PT)
- **Health Chatbot**: 24/7 AI-powered health assistance
- **Virtual Coach**: Personalized health recommendations
- **Document Management**: Secure medical document storage
- **Premium Features**: Advanced analysis and priority support

### Administrative Tools

- **Dashboard Analytics**: Real-time user and system statistics
- **AI Configuration**: Manage multiple AI providers and models
- **Prompt Management**: Version-controlled analysis prompts
- **User Management**: Comprehensive user oversight tools
- **Queue Monitoring**: Real-time email processing statistics

### Technical Excellence

- **High Performance**: BullMQ-based background processing
- **Scalable Architecture**: Horizontal scaling capabilities
- **Security First**: Encrypted data storage and GDPR compliance
- **Payment Integration**: Stripe with multi-currency support
- **Real-time Updates**: WebSocket integration for live status

## 🚀 Quick Start

1. **Installation**: Follow the [Installation Guide](setup/installation.md)
2. **Configuration**: Set up [Email Queue System](setup/queue-setup.md)
3. **Development**: Run `pnpm dev` and `pnpm run worker:email:dev`
4. **Production**: Deploy using [Production Guide](deployment/production.md)

## 📊 Architecture Overview

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Next.js App  │    │   PostgreSQL    │    │      Redis      │
│   (Frontend)    │◄──►│   (Database)    │    │   (Job Queue)   │
└─────────────────┘    └─────────────────┘    └─────────────────┘
         │                       │                       │
         ▼                       ▼                       ▼
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   API Routes    │    │   Prisma ORM    │    │   Email Worker  │
│  (Backend API)  │    │  (Data Layer)   │    │   (Background)  │
└─────────────────┘    └─────────────────┘    └─────────────────┘
         │                       │                       │
         ▼                       ▼                       ▼
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│  AI Providers   │    │   File Storage  │    │    SendGrid     │
│ (OpenRouter,    │    │   (Documents)   │    │  (Email Delivery)│
│  Claude, Gemini)│    │                 │    │                 │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

## 🎯 Use Cases

### For Individual Users

- **Medical Consultation**: Get preliminary medical analysis
- **Symptom Assessment**: Understand health symptoms and concerns
- **Document Analysis**: AI analysis of medical test results
- **Health Monitoring**: Track health metrics and trends
- **Pet Health**: Veterinary diagnostic assistance

### For Healthcare Professionals

- **Screening Tool**: Preliminary patient assessment
- **Second Opinion**: AI-powered diagnostic assistance
- **Document Processing**: Automated medical record analysis
- **Patient Communication**: Structured health information

### For Administrators

- **Platform Management**: Complete system oversight
- **User Analytics**: Usage patterns and engagement metrics
- **AI Configuration**: Manage and optimize AI providers
- **Performance Monitoring**: System health and optimization

## 📚 Additional Resources

### Development

- [API Testing](technical/api-testing.md) - API endpoint testing guide
- [Database Migrations](technical/migrations.md) - Schema update procedures
- [Custom Prompts](technical/prompts.md) - AI prompt customization

### Integration

- [Third-party APIs](integration/apis.md) - External service integration
- [Webhook Configuration](integration/webhooks.md) - Payment and notification webhooks
- [SDK Development](integration/sdk.md) - Building platform integrations

### Compliance

- [GDPR Compliance](compliance/gdpr.md) - Data protection compliance
- [HIPAA Guidelines](compliance/hipaa.md) - Healthcare data handling
- [Security Audit](compliance/security.md) - Security assessment checklist

## 🤝 Contributing

We welcome contributions to improve AI DiagMe. Please read our contributing guidelines and follow the development workflow outlined in the technical documentation.

## 📞 Support

For technical support or questions:

- **Documentation Issues**: Check [Troubleshooting Guide](troubleshooting/common-issues.md)
- **API Questions**: Review [API Documentation](api/endpoints.md)
- **Setup Problems**: Follow [Installation Guide](setup/installation.md)

This documentation is continuously updated to reflect the latest features and improvements in AI DiagMe.
