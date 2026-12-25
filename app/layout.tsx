import type { Metadata, Viewport } from 'next';
import Chrome from '@/components/Chrome';
import './globals.css';

export const metadata: Metadata = {
  title: 'Clarif',
  description: 'Perjelas dan perbesar foto',
  icons: { icon: '/logo.svg', apple: '/apple-icon.png' }
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f2f2f7' },
    { media: '(prefers-color-scheme: dark)', color: '#000000' }
  ]
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body>
        <Chrome>{children}</Chrome>
      </body>
    </html>
  );
}
