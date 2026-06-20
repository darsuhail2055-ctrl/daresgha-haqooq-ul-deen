
import type {Metadata} from 'next';
import './globals.css';
import { FirebaseClientProvider } from '@/firebase';
import { Toaster } from '@/components/ui/toaster';
import { SplashScreen } from '@/components/brand/SplashScreen';
import { Suspense } from 'react';

export const metadata: Metadata = {
  title: 'School Management System | Dar Suhail Ashraf',
  description: 'A premium institutional management system for DARESGHA HAQOOQ UD DEEN | ZAKIR HUSSAIN SHAH.',
  icons: {
    icon: '/favicon.ico',
  }
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap" rel="stylesheet" />
      </head>
      <body className="font-body antialiased selection:bg-primary/20 bg-black">
        <Suspense fallback={<div className="bg-black min-h-screen" />}>
          <FirebaseClientProvider>
            <SplashScreen />
            {children}
            <Toaster />
          </FirebaseClientProvider>
        </Suspense>
      </body>
    </html>
  );
}
