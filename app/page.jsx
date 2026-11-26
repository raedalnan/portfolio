'use client';
import {useChapterMotion} from '../src/useChapterMotion';
import Contact from '../src/Contact';
import Arrival,{StreetBoundary} from '../src/Arrival';
import {PlayerProfile} from '../src/PlayerProfile';
import dynamic from 'next/dynamic';
import {useCallback,useEffect,useRef,useState} from 'react';
import gsap from 'gsap';
import {ScrollTrigger} from 'gsap/ScrollTrigger';
const Street=dynamic(()=>import('../src/StreetCanvas'),{ssr:false});
const bays=[['Web foundations','HTML, CSS, JavaScript, TypeScript'],['Frontend','React, Next.js'],['3D graphics','Three.js, WebGL, React Three Fiber, Drei'],['3D production','Blender, glTF, materials, lighting and animation']];
const stops=['Gateway','Projects','Skills','About'];
export default function Portfolio(){
  const [ready,setReady]=useState(false);
  const [percent,setPercent]=useState(0),[failed,setFailed]=useState(false);
  const report=useCallback(value=>setPercent(old=>Math.max(old,value)),[]);
  const fail=useCallback(()=>setFailed(true),[]);
  useChapterMotion(ready);
  const finish=useCallback(()=>setReady(true),[]);
  useEffect(()=>{if(location.hash==='#contact')finish();},[finish]);
  const [bay,setBay]=useState(0);
  const story=useRef(null),progress=useRef(0);
  const [active,setActive]=useState(0),[paused,setPaused]=useState(false),[perf,setPerf]=useState(false),[sample,setSample]=useState(null);
  useEffect(()=>{
    gsap.registerPlugin(ScrollTrigger);
    const preference=matchMedia('(prefers-reduced-motion: reduce)');
    const sync=()=>setPaused(preference.matches);
    sync();preference.addEventListener('change',sync);
    const trigger=ScrollTrigger.create({trigger:story.current,start:'top top',end:'bottom bottom',onUpdate:self=>{
      const position=self.progress*3;
      progress.current=preference.matches?Math.round(position):position;
      setActive(Math.round(position));
    }});
    return ()=>{trigger.kill();preference.removeEventListener('change',sync)};
  },[]);
  return <main data-chapter-scroll={ready ? "enabled" : undefined}>
    <Arrival ready={ready} percent={percent} failed={failed} onFinish={finish}/>
    <div inert={!ready}>
    <div className="story" data-stop={active} ref={story}>
      <div className="stage"><StreetBoundary onFinish={fail}><Street onReady={finish} onProgress={report} onFailure={fail} bay={bay} active={active} progress={progress} playing={!paused} showPerf={perf} onSample={setSample}/></StreetBoundary><div className="shade"/></div>
      <header><a className="signature" href="#gateway">Raed Alnen<span> / </span></a><nav aria-label="Portfolio chapters">{stops.map((name,i)=><a key={name} aria-current={active===i?'location':undefined} href={'#'+name.toLowerCase()}>{name}</a>)}<a href="#contact">Contact</a></nav></header>
      <section id="gateway"><article><p className="location">01 / Gateway</p><h1>Raed <br/>Alnen.</h1><p className="intro">I’m a frontend developer building interactive worlds with code.</p><a className="next" href="#projects">Explore projects <span>↓</span></a></article></section>
      <section id="projects" className="displayStop" aria-label="Projects"><h2>Projects</h2><div className="showcaseLink"><p>A small showcase of projects I’ve built.</p><a href="/projects">View all projects ↗</a></div></section>
      <section id="skills" className="displayStop" aria-label="Skills"><h2>Skills Shop</h2>{active===2&&<div className="bayGuide"><button aria-label="Previous display" onClick={()=>setBay((bay+3)%4)}>←</button><div aria-live="polite"><small>Skills Shop · {bay+1} / 4</small><strong>{bays[bay][0]}</strong><span>{bays[bay][1]}</span></div><button aria-label="Next display" onClick={()=>setBay((bay+1)%4)}>→</button></div>}</section>
      <section id="about" className="displayStop" aria-label="About"><h2>About me</h2><PlayerProfile/></section>
      <aside><button aria-pressed={paused} onClick={()=>setPaused(!paused)}>{paused?'Play motion':'Pause motion'}</button><button aria-pressed={perf} onClick={()=>setPerf(!perf)}>Perf</button>{perf&&sample&&<output>{sample.fps} FPS · {sample.calls} calls</output>}</aside>
    </div>
    <Contact/>
    </div>
  </main>
}



