import type { Metadata } from "next";
import { Space_Grotesk } from "next/font/google";
import { GeistMono } from "geist/font/mono";
import { GeistSans } from "geist/font/sans";
import "./globals.css";
import { LanguageProvider } from "@/lib/lang/language-provider";
import type { LayoutParams } from "@/types/next";
import { defaultLocale } from "@/lib/lang/i18n";
import { ReactNode } from "react";
import { SiteConfig } from "@/lib/site-config";
import { cn } from "@/lib/utils";
import { ThemeProvider } from "next-themes";
import { Toaster } from "sonner";
import { auth } from "@/lib/auth/auth";
import { SessionProvider } from "next-auth/react";
import Script from 'next/script';
import { ServerConfigProvider } from '@/lib/server-config-provider'

export const metadata: Metadata = {
  title: SiteConfig.title,
  description: SiteConfig.description,
  robots: "noindex, nofollow"
};

const CaptionFont = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-caption",
});

export default async function RootLayout({
  children,
  modal,
  params,
}: LayoutParams & { modal?: ReactNode, params?: { lang?: string }; }) {
  const resolvedParams = params || { lang: defaultLocale };
  const session = await auth();

  return (
    <html lang={resolvedParams.lang || defaultLocale} className="h-full" suppressHydrationWarning>
      <head>
        <Script id="microsoft-clarity" strategy="afterInteractive">
          {`
            (function(c,l,a,r,i,t,y){
                c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
                t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
                t.onerror=function(){console.warn('Microsoft Clarity script failed to load')};
                y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
            })(window, document, "clarity", "script", "qlm400idqz");
          `}
        </Script>
      </head>
      <body
        suppressHydrationWarning
        className={cn(
          "h-full bg-background font-sans antialiased",
          GeistMono.variable,
          GeistSans.variable,
          CaptionFont.variable,
        )}
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="light"
          enableSystem={false}
          disableTransitionOnChange
          storageKey="theme"
        >
          <SessionProvider session={session}>
            <Toaster />
            <LanguageProvider>
              <ServerConfigProvider>
                {children}
                {modal}
              </ServerConfigProvider>
            </LanguageProvider>
          </SessionProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
