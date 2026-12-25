import { notFound, redirect } from 'next/navigation';
import { PortfolioShell } from '../../../src/PortfolioShell';
import { PreviewProvider, ProjectMedia } from '../../../src/PortfolioMedia';
import { projects } from '../../../src/portfolio-projects';
import ArrowIcon from '../../../src/ArrowIcon';

export function generateStaticParams() {
  return projects.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const project = projects.find(item => item.slug === slug);
  return project && { title: project.title + ' — Raed Alnen', description: project.description };
}

export default async function Project({ params }) {
  const { slug } = await params;
  if (slug === 'home-designer') redirect('/projects/home-design');
  const project = projects.find(item => item.slug === slug);
  if (!project) notFound();
  const next = projects[projects.indexOf(project) + 1];
  return <PortfolioShell>
    <main className="editorial-width editorial-detail">
      <a className="editorial-link" href="/#work"><ArrowIcon direction="left" /> All projects</a>
      <div className="detail-intro">
        <div><p className="eyebrow">{project.category}</p>
        <h1>{project.title}</h1></div>
        <div><p>{project.detailDescription || project.description}</p>
        <dl><div><dt>Role</dt><dd>{project.role}</dd></div><div><dt>Tools</dt><dd>{project.tools.join(', ')}</dd></div></dl></div>
      </div>
      <PreviewProvider>
        <ProjectMedia slug={slug} title={project.title} thumbnail={project.thumbnail} interactive={project.interactive} />
      </PreviewProvider>
      <section className="editorial-section detail-section">
        <p className="eyebrow">01 · Overview</p><div><h2>{project.overviewTitle}</h2><p>{project.overview}</p></div>
      </section>
      <section className="editorial-section detail-section">
        <p className="eyebrow">02 · Contribution</p><div><h2>What I Built</h2><ol>{project.contributions.map(item => <li key={item}>{item}</li>)}</ol></div>
      </section>
      <section className="editorial-section detail-section">
        <p className="eyebrow">03 · Technical challenge</p>
        <div><h2>{project.challengeTitle}</h2><h3>Challenge</h3><p>{project.challenge}</p><h3>Approach</h3><p>{project.approach}</p></div>
      </section>
      <section className="editorial-section detail-links">
        <h2>Explore the project</h2>
        <div className="editorial-actions">
          <a className="editorial-primary" href={project.demo}>Live Demo <ArrowIcon direction="external" /></a>
          {project.source && <a className="editorial-link" href={project.source}>Source Code <ArrowIcon direction="external" /></a>}
        </div>
      </section>
      {next && <a className="detail-next" href={'/projects/' + next.slug}><span className="eyebrow">Next project</span><h2>{next.title} <ArrowIcon /></h2></a>}
    </main>
  </PortfolioShell>;
}
