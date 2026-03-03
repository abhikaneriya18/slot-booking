import './globals.css';

export const metadata = {
  title: 'SlotSync — Smart Scheduling',
  description: 'A lightweight scheduling system for sharing availability and booking time slots.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <div className="bg-glow bg-glow-1" />
        <div className="bg-glow bg-glow-2" />
        <div style={{ position: 'relative', zIndex: 1 }}>{children}</div>
      </body>
    </html>
  );
}
