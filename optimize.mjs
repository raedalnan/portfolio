import {Document,NodeIO,getBounds} from '@gltf-transform/core';
import {ALL_EXTENSIONS,KHRTextureBasisu} from '@gltf-transform/extensions';
import {copyToDocument,dedup,join,prune,resample,weld,meshopt,simplifyPrimitive} from '@gltf-transform/functions';
import {MeshoptEncoder,MeshoptDecoder,MeshoptSimplifier} from 'meshoptimizer';
import sharp from 'sharp';
import {execFileSync} from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
await Promise.all([MeshoptEncoder.ready,MeshoptDecoder.ready,MeshoptSimplifier.ready]);
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder,'meshopt.decoder':MeshoptDecoder});
const doc=await io.read('street-raw.glb'), root=doc.getRoot(), scene=root.listScenes()[0];
const dir='public/street';
await fs.mkdir(dir,{recursive:true});
await fs.mkdir('public/basis',{recursive:true});
for(const file of ['basis_transcoder.js','basis_transcoder.wasm']) await fs.copyFile('node_modules/three/examples/jsm/libs/basis/'+file,'public/basis/'+file);
const temp=await fs.mkdtemp(path.join(os.tmpdir(),'neon-textures-'));
const encoder=process.platform==='win32'?path.resolve('node_modules/basisu/bin/win/x64/basisu.exe'):(await import('basisu')).default.path;
doc.createExtension(KHRTextureBasisu).setRequired(true);
try {
 for(const texture of root.listTextures()){
   const name=texture.getName();
   const linear=root.listMaterials().some(m=>[m.getNormalTexture(),m.getMetallicRoughnessTexture(),m.getOcclusionTexture()].includes(texture));
   const source=name.includes('skyline')?await fs.readFile('../street-skyline-matte.png'):texture.getImage();
   const {width,height}=await sharp(source).metadata();
   await sharp(source).resize(Math.ceil(width/4)*4,Math.ceil(height/4)*4,{fit:'fill'}).png().toFile(path.join(temp,'input.png'));
   execFileSync(encoder,['-file','input.png','-output_file','out.ktx2','-ktx2',...(linear||name.includes('screen')?['-uastc','-uastc_level','1','-uastc_rdo_l','0.7']:['-q','220','-comp_level','2']),'-mipmap',...(linear?['-linear']:[])],{cwd:temp,stdio:'ignore'});
   texture.setImage(await fs.readFile(path.join(temp,'out.ktx2'))).setMimeType('image/ktx2');
 }
}finally{await fs.rm(temp,{recursive:true,force:true});}
const tips=[];
for(const n of root.listNodes()) if(n.getExtras().crystalShell){
 const {min,max}=getBounds(n);
 tips.push([(min[0]+max[0])/2,max[1]-.055,(min[2]+max[2])/2]);
}
scene.setExtras({...scene.getExtras(),crystalTips:tips});
for(const mat of root.listMaterials()) if(mat.getExtension('KHR_materials_transmission')){
 mat.setExtension('KHR_materials_transmission',null).setExtension('KHR_materials_ior',null);
 mat.setAlphaMode('BLEND').setBaseColorFactor([...mat.getBaseColorFactor().slice(0,3),.71]).setDoubleSided(false);
}
await doc.transform(resample(),dedup(),weld());
const skinned=root.listNodes().find(n=>n.getSkin());
const low=doc.createMesh('Dragon distance mesh');
for(const p of skinned.getMesh().listPrimitives()){
 const reduced=p.clone();
 simplifyPrimitive(reduced,{simplifier:MeshoptSimplifier,ratio:.35,error:.012});
 low.addPrimitive(reduced);
}
const lod=doc.createNode('Dragon distance').setMatrix(skinned.getMatrix()).setSkin(skinned.getSkin()).setMesh(low).setExtras({distanceDragon:true});
(skinned.getParentNode()??scene).addChild(lod);
skinned.setExtras({...skinned.getExtras(),nearDragon:true});
const chunks=new Map(), facades=[];
for(const n of scene.listChildren()){
 if(!n.getMesh()||n.getSkin()||n.listChildren().length||n.getExtras().hoverLoopSeconds)continue;
 const {min,max}=getBounds(n);
 if(!Number.isFinite(min[2])||max[2]-min[2]>46)continue;
 const z=(min[2]+max[2])/2;
 if(z < -200) continue;
 if(/^(East|West) \|/.test(n.getName()))facades.push({min,max});
 // Portal detail stays with the initial animated encounter.
 if(z< -150&&z> -180&&!/^(East|West) \|/.test(n.getName()))continue;
 const index=Math.max(0,Math.min(4,Math.floor(-z/40)));
 if(!chunks.has(index))chunks.set(index,[]);
 chunks.get(index).push(n);
}
const compress=()=>meshopt({encoder:MeshoptEncoder,level:'medium',quantizePosition:16,quantizeNormal:12,quantizeTexcoord:14,quantizeColor:8});
const animated=new Set(root.listAnimations().flatMap(a=>a.listChannels().map(c=>c.getTargetNode())));
const batch=()=>join({filter:n=>!n.getSkin()&&!animated.has(n)&&!n.getExtras().threejsScreen});
for(const [index,nodes] of chunks){
 const part=new Document();
 for(const e of root.listExtensionsUsed())part.createExtension(e.constructor).setRequired(e.isRequired());
 const mapping=copyToDocument(part,doc,nodes);
 const section=part.createScene('Street section '+index);
 for(const n of nodes){section.addChild(mapping.get(n));scene.removeChild(n);}
 await part.transform(batch(),prune(),compress());
 await io.write(dir+'/section-'+index+'.glb',part);
}
await doc.transform(batch(),prune(),compress());
await io.write('public/neon-street.glb',doc);
await fs.writeFile('src/street-sections.json',JSON.stringify({sections:[...chunks.keys()].sort(),facades}));


