import { PortfolioContact, PortfolioShell } from '../../src/PortfolioShell';

export const metadata = { title: 'Contact — Raed Alnen' };

export default function ContactPage() {
  return <PortfolioShell><main className="editorial-width"><PortfolioContact /></main></PortfolioShell>;
}
