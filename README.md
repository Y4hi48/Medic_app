# Medic App

Medic App is a Next.js + Prisma medical assistant platform with authentication, multilingual UI, chatbot support, profile management, and document analysis helpers.

This repository is prepared for a core grading flow:
- main app pages and APIs
- authentication
- database-backed user/profile data
- chatbot and profile update flow

Payment and mailing integrations are optional and are not required for local academic evaluation.

## 1. Prerequisites

- Node.js 18+
- pnpm 9+
- PostgreSQL 14+
- Python 3.10+ (recommended) for Python bridge features
- Git

Optional for advanced document processing:
- poppler-utils
- tesseract-ocr

## 2. Clone and Install

```bash
git clone https://github.com/Y4hi48/Medic_app.git
cd Medic_app
pnpm install
```

## 3. Environment Setup

Copy the template and fill required values:

```bash
cp .env.example .env
```

Required variables for core run:
- NEXTAUTH_URL
- NEXTAUTH_SECRET
- DATABASE_URL
- NEXT_PUBLIC_HOST
- One AI key: OPEN_ROUTER_API or OPENAI_API_KEY or ANTHROPIC_API_KEY

Notes:
- Do not commit .env.
- Payment/email keys can remain empty for local grading.

## 4. Database Setup

Create database (example with PostgreSQL):

```sql
CREATE DATABASE medic_app;
```

Apply Prisma schema:

```bash
pnpm db:push
pnpm db:generate
```

Optional GUI:

```bash
pnpm db:studio
```

## 5. Python Environment (recommended)

Windows PowerShell:

```powershell
python -m venv venv
venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

Linux/macOS:

```bash
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
```

Then set PYTHON_PATH in .env to your venv python executable if needed.

## 6. Create Users (No Email Required)

Create admin user:

```bash
pnpm create-admin admin@example.com StrongPassword123!
```

Create standard user:

```bash
pnpm create-user user@example.com StrongPassword123! "Student User"
```

Both scripts mark users as verified and create profile rows, so authentication works without mail setup.

## 7. Run the App

```bash
pnpm dev
```

Open:
- http://localhost:3000

## 8. Authentication Modes

Credentials login:
- Works with users created by scripts above.

Magic link login:
- Requires SendGrid/SMTP environment values.
- Optional for grading.

## 9. What Is Optional (Not Needed for Core Evaluation)

- Stripe/payment routes and keys
- SendGrid email delivery and workers
- Redis queue workers

Core app still runs for local evaluation without those services if you use credentials-based auth and script-created users.

## 10. Security Checklist Before Sharing

- Ensure .env is not committed.
- Keep API keys/secrets only in private environment.
- Verify no hardcoded credentials in tracked files.
- Use strong NEXTAUTH_SECRET in production.

## 11. Useful Commands

```bash
pnpm dev
pnpm build
pnpm start
pnpm lint
pnpm db:push
pnpm db:studio
pnpm create-admin <email> <password>
pnpm create-user <email> <password> "Name"
```

## 12. Troubleshooting

If login fails:
- Confirm user exists in database.
- Confirm emailVerified is true.
- Confirm password hash exists for credentials login.

If app cannot connect to DB:
- Recheck DATABASE_URL.
- Ensure PostgreSQL service is running.
- Re-run pnpm db:push.

If chatbot fails:
- Confirm at least one AI key is set.
- Confirm PYTHON_PATH points to valid Python when using Python-backed routes.
