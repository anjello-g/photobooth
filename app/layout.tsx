import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { Manrope } from 'next/font/google';
import { BoothProvider } from '@/components/BoothProvider';
import './globals.css';

const manrope = Manrope({
  subsets: ['latin'],
  display: 'swap',
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-manrope',
});

export const metadata: Metadata = {
  title: 'PHOTOBOOTH',
  description: 'A clean, premium photobooth. Capture, style, and keep the moment.',
  appleWebApp: { capable: true, title: 'PHOTOBOOTH', statusBarStyle: 'black-translucent' },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#F8F6F1',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={manrope.variable}>
      <body className={manrope.className}>
        <BoothProvider>{children}</BoothProvider>
      </body>
    </html>
  );
}
