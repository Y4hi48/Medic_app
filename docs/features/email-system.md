# Email System Documentation

AI DiagMe features a sophisticated email system built on BullMQ and Redis for reliable, scalable email processing. The system handles various types of automated communications including analysis notifications, payment confirmations, and user engagement emails.

## System Architecture

### Queue-Based Processing

- **BullMQ Integration**: Reliable job queue system
- **Redis Backend**: Persistent job storage and management
- **Background Workers**: Dedicated email processing workers
- **Retry Logic**: Automatic retry with exponential backoff
- **Dead Letter Queue**: Failed job handling and monitoring

### Email Types

#### 1. Analysis Completion Notifications

- **Human Analysis**: Sent when medical analysis is completed
- **Animal Analysis**: Veterinary analysis completion notifications
- **PDF Analysis**: Document analysis completion alerts
- **Retry Notifications**: Follow-up for failed analyses

#### 2. Payment System Emails

- **Payment Confirmations**: Stripe payment success notifications
- **Payment Failures**: Failed payment alerts and retry instructions
- **Refund Notifications**: Automated refund confirmations
- **Subscription Updates**: Billing cycle and renewal notifications

#### 3. User Engagement Emails

- **Feedback Requests**: Post-analysis feedback collection
- **Reminder Emails**: Incomplete analysis reminders
- **Follow-up Surveys**: Long-term health tracking
- **Educational Content**: Health tips and recommendations

#### 4. Administrative Emails

- **User Registration**: Welcome emails and account verification
- **Password Reset**: Secure password reset links
- **Security Alerts**: Account security notifications
- **Admin Notifications**: System alerts and error reports

## Email Queue Implementation

### Job Scheduling

```typescript
// Schedule feedback email
await scheduleFeedbackEmail({
  email: user.email,
  surveyId: survey.id,
  language: survey.language,
  delay: "24 hours",
});

// Schedule reminder email
await scheduleReminderEmail({
  email: user.email,
  surveyId: survey.id,
  reminderType: "incomplete_analysis",
  delay: "3 days",
});
```

### Queue Configuration

- **Concurrency**: Configurable worker concurrency
- **Rate Limiting**: Prevent email provider rate limits
- **Priority Queues**: Critical emails processed first
- **Batch Processing**: Efficient bulk email handling

### Email Templates

#### Multi-language Support

The system supports 5 languages with dedicated templates:

- **English (en-us)**: Primary language
- **French (fr-fr)**: French translations
- **Spanish (es-es)**: Spanish translations
- **Italian (it-it)**: Italian translations
- **Portuguese (pt-pt)**: Portuguese translations

#### Template Management

- **Database Storage**: Templates stored in ConfigValue table
- **Version Control**: Template versioning for A/B testing
- **Dynamic Content**: Personalized content injection
- **HTML/Text**: Both HTML and plain text versions

#### Template Structure

```sql
-- Email template configuration
ConfigValue {
  key: "survey_completed_subject"
  language: "en"
  description: "Your AI Health Analysis is Ready"
  value: "survey_completion_template_id"
}
```

## SendGrid Integration

### Configuration

- **API Key Management**: Secure API key storage
- **Sender Authentication**: Verified sender domains
- **Template Management**: SendGrid dynamic templates
- **Delivery Tracking**: Open rates, click tracking, bounces

### Email Delivery

```typescript
// Send analysis completion email
const emailConfig = await getEmailConfig("survey_completed", language);
await sgMail.send({
  to: user.email,
  from: process.env.SENDGRID_FROM_EMAIL,
  templateId: emailConfig.templateId,
  dynamicTemplateData: {
    userName: user.name,
    analysisType: "Medical Analysis",
    reportUrl: `${baseUrl}/analysis/${survey.id}`,
    supportUrl: `${baseUrl}/support`,
  },
});
```

### Tracking and Analytics

- **Delivery Status**: Track email delivery success/failure
- **Engagement Metrics**: Open rates, click-through rates
- **Bounce Handling**: Automatic bounce processing
- **Suppression Lists**: Manage unsubscribes and bounces

## Queue Management

### Job Types

```typescript
export interface EmailJob {
  type:
    | "survey_completed"
    | "payment_confirmed"
    | "feedback_request"
    | "reminder";
  email: string;
  language: string;
  templateData: Record<string, any>;
  priority?: number;
  delay?: string | number;
}
```

### Job Processing

- **Worker Processes**: Dedicated email worker processes
- **Concurrent Processing**: Multiple emails processed simultaneously
- **Error Handling**: Comprehensive error logging and recovery
- **Job Persistence**: Redis-based job persistence

### Monitoring and Observability

```typescript
// Queue statistics endpoint
GET /api/admin/queue-stats
{
  "waiting": 45,
  "active": 3,
  "completed": 1250,
  "failed": 12,
  "delayed": 89
}
```

## Development and Testing

### Local Development

```bash
# Start Redis server
redis-server

# Start email worker in development mode
pnpm run worker:email:dev

# Monitor queue in Redis
redis-cli MONITOR
```

### Testing Email Templates

```typescript
// Test email sending
POST /api/send-email
{
  "to": "test@example.com",
  "templateId": "survey_completion",
  "language": "en",
  "templateData": {
    "userName": "John Doe",
    "analysisType": "Medical Analysis"
  }
}
```

### Email Queue Debugging

- **Redis CLI**: Direct queue inspection
- **BullMQ Dashboard**: Web-based queue monitoring
- **Winston Logging**: Comprehensive email processing logs
- **Error Tracking**: Failed job analysis and recovery

## Performance Optimization

### Queue Optimization

- **Job Batching**: Process multiple emails efficiently
- **Priority Queues**: Critical emails processed first
- **Rate Limiting**: Respect email provider limits
- **Connection Pooling**: Efficient Redis connections

### Scaling Considerations

- **Horizontal Scaling**: Multiple worker instances
- **Load Balancing**: Distribute email processing load
- **Redis Clustering**: Scale Redis for high volume
- **Monitoring**: Queue depth and processing metrics

## Security Features

### Data Protection

- **Email Encryption**: Sensitive data encryption in transit
- **Template Sanitization**: Prevent XSS in email content
- **Rate Limiting**: Prevent email bombing attacks
- **Access Control**: Role-based email management

### Compliance

- **GDPR Compliance**: User data handling and retention
- **CAN-SPAM**: Compliance with anti-spam regulations
- **Unsubscribe Handling**: Automatic unsubscribe processing
- **Data Retention**: Automatic cleanup of email logs

## Troubleshooting

### Common Issues

1. **Queue Stuck**: Redis connection issues
2. **Email Delivery Failures**: SendGrid API limits
3. **Template Errors**: Missing or invalid templates
4. **Worker Crashes**: Memory or error handling issues

### Monitoring

- **Queue Health**: Monitor job processing rates
- **Email Metrics**: Track delivery success rates
- **Error Logs**: Comprehensive error logging
- **Performance Metrics**: Processing time and throughput

### Recovery Procedures

- **Failed Job Recovery**: Retry failed email jobs
- **Queue Cleanup**: Remove stuck or corrupt jobs
- **Template Recovery**: Restore from backup templates
- **Worker Restart**: Graceful worker process restart

This email system provides reliable, scalable communication capabilities with comprehensive monitoring, multi-language support, and robust error handling for the AI DiagMe platform.
