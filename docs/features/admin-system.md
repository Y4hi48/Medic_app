# Admin System Documentation

AI DiagMe features a comprehensive admin dashboard that provides administrators with powerful tools to manage users, monitor system performance, configure AI providers, and oversee the entire platform operation.

## Admin Dashboard Overview

### Dashboard Statistics (`/api/admin/dashboard`)

The admin dashboard provides real-time insights into platform usage and performance:

#### Key Metrics

- **Total Users**: Complete user count across the platform
- **Users by Role**: Breakdown of ADMIN, USER, and GUEST accounts
- **Surveys by Status**: Distribution of survey states (PENDING, PROCESSING, COMPLETED, FAILED)
- **Payment Analytics**: Payment status distribution and revenue tracking
- **Recent Activity**: Last 10 surveys with user information
- **Trend Analysis**: 30-day survey creation trends

#### Sample Dashboard Response

```json
{
  "totalUsers": 1245,
  "usersByRole": [
    { "role": "USER", "_count": 1200 },
    { "role": "ADMIN", "_count": 5 }
  ],
  "surveysByStatus": [
    { "status": "COMPLETED", "_count": 450 },
    { "status": "PROCESSING", "_count": 15 },
    { "status": "PENDING", "_count": 30 }
  ],
  "surveysByPayment": [
    { "payment_status": "PAID", "_count": 400 },
    { "payment_status": "PENDING", "_count": 45 }
  ],
  "recentSurveys": [...],
  "surveysLast30Days": [...]
}
```

## AI Provider Management

### AI Configuration System (`/api/admin/ai-configs`)

Admins can manage multiple AI providers with automatic fallback capabilities:

#### Supported AI Providers

- **OpenRouter**: Access to 50+ AI models with intelligent routing
- **Claude**: Anthropic's Claude models for medical analysis
- **Gemini**: Google's Gemini models for document processing
- **Custom Providers**: Extensible system for additional AI services

#### Configuration Features

- **Provider Management**: Add, edit, and remove AI providers
- **Model Selection**: Choose specific models for different analysis types
- **API Key Security**: Encrypted storage of API credentials
- **Active Status**: Enable/disable providers without deletion
- **Fallback System**: Automatic failover when primary provider fails

#### API Endpoints

```typescript
// Get AI configurations with pagination
GET /api/admin/ai-configs?page=1&limit=10&search=openrouter

// Create new AI configuration
POST /api/admin/ai-configs
{
  "providerName": "OpenRouter",
  "modelName": "anthropic/claude-3-sonnet",
  "apiKey": "sk-or-...",
  "description": "Primary medical analysis model",
  "isActive": true
}

// Update configuration
PUT /api/admin/ai-configs/[id]

// Delete configuration
DELETE /api/admin/ai-configs/[id]

// Toggle active status
POST /api/admin/ai-configs/[id]/toggle
```

### OpenRouter Specific Management (`/api/admin/openrouter-configs`)

Specialized management for OpenRouter configurations:

#### Model Ranking System

- **Fallback Hierarchy**: Define model priority order
- **Performance Tracking**: Monitor model success rates
- **Cost Optimization**: Balance performance vs. cost
- **Automatic Switching**: Failover to backup models

#### Configuration Structure

```typescript
interface OpenRouterConfig {
  id: string;
  name: string;
  apiKey: string; // Encrypted
  isEnabled: boolean;
  modelRankings: ModelRanking[];
}

interface ModelRanking {
  modelName: string;
  rank: number; // 1 = highest priority
  isActive: boolean;
  costPerToken: number;
  successRate: number;
}
```

## Prompt and Template Management

### Prompt Management System (`/api/admin/prompts`)

Comprehensive system for managing AI analysis prompts:

#### Prompt Features

- **Multi-language Support**: Prompts in 5 languages (EN, FR, ES, IT, PT)
- **Version Control**: Track prompt changes and performance
- **A/B Testing**: Compare different prompt versions
- **Template Variables**: Dynamic content injection
- **Performance Metrics**: Track prompt effectiveness

#### Prompt Types

- **Human Analysis**: Medical diagnostic prompts
- **Animal Analysis**: Veterinary diagnostic prompts
- **Document Analysis**: PDF and image analysis prompts
- **Follow-up**: Post-analysis communication prompts

#### API Operations

```typescript
// Get prompts with filtering
GET /api/admin/prompts?type=human_analysis&language=en&search=symptoms

// Create new prompt
POST /api/admin/prompts
{
  "type": "human_analysis",
  "language": "en",
  "name": "Comprehensive Medical Analysis v2.1",
  "content": "You are a medical AI assistant...",
  "isActive": true,
  "version": "2.1"
}

// Update prompt
PUT /api/admin/prompts/[id]

// Delete prompt
DELETE /api/admin/prompts/[id]
```

### Template Management (`/api/admin/templates`)

Email and document template management:

#### Template Types

- **Email Templates**: Multi-language email communications
- **Report Templates**: Analysis result formatting
- **PDF Templates**: Document generation templates
- **Notification Templates**: System alerts and notifications

## User Management

### Survey Management (`/api/admin/surveys`)

Comprehensive survey oversight and management:

#### Survey Filtering

- **Status Filtering**: View surveys by completion status
- **Payment Filtering**: Track payment status
- **Date Ranges**: Time-based survey analysis
- **User Filtering**: View surveys by specific users
- **Search Functionality**: Find surveys by various criteria

#### Survey Operations

```typescript
// Get surveys with advanced filtering
GET /api/admin/surveys?status=COMPLETED&payment_status=PAID&page=1&limit=25

// Survey response structure
{
  "surveys": [
    {
      "id": "survey_123",
      "status": "COMPLETED",
      "payment_status": "PAID",
      "date_creation": "2024-01-01T12:00:00Z",
      "user": {
        "name": "John Doe",
        "email": "john@example.com"
      },
      "analysis_type": "human"
    }
  ],
  "totalCount": 450,
  "pageCount": 18
}
```

## System Monitoring

### Queue Statistics (`/api/admin/queue-stats`)

Real-time monitoring of the email queue system:

#### Queue Metrics

- **Active Jobs**: Currently processing emails
- **Waiting Jobs**: Queued emails pending processing
- **Completed Jobs**: Successfully sent emails
- **Failed Jobs**: Failed email deliveries
- **Delayed Jobs**: Scheduled future emails

#### Queue Health Monitoring

```json
{
  "success": true,
  "stats": {
    "waiting": 12,
    "active": 3,
    "completed": 1450,
    "failed": 8,
    "delayed": 25,
    "paused": 0
  },
  "workerStats": {
    "concurrency": 5,
    "processed": 1450,
    "failed": 8,
    "active": 3
  }
}
```

### Process Status Monitoring (`/api/admin/check-process-status`)

Monitor background processes and system health:

#### System Health Checks

- **Database Connectivity**: PostgreSQL connection status
- **Redis Connectivity**: Queue system health
- **Email Service**: SendGrid API status
- **AI Provider Status**: Check all configured AI services
- **File System**: Upload directory accessibility

### Dashboard Events (`/api/admin/dashboard/events`)

Real-time event monitoring for administrative oversight:

#### Event Types

- **User Registration**: New user sign-ups
- **Survey Completion**: Analysis completions
- **Payment Events**: Payment successes/failures
- **System Errors**: Critical error notifications
- **AI Provider Changes**: Model switching events

## Security and Access Control

### Admin Authentication

- **Role-based Access**: ADMIN role required for all endpoints
- **Session Management**: Secure admin session handling
- **Audit Logging**: Track all administrative actions
- **Permission Levels**: Granular access control

### Data Protection

- **Encrypted Storage**: Sensitive configuration data encryption
- **API Key Security**: Secure credential management
- **Access Logs**: Comprehensive admin activity logging
- **Data Retention**: Configurable data cleanup policies

## Administrative Workflows

### AI Provider Setup Workflow

1. **Add Provider**: Configure new AI service
2. **Test Configuration**: Validate API connectivity
3. **Set Priority**: Configure failover hierarchy
4. **Monitor Performance**: Track success rates
5. **Optimize Settings**: Adjust based on performance

### User Issue Resolution Workflow

1. **Issue Identification**: Dashboard alerts and monitoring
2. **User Lookup**: Find specific user surveys
3. **Analysis Review**: Examine survey details
4. **Resolution**: Admin tools for issue resolution
5. **Follow-up**: Monitor resolution effectiveness

### System Maintenance Workflow

1. **Health Monitoring**: Regular system checks
2. **Queue Management**: Monitor email processing
3. **Performance Analysis**: Review system metrics
4. **Optimization**: Adjust configurations
5. **Backup Verification**: Data integrity checks

## Integration Points

### External Services

- **SendGrid**: Email delivery service integration
- **Stripe**: Payment processing integration
- **AI Providers**: Multiple AI service integrations
- **File Storage**: Document and image processing

### Internal Systems

- **User Management**: User account administration
- **Survey Processing**: Analysis workflow management
- **Payment Processing**: Financial transaction oversight
- **Notification System**: Email and alert management

This comprehensive admin system provides administrators with complete control over the AI DiagMe platform, from user management to AI configuration and system monitoring.
