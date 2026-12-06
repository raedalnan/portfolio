import { contactLinks } from './portfolio-projects';
import ArrowIcon from './ArrowIcon';

export function PortfolioShell({ children }) {
  return <div className="editorial" id="top">
    <header className="editorial-nav editorial-width">
      <a className="editorial-brand" href="/" aria-label="Raed Alnen, return home">
        <img src="/editorial/raed.jpg" width="32" height="32" alt="" />
        Raed Alnen
      </a>
      <nav aria-label="Main navigation">
        <a href="/#work">Work</a><a href="/#about">About</a><a href="/#contact">Contact</a>
      </nav>
    </header>
    {children}
    <footer className="editorial-footer editorial-width">
      <a href="/">Raed</a><span>Frontend Developer · UAE</span><a href="#top">Back to top <ArrowIcon direction="up" /></a>
    </footer>
  </div>;
}

export function PortfolioContact() {
  return <section id="contact" className="editorial-section">
    <p className="eyebrow">03</p>
    <div className="editorial-contact-heading"><p>Have a role or project in mind?</p>
    <h2>Let’s make something<br /> useful <em>and</em> memorable.</h2></div>
    <div className="editorial-contact-links">
      {contactLinks.map(([label, text, href]) =>
        <a key={label} href={href}><span>{label}</span><strong>{text}</strong><ArrowIcon direction="external" /></a>
      )}
    </div>
  </section>;
}
