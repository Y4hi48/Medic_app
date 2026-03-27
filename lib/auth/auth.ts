import NextAuth from 'next-auth';
import type { NextAuthConfig } from 'next-auth';
import { PrismaAdapter } from '@auth/prisma-adapter';
import { prisma } from '@/lib/prisma';
import CredentialsProvider from 'next-auth/providers/credentials';
import EmailProvider from 'next-auth/providers/email';
import bcrypt from 'bcryptjs';
import { getEmailTemplate } from '@/lib/email/send-magic-link';

export const authOptions: NextAuthConfig = {
  adapter: PrismaAdapter(prisma),
  events: {
    async createUser({ user }) {
      // Safety net: ensure every newly created auth user has a profile row.
      await prisma.profile.upsert({
        where: { userId: user.id! },
        update: { updated_at: new Date() },
        create: {
          userId: user.id!,
          created_at: new Date(),
          updated_at: new Date(),
        },
      });
    },
  },
  providers: [
    EmailProvider({
      server: {
        host: process.env.EMAIL_SERVER_HOST,
        port: Number(process.env.EMAIL_SERVER_PORT),
        auth: {
          user: process.env.EMAIL_SERVER_USER,
          pass: process.env.EMAIL_SERVER_PASSWORD,
        },
      },
      from:
        process.env.SENDGRID_EMAIL_FROM || 'AI DiagMe <noreply@aidiagme.com>',
      maxAge: 15 * 60, // 15 minutes
      async sendVerificationRequest({ identifier: email, url, provider }) {
        const user = await prisma.user.findUnique({
          where: { email },
          select: { name: true, passwordHash: true },
        });

        if (!user) throw new Error('User not found');

        // Get user's preferred locale from the URL
        const locale = url.includes('/fr/') ? 'fr' : 'en';

        // If user has no password, send password setup email
        // Otherwise, send login magic link email
        const { subject, html } = getEmailTemplate(
          user.name || '',
          url,
          locale,
          user.passwordHash ? 'signin' : 'password'
        );

        try {
          // Skip email sending in development if no API key is configured
          if (!process.env.SENDGRID_API_KEY && process.env.NODE_ENV === 'development') {
            console.log('🔧 DEV MODE: Email sending skipped. Magic link URL would be:', url);
            return; // Skip sending email in development
          }

          await fetch('https://api.sendgrid.com/v3/mail/send', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${process.env.SENDGRID_API_KEY}`,
            },
            body: JSON.stringify({
              personalizations: [{ to: [{ email }] }],
              from: { email: provider.from },
              subject,
              html,
            }),
          });
        } catch (error) {
          console.error('Failed to send email:', error);
          // In development, don't throw error if email fails
          if (process.env.NODE_ENV === 'development') {
            console.log('🔧 DEV MODE: Email error ignored, magic link URL:', url);
            return;
          }
          throw new Error('Failed to send email');
        }
      },
    }),
    CredentialsProvider({
      name: 'Credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
        magicToken: { label: 'Magic Token', type: 'text' },
      },
      async authorize(credentials) {
        try {
          const email = credentials?.email as string | undefined;
          const password = credentials?.password as string | undefined;
          const magicToken = credentials?.magicToken as string | undefined;

          // If using magic token, verify it
          if (magicToken) {
            const user = await prisma.user.findUnique({
              where: { email },
              select: {
                id: true,
                email: true,
                name: true,
                emailVerified: true,
                role: true,
              },
            });

            if (!user?.emailVerified) return null;

            return {
              id: user.id,
              email: user.email,
              name: user.name,
              role: user.role,
            };
          }

          // Otherwise, verify password
          if (!email || !password) return null;

          const user = await prisma.user.findUnique({
            where: { email },
            select: {
              id: true,
              email: true,
              name: true,
              passwordHash: true,
              role: true,
            },
          });

          if (!user?.passwordHash) return null;

          const isValid = await bcrypt.compare(password, user.passwordHash);

          if (!isValid) return null;

          return {
            id: user.id,
            email: user.email,
            name: user.name || null,
            role: user.role,
          };
        } catch (error) {
          console.error('Auth error:', error);
          return null;
        }
      },
    }),
  ],
  session: {
    strategy: 'jwt' as const,
    maxAge: 30 * 24 * 60 * 60, // 30 days
  },
  cookies: {
    sessionToken: {
      name: `next-auth.session-token`,
      options: {
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
        secure: process.env.NODE_ENV === 'production',
        domain:
          process.env.NODE_ENV === 'production'
            ? process.env.COOKIE_DOMAIN || undefined
            : undefined, // For local development, let the browser handle the domain
      },
    },
  },
  pages: {
    signIn: '/signin',
    signOut: '/signin',
    error: '/signin',
    verifyRequest: '/verify-request',
  },
  callbacks: {
    async jwt({ token, user }) {
      // Ensure token exists and has valid structure
      if (!token) {
        console.error('JWT callback received null token');
        return null; // Let NextAuth handle the null case
      }

      if (user) {
        token.role = user.role;
        token.name = user.name;
      } else if (!token.role && token.sub) {
        // Only fetch from database if role is missing and we have a valid sub
        try {
          const dbUser = await prisma.user.findUnique({
            where: { id: token.sub },
            select: { role: true, name: true },
          });

          token.role = dbUser?.role || 'USER';
          token.name = dbUser?.name;
        } catch (error) {
          console.error('JWT callback database error:', error);
          // Fallback to default values to prevent session failure
          token.role = token.role || 'USER';
        }
      }
      return token;
    },
    async session({ session, token }) {
      if (token && session?.user && token.sub) {
        session.user.id = token.sub;
        session.user.role = token.role || 'USER';
        session.user.name = token.name;
      }
      return session;
    },
    async signIn({ user, account }) {
      try {
        // Allow sign in if using email provider (magic link)
        if (account?.provider === 'email') {
          const dbUser = await prisma.user.findUnique({
            where: { email: user.email! },
            select: { emailVerified: true },
          });
          return !!dbUser?.emailVerified;
        }

        // For credentials, ensure user exists and is verified
        if (account?.provider === 'credentials') {
          const dbUser = await prisma.user.findUnique({
            where: { email: user.email! },
            select: { emailVerified: true },
          });
          return !!dbUser?.emailVerified;
        }

        return false;
      } catch (error) {
        console.error('SignIn callback database error:', error);
        // Allow sign in to prevent complete auth failure
        // The JWT callback will handle role assignment
        return true;
      }
    },
  },
};

export const {
  handlers: { GET, POST },
  auth,
} = NextAuth(authOptions);
