import './globals.css';

export const metadata = {
  title: '16 Dias · Planificação e Reporte | ONU Mulheres Moçambique',
  description: 'Sistema de planificação e reporte das actividades dos 16 Dias de Activismo contra a VBG 2026.',
};
export const viewport = { width: 'device-width', initialScale: 1, themeColor: '#F26A21' };

export default function RootLayout({ children }) {
  return (
    <html lang="pt">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link href="https://fonts.googleapis.com/css2?family=Archivo:wght@500;700;800&family=Source+Sans+3:wght@400;600;700&display=swap" rel="stylesheet" />
      </head>
      <body>{children}</body>
    </html>
  );
}
