import { PortfolioShell, PortfolioContact } from '../src/PortfolioShell';
import { HeroMedia, ProjectMedia, PreviewProvider } from '../src/PortfolioMedia';
import LevelUaePreview from '../src/LevelUaePreview';
import ArrowIcon from '../src/ArrowIcon';
import { projects, levelUae } from '../src/portfolio-projects';

const skills = [
  ['Frontend', 'React, Next.js, TypeScript, Tailwind CSS, Astro, Vite'],
  ['Interactive 3D', 'Three.js, React Three Fiber, Drei, Rapier'],
  ['Backend', 'Node.js, Express, REST APIs, PostgreSQL, Prisma'],
  ['Deployment', 'Docker, Linux, GitHub Actions, Vercel, DNS and TLS'],
  ['Testing', 'Vitest, Playwright'],
  ['AI-assisted development', 'Codex, Claude Code, OpenCode, with every change reviewed and tested'],
];

export default function Portfolio() {
  return <PortfolioShell>
    <PreviewProvider>
      <main className="editorial-width">
        <section className="editorial-hero" id="gateway">
          <div className="editorial-hero-copy">
            <p className="eyebrow hero-status">UAE · Available for freelance work</p>
            <h1>I'm Raed</h1>
            <h2>Freelance Web Developer <span>·</span> Full‑Stack &amp; 3D</h2>
            <p>I build web apps from the first idea to the live site, and add 3D where it makes the experience clearer or more memorable.</p>
            <div className="editorial-actions"><a className="editorial-primary" href="#work">View Projects <ArrowIcon /></a><a className="editorial-link" href="#contact">Contact <ArrowIcon direction="external" /></a></div>
          </div>
          <HeroMedia />
        </section>
        <section id="work" className="editorial-section">
          <div id="projects" className="section-intro">
            <div><p className="eyebrow">01</p><h2>Selected Work</h2></div>
            <p>Live web products, interactive 3D experiences and a client prototype.</p>
          </div>
          <div className="editorial-projects">
            {projects.map((project, index) => <article key={project.slug} className={index === 0 ? 'editorial-featured' : undefined}>
              <ProjectMedia slug={project.slug} title={project.title} thumbnail={project.thumbnail} interactive={project.interactive} />
              <div className="editorial-project-copy">
                <div><p className="eyebrow">{project.category}</p><h3>{project.title}</h3><p>{project.description}</p></div>
                <div className="editorial-project-footer">
                  <ul className="editorial-tags" aria-label="Technologies">{project.tools.map(item => <li key={item}>{item}</li>)}</ul>
                  <a className="editorial-link" href={project.demo}>View Project <ArrowIcon direction="external" /><span className="sr-only">, {project.title}</span></a>
                </div>
                <div className="project-links">
                  <a className={project.interactive ? 'editorial-link' : 'project-details-link'} href={'/projects/' + project.slug}>
                    Project details<span className="sr-only">, {project.title}</span>{!project.interactive && <ArrowIcon />}
                  </a>
                  {!project.interactive && project.source && <a className="editorial-link" href={project.source}>Source code <ArrowIcon direction="external" /><span className="sr-only">, {project.title}</span></a>}
                </div>
              </div>
            </article>)}
            <article className="editorial-web-project">
              <LevelUaePreview />
              <div className="editorial-project-copy">
                <div><p className="eyebrow">{levelUae.category}</p><h3>{levelUae.title}</h3><p>{levelUae.description}</p></div>
                <a className="editorial-link" href={levelUae.demo}>View Project <ArrowIcon direction="external" /><span className="sr-only">, {levelUae.title}</span></a>
              </div>
            </article>
          </div>
        </section>
        <section id="skills" className="editorial-section">
          <div className="section-intro">
            <div><p className="eyebrow">02</p><h2>Skills</h2></div>
            <p>The tools I use to design, build, test and deploy.</p>
          </div>
          <dl className="editorial-skills">
            {skills.map(([group, tools]) => <div key={group}><dt>{group}</dt><dd>{tools}</dd></div>)}
          </dl>
        </section>
        <section id="about" className="editorial-section">
          <div className="section-intro"><div><p className="eyebrow">03</p><h2>About</h2></div></div>
          <div className="editorial-about">
            <h3>Engineering foundations.<br />A feel for interaction.</h3>
            <div>
              <p>I’m a freelance web developer based in the UAE with a background in Informatics Engineering. I’m interested in where reliable software, clear design, and interactive experiences meet.</p>
              <p>I take on full-stack web apps, frontend builds and interactive 3D, and I work with clients in Arabic and English.</p>
            </div>
          </div>
        </section>
        <PortfolioContact />
      </main>
    </PreviewProvider>
  </PortfolioShell>;
}
