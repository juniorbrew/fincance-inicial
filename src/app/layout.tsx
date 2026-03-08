import React from 'react';
import type { Metadata, Viewport } from 'next';
import '../styles/index.css';
import { AuthProvider } from '@/contexts/AuthContext';
import { ThemeProvider } from '@/contexts/ThemeContext';
import GoogleAnalyticsProvider from '@/components/common/GoogleAnalyticsProvider';
import LanguageProvider from '@/contexts/LanguageContext';

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
};

export const metadata: Metadata = {
  title: 'FinanceOS - Gestão Financeira',
  description: 'Gerencie suas finanças pessoais com inteligência',
  icons: {
    icon: [
      { url: '/favicon.ico', type: 'image/x-icon' }
    ],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <body>
        <ThemeProvider>
          <AuthProvider>
            <LanguageProvider>
              <GoogleAnalyticsProvider />
              {children}
            </LanguageProvider>
          </AuthProvider>
        </ThemeProvider>
</body>
    </html>
  );
}
