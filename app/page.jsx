import { PortfolioShell, PortfolioContact } from '../src/PortfolioShell';
import { HeroMedia, ProjectMedia, PreviewProvider } from '../src/PortfolioMedia';
import LevelUaePreview from '../src/LevelUaePreview';
import ArrowIcon from '../src/ArrowIcon';
import { featuredProjects, levelUae, projectThumbnails } from '../src/portfolio-projects';

export default function Portfolio() {
  return <PortfolioShell>
    <PreviewProvider>
      <main className="editorial-width">
        <section className="editorial-hero" id="gateway">
          <div className="editorial-hero-copy">
            <p className="eyebrow hero-status">UAE · Available for opportunities</p>
            <h1>I'm Raed</h1>
            <h2>Frontend Developer <span>·</span> Interactive Web &amp; 3D</h2>
            <p>I build thoughtful, responsive web interfaces and add 3D where it makes the experience clearer, richer, or more memorable.</p>
            <div className="editorial-actions"><a className="editorial-primary" href="#work">View Projects <ArrowIcon /></a><a className="editorial-link" href="#contact">Contact <ArrowIcon direction="external" /></a></div>
          </div>
          <HeroMedia />
        </section>
        <section id="work" className="editorial-section">
          <div id="projects" className="section-intro">
            <div><p className="eyebrow">01</p><h2>Selected Work</h2></div>
            <p>A selection of interfaces and interactive systems, built with care for both the code and the person using it.</p>
          </div>
          <div className="editorial-projects">
            {featuredProjects.map((project, index) => <article key={project.slug} className={index === 0 ? 'editorial-featured' : undefined}>
              <ProjectMedia slug={project.slug} title={project.title} thumbnail={projectThumbnails[project.slug]} />
              <div className="editorial-project-copy">
                <div><p className="eyebrow">{project.category}</p><h3>{project.title}</h3><p>{project.description}</p></div>
                <div className="editorial-project-footer">
                  <ul className="editorial-tags" aria-label="Technologies">{project.tools.map(item => <li key={item}>{item}</li>)}</ul>
                  <a className="editorial-link" href={project.demo}>View Project <ArrowIcon direction="external" /><span className="sr-only">, {project.title}</span></a>
                </div>
                <div><a className="editorial-link" href={'/projects/' + project.slug}>Project details<span className="sr-only">, {project.title}</span></a></div>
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
        <section id="about" className="editorial-section">
          <div className="section-intro"><div><p className="eyebrow">02</p><h2>About</h2></div></div>
          <div className="editorial-about">
            <h3>Engineering foundations.<br />A feel for interaction.</h3>
            <div>
              <p>I’m a frontend developer based in the UAE with a background in Informatics Engineering. I’m interested in where reliable software, clear design, and interactive experiences meet.</p>
              <p>I enjoy working with 3D on the web and I’m open to frontend roles across product, platform, and creative technology teams.</p>
              <ul className="editorial-tags"><li>React &amp; TypeScript</li><li>Responsive interfaces</li><li>WebGL &amp; Three.js</li><li>Interaction design</li></ul>
            </div>
          </div>
        </section>
        <PortfolioContact />
      </main>
    </PreviewProvider>
  </PortfolioShell>;
}
