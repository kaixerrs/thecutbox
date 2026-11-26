import type { Metadata, Viewport } from 'next';
import { Barlow_Condensed, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';

const barlowCondensed = Barlow_Condensed({
  variable: '--font-barlow',
  subsets: ['latin'],
  weight: ['600', '700', '800'],
});

const plusJakartaSans = Plus_Jakarta_Sans({
  variable: '--font-jakarta',
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
});

export const metadata: Metadata = {
  title: 'The Cutbox - Sistem Antrian & Pantau 3 Cabang',
  description:
    'Sistem antrian cetak tiket thermal, kasir kapster Cash dan QRIS, tutup kasir buta, serta monitor real-time 3 cabang barbershop The Cutbox.',
  manifest: '/manifest.json',
};

export const viewport: Viewport = {
  themeColor: '#0C0D0F',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html
      lang="id"
      className={`${barlowCondensed.variable} ${plusJakartaSans.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-[var(--bg-canvas)] text-[var(--text-primary)] font-sans flex flex-col">
        {children}
      </body>
    </html>
  );
}
