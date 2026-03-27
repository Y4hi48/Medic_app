'use client';

import { useLanguage } from '@/lib/lang/language-provider';
import { useEffect } from 'react';
import { redirect } from 'next/navigation';

export default function HomePage() {
  const { isLoading, locale } = useLanguage();

  useEffect(() => {
    if (!isLoading) {
      redirect(`/${locale}/signin`);
    }
  }, [isLoading, locale]);

  // Show nothing while loading
  return null;
}