# Installation Guide

This guide will walk you through setting up AI DiagMe from scratch on your development machine.

## 📋 Prerequisites

### Required Software

- **Node.js** 18+ and **pnpm** package manager
- **PostgreSQL** database
- **Redis** server
- **Git** for version control
- **Poppler Utils** for PDF processing (required for medical document analysis)

### Required Accounts

- **SendGrid** account for email delivery
- **Stripe** account for payment processing
- **Database hosting** (local PostgreSQL or cloud provider)

## 🚀 Quick Installation

### 1. Clone Repository

```bash
git clone https://github.com/your-org/aidiagme.git
cd aidiagme
```

### 2. Install Dependencies

```bash
# Install pnpm if you haven't already
npm install -g pnpm

# Install project dependencies
pnpm install
```

### 3. Install Redis

#### Ubuntu/Debian

```bash
sudo apt update
sudo apt install redis-server
sudo systemctl start redis-server
sudo systemctl enable redis-server

# Test Redis
redis-cli ping  # Should return PONG
```

#### macOS

```bash
brew install redis
brew services start redis

# Test Redis
redis-cli ping  # Should return PONG
```

#### Windows

Use WSL2 with Ubuntu instructions above, or download Redis for Windows.

### 4. Install Poppler Utils (PDF Processing)

PDF processing functionality requires poppler-utils for password checking and document analysis.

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

Use WSL2 with Ubuntu instructions above, or install through conda/chocolatey:

```bash
# With chocolatey
choco install poppler tesseract

# With conda
conda install -c conda-forge poppler tesseract
```

#### What poppler-utils provides:

- **pdfinfo**: PDF metadata extraction and password verification
- **pdftoppm**: PDF to image conversion for AI analysis
- **pdftotext**: Text extraction from PDF documents
- **pdfseparate**: PDF page extraction and manipulation

> **⚠️ Critical Dependency**: Without poppler-utils, the system cannot process PDF medical documents, check PDF passwords, or perform document-based medical analysis.

### 5. Set Up PostgreSQL

#### Install PostgreSQL

```bash
# Ubuntu/Debian
sudo apt install postgresql postgresql-contrib
sudo systemctl start postgresql
sudo systemctl enable postgresql

# macOS
brew install postgresql
brew services start postgresql
```

#### Create Database

```bash
# Switch to postgres user
sudo -u postgres psql

# Create database and user
CREATE DATABASE aidiagme;
CREATE USER aidiagme_user WITH PASSWORD 'your_password';
GRANT ALL PRIVILEGES ON DATABASE aidiagme TO aidiagme_user;

# Exit PostgreSQL
\q
```

### 6. Environment Configuration

Copy the environment template:

```bash
cp .env-template .env
```

Edit `.env` with your configuration:

```bash
# Database
DATABASE_URL="postgresql://aidiagme_user:your_password@localhost:5432/aidiagme"

# NextAuth
NEXTAUTH_SECRET="your-random-secret-key-here"
NEXTAUTH_URL="http://localhost:3000"

# SendGrid Email
SENDGRID_API_KEY="your-sendgrid-api-key"
SENDGRID_EMAIL_FROM="AI DiagMe <noreply@yourdomain.com>"
NEXT_PUBLIC_BCC_EMAIL="admin@yourdomain.com"

# Stripe Payment
STRIPE_SECRET_KEY="stripe_secret_key_here"
STRIPE_PUBLISHABLE_KEY="pk_test_your_stripe_publishable_key"
STRIPE_WEBHOOK_SECRET="whsec_your_webhook_secret"

# Redis
REDIS_HOST="localhost"
REDIS_PORT="6379"
REDIS_DB="0"

# Server Configuration
NEXT_PUBLIC_HOST="http://localhost:3000"
NEXT_PUBLIC_SERVER_TYPE="EU"  # or "US"
NODE_ENV="development"
```

### 7. Database Setup

```bash
# Generate Prisma client
pnpm db:generate

# Push database schema
pnpm db:push

# Optional: Open Prisma Studio to view database
pnpm db:studio
```

### 8. Start Development Server

#### Option 1: Single Command (Recommended)

```bash
# Install concurrently for multi-process management
pnpm add -D concurrently

# Add to package.json scripts:
"dev:full": "concurrently \"pnpm dev\" \"pnpm run worker:email:dev\""

# Start both web server and email worker
pnpm run dev:full
```

#### Option 2: Multiple Terminals

```bash
# Terminal 1: Web server
pnpm dev

# Terminal 2: Email worker
pnpm run worker:email:dev
```

### 9. Verify Installation

Visit http://localhost:3000 and verify:

- ✅ Application loads successfully
- ✅ Language switching works
- ✅ Database connection working
- ✅ Redis connection established
- ✅ Email worker running
- ✅ PDF processing working (test with a PDF upload)

## 🔧 Detailed Configuration

### SendGrid Setup

1. **Create SendGrid Account**

   - Sign up at https://sendgrid.com
   - Verify your email and domain

2. **Create API Key**

   - Go to Settings > API Keys
   - Create new API key with "Full Access"
   - Copy the key to `SENDGRID_API_KEY`

3. **Verify Sender Email**

   - Go to Settings > Sender Authentication
   - Verify the email you'll use in `SENDGRID_EMAIL_FROM`

4. **Create Email Templates**
   - Go to Email API > Dynamic Templates
   - Create templates for reminders and feedback
   - Note the template IDs for database configuration

### Stripe Setup

1. **Create Stripe Account**

   - Sign up at https://stripe.com
   - Complete account verification

2. **Get API Keys**

   - Go to Developers > API keys
   - Copy Publishable key and Secret key
   - Use test keys for development

3. **Configure Webhooks**
   - Go to Developers > Webhooks
   - Add endpoint: `http://localhost:3000/api/webhooks/stripe`
   - Select events: `checkout.session.completed`
   - Copy webhook signing secret

### Database Configuration

#### Email Templates Setup

```sql
-- Insert email template configurations
INSERT INTO "ConfigValue" (key, language, value, description) VALUES
  ('email_template_reminder', 'en', 'your-sendgrid-template-id', 'English reminder template'),
  ('email_template_reminder', 'fr', 'your-sendgrid-template-id', 'French reminder template'),
  ('email_template_feedback', 'en', 'your-sendgrid-template-id', 'English feedback template'),
  ('email_template_feedback', 'fr', 'your-sendgrid-template-id', 'French feedback template');
```

#### Admin User Creation

```bash
# Create admin user via script
pnpm run create-admin

# Follow prompts to create admin account
```

## 🧪 Testing Your Installation

### 1. Test Database Connection

```bash
# Open Prisma Studio
pnpm db:studio

# Should open browser at http://localhost:5555
```

### 2. Test Redis Connection

```bash
# Check Redis status
redis-cli ping

# Should return: PONG
```

### 3. Test Email Worker

```bash
# Check worker logs
pnpm run worker:email:dev

# Should show:
# 🚀 Email worker started
# 📧 Listening for email jobs...
# 🔧 Environment: development
# 📊 Redis: localhost:6379
```

### 4. Test Queue Statistics

```bash
# Check queue API
curl http://localhost:3000/api/admin/queue-stats

# Should return JSON with queue statistics
```

### 5. Test Payment Flow

1. Create a test survey
2. Attempt payment with Stripe test card: `4242 4242 4242 4242`
3. Verify payment success and email delivery

## 🐳 Alternative: Docker Setup

If you prefer containerized development:

```bash
# Start Redis with Docker
docker run -d --name redis -p 6379:6379 redis:7-alpine

# Start PostgreSQL with Docker
docker run -d --name postgres \
  -e POSTGRES_DB=aidiagme \
  -e POSTGRES_USER=aidiagme_user \
  -e POSTGRES_PASSWORD=your_password \
  -p 5432:5432 \
  postgres:15

# Update .env file with container connections
REDIS_HOST=localhost
DATABASE_URL="postgresql://aidiagme_user:your_password@localhost:5432/aidiagme"
```

## 🔍 Troubleshooting Installation

### Common Issues

#### Redis Connection Error

```bash
# Error: ECONNREFUSED 127.0.0.1:6379
# Solution: Start Redis service
sudo systemctl start redis-server  # Linux
brew services start redis          # macOS
```

#### Database Connection Error

```bash
# Error: Connection refused
# Check PostgreSQL is running:
sudo systemctl status postgresql   # Linux
brew services list | grep postgres # macOS

# Check database exists:
psql -U aidiagme_user -d aidiagme -h localhost
```

#### Permission Errors

```bash
# If you get permission errors:
sudo chown -R $USER:$USER ~/.local/share/pnpm
sudo chown -R $USER:$USER node_modules
```

#### Port Already in Use

```bash
# Check what's using port 3000:
lsof -i :3000

# Kill process if needed:
kill -9 <PID>
```

### Verification Checklist

Before proceeding to development:

- ✅ Node.js 18+ installed
- ✅ pnpm installed and working
- ✅ PostgreSQL running and accessible
- ✅ Redis running and responding to ping
- ✅ **PDF processing tools installed** (`pdfinfo --version` and `tesseract --version` succeed)
- ✅ All environment variables configured
- ✅ Database schema applied successfully
- ✅ Web server starts without errors
- ✅ Email worker starts and connects to Redis
- ✅ SendGrid API key valid
- ✅ Stripe keys configured
- ✅ Admin user created

## 📚 Next Steps

After successful installation:

1. **Read the [Project Overview](../overview.md)** to understand the application structure
2. **Check [Email Queue Setup](queue-setup.md)** for detailed email system configuration
3. **Review [API Documentation](../api/endpoints.md)** for available endpoints
4. **Set up [Production Deployment](../deployment/production.md)** when ready

## 🆘 Getting Help

If you encounter issues:

1. Check the [Common Issues](../troubleshooting/common-issues.md) guide
2. Verify all prerequisites are installed correctly
3. Check application logs for error details
4. Ensure all environment variables are configured

The installation should take 15-30 minutes depending on your system and internet connection.
