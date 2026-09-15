import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Panel — Juli',
  description: 'Economía y tareas, en un solo lugar',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body className="font-sans">{children}</body>
    </html>
  );
}
