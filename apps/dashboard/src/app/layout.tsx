import type { ReactNode } from 'react';

export const metadata = {
  title: 'DevMind AI — Approval Dashboard',
  description: 'Human-in-the-loop AI Software Development Team',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: 'system-ui, sans-serif', margin: 0, padding: '24px', background: '#0b0f17', color: '#e5e7eb' }}>
        {children}
      </body>
    </html>
  );
}
