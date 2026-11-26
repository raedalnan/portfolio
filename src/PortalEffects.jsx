import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { AdditiveBlending, Color, DoubleSide, Vector2, Vector3 } from 'three';
import portalVertex from './shaders/portal-vertex.glsl';
import portalFragment from './shaders/portal-fragment.glsl';
import fireflyVertex from './shaders/fireflies-vertex.glsl';
import fireflyFragment from './shaders/fireflies-fragment.glsl';

const opening = new Vector3(0, 4.125, -166.08);
const particleOrigin = [0, 0, -165.35];

function makeParticles() {
  const count = 240;
  const positions = new Float32Array(count * 3);
  const scales = new Float32Array(count);
  let seed = 127;
  const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  for (let i = 0; i < count; i++) {
    const angle = random() * Math.PI * 2;
    const radius = 1.8 + random() * 5.1;
    positions.set([Math.cos(angle) * radius, .35 + Math.pow(random(), 1.45) * 7.1, Math.sin(angle) * radius * .65], i * 3);
    scales[i] = .30 + random() * .75;
  }
  return { positions, scales };
}

export default function PortalEffects({ playing }) {
  const time = useRef(0);
  const portalMaterial = useRef();
  const swarmMaterial = useRef();
  const portal = useMemo(() => ({
    uTime: { value: 0 },
    uColorStart: { value: new Color('#591007') },
    uColorEnd: { value: new Color('#ff3a10') },
    uColorWhite: { value: new Color('#ffdcc4') },
  }), []);
  const fireflies = useMemo(() => ({
    uTime: { value: 0 },
    uSize: { value: 116 },
    uHeight: { value: 800 },
    uPixelRatio: { value: 1 },
    uMouse: { value: new Vector2() },
    uMouseStrength: { value: 0 },
  }), []);
  const particles = useMemo(makeParticles, []);
  const canvas = useThree(state => state.gl.domElement);
  const cursor = useMemo(() => ({ position: new Vector2(), active: false }), []);
  useEffect(() => {
    const surface = canvas.closest('.viewport') ?? canvas;
    function move(event) {
      const bounds = canvas.getBoundingClientRect();
      cursor.position.set(2 * (event.clientX - bounds.left) / bounds.width - 1,
        1 - 2 * (event.clientY - bounds.top) / bounds.height);
      cursor.active = true;
    }
    function leave() { cursor.active = false; }
    surface.addEventListener('pointermove', move);
    surface.addEventListener('pointerleave', leave);
    surface.addEventListener('pointercancel', leave);
    return () => {
      surface.removeEventListener('pointermove', move);
      surface.removeEventListener('pointerleave', leave);
      surface.removeEventListener('pointercancel', leave);
    };
  }, [canvas, cursor]);

  useFrame(({ gl, size }, delta) => {
    const dt = Math.min(delta, .08);
    if (!playing) return;
    time.current += dt;
    const swarm = swarmMaterial.current.uniforms;
    portalMaterial.current.uniforms.uTime.value = swarm.uTime.value = time.current;
    swarm.uPixelRatio.value = gl.getPixelRatio();
    swarm.uHeight.value = size.height;
    const active = cursor.active;
    const ease = 1 - Math.exp(-dt * 7);
    swarm.uMouse.value.copy(cursor.position);
    swarm.uMouseStrength.value += ((active ? 1 : 0) - swarm.uMouseStrength.value) * ease;
  });

  return <>
    <mesh position={opening}>
      <circleGeometry args={[2.79, 80]} />
      <shaderMaterial ref={portalMaterial} uniforms={portal} vertexShader={portalVertex} fragmentShader={portalFragment}
        side={DoubleSide} transparent depthWrite={false} />
    </mesh>
    <points position={particleOrigin} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[particles.positions, 3]} />
        <bufferAttribute attach="attributes-aScale" args={[particles.scales, 1]} />
      </bufferGeometry>
      <shaderMaterial ref={swarmMaterial} uniforms={fireflies} vertexShader={fireflyVertex} fragmentShader={fireflyFragment}
        transparent depthWrite={false} blending={AdditiveBlending} />
    </points>
  </>;
}


