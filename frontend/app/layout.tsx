import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = { title: 'Astra | AI Stock Analysis', description: 'NSE market analysis dashboard' };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
