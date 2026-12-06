import type { Metadata, Viewport } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';

import { AppProviders } from '@/providers/app-providers';

import './globals.css';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

const description =
  'Discover movies, swipe your favorites and find the perfect movie to watch with friends.';

export const metadata: Metadata = {
  title: {
    default: 'MovieMatch - Find your next movie together',
    template: '%s | MovieMatch',
  },

  description,

  applicationName: 'MovieMatch',

  keywords: [
    'movies',
    'movie matching',
    'movie discovery',
    'watchlist',
    'movie night',
    'TMDB',
  ],

  openGraph: {
    title: 'MovieMatch - Less scrolling. More watching.',
    description,
    siteName: 'MovieMatch',
    type: 'website',
    locale: 'en_US',
  },

  twitter: {
    card: 'summary',
    title: 'MovieMatch',
    description,
  },

  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#09090b',
  colorScheme: 'dark',
  viewportFit: 'cover',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased min-h-screen`}
      >
        <AppProviders>
          {children}
        </AppProviders>
      </body>
    </html>
  );
}