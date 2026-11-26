import {notFound} from 'next/navigation';
import {projects} from '../../../src/projects';
export default async function Project({params}){
 const {slug}=await params;
 const project=projects.find(p=>p.slug===slug);
 if(!project)notFound();
 return <main className="projectPage"><a href="/projects">← All projects</a><h1>{project.title}</h1><img src={'/editorial/showcase-'+slug+'.svg'} alt={project.title+' preview'}/><p>{project.description}</p></main>
}
