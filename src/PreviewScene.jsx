'use client';

import { Suspense, useEffect, useRef, useState } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import ArrowIcon from './ArrowIcon';

function City() {
  const { scene } = useGLTF('/previews/little-city.glb', false);
  return <primitive object={scene} />;
}

function Furniture({ model, position, scale = undefined }) {
  const { scene } = useGLTF('/previews/atelier-' + model + '.glb', '/previews/draco/');
  return <primitive object={scene} position={position} scale={scale} />;
}

function Room() {
  return <>
    <mesh position={[0, -0.12, 0]}>
      <boxGeometry args={[5, 0.24, 4]} /><meshStandardMaterial color="#a8896d" />
    </mesh>
    <mesh position={[0, 0.8, -2]}>
      <boxGeometry args={[5, 1.6, 0.13]} /><meshStandardMaterial color="#ded9cb" />
    </mesh>
    <mesh position={[-2.5, 0.8, 0]}>
      <boxGeometry args={[0.13, 1.6, 4]} /><meshStandardMaterial color="#b9b5a9" />
    </mesh>
    <Furniture model="area-rug" position={[0, 0, 0.3]} scale={[1.5, 1, 1.6]} />
    <Furniture model="standard-sofa" position={[0, 0, -1.35]} />
    <Furniture model="coffee-table" position={[0, 0.04, 0.44]} />
    <Furniture model="floor-lamp" position={[-1.75, 0, -1.32]} />
  </>;
}

const roomTarget = [0, 0.55, 0];
const cityTarget = [0, 1, 0];

function Camera({ city, angle, elevation }) {
  const { camera, invalidate } = useThree();
  useEffect(() => {
    const [x, y, z] = city ? cityTarget : roomTarget;
    const radius = city ? 54 : 8.4;
    const horizontal = radius * Math.cos(elevation);
    camera.position.set(x + Math.sin(angle) * horizontal, y + radius * Math.sin(elevation), z + Math.cos(angle) * horizontal);
    camera.lookAt(x, y, z);
    invalidate();
  }, [city, angle, elevation, camera, invalidate]);
  return null;
}

function Ready({ onReady, onFailure }) {
  const { gl } = useThree();
  useEffect(() => {
    const frame = requestAnimationFrame(onReady);
    const canvas = gl.domElement;
    canvas.addEventListener('webglcontextlost', onFailure);
    return () => {
      cancelAnimationFrame(frame);
      canvas.removeEventListener('webglcontextlost', onFailure);
    };
  }, [gl, onReady, onFailure]);
  return null;
}

export default function PreviewScene({ slug, onReady, onFailure }) {
  const city = slug === 'little-city';
  const [angle, setAngle] = useState(city ? 0.65 : 0.58);
  const [elevation, setElevation] = useState(city ? 0.64 : 0.52);
  const pointer = useRef(null);

  function start(event) {
    if (event.button !== 0 || event.target.closest('button')) return;
    pointer.current = [event.clientX, event.clientY];
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function move(event) {
    if (!pointer.current) return;
    const [x, y] = pointer.current;
    setAngle(value => value - (event.clientX - x) * 0.009);
    if (event.pointerType !== 'touch') {
      setElevation(value => Math.max(0.27, Math.min(1.25, value + (event.clientY - y) * 0.008)));
    }
    pointer.current = [event.clientX, event.clientY];
  }

  return <div className="scene-interaction" onPointerDown={start} onPointerMove={move}
    onLostPointerCapture={() => { pointer.current = null; }}>
    <Canvas frameloop="demand" dpr={[1, 1.5]} camera={{ fov: 42, near: 0.1, far: 180 }}>
      <color attach="background" args={[city ? '#a9c6db' : '#8c9296']} />
      <ambientLight intensity={1.2} />
      <directionalLight position={[7, 16, 8]} intensity={city ? 2.5 : 2.2} />
      <Camera city={city} angle={angle} elevation={elevation} />
      <Suspense fallback={null}>
        {city ? <City /> : <Room />}
        <Ready onReady={onReady} onFailure={onFailure} />
      </Suspense>
    </Canvas>
    <div className="scene-orbit" aria-label="Orbit controls">
      <button type="button" aria-label="Orbit left" onClick={() => setAngle(value => value + 0.3)}><ArrowIcon direction="left" /></button>
      <button type="button" aria-label="Orbit right" onClick={() => setAngle(value => value - 0.3)}><ArrowIcon /></button>
    </div>
  </div>;
}
