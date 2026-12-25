import './editorial.css';

export const metadata = {
  title: 'Raed Alnen — Freelance Web Developer',
  description: 'Freelance web developer in the UAE. Full-stack web apps, frontend builds and interactive 3D.',
};

export default function Layout({ children }) {
  return <html lang="en"><body>{children}</body></html>;
}
