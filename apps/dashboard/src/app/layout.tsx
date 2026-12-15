import type { ReactNode } from 'react';
import { Inter, Noto_Sans_Bengali } from 'next/font/google';

const inter = Inter({ subsets: ['latin'] });
const notoBengali = Noto_Sans_Bengali({ subsets: ['bengali'], weight: ['400', '600', '700'] });

export const metadata = {
  title: 'DevMind AI — Workspace',
  description: 'Human-in-the-loop Multi-Agent Software Development Team',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="bn">
      <body
        style={{
          fontFamily: `${inter.style.fontFamily}, ${notoBengali.style.fontFamily}, sans-serif`,
          margin: 0,
          padding: '32px 20px',
          backgroundColor: '#0A0A0C',
          backgroundImage:
            'radial-gradient(circle at 50% 0%, rgba(99, 102, 241, 0.16), transparent 50%), linear-gradient(rgba(255, 255, 255, 0.02) 1px, transparent 1px), linear-gradient(90deg, rgba(255, 255, 255, 0.02) 1px, transparent 1px)',
          backgroundSize: '100% 100%, 32px 32px, 32px 32px',
          minHeight: '100vh',
          color: '#F4F4F5',
          lineHeight: 1.6,
        }}
      >
        {children}
      </body>
    </html>
  );
}
