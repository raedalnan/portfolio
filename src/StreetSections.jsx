import React,{Suspense,useEffect,useMemo,useRef,useState} from 'react';
import {useFrame,useThree} from '@react-three/fiber';
import {useGLTF,useTexture} from '@react-three/drei';
import {KTX2Loader} from 'three/examples/jsm/loaders/KTX2Loader.js';
import {AnimationMixer,MeshBasicMaterial,RepeatWrapping,SRGBColorSpace,Box3,Vector3,Frustum,Matrix4} from 'three';
import layout from './street-sections.json';

const loaders=new WeakMap();
export function useStreetFile(url,reportBytes){
 const renderer=useThree(s=>s.gl);
 let textures=loaders.get(renderer);
 if(!textures){
   textures=new KTX2Loader().setTranscoderPath('./basis/').setWorkerLimit(2).detectSupport(renderer);
   loaders.set(renderer,textures);
 }
 return useGLTF(url,false,true,loader=>{loader.setKTX2Loader(textures);if(reportBytes){const load=loader.load.bind(loader);loader.load=(path,done,progress,error)=>load(path,done,event=>{progress?.(event);if(event.total)reportBytes(Math.floor(48*event.loaded/event.total));},error);}});
}

function NeonShop({playing}){
 const {scene,animations}=useStreetFile('./street/neon-skills.glb');
 const mixer=useMemo(()=>new AnimationMixer(scene),[scene]);
 useEffect(()=>{
   for(const clip of animations)mixer.clipAction(clip).play();
   return ()=>{mixer.stopAllAction();mixer.uncacheRoot(scene);};
 },[animations,mixer,scene]);
 useFrame((_,dt)=>{if(playing)mixer.update(Math.min(dt,.08))});
 return <primitive object={scene}/>;
}

function NacreBlock({index}){
 const {scene}=useStreetFile('./street/nacre-'+index+'.glb');
 return <primitive object={scene}/>;
}

function Section({index,playing}){
 const {scene}=useStreetFile('./street/section-'+index+'.glb');
 useMemo(()=>{
   const baked=new Map();
   scene.traverse(node=>{
     if(!node.isMesh || !node.geometry.attributes.color)return;
     const convert=mat=>{
       if(!mat.isMeshStandardMaterial || mat.emissiveMap || mat.emissive.getHex() || mat.normalMap || mat.metalness>.45)return mat;
       if(!baked.has(mat))baked.set(mat,new MeshBasicMaterial({
         name:mat.name,color:mat.color,map:mat.map,vertexColors:true,side:mat.side,
         transparent:mat.transparent,opacity:mat.opacity,alphaTest:mat.alphaTest,depthWrite:mat.depthWrite
       }));
       return baked.get(mat);
     };
     node.material=Array.isArray(node.material)?node.material.map(convert):convert(node.material);
   });
 },[scene]);
 return <><primitive object={scene}/><NacreBlock index={index}/>{index===2 && <NeonShop playing={playing}/>}</>;
}

function DistantBuildings({index}){
 const glass=useTexture('./street-glass.jpg');
 const map=useMemo(()=>{
   const tile=glass.clone();
   tile.wrapS=tile.wrapT=RepeatWrapping;
   tile.repeat.set(2,3);
   tile.colorSpace=SRGBColorSpace;
   tile.needsUpdate=true;
   return tile;
 },[glass]);
 return layout.facades.filter(({min,max})=>Math.floor(-(min[2]+max[2])/80)===index).map(({min,max})=>
  <mesh key={min.join(',')} position={min.map((v,i)=>(v+max[i])/2)}>
   <boxGeometry args={max.map((v,i)=>v-min[i])}/>
   <meshBasicMaterial map={map} color="#8999af"/>
  </mesh>);
}

function Committed({registry,id}){
 useEffect(()=>{registry.add(id);return ()=>registry.delete(id);},[registry,id]);
 return null;
}
export default function StreetSections({playing,onReady,onProgress}){
 const registry=useMemo(()=>new Set(),[]);
 const stable=useRef(0), finished=useRef(false);
 const camera=useThree(s=>s.camera);
 const regions=useMemo(()=>layout.sections.map(index=>new Box3(
   new Vector3(-36,-4,-40*(index+1)-3),new Vector3(36,80,-40*index+3))),[]);
 const frustum=useMemo(()=>new Frustum(),[]);
 const matrix=useMemo(()=>new Matrix4(),[]);
 const [near,setNear]=useState(0);
 const [visible,setVisible]=useState(0);
 useFrame(()=>{
   frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
   let detail=0,draw=0;
   for(const [i,box] of regions.entries()){
     const distance=box.distanceToPoint(camera.position);
     if(distance>95 || !frustum.intersectsBox(box))continue;
     draw|=1<<i;
     if(distance<(near&(1<<i)?48:40))detail|=1<<i;
   }
   if(!finished.current){
     const needed=layout.sections.filter(i=>draw&(1<<i)).map(i=>(detail&(1<<i)?'detail':'far')+i);
     const loaded=needed.filter(key=>registry.has(key)).length;
     onProgress(52+Math.floor(42*loaded/Math.max(1,needed.length)));
     if(needed.length && loaded===needed.length && detail===near && draw===visible){
       if(++stable.current>=3){finished.current=true;onReady();}
     }else stable.current=0;
   }
   if(detail!==near)setNear(detail);
   if(draw!==visible)setVisible(draw);
 });
 return layout.sections.map(i=>(visible&(1<<i))!==0 && <Suspense key={i} fallback={<Suspense fallback={null}><DistantBuildings index={i}/></Suspense>}>
   {near&(1<<i)?<Section index={i} playing={playing}/>:<DistantBuildings index={i}/>}
   <Committed registry={registry} id={(near&(1<<i)?'detail':'far')+i}/>
 </Suspense>);
}

