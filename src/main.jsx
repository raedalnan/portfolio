import React, { Component, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { Bloom, EffectComposer, Vignette } from '@react-three/postprocessing';
import { Color, Object3D, Vector3, Frustum, Matrix4, Sphere } from 'three';
import './style.css';
import StreetSections,{useStreetFile} from './StreetSections';
import PortalEffects from './PortalEffects';
import CrystalStorm from './CrystalStorm';
import PerfSampler from './PerfSampler';
import { createStreetMixers } from './streetAnimation';
import dragonShot from './dragon-shot.json';
import { Analytics } from "@vercel/analytics/next"

const { target: portal, overview } = dragonShot;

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

function Street({ touring, playing, onReady, economy }) {
  const {scene, animations, cameras} = useStreetFile('./neon-street.glb');
  const {motionMixer,cameraMixer} = useMemo(() => createStreetMixers(scene,animations),[scene,animations]);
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
  const orbit = useRef();
  const camera = useThree(state => state.camera);
  const tour = cameras.find(item => item.name === 'Pedestrian view') ?? cameras[0];
  const worldPosition = useMemo(() => new Vector3(), []);
  useEffect(() => {
    onReady(animations.length);
  }, [animations.length,onReady]);
  useEffect(() => {
    if (touring) {
      cameraMixer.setTime(0);
    } else {
      camera.fov = 49;
      camera.position.set(...overview);
      camera.lookAt(...portal);
      camera.updateProjectionMatrix();
      orbit.current?.target.set(...portal);
      orbit.current?.update();
    }
  },[touring,camera,cameraMixer]);
  useFrame((_, dt) => {
    const step = Math.min(dt,.08);
      const distance=camera.position.distanceTo(encounter.bounds.center);
      encounter.frustum.setFromProjectionMatrix(encounter.matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
      const visible=encounter.frustum.intersectsSphere(encounter.bounds);
      for(const mesh of encounter.near)mesh.visible=visible && distance<58;
      for(const mesh of encounter.far)mesh.visible=visible && distance>=58 && distance<155;
    if (playing) {
      if(visible && distance<155)motionMixer.update(step);
      if (touring) cameraMixer.update(step);
    }
    if (touring && tour) {
      tour.getWorldPosition(worldPosition);
      camera.position.copy(worldPosition);
      tour.getWorldQuaternion(camera.quaternion);
      if (camera.fov !== tour.fov) {
        camera.fov = tour.fov;
        camera.updateProjectionMatrix();
      }
    }
  });
  return <>
    <primitive object={scene}/><StreetSections/>
    <ambientLight intensity={.89} color="#d8e7ff"/>
    <hemisphereLight args={['#c4d6ff','#666080',1.21]}/>
    {!economy && <>
    <pointLight position={[-2.65,6.15,-158.8]} color="#a6d4ff" intensity={64} distance={23}/>
    <pointLight position={[2.75,5.2,-165.2]} color="#ff481c" intensity={62} distance={18}/>
    <pointLight position={[-2.95,3.9,-167.15]} color="#ff210d" intensity={33} distance={15}/>
    <pointLight position={[2.8,1.33,-163.3]} color="#ff7246" intensity={14} distance={11}/>
    </>}
    {dragonShot.lights.map(light => <DragonLight key={light.name} light={light}/>)}
    <PortalEffects playing={playing}/>
    <CrystalStorm scene={scene} playing={playing} economy={economy}/>
    <OrbitControls ref={orbit} enabled={!touring} target={portal} enableDamping maxDistance={210}/>
    
  </>;
}

class PreviewBoundary extends Component {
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
    const dpr=gl.getPixelRatio(), ceiling=Math.min(window.devicePixelRatio,1.5);
    if(mean>.01695 && dpr>.6)setDpr(Math.max(.6,dpr-.125));
    else if(mean<.014 && dpr<ceiling)setDpr(Math.min(ceiling,dpr+.25));
    if(mean>.018 && dpr<=.875)onEconomy(true);
    else if(mean<.016)onEconomy(false);
  });
  return null;
}
function App() {
  const [economy,setEconomy]=useState(false);
  const [touring,setTouring] = useState(false);
  const [playing,setPlaying] = useState(true);
  const [clips,setClips] = useState(0);
  const [showPerf,setShowPerf] = useState(false);
  const [sample,setSample] = useState(null);
  return <main>
    <div className="viewport"><PreviewBoundary><Canvas gl={{antialias:false,powerPreference:"high-performance"}} dpr={[1,1.5]} camera={{position:overview,fov:49,near:.1,far:500}}
      fallback={<p className="message">This browser does not support WebGL.</p>}>
      <color attach="background" args={['#25364b']}/>
      <fog attach="fog" args={['#25364b', 25, 155]}/>
      <Suspense fallback={null}>
        <Street touring={touring} playing={playing} onReady={setClips} economy={economy}/>
      </Suspense>
      <AdaptiveResolution onEconomy={setEconomy}/>
      {showPerf && <PerfSampler onSample={setSample}/>}
      {!economy && <EffectComposer multisampling={0}><Bloom intensity={.34} luminanceThreshold={1.06} luminanceSmoothing={.18} mipmapBlur/><Vignette offset={.20} darkness={.28}/></EffectComposer>}
    </Canvas></PreviewBoundary></div>
    {!clips && <p className="message" role="status">Loading street…</p>}
    <header><h1>Neon Street</h1><div className="buttons">
      <button disabled={!clips} aria-pressed={!touring} onClick={() => setTouring(false)}>Orbit</button>
      <button disabled={!clips} aria-pressed={touring} onClick={() => {setTouring(true);setPlaying(true);}}>Camera tour</button>
      <button disabled={!clips} onClick={() => setPlaying(value => !value)}>{playing ? 'Pause' : 'Play'}</button>
      <button disabled={!clips} aria-pressed={showPerf} onClick={() => {
        setSample(null);
        setShowPerf(value => !value);
      }}>Perf</button>
    </div></header>
    {showPerf && <aside className="perf" aria-label="Rendering performance">
      {sample ? <dl>
        <div><dt>FPS</dt><dd>{sample.fps}</dd></div>
        <div><dt>Frame time</dt><dd>{sample.frameMs} ms</dd></div>
        <div><dt>Draw calls</dt><dd>{sample.calls.toLocaleString()}</dd></div>
        <div><dt>Triangles</dt><dd>{sample.triangles.toLocaleString()}</dd></div>
      </dl> : <p>Measuring frames…</p>}
    </aside>}
  </main>;
}
createRoot(document.getElementById('root')).render(<App/>);





