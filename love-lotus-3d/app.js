import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { LOVE_PHRASES } from './phrases.js';

const COUNT=22000, canvas=document.querySelector('#scene');
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,2)); renderer.setSize(innerWidth,innerHeight);
renderer.outputColorSpace=THREE.SRGBColorSpace; renderer.toneMapping=THREE.ACESFilmicToneMapping;
const scene=new THREE.Scene(); scene.background=new THREE.Color(0x03020a); scene.fog=new THREE.FogExp2(0x03020a,.018);
const camera=new THREE.PerspectiveCamera(43,innerWidth/innerHeight,.1,100); camera.position.set(0,1.2,16);
const controls=new OrbitControls(camera,renderer.domElement); controls.enableDamping=false; controls.dampingFactor=.055;
controls.enableZoom=true; controls.zoomSpeed=1.35;
controls.minDistance=1.25; controls.maxDistance=85;
controls.touches={ONE:THREE.TOUCH.ROTATE,TWO:THREE.TOUCH.DOLLY_PAN};
controls.target.set(0,-.2,0);
controls.autoRotate=false;
controls.autoRotateSpeed=.65;
// Remember the viewer's exploration position. Releasing a gesture never resets it,
// and a reload returns to the last explored view rather than the default camera.
const CAMERA_STORAGE_KEY='Shivani-lotus-camera-v1';
function saveCameraView(){
 try{localStorage.setItem(CAMERA_STORAGE_KEY,JSON.stringify({
  position:camera.position.toArray(),target:controls.target.toArray()
 }))}catch(_){}
}
try{
 const saved=JSON.parse(localStorage.getItem(CAMERA_STORAGE_KEY)||'null');
 if(saved?.position?.length===3&&saved?.target?.length===3){
  camera.position.fromArray(saved.position);controls.target.fromArray(saved.target);
 }
}catch(_){}
controls.addEventListener('change',saveCameraView);
// Save the final camera transform at the end of each mouse/touch gesture too.
controls.addEventListener('end',saveCameraView);
renderer.domElement.addEventListener('pointerup',saveCameraView);
renderer.domElement.addEventListener('touchend',saveCameraView,{passive:true});
window.addEventListener('pagehide',saveCameraView);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')saveCameraView();});
const composer=new EffectComposer(renderer); composer.addPass(new RenderPass(scene,camera));
const bloom=new UnrealBloomPass(new THREE.Vector2(innerWidth,innerHeight),1.45,.7,.12); composer.addPass(bloom);
let glow=true, playing=true, startTime=performance.now(), animationDuration=4800;
const rand=(a,b)=>a+Math.random()*(b-a);
const starGeo=new THREE.BufferGeometry(), starPos=new Float32Array(1800*3);
for(let i=0;i<1800;i++){starPos[i*3]=rand(-38,38);starPos[i*3+1]=rand(-24,24);starPos[i*3+2]=rand(-35,12)}
starGeo.setAttribute('position',new THREE.BufferAttribute(starPos,3));
scene.add(new THREE.Points(starGeo,new THREE.PointsMaterial({color:0xc9a9ff,size:.045,transparent:true,opacity:.72})));
const ambient=new THREE.PointLight(0xff4f9d,2.2,30); ambient.position.set(0,2,6);scene.add(ambient);
const key=new THREE.PointLight(0xffa2d1,2.8,24);key.position.set(-4,4,5);scene.add(key);

function shapePoint(i){
 const r=Math.random();
 if(r<.66){ // layered lotus petals
  const layer=Math.floor(rand(0,3)), petals=layer===0?9:layer===1?11:13, a=Math.floor(rand(0,petals))*Math.PI*2/petals+layer*.19;
  const t=Math.sqrt(Math.random()), len=layer===0?3.25:layer===1?2.65:1.85;
  const w=Math.sin(Math.PI*t)*(.52+layer*.07)*rand(-1,1);
  const radial=t*len, x=Math.cos(a)*radial-Math.sin(a)*w, y=Math.sin(a)*radial+Math.cos(a)*w;
  return [x,y+.55+layer*.10,rand(-.6,.6)+layer*.18];
 }
 if(r<.79){ // broad leaves
  const side=Math.random()<.5?-1:1,t=Math.random(),w=rand(-1,1)*Math.sin(Math.PI*t)*.72;
  return [side*(.18+t*4.2),-1.15-t*1.25+w*.55,rand(-.4,.35)];
 }
 if(r<.9){ // tapered stem
  const t=Math.random();return [rand(-.13,.13)*(.35+t),-1.1-t*4.1,rand(-.18,.18)];
 }
 // small inner halo petals and heart
 const a=rand(0,Math.PI*2),rad=rand(.12,1.15);
 return [Math.cos(a)*rad, .7+Math.sin(a)*rad*.7,rand(-.25,.55)];
}
const geometry=new THREE.PlaneGeometry(.54,.145);
const groups=Array.from({length:LOVE_PHRASES.length},()=>[]);
const starts=[],targets=[],scales=[];
for(let i=0;i<COUNT;i++){
 const p=shapePoint(i), phrase=i%LOVE_PHRASES.length;
 targets.push(p); starts.push([rand(-17,17),rand(-12,12),rand(-12,8)]); scales.push(rand(.68,1.12));
 groups[phrase].push(i);
}
const meshes=[];
function makeTextTexture(text){
 const c=document.createElement('canvas');c.width=768;c.height=160;const x=c.getContext('2d');
 x.clearRect(0,0,c.width,c.height);x.textAlign='center';x.textBaseline='middle';
 let size=48;x.font='600 '+size+'px "Noto Sans","Noto Sans Devanagari","Noto Sans Arabic","Noto Sans CJK SC",system-ui,sans-serif';
 while(x.measureText(text).width>720&&size>19){size-=2;x.font='600 '+size+'px "Noto Sans","Noto Sans Devanagari","Noto Sans Arabic","Noto Sans CJK SC",system-ui,sans-serif'}
 x.shadowColor='#ff4ca7';x.shadowBlur=22;x.fillStyle='#ffd5ec';x.fillText(text,384,80,730);
 x.shadowBlur=7;x.fillStyle='#ff7cbd';x.fillText(text,384,80,730);
 const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;tex.minFilter=THREE.LinearMipmapLinearFilter;tex.magFilter=THREE.LinearFilter;return tex;
}
const dummy=new THREE.Object3D(), cameraQuat=new THREE.Quaternion();
for(let g=0;g<groups.length;g++){
 const ids=groups[g], mesh=new THREE.InstancedMesh(geometry,new THREE.MeshBasicMaterial({map:makeTextTexture(LOVE_PHRASES[g]),transparent:true,depthWrite:false,side:THREE.DoubleSide,toneMapped:false}),ids.length);
 mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);mesh.frustumCulled=false;
 ids.forEach((id,j)=>{const p=starts[id];dummy.position.set(...p);dummy.quaternion.copy(camera.quaternion);dummy.scale.setScalar(.001);dummy.updateMatrix();mesh.setMatrixAt(j,dummy.matrix)});
 mesh.userData.ids=ids;scene.add(mesh);meshes.push(mesh);
}
const heart=new THREE.Mesh(new THREE.SphereGeometry(.17,20,16),new THREE.MeshBasicMaterial({color:0xff4f9d}));heart.position.set(0,.65,.7);scene.add(heart);
const glowLight=new THREE.PointLight(0xff278d,3,8);glowLight.position.copy(heart.position);scene.add(glowLight);
function ease(t){return t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2}
function replay(){startTime=performance.now();playing=true}
// Double-click is deliberately inert: it must never reset or replay the scene.
renderer.domElement.addEventListener('dblclick',e=>{e.preventDefault();e.stopPropagation();saveCameraView()},{passive:false});
// No gesture or animation automatically resets the viewer's camera.
document.querySelector('#bloomBtn').addEventListener('click',e=>{glow=!glow;e.currentTarget.textContent='Glow: '+(glow?'On':'Off')});
const resetBtn=document.querySelector('#resetBtn'),orbitBtn=document.querySelector('#orbitBtn');
function setOrbitMode(enabled){
 controls.autoRotate=enabled;
 orbitBtn.textContent=enabled?'Orbit: On':'Orbit: Off';
 orbitBtn.setAttribute('aria-pressed',String(enabled));
}
orbitBtn.addEventListener('click',()=>setOrbitMode(!controls.autoRotate));
resetBtn.addEventListener('click',()=>{
 setOrbitMode(false);
 try{localStorage.removeItem(CAMERA_STORAGE_KEY)}catch(_){}
 camera.position.set(0,1.2,16);controls.target.set(0,-.2,0);controls.update();saveCameraView();
});
const audio=document.querySelector('#bgAudio'), musicBtn=document.querySelector('#musicBtn');
let audioReady=false;
async function loadSong(){
 if(audioReady)return;
 const pieces=39, urls=Array.from({length:pieces},(_,i)=>'../audio-data/part-'+String(i).padStart(2,'0')+'.txt');
 const chunks=await Promise.all(urls.map(async u=>{const r=await fetch(u);if(!r.ok)throw Error('Audio segment missing: '+u);return (await r.text()).trim()}));
 const blob=await (await fetch('data:audio/mpeg;base64,'+chunks.join(''))).blob();
 audio.src=URL.createObjectURL(blob);audioReady=true;
}
musicBtn.addEventListener('click',async()=>{try{if(audio.paused){musicBtn.textContent='Loading…';if(!audioReady)await loadSong();await audio.play();musicBtn.textContent='Pause Song ♫'}else{audio.pause();musicBtn.textContent='Play Song ♫'}}catch(err){musicBtn.textContent='Song unavailable';console.error(err)}});
window.addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);composer.setSize(innerWidth,innerHeight);bloom.setSize(innerWidth,innerHeight)});
function render(){
 requestAnimationFrame(render);controls.update();
 // Keep every message billboard facing the camera on every frame. This lets
 // people orbit and pinch-zoom for as long as they want without text turning edge-on.
 const t=playing?Math.min(1,(performance.now()-startTime)/animationDuration):1;
 const k=playing?ease(t):1;
 cameraQuat.copy(camera.quaternion);
 for(const mesh of meshes){
  const ids=mesh.userData.ids;
  for(let j=0;j<ids.length;j++){
   const id=ids[j],a=starts[id],b=targets[id],s=scales[id];
   dummy.position.set(a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k,a[2]+(b[2]-a[2])*k);
   dummy.quaternion.copy(cameraQuat);
   const pulse=1+Math.sin(performance.now()*.0015+id%23)*.035;
   dummy.scale.set(.66*s*pulse,.66*s*pulse,1);
   dummy.updateMatrix();mesh.setMatrixAt(j,dummy.matrix);
  }
  mesh.instanceMatrix.needsUpdate=true;
 }
 if(t>=1)playing=false;
 const pulse=1+Math.sin(performance.now()*.002)*.12;heart.scale.setScalar(pulse);glowLight.intensity=glow?3.1:0;
 if(glow)composer.render();else renderer.render(scene,camera);
}
render();setTimeout(()=>document.querySelector('#loading').classList.add('done'),1100);
