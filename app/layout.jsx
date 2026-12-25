import './editorial.css';
import { Analytics } from '@vercel/analytics/next';
import { SpeedInsights } from '@vercel/speed-insights/next';

export const metadata = {
  title: 'Raed Alnen — Freelance Web Developer',
  description: 'Freelance web developer in the UAE. Full-stack web apps, frontend builds and interactive 3D.',
};

export default function Layout({ children }) {
  return (
    <html lang="en">
      <body>
        {children}
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
