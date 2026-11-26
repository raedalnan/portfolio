import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { AdditiveBlending, Box3, Color, Vector3 } from 'three';

export default function CrystalStorm({scene, playing, economy}) {
  const elapsed = useRef(0);
  const updateAt = useRef(-1);
  const arcs = useRef();
  const sparks = useRef();
  const effect = useMemo(() => {
    scene.updateMatrixWorld(true);
    const tips = (scene.userData.crystalTips??[]).map(p=>new Vector3(...p)), cores = new Set();
    const bounds = new Box3();
    scene.traverse(node => {
      if (!node.isMesh) return;
      if (!scene.userData.crystalTips && node.userData.crystalShell) {
        bounds.setFromObject(node);
        if (bounds.isEmpty()) return;
        const tip = bounds.getCenter(new Vector3());
        tip.y = bounds.max.y-.055;
        tips.push(tip);
      }
      for (const material of [node.material].flat()) {
        if (material?.name.includes('internal core')) cores.add(material);
      }
    });
    const pairs = [];
    const candidates = tips.sort((a,b)=>b.y-a.y).slice(0, 36);
    for (let i=0;i<candidates.length;i+=2) {
      const tip=candidates[i];
      const near=tips.reduce((best,other)=>{
        const distance=tip.distanceTo(other);
        if (distance>.27 && distance<1.13 && (!best || distance<tip.distanceTo(best))) return other;
        return best;
      },null);
      pairs.push([tip,near??tip.clone().add(new Vector3(.23,.31,.13))]);
    }
    return {
      pairs, cores,
      lines: new Float32Array(pairs.length*7*6),
      sparks: new Float32Array(pairs.length*5*3),
      arcColor: new Color('#ff3048').multiplyScalar(2.25),
      sparkColor: new Color('#ff7049').multiplyScalar(1.65),
    };
  }, [scene]);

  useEffect(() => {
    for (const mat of effect.cores) mat.emissiveIntensity=1.5;
  }, [effect]);

  useFrame((_,delta) => {
    if (!playing || !arcs.current || !sparks.current) return;
    sparks.current.setDrawRange(0,economy?Math.ceil(effect.sparks.length/6):Infinity);
    const time = elapsed.current += Math.min(delta,.08);
    for (const mat of effect.cores) mat.emissiveIntensity=1.55+.58*Math.sin(time*4.1)+.19*Math.sin(time*13);
    const tick=Math.floor(time*15);
    if (tick!==updateAt.current) {
      updateAt.current=tick;
      let vertex=0;
      for (let i=0;i<effect.pairs.length;i++) {
        const [a,b]=effect.pairs[i];
        const active=Math.sin(i*2.75+time*5.8)>.32 || (tick+i*7)%19===0;
        let prev=[a.x,a.y,a.z];
        for (let step=1;step<=7;step++){
          const portion=step/7;
          const jitter=active && step<7 ? .105*Math.sin(step*323.4+tick*41.31+i*17.2) : 0;
          const point=active ? [
            a.x+(b.x-a.x)*portion+jitter,
            a.y+(b.y-a.y)*portion+Math.abs(jitter)*1.45,
            a.z+(b.z-a.z)*portion-jitter*.89,
          ] : prev;
          effect.lines.set(prev,vertex);
          effect.lines.set(point,vertex+3);
          vertex+=6;
          prev=point;
        }
      }
      arcs.current.attributes.position.needsUpdate=true;
    }
    for (let i=0;i<effect.pairs.length;i++) {
      const start=effect.pairs[i][0];
      for (let j=0;j<5;j++) {
        const age=(time*(.64+j*.11)+i*.41+j*.13)%1;
        const angle=i*2.4+j*5.2;
        effect.sparks.set([start.x+Math.cos(angle)*age*.42,start.y+age*.65-.22*age*age,start.z+Math.sin(angle)*age*.42],(i*5+j)*3);
      }
    }
    sparks.current.attributes.position.needsUpdate=true;
  });

  if (!effect.pairs.length) return null;
  return <>
    <lineSegments frustumCulled={false}>
      <bufferGeometry ref={arcs}><bufferAttribute attach="attributes-position" args={[effect.lines,3]}/></bufferGeometry>
      <lineBasicMaterial color={effect.arcColor} transparent opacity={.81} blending={AdditiveBlending} depthWrite={false}/>
    </lineSegments>
    <points frustumCulled={false}>
      <bufferGeometry ref={sparks}><bufferAttribute attach="attributes-position" args={[effect.sparks,3]}/></bufferGeometry>
      <pointsMaterial color={effect.sparkColor} size={.036} transparent opacity={.8} blending={AdditiveBlending} depthWrite={false}/>
    </points>
  </>;
}
