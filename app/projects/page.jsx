import {projects} from '../../src/projects';
export const metadata={title:'Projects — Raed Alnen'};
export default function Projects(){return <main className="projectPage"><a href="/#projects">← Back to the street</a><h1>Projects</h1><div className="projectGrid">{projects.map(p=><article key={p.slug}><img src={'/editorial/showcase-'+p.slug+'.svg'} alt=""/><h2>{p.title}</h2><p>{p.description}</p><a href={p.url}>Explore {p.title} ↗</a></article>)}</div></main>}
