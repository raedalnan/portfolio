import './editorial.css';
import { Analytics } from '@vercel/analytics/next';
import { SpeedInsights } from '@vercel/speed-insights/next';

export const metadata = {
  title: 'Raed Alnen — Frontend Developer',
  description: 'Frontend development, interactive web, and 3D projects by Raed Alnen.',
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
