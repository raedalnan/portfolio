import {Html} from '@react-three/drei';
import {useEffect,useLayoutEffect,useRef,useState} from 'react';
import gsap from 'gsap';
import {projects} from './projects';
export function ProjectDisplay({playing}){
  const [index,select]=useState(0);
  const slide=useRef(null);
  useEffect(()=>{
    if(!playing)return;
    const timer=setTimeout(()=>select(i=>(i+1)%projects.length),5000);
    return ()=>clearTimeout(timer);
  },[playing,index]);
  useLayoutEffect(()=>{
    if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    const animation=gsap.timeline().fromTo(slide.current,
      {x:-7,clipPath:'inset(8% 0 20% 0)',filter:'drop-shadow(6px 0 #e9a265)'},
      {x:5,clipPath:'inset(0 0 5% 0)',duration:.09,ease:'steps(2)'})
      .to(slide.current,{x:-2,clipPath:'inset(2% 0 0 0)',duration:.06})
      .to(slide.current,{x:0,clipPath:'inset(0)',filter:'none',duration:.17});
    return ()=>animation.kill();
  },[index]);
  const p=projects[index];
  return <Html transform position={[6.926,7.65,-139.415]} rotation={[0,-64*Math.PI/180,0]} distanceFactor={4} zIndexRange={[2,1]}>
    <div className="billboard" aria-label="Project slideshow">
      <div className="slide" ref={slide}><img src={'/editorial/showcase-'+p.slug+'.svg'} alt=""/><div className="slideCopy"><small>Project {index+1} / {projects.length}</small><h3>{p.title}</h3><p>{p.description}</p></div></div>
    </div>
  </Html>
}
