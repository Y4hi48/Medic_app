# Common Issues & Troubleshooting

## 🚨 Quick Fixes

### Redis Connection Issues

**Problem**: `ECONNREFUSED` or Redis connection errors

**Solutions**:

```bash
# Check if Redis is running
ps aux | grep redis

# Start Redis
sudo systemctl start redis-server  # Ubuntu/Debian
brew services start redis          # macOS

# Test connection
redis-cli ping  # Should return PONG
```

### Email Worker Not Starting

**Problem**: Worker crashes or won't start

**Solutions**:

```bash
# Check environment variables
echo $REDIS_HOST
echo $REDIS_PORT
echo $SENDGRID_API_KEY

# Check worker logs
pnpm run worker:email:dev

# Clear Redis database if needed
redis-cli -n 0 FLUSHDB
```

### PDF Processing Issues

**Problem**: PDF upload fails or password checking doesn't work

**Solutions**:

```bash
# Check if system dependencies are installed
pdfinfo --version
pdftoppm --version
tesseract --version

# Install system dependencies if missing
sudo apt-get install -y poppler-utils tesseract-ocr  # Ubuntu/Debian
brew install poppler tesseract                       # macOS

# Test PDF processing manually
pdfinfo /path/to/test.pdf
pdfinfo -upw "password" /path/to/encrypted.pdf

# Check API endpoint
curl -X POST http://localhost:3000/api/pdf/check-password \
  -F "file=@test.pdf" \
  -F "password=your-password"
```

### Payment Issues

**Problem**: Stripe webhooks or payment verification failing

**Solutions**:

```bash
# Check Stripe environment variables
echo $STRIPE_SECRET_KEY
echo $STRIPE_PUBLISHABLE_KEY

# Verify webhook endpoints in Stripe Dashboard
# Check payment status manually:
curl -X POST http://localhost:3000/api/survey/check-status \
  -H "Content-Type: application/json" \
  -d '{"survey_id": "your-survey-id"}'
```

## 🔧 Development Issues

### Database Connection Problems

**Problem**: Prisma connection errors

**Solutions**:

```bash
# Check database URL
echo $DATABASE_URL

# Reset database
pnpm db:push

# Generate Prisma client
pnpm db:generate

# Check database connection
pnpm db:studio
```

### TypeScript Errors

**Problem**: Module resolution or path errors

**Solutions**:

```bash
# Clear TypeScript cache
rm -rf .next
rm -rf node_modules/.cache

# Reinstall dependencies
rm -rf node_modules
pnpm install

# Check TypeScript configuration
npx tsc --noEmit
```

### Build Failures

**Problem**: Next.js build errors

**Solutions**:

```bash
# Clear Next.js cache
rm -rf .next

# Check for missing environment variables
pnpm build --debug

# Run type checking
pnpm lint
```

## 📧 Email System Issues

### Emails Not Sending

**Problem**: SendGrid errors or emails not delivered

**Checklist**:

- ✅ Valid `SENDGRID_API_KEY`
- ✅ Verified sender email in SendGrid
- ✅ Email templates configured
- ✅ Redis and worker running

**Debug Steps**:

```bash
# Check email queue
curl http://localhost:3000/api/admin/queue-stats

# Monitor worker logs
pnpm run worker:email:dev

# Check Redis queue manually
redis-cli
> KEYS bull:email-processing:*
> LLEN bull:email-processing:waiting
```

### Queue Jobs Stuck

**Problem**: Jobs in waiting/active state but not processing

**Solutions**:

```bash
# Restart email worker
pm2 restart aidiagme-email-worker

# Clear stuck jobs
redis-cli
> DEL bull:email-processing:active
> DEL bull:email-processing:waiting

# Check worker concurrency settings
# In lib/workers/email-worker.ts
```

## 🌍 Multi-language Issues

### Missing Translations

**Problem**: Text showing as keys instead of translated content

**Solutions**:

```bash
# Check dictionary files in lib/lang/dictionaries/
ls lib/lang/dictionaries/

# Verify language code
# Supported: en, fr, es, it, pt

# Check fallback to English
# If translation missing, should show English version
```

### Language Switching Not Working

**Problem**: Language changes not persisting

**Debug Steps**:

- Check URL structure: `/{lang}/page`
- Verify middleware configuration
- Clear browser cache/localStorage
- Check if all components use `useLanguage()` hook

## 💳 Payment & Stripe Issues

### Currency Detection Problems

**Problem**: Wrong currency or pricing displayed

**Solutions**:

```bash
# Check server configuration
echo $NEXT_PUBLIC_SERVER_TYPE

# Verify price configuration
# Check lib/utils/price-config.ts

# Test currency detection
curl http://localhost:3000/api/debug/price-config
```

### Webhook Verification Failing

**Problem**: Stripe webhook signature verification errors

**Solutions**:

- Verify `STRIPE_WEBHOOK_SECRET` in environment
- Check webhook endpoint URL in Stripe Dashboard
- Ensure webhook is pointing to `/api/webhooks/stripe`
- Test webhook with Stripe CLI:
  ```bash
  stripe listen --forward-to localhost:3000/api/webhooks/stripe
  ```

## 🔐 Authentication Issues

### Login/Signup Problems

**Problem**: Authentication errors or redirects

**Solutions**:

```bash
# Check NextAuth configuration
echo $NEXTAUTH_SECRET
echo $NEXTAUTH_URL

# Clear auth cache
# Delete browser cookies and localStorage

# Check database connection
# Verify User table exists and is accessible
```

### Admin Access Issues

**Problem**: Can't access admin routes

**Debug Steps**:

- Verify user role in database: `role: 'ADMIN'`
- Check middleware configuration
- Clear browser cache
- Login with admin account

## 🚀 Production Issues

### PM2 Process Management

**Problem**: Processes crashing or not restarting

**Solutions**:

```bash
# Check PM2 status
pm2 status
pm2 logs

# Restart all processes
pm2 restart ecosystem.config.js

# Save PM2 configuration
pm2 save
pm2 startup

# Monitor processes
pm2 monit
```

### Memory Issues

**Problem**: High memory usage or out-of-memory errors

**Solutions**:

```bash
# Check memory usage
pm2 status
free -h

# Monitor Redis memory
redis-cli info memory

# Clear Redis cache if needed
redis-cli -n 0 FLUSHDB

# Adjust PM2 memory limits
# In ecosystem.config.js: max_memory_restart: '1G'
```

## 📊 Performance Issues

### Slow Database Queries

**Problem**: Slow response times

**Solutions**:

```bash
# Check database indexes
# Verify proper indexing in schema.prisma

# Monitor query performance
# Enable Prisma query logging

# Optimize queries
# Use proper Prisma select statements
```

### High CPU Usage

**Problem**: Server overload

**Debug Steps**:

- Check PM2 process usage: `pm2 monit`
- Monitor Redis performance: `redis-cli --latency`
- Check for infinite loops in worker
- Scale email workers if needed

## 🛠️ Development Tools

### Useful Debug Commands

```bash
# Check all services
ps aux | grep -E "(redis|node|pm2)"

# Monitor logs in real-time
pm2 logs --lines 50

# Check network connections
netstat -tlnp | grep :3000
netstat -tlnp | grep :6379

# Database queries
pnpm db:studio

# Redis inspection
redis-cli monitor
redis-cli info
redis-cli keys "*"

# Queue statistics
curl http://localhost:3000/api/admin/queue-stats
```

### Environment Validation

```bash
# Create a debug script to validate all env vars
echo "DATABASE_URL: ${DATABASE_URL:0:20}..."
echo "REDIS_HOST: $REDIS_HOST"
echo "SENDGRID_API_KEY: ${SENDGRID_API_KEY:0:10}..."
echo "STRIPE_SECRET_KEY: ${STRIPE_SECRET_KEY:0:10}..."
echo "NEXTAUTH_SECRET: ${NEXTAUTH_SECRET:0:10}..."
```

## 📞 Getting Help

If none of these solutions work:

1. **Check the logs** - Always start with PM2 or worker logs
2. **Verify environment** - Ensure all required variables are set
3. **Test components** - Test Redis, database, and email separately
4. **Check documentation** - Review specific feature docs
5. **Contact support** - Provide logs and steps to reproduce

### Log Collection

When asking for help, include:

```bash
# System info
uname -a
node --version
pnpm --version

# Service status
pm2 status
systemctl status redis-server

# Application logs
pm2 logs --lines 100
```
