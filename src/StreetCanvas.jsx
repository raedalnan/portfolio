import React, { Component, Suspense, useEffect, useMemo, useRef, useState } from 'react';

import { Canvas, useFrame, useThree } from '@react-three/fiber';

import { Bloom, DepthOfField, EffectComposer, Vignette } from '@react-three/postprocessing';
import { Color, Object3D, Vector3, Frustum, Matrix4, Sphere } from 'three';

import StreetSections,{useStreetFile} from './StreetSections';
import {ProjectDisplay} from './StreetDisplays';
import PortalEffects from './PortalEffects';
import CrystalStorm from './CrystalStorm';
import PerfSampler from './PerfSampler';
import { createStreetMixers } from './streetAnimation';
import dragonShot from './dragon-shot.json';

const { target: portal, overview } = dragonShot;

function Fitting({file}){
  const {scene}=useStreetFile('./street/'+file);
  return <primitive object={scene}/>;
}

function DragonLight({ light }) {
  const target = useMemo(() => {
    const object = new Object3D();
    object.position.set(...light.target);
    return object;
  }, [light]);
  const color = useMemo(() => new Color(...light.color), [light]);
  return <>
    <primitive object={target}/>
    <spotLight name={light.name} position={light.position} target={target} color={color}
      intensity={light.intensity} angle={light.angle} penumbra={.68} distance={33}/>
  </>;
}

function Street({ progress, playing, economy, active, bay,onReady,onProgress }) {
  const {scene, animations} = useStreetFile('./neon-street.glb',onProgress);
  const {motionMixer} = useMemo(() => createStreetMixers(scene,animations),[scene,animations]);
  const encounter=useMemo(()=>{
    const near=[], far=[];
    scene.traverse(node=>{
      if(node.userData.nearDragon)near.push(node);
      if(node.userData.distanceDragon)far.push(node);
      if(node.isMesh)for(const mat of [node.material].flat()){
        if(!/^Crystal (scarlet|ember|crimson)$/.test(mat.name))continue;
        mat.depthWrite=false;
        mat.onBeforeCompile=shader=>{
          shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',
            'outgoingLight += vec3(.73,.014,.04)*pow(1.0-abs(dot(normal,normalize(vViewPosition))),2.8);\n#include <opaque_fragment>');
        };
      }
    });
    return {near,far,frustum:new Frustum(),matrix:new Matrix4(),bounds:new Sphere(new Vector3(...portal),19)};
  },[scene]);
  const shots = useMemo(() => [
    [overview, [-5.8,3.7,-153.6]],
    [[.25,7.65,-136.16],[6.926,7.65,-139.415]],
    [[6.2,2.75,-110],[-7.7,2.75,-110]],
    [[-2.4,2.65,-92],[-8.01,2.65,-92]]
  ].map(pair=>pair.map(coords=>new Vector3(...coords))),[]);
  const bayOffset=useRef(-7.05);
  const aim=useMemo(()=>new Vector3(),[]);
  useFrame(({camera,size}, dt) => {
    const value=Math.max(0,Math.min(3,progress.current));
    const index=Math.min(2,Math.floor(value));
    const t=value-index;
    const blend=t*t*(3-2*t);
    camera.position.lerpVectors(shots[index][0],shots[index+1][0],blend);
    aim.lerpVectors(shots[index][1],shots[index+1][1],blend);
    if(size.width<700 && value<1)aim.x+=5*(1-blend);
    const compact=size.width<700;
    const shopWeight=index===1?blend:index===2?1-blend:0;
    const targetOffset=[-7.05,-3.32,3.32,7.05][bay];
    bayOffset.current+= (targetOffset-bayOffset.current)*(playing?1-Math.exp(-Math.min(dt,.1)*8):1);
    if(compact){
      camera.position.z-=shopWeight*bayOffset.current;
      aim.z-=shopWeight*bayOffset.current;
      camera.position.x-=shopWeight*9;
      camera.position.y-=shopWeight*.52;
      aim.y-=shopWeight*.52;
    }
    const aspect=size.width/size.height;
    const fit=(width,depth)=>Math.max(36,2*Math.atan(width/(2*depth*aspect))*180/Math.PI);
    const fovs=[49,Math.max(44,fit(8.7,7.42)),compact?fit(4.1,4.9):fit(21.4,13.9),Math.max(2*Math.atan(5.9/9.52)*180/Math.PI,fit(5.1,5.61))];
    const fov=fovs[index]+(fovs[index+1]-fovs[index])*blend;
    if(camera.fov!==fov){camera.fov=fov;camera.updateProjectionMatrix();}
    camera.lookAt(aim);
    camera.updateMatrixWorld();
    const step=Math.min(dt,.08);
      const distance=camera.position.distanceTo(encounter.bounds.center);
      encounter.frustum.setFromProjectionMatrix(encounter.matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
      const visible=encounter.frustum.intersectsSphere(encounter.bounds);
      for(const mesh of encounter.near)mesh.visible=visible && distance<58;
      for(const mesh of encounter.far)mesh.visible=visible && distance>=58 && distance<155;
    if (playing) {
      if(visible && distance<155)motionMixer.update(step);
    }
  });
  return <>
    <primitive object={scene}/><StreetSections playing={playing} onReady={onReady} onProgress={onProgress}/>
    {active===1 && <Suspense fallback={null}><Fitting file="project-bezel.glb"/></Suspense>}
    {active===2 && <><pointLight position={[-5,4,-115]} color="#72e3d2" intensity={42} distance={12}/><pointLight position={[-5,3,-104]} color="#ffc078" intensity={36} distance={12}/></>}
    {active===1 && <ProjectDisplay playing={playing}/>}
    <ambientLight intensity={.89} color="#d8e7ff"/>
    <hemisphereLight args={['#c4d6ff','#666080',1.21]}/>
    {active===0 && !economy && <>
    <pointLight position={[-2.65,6.15,-158.8]} color="#a6d4ff" intensity={64} distance={23}/>
    <pointLight position={[2.75,5.2,-165.2]} color="#ff481c" intensity={62} distance={18}/>
    <pointLight position={[-2.95,3.9,-167.15]} color="#ff210d" intensity={33} distance={15}/>
    <pointLight position={[2.8,1.33,-163.3]} color="#ff7246" intensity={14} distance={11}/>
    </>}
    {active===0 && dragonShot.lights.map(light => <DragonLight key={light.name} light={light}/>)}
    <PortalEffects playing={playing}/>
    {active===0 && <CrystalStorm scene={scene} playing={playing} economy={economy}/>}

    
  </>;
}

class PreviewBoundary extends Component {
  componentDidCatch(){this.props.onReady();}
  state = {error: false};
  static getDerivedStateFromError() { return {error: true}; }
  render() {
    return this.state.error ? <p className="message">The 3D scene could not load. Check WebGL support and reload.</p> : this.props.children;
  }
}

function AdaptiveResolution({onEconomy}){
  const bucket=useRef({seconds:0,frames:0});
  useFrame(({gl,setDpr},dt)=>{
    const b=bucket.current;
    b.seconds+=dt;b.frames++;
    if(b.seconds<2 || b.frames<8)return;
    const mean=b.seconds/b.frames;
    b.seconds=b.frames=0;
    const dpr=gl.getPixelRatio(), ceiling=Math.min(window.devicePixelRatio,2);
    if(mean>.020 && dpr>1)setDpr(Math.max(1,dpr-.125));
    else if(mean<.0172 && dpr<ceiling)setDpr(Math.min(ceiling,dpr+.25));
    if(mean>.020 && dpr<=1)onEconomy(true);
    else if(mean<.015)onEconomy(false);
  });
  return null;
}
function AboutAtmosphere({progress,effect}){
  const amount=useRef(0);
  useFrame(({scene},dt)=>{
    const t=Math.min(1,Math.max(0,(progress.current-2.5)*2));
    const target=t*t*(3-2*t);
    amount.current+=(target-amount.current)*(1-Math.exp(-Math.min(dt,.1)*6));
    const k=amount.current;
    scene.fog.near=27-25*k;
    scene.fog.far=102-82*k;
    if(effect.current){
      effect.current.bokehScale=2.8*k;
      effect.current.blendMode.opacity.value=.70*k;
    }
  });
  return null;
}
export default function StreetCanvas({progress,playing,showPerf,onSample,active,bay,onReady,onProgress,onFailure}) {
  const [economy,setEconomy]=useState(false);
  const viewport=useRef(null);
  const depthEffect=useRef(null);
  const [visible,setVisible]=useState(true);
  useEffect(()=>{
    const observer=new IntersectionObserver(([entry])=>setVisible(entry.isIntersecting));
    observer.observe(viewport.current);
    return ()=>observer.disconnect();
  },[]);
  return <div className="viewport" data-swarm={playing} ref={viewport}><PreviewBoundary onReady={onFailure}><Canvas frameloop={visible?'always':'never'} gl={{antialias:true,powerPreference:"high-performance"}} dpr={[1,2]} camera={{position:overview,fov:49,near:.1,far:500}}
      fallback={<p className="message">Explore the portfolio below.</p>}>
      <color attach="background" args={['#25364b']}/>
      <fog attach="fog" args={['#25364b', 27, 102]}/>
      <Suspense fallback={null}>
        <Street progress={progress} playing={playing} economy={economy} active={active} bay={bay} onReady={onReady} onProgress={onProgress}/>

      </Suspense>
      <AdaptiveResolution onEconomy={setEconomy}/>
      {showPerf && <PerfSampler onSample={onSample}/>}
      <AboutAtmosphere progress={progress} effect={depthEffect}/>
      {(!economy||active===3) && <EffectComposer multisampling={0}>
        {active===3 && <DepthOfField ref={depthEffect} focusDistance={3.4} focusRange={1.4} opacity={0} bokehScale={0} resolutionScale={.5}/>}
        {!economy && <Bloom intensity={.34} luminanceThreshold={1.06} luminanceSmoothing={.18} mipmapBlur/>}
        {!economy && <Vignette offset={.20} darkness={.28}/>}
      </EffectComposer>}
    </Canvas></PreviewBoundary></div>;
}

