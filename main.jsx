import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { TransformControls } from 'three/addons/controls/TransformControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OBJLoader } from 'three/addons/loaders/OBJLoader.js';
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js';
import { Box, Circle, Cone, Cylinder, Download, Eye, EyeOff, FilePlus, FolderOpen, Grid3X3, Image, Layers, Move, Pause, Play, Rotate3D, Save, Search, Settings2, Square, Brush, Trash2, Type, Undo2, Redo2, ZoomIn } from 'lucide-react';
import { MultiplayerPanel } from './MultiplayerPanel.jsx';
import './style.css';

const primitiveTypes = ['Cube','Sphere','Cylinder','Cone','Torus','Plane','Pyramid'];
const characterPresets = [
{name:'Human',bodyShape:'capsule',headShape:'sphere',armShape:'capsule',legShape:'capsule',bodyColor:'#4b92c8',headColor:'#d5a078',limbColor:'#34475d',accentColor:'#e4e8ef'},
{name:'Robot',bodyShape:'box',headShape:'box',armShape:'cylinder',legShape:'box',bodyColor:'#7c8799',headColor:'#c1c8d1',limbColor:'#596879',accentColor:'#48c2c8'},
{name:'Astronaut',bodyShape:'capsule',headShape:'sphere',armShape:'capsule',legShape:'capsule',bodyColor:'#e1e5ec',headColor:'#e1e5ec',limbColor:'#a9b7c8',accentColor:'#e09b54'},
{name:'Alien',bodyShape:'sphere',headShape:'sphere',armShape:'capsule',legShape:'capsule',bodyColor:'#5bba89',headColor:'#85dda6',limbColor:'#398a6a',accentColor:'#9a83df'},
{name:'Knight',bodyShape:'box',headShape:'sphere',armShape:'cylinder',legShape:'box',bodyColor:'#65758e',headColor:'#d2a27a',limbColor:'#39475f',accentColor:'#d7b46a'}
];
function App(){
 const mount=useRef(null), sceneRef=useRef(null), cameraRef=useRef(null), rendererRef=useRef(null), orbitRef=useRef(null), transformRef=useRef(null), objectsRef=useRef([]), selectedRef=useRef(null), mixerRef=useRef(null), playingRef=useRef(false), clockRef=useRef(new THREE.Clock()), gridRef=useRef(null), keysRef=useRef({}), frameRef=useRef(1), gameActiveRef=useRef(false), moveKeysRef=useRef({}), characterRef=useRef(null), verticalVelocityRef=useRef(0), groundedRef=useRef(true), cameraModeRef=useRef('third'), physicsEnabledRef=useRef(true), fileInputRef=useRef(null), modelInputRef=useRef(null), menuRef=useRef(null), historyRef=useRef({past:[],future:[]}), clipboardRef=useRef(null), projectRef=useRef('Untitled Project'),sculptRef=useRef({enabled:false,brush:'draw',size:.45,strength:.45}),remotePlayersRef=useRef(new Map()),drivingVehicleRef=useRef(null),weaponEquippedRef=useRef(false),projectilesRef=useRef([]);
 const [objects,setObjects]=useState([]),[selected,setSelected]=useState(null),[tool,setTool]=useState('translate'),[mode,setMode]=useState('solid'),[tab,setTab]=useState('object'),[frame,setFrame]=useState(1),[playing,setPlaying]=useState(false),[keys,setKeys]=useState({}),[project,setProject]=useState('Untitled Project'),[showGrid,setShowGrid]=useState(true),[search,setSearch]=useState(''),[workspaceMode,setWorkspaceMode]=useState('model'),[gameActive,setGameActive]=useState(false),[cameraMode,setCameraMode]=useState('third'),[physicsEnabled,setPhysicsEnabled]=useState(true),[activeMenu,setActiveMenu]=useState(null),[historyVersion,setHistoryVersion]=useState(0),[libraryTab,setLibraryTab]=useState('characters'),[showMultiplayer,setShowMultiplayer]=useState(false),[characterConfig,setCharacterConfig]=useState({name:'My Character',bodyShape:'capsule',headShape:'sphere',armShape:'capsule',legShape:'capsule',bodyColor:'#4b92c8',headColor:'#d5a078',limbColor:'#34475d',accentColor:'#e4e8ef',height:1}),[npcDialogue,setNpcDialogue]=useState(null),[health,setHealth]=useState(100),[coins,setCoins]=useState(0),[weaponEquipped,setWeaponEquipped]=useState(false),[drivingVehicle,setDrivingVehicle]=useState(false);const healthRef=useRef(100),coinsRef=useRef(0);const [sculptMode,setSculptMode]=useState(false),[sculptBrush,setSculptBrush]=useState('draw'),[sculptSize,setSculptSize]=useState(.45),[sculptStrength,setSculptStrength]=useState(.45);sculptRef.current={...sculptRef.current,enabled:sculptMode,brush:sculptBrush,size:sculptSize,strength:sculptStrength};projectRef.current=project;
 useEffect(()=>{if(!activeMenu)return;const onPointerDown=e=>{if(!menuRef.current?.contains(e.target))setActiveMenu(null)};const onKeyDown=e=>{if(e.key==='Escape')setActiveMenu(null)};document.addEventListener('pointerdown',onPointerDown);window.addEventListener('keydown',onKeyDown);return()=>{document.removeEventListener('pointerdown',onPointerDown);window.removeEventListener('keydown',onKeyDown)}},[activeMenu]);
 function updateRemotePlayer(data){
  if(!sceneRef.current||!data?.player_id)return;
  if(data.hasCharacter===false){const existing=remotePlayersRef.current.get(data.player_id);if(existing)sceneRef.current.remove(existing);remotePlayersRef.current.delete(data.player_id);return;}
  if(!Array.isArray(data.position))return;
  let avatar=remotePlayersRef.current.get(data.player_id);
  const config=data.characterConfig||{};
  const signature=JSON.stringify(config);
  if(!avatar||avatar.userData.configSignature!==signature){
   if(avatar)sceneRef.current.remove(avatar);
   avatar=new THREE.Group();avatar.name=data.name||'Remote Player';
   const h=Number(config.height)||1;
   const material=color=>new THREE.MeshStandardMaterial({color:color||'#4b92c8',roughness:.62});
   const part=(name,shape,size,pos,color,rotation=[0,0,0])=>{
    let geometry;
    if(shape==='box')geometry=new THREE.BoxGeometry(...size);
    else if(shape==='sphere')geometry=new THREE.SphereGeometry(.5,24,18).scale(...size);
    else if(shape==='cylinder')geometry=new THREE.CylinderGeometry(size[0]*.48,size[0]*.48,size[1],16);
    else geometry=new THREE.CapsuleGeometry(Math.min(size[0],size[2])*.48,Math.max(.1,size[1]-Math.min(size[0],size[2])),6,12);
    const mesh=new THREE.Mesh(geometry,material(color));mesh.name=name;mesh.position.set(...pos);mesh.rotation.set(...rotation);mesh.castShadow=true;mesh.receiveShadow=true;avatar.add(mesh);
   };
   part('Torso',config.bodyShape||'capsule',[.78,1.05,.42],[0,1.25*h,0],config.bodyColor);
   part('Head',config.headShape||'sphere',[.58,.58,.58],[0,2.12*h,0],config.headColor||'#d5a078');
   for(const side of [-1,1]){
    part(side<0?'Left Arm':'Right Arm',config.armShape||'capsule',[.25,.82,.25],[side*.57,1.28*h,0],config.limbColor||'#34475d',[0,0,side*.07]);
    part(side<0?'Left Leg':'Right Leg',config.legShape||'capsule',[.3,.88,.3],[side*.22,.47*h,0],config.limbColor||'#34475d');
    part(side<0?'Left Hand':'Right Hand','sphere',[.22,.22,.22],[side*.59,.78*h,0],config.headColor||'#d5a078');
    part(side<0?'Left Foot':'Right Foot','box',[.34,.18,.48],[side*.22,.08,.1],config.accentColor||'#e4e8ef');
   }
   part('Chest Badge','sphere',[.18,.18,.08],[0,1.35*h,.22],config.accentColor||'#e4e8ef');
   avatar.userData.configSignature=signature;
   sceneRef.current.add(avatar);remotePlayersRef.current.set(data.player_id,avatar);
  }
  avatar.name=data.name||'Remote Player';
  avatar.position.fromArray(data.position);avatar.rotation.y=Number(data.rotation)||0;
 }
 function syncRemotePresence(players){
  const ids=new Set(players.map(p=>p.id));
  remotePlayersRef.current.forEach((avatar,id)=>{if(!ids.has(id)){sceneRef.current?.remove(avatar);remotePlayersRef.current.delete(id);}});
 }
 function clearRemotePlayers(){
  remotePlayersRef.current.forEach(avatar=>sceneRef.current?.remove(avatar));remotePlayersRef.current.clear();
 }
 const sync=()=>{const list=objectsRef.current.map(o=>{let m=null;o.traverse?.(child=>{if(!m&&child.isMesh&&child.material)m=Array.isArray(child.material)?child.material[0]:child.material;});m=m||o.material;return {id:o.userData.id,name:o.name,type:o.userData.kind,visible:o.visible,position:o.position.toArray(),rotation:o.rotation.toArray().slice(0,3),scale:o.scale.toArray(),color:m?.color?'#'+m.color.getHexString():'#8b79d6',metalness:m?.metalness||0,roughness:m?.roughness??.7,colliderEnabled:!!o.userData.collider?.enabled,npcBehavior:o.userData.npcBehavior||'none',gameplay:o.userData.gameplay||{},gameplay:o.userData.gameplay||{}};});setObjects(list);};
 function getCollaborativeSceneState(){return {objects:objectsRef.current.filter(o=>o.userData?.kind!=='Character').map(o=>o.toJSON()),studio:{project:projectRef.current,workspaceMode,physicsEnabled,showGrid,frame:frameRef.current,playing:playingRef.current,keys:keysRef.current}};}
 function applyCollaborativeSceneState(state){if(!state||!Array.isArray(state.objects)||!sceneRef.current)return;try{const previousSelectedId=selectedRef.current?.userData?.id||null;transformRef.current?.detach();const localCharacters=objectsRef.current.filter(o=>o.userData?.kind==='Character');objectsRef.current.forEach(o=>{if(o.userData?.kind!=='Character')sceneRef.current.remove(o)});const loader=new THREE.ObjectLoader();const shared=state.objects.map(data=>loader.parse(data));objectsRef.current=[...shared,...localCharacters];shared.forEach(o=>sceneRef.current.add(o));selectedRef.current=shared.find(o=>o.userData?.id===previousSelectedId)||localCharacters.find(o=>o.userData?.id===previousSelectedId)||null;setSelected(selectedRef.current?.userData?.id||null);if(selectedRef.current)transformRef.current?.attach(selectedRef.current);if(state.studio){const s=state.studio;if(typeof s.project==='string'){projectRef.current=s.project;setProject(s.project);}if(['model','game'].includes(s.workspaceMode))setWorkspaceMode(s.workspaceMode);if(typeof s.physicsEnabled==='boolean'){physicsEnabledRef.current=s.physicsEnabled;setPhysicsEnabled(s.physicsEnabled);}if(typeof s.showGrid==='boolean'){if(gridRef.current)gridRef.current.visible=s.showGrid;setShowGrid(s.showGrid);}if(Number.isFinite(s.frame)){frameRef.current=s.frame;setFrame(s.frame);}if(typeof s.playing==='boolean'){playingRef.current=s.playing;setPlaying(s.playing);}if(s.keys&&typeof s.keys==='object'){keysRef.current=s.keys;setKeys(s.keys);}}sync();}catch(error){console.error('Could not apply shared scene state',error);}}
 useEffect(()=>{
  const host=mount.current; const scene=new THREE.Scene();scene.background=new THREE.Color('#17191e');scene.fog=new THREE.Fog('#17191e',24,75);sceneRef.current=scene;
  const camera=new THREE.PerspectiveCamera(50,host.clientWidth/host.clientHeight,.1,500);camera.position.set(7,6,9);cameraRef.current=camera;
  const renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setSize(host.clientWidth,host.clientHeight);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;host.appendChild(renderer.domElement);rendererRef.current=renderer;
  const orbit=new OrbitControls(camera,renderer.domElement);orbit.enableDamping=true;orbitRef.current=orbit;
  const grid=new THREE.GridHelper(100,100,'#59616e','#303640');grid.position.y=-.01;grid.name='Grid';scene.add(grid);gridRef.current=grid;
  scene.add(new THREE.HemisphereLight(0xc6d9ff,0x28202a,2));const key=new THREE.DirectionalLight(0xffe1c1,3.2);key.position.set(5,9,6);key.castShadow=true;key.shadow.mapSize.set(2048,2048);scene.add(key);const fill=new THREE.PointLight(0x668cff,24,30);fill.position.set(-6,3,-4);scene.add(fill);
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(200,200),new THREE.MeshStandardMaterial({color:'#202329',roughness:.92}));floor.rotation.x=-Math.PI/2;floor.position.y=-.04;floor.receiveShadow=true;floor.name='Ground';scene.add(floor);
  const tc=new TransformControls(camera,renderer.domElement);tc.addEventListener('dragging-changed',e=>{orbit.enabled=!e.value;if(e.value)pushHistory()});tc.addEventListener('objectChange',sync);scene.add(tc.getHelper());transformRef.current=tc;
  const geometry=new THREE.BoxGeometry(2,2,2),mat=new THREE.MeshStandardMaterial({color:'#d87538',metalness:.18,roughness:.38});const cube=new THREE.Mesh(geometry,mat);cube.name='Cube';cube.userData={id:crypto.randomUUID(),kind:'Cube'};cube.castShadow=true;cube.position.y=1;scene.add(cube);objectsRef.current=[cube];selectedRef.current=cube;tc.attach(cube);setSelected(cube.userData.id);sync();
  const raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2();renderer.domElement.addEventListener('pointerdown',e=>{if(sculptRef.current.enabled){if(!selectedRef.current)return;sculptRef.current.painting=true;pushHistory();orbit.enabled=false;renderer.domElement.setPointerCapture?.(e.pointerId);sculptAt(e);return;}if(tc.dragging)return;const r=renderer.domElement.getBoundingClientRect();pointer.x=((e.clientX-r.left)/r.width)*2-1;pointer.y=-((e.clientY-r.top)/r.height)*2+1;raycaster.setFromCamera(pointer,camera);const hits=raycaster.intersectObjects(objectsRef.current,true);if(hits.length){let target=hits[0].object;while(target.parent&&target.parent!==scene)target=target.parent;selectObject(objectsRef.current.includes(target)?target:null)}else{selectObject(null)}});
  renderer.domElement.addEventListener('pointermove',e=>{if(sculptRef.current.enabled&&sculptRef.current.painting)sculptAt(e)});const stopSculpt=()=>{sculptRef.current.painting=false;orbit.enabled=true;};renderer.domElement.addEventListener('pointerup',stopSculpt);renderer.domElement.addEventListener('pointercancel',stopSculpt);
  let raf;const animate=()=>{raf=requestAnimationFrame(animate);const dt=Math.min(clockRef.current.getDelta(),.05);if(playingRef.current){const nextFrame=frameRef.current>=250?1:frameRef.current+1;frameRef.current=nextFrame;setFrame(nextFrame);applyAnimation(nextFrame);}if(gameActiveRef.current&&characterRef.current&&healthRef.current>0){
   const player=characterRef.current,k=moveKeysRef.current;
   const speed=(drivingVehicleRef.current?(k.Shift?14:8):(k.Shift?8:4.5))*dt;
   const forward=new THREE.Vector3(-Math.sin(camera.rotation.y),0,-Math.cos(camera.rotation.y));
   const right=new THREE.Vector3(Math.cos(camera.rotation.y),0,-Math.sin(camera.rotation.y));
   const move=new THREE.Vector3();
   if(k.KeyW||k.ArrowUp)move.add(forward);
   if(k.KeyS||k.ArrowDown)move.sub(forward);
   if(k.KeyD||k.ArrowRight)move.add(right);
   if(k.KeyA||k.ArrowLeft)move.sub(right);
   if(move.lengthSq())move.normalize().multiplyScalar(speed);
   if(move.lengthSq())player.rotation.y=Math.atan2(-move.x,-move.z);
   const playerHeight=Math.max(1.8,new THREE.Box3().setFromObject(player).getSize(new THREE.Vector3()).y);
   if(drivingVehicleRef.current){const car=drivingVehicleRef.current;car.position.x+=move.x;car.position.z+=move.z;car.rotation.y=player.rotation.y;player.position.set(car.position.x,car.position.y+1.25,car.position.z);verticalVelocityRef.current=0;groundedRef.current=true;}else{
   const playerBounds=new THREE.Box3().setFromObject(player);
   const playerSize=playerBounds.getSize(new THREE.Vector3());
   const radiusX=Math.max(.32,Math.min(.58,playerSize.x*.42));
   const radiusZ=Math.max(.28,Math.min(.5,playerSize.z*.42));
   const colliderBoxes=[];
   if(physicsEnabledRef.current){
    for(const root of objectsRef.current){
     if(root===player||!root.visible||!root.userData?.collider?.enabled)continue;
     root.updateWorldMatrix(true,true);     root.traverse(child=>{
      if((child===root&&!root.isMesh)||!child.isMesh||!child.visible)return;
      const box=new THREE.Box3().setFromObject(child);
      if(!box.isEmpty()&&box.max.y>-.15)colliderBoxes.push(box);
     });
    }
   }
   const canOccupy=(x,y,z)=>{
    if(!physicsEnabledRef.current)return true;
    for(const box of colliderBoxes){
     const vertical=y<box.max.y-.025&&y+playerHeight>box.min.y+.025;
     if(!vertical)continue;
     const overlapX=x+radiusX>box.min.x&&x-radiusX<box.max.x;
     const overlapZ=z+radiusZ>box.min.z&&z-radiusZ<box.max.z;
     if(overlapX&&overlapZ)return false;
    }
    return true;
   };
   if(move.x&&!canOccupy(player.position.x+move.x,player.position.y,player.position.z))move.x=0;
   if(move.z&&!canOccupy(player.position.x+move.x,player.position.y,player.position.z+move.z))move.z=0;
   player.position.x+=move.x;player.position.z+=move.z;
   if(physicsEnabledRef.current){
    const previousY=player.position.y;
    let nextY=previousY+verticalVelocityRef.current*dt;
    let supportY=0;
    if(verticalVelocityRef.current<=0){
     for(const box of colliderBoxes){
      const overlapX=player.position.x+radiusX>box.min.x&&player.position.x-radiusX<box.max.x;
      const overlapZ=player.position.z+radiusZ>box.min.z&&player.position.z-radiusZ<box.max.z;
      if(overlapX&&overlapZ&&previousY>=box.max.y-.08&&nextY<=box.max.y&&box.max.y>supportY)supportY=box.max.y;
     }
    }
    if(nextY<=supportY){nextY=supportY;verticalVelocityRef.current=0;groundedRef.current=true;}
    else groundedRef.current=false;
    if(verticalVelocityRef.current>0){
     for(const box of colliderBoxes){
      const overlapX=player.position.x+radiusX>box.min.x&&player.position.x-radiusX<box.max.x;
      const overlapZ=player.position.z+radiusZ>box.min.z&&player.position.z-radiusZ<box.max.z;
      if(overlapX&&overlapZ&&previousY+playerHeight<=box.min.y&&nextY+playerHeight>=box.min.y){nextY=box.min.y-playerHeight;verticalVelocityRef.current=0;}
     }
    }
    player.position.y=nextY;
    if(player.position.y<=supportY+.001)groundedRef.current=true;
    verticalVelocityRef.current-=22*dt;
   }else{
    player.position.y=Math.max(0,player.position.y);
    groundedRef.current=player.position.y<=0;
    verticalVelocityRef.current=0;
   }
   }
   if(cameraModeRef.current==='third'){
    const target=player.position.clone().add(new THREE.Vector3(0,playerHeight*.82,0));
    const desired=target.clone().add(new THREE.Vector3(0,4,8));
    camera.position.lerp(desired,.12);camera.lookAt(target);
   }else{
    const head=player.position.clone().add(new THREE.Vector3(0,playerHeight*.78,0));
    camera.position.copy(head);camera.rotation.set(0,player.rotation.y,0);
   }
  }
  const controlledPlayer=characterRef.current;
  if(gameActiveRef.current&&controlledPlayer&&healthRef.current>0){
   for(const npc of objectsRef.current){
    if(npc.userData?.kind!=='NPC'||!npc.visible)continue;
    const cfg=npc.userData.npcConfig||{speed:2.2,radius:5,dialogue:'Hello!'};
    const ai=npc.userData.aiState||(npc.userData.aiState={homeX:npc.position.x,homeZ:npc.position.z,waypoint:0,targetX:null,targetZ:null,nextWanderAt:0});
    const behavior=npc.userData.npcBehavior||'none';
    const dx=controlledPlayer.position.x-npc.position.x,dz=controlledPlayer.position.z-npc.position.z;
    const playerDistance=Math.hypot(dx,dz);
    let tx=null,tz=null,stopDistance=.8;
    if(behavior==='follow'||behavior==='helper'){tx=controlledPlayer.position.x;tz=controlledPlayer.position.z;stopDistance=behavior==='helper'?.65:(Number(cfg.followDistance)||1.8);}
    else if(behavior==='enemy'){
     if(Date.now()>Number(npc.userData.stunnedUntil||0)){tx=controlledPlayer.position.x;tz=controlledPlayer.position.z;stopDistance=.72;}
    }else if(behavior==='patrol'){
     const radius=Math.max(1,Number(cfg.radius)||5),angle=(ai.waypoint%4)*Math.PI/2;
     tx=ai.homeX+Math.cos(angle)*radius;tz=ai.homeZ+Math.sin(angle)*radius;
     if(Math.hypot(tx-npc.position.x,tz-npc.position.z)<.55)ai.waypoint=(ai.waypoint+1)%4;
    }else if(behavior==='wander'){
     if(ai.targetX===null||Math.hypot(ai.targetX-npc.position.x,ai.targetZ-npc.position.z)<.65||Date.now()>ai.nextWanderAt){
      const radius=Math.max(1,Number(cfg.radius)||5),angle=Math.random()*Math.PI*2,distance=Math.random()*radius;
      ai.targetX=ai.homeX+Math.cos(angle)*distance;ai.targetZ=ai.homeZ+Math.sin(angle)*distance;ai.nextWanderAt=Date.now()+3500;
     }
     tx=ai.targetX;tz=ai.targetZ;stopDistance=.35;
    }else if(behavior==='guard'){
     let targetEnemy=null,targetDistance=Number(cfg.radius)||8;
     for(const enemy of objectsRef.current){if(enemy.userData?.kind!=='NPC'||enemy.userData.npcBehavior!=='enemy'||!enemy.visible||Date.now()<Number(enemy.userData.stunnedUntil||0))continue;const d=enemy.position.distanceTo(controlledPlayer.position);if(d<targetDistance){targetDistance=d;targetEnemy=enemy;}}
     if(targetEnemy){tx=targetEnemy.position.x;tz=targetEnemy.position.z;stopDistance=.85;if(npc.position.distanceTo(targetEnemy.position)<1.25){const state=targetEnemy.userData.aiState||{};targetEnemy.userData.stunnedUntil=Date.now()+2200;targetEnemy.position.set(Number(state.homeX)||0,0,Number(state.homeZ)||0);}}
     else{const homeDistance=Math.hypot(ai.homeX-npc.position.x,ai.homeZ-npc.position.z);if(homeDistance>.5){tx=ai.homeX;tz=ai.homeZ;stopDistance=.25;}else if(playerDistance<7)npc.rotation.y=Math.atan2(-dx,-dz);}
    }else if(behavior==='interact'&&playerDistance<6){npc.rotation.y=Math.atan2(-dx,-dz);}
    if(tx!==null&&tz!==null){const vx=tx-npc.position.x,vz=tz-npc.position.z,distance=Math.hypot(vx,vz);if(distance>stopDistance){const step=Math.min(Math.max(.2,Number(cfg.speed)||2.2)*dt,distance-stopDistance);npc.position.x+=(vx/distance)*step;npc.position.z+=(vz/distance)*step;npc.rotation.y=Math.atan2(-vx,-vz);}}
   }
   const now=Date.now();
   for(const npc of objectsRef.current){
    if(npc.userData?.kind!=='NPC'||!npc.visible)continue;
    const role=npc.userData.npcBehavior||'none';
    const distance=npc.position.distanceTo(controlledPlayer.position);
    if(distance>1.25||now<Number(npc.userData.nextContactAt||0))continue;
    npc.userData.nextContactAt=now+1000;
    if(role==='enemy'){
     const protectedByGuard=objectsRef.current.some(guard=>guard!==npc&&guard.userData?.kind==='NPC'&&guard.userData.npcBehavior==='guard'&&guard.visible&&guard.position.distanceTo(controlledPlayer.position)<3.2);
     if(!protectedByGuard){const next=Math.max(0,healthRef.current-10);healthRef.current=next;setHealth(next);}
    }else if(role==='helper'){
     if(healthRef.current<100){const next=Math.min(100,healthRef.current+25);healthRef.current=next;setHealth(next);}
     else{coinsRef.current+=1;setCoins(coinsRef.current);}
    }
   }
  }
  for(let i=projectilesRef.current.length-1;i>=0;i--){const shot=projectilesRef.current[i];shot.mesh.position.addScaledVector(shot.velocity,dt);shot.life-=dt;let hit=false;for(const npc of objectsRef.current){if(npc.userData?.kind!=='NPC'||npc.userData.npcBehavior!=='enemy'||!npc.visible)continue;if(shot.mesh.position.distanceTo(npc.position.clone().add(new THREE.Vector3(0,.8,0)))<.8){npc.userData.stunnedUntil=Date.now()+1800;const home=npc.userData.aiState||{};npc.position.set(Number(home.homeX)||0,0,Number(home.homeZ)||0);hit=true;break;}}if(hit||shot.life<=0){scene.remove(shot.mesh);shot.mesh.geometry.dispose();shot.mesh.material.dispose();projectilesRef.current.splice(i,1);}}
  orbit.update();renderer.render(scene,camera)};animate();
  const onKeyDown=e=>{if(e.target instanceof HTMLElement&&(e.target.isContentEditable||['INPUT','TEXTAREA','SELECT'].includes(e.target.tagName)))return;if(e.code==='KeyE'&&gameActiveRef.current&&characterRef.current&&!e.repeat){e.preventDefault();if(drivingVehicleRef.current){const car=drivingVehicleRef.current;characterRef.current.position.set(car.position.x+2.2,Math.max(0,car.position.y),car.position.z);drivingVehicleRef.current=null;setDrivingVehicle(false);}else{let nearestVehicle=null,vehicleDistance=4.5;for(const item of objectsRef.current){if(item.userData?.kind!=='Vehicle'||!item.visible)continue;item.updateWorldMatrix(true,true);const bounds=new THREE.Box3().setFromObject(item);const d=bounds.clampPoint(characterRef.current.position,new THREE.Vector3()).distanceTo(characterRef.current.position);if(d<vehicleDistance){vehicleDistance=d;nearestVehicle=item;}}if(nearestVehicle){drivingVehicleRef.current=nearestVehicle;characterRef.current.position.set(nearestVehicle.position.x,nearestVehicle.position.y+1.25,nearestVehicle.position.z);characterRef.current.rotation.y=nearestVehicle.rotation.y;setDrivingVehicle(true);}else{let nearestWeapon=null,weaponDistance=3.2;for(const item of objectsRef.current){const gameplay=item.userData?.gameplay||{};const isWeapon=gameplay.category==='object'&&gameplay.objectType==='weapon';if(!(['Energy Blaster','Gun'].includes(item.userData?.kind)||isWeapon)||!item.visible)continue;item.updateWorldMatrix(true,true);const bounds=new THREE.Box3().setFromObject(item);const d=bounds.clampPoint(characterRef.current.position,new THREE.Vector3()).distanceTo(characterRef.current.position);if(d<weaponDistance){weaponDistance=d;nearestWeapon=item;}}if(nearestWeapon){nearestWeapon.visible=false;weaponEquippedRef.current=true;setWeaponEquipped(true);}else{let nearest=null,best=4.5;for(const npc of objectsRef.current){if(npc.userData?.kind!=='NPC'||npc.userData.npcBehavior!=='interact'||!npc.visible)continue;const d=npc.position.distanceTo(characterRef.current.position);if(d<best){best=d;nearest=npc;}}if(nearest)setNpcDialogue({name:nearest.name,text:nearest.userData.npcConfig?.dialogue||'Hello!'});}}}}if(e.code==='KeyF'&&gameActiveRef.current&&weaponEquippedRef.current&&!e.repeat){e.preventDefault();fireEnergyPulse();}if(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','ShiftLeft','ShiftRight'].includes(e.code)){e.preventDefault();moveKeysRef.current[e.code==='ShiftLeft'||e.code==='ShiftRight'?'Shift':e.code]=true;if(e.code==='Space'&&gameActiveRef.current&&characterRef.current&&groundedRef.current){verticalVelocityRef.current=8.2;groundedRef.current=false;}}};const onKeyUp=e=>{moveKeysRef.current[e.code==='ShiftLeft'||e.code==='ShiftRight'?'Shift':e.code]=false;};window.addEventListener('keydown',onKeyDown);window.addEventListener('keyup',onKeyUp);
  const resize=()=>{camera.aspect=host.clientWidth/host.clientHeight;camera.updateProjectionMatrix();renderer.setSize(host.clientWidth,host.clientHeight)};window.addEventListener('resize',resize);
  return()=>{cancelAnimationFrame(raf);window.removeEventListener('resize',resize);window.removeEventListener('keydown',onKeyDown);window.removeEventListener('keyup',onKeyUp);renderer.dispose();host.removeChild(renderer.domElement)};
 },[]);

 function cloneForHistory(object){const copy=object.clone(true);copy.traverse(child=>{if(child.isMesh){if(child.geometry)child.geometry=child.geometry.clone();if(Array.isArray(child.material))child.material=child.material.map(m=>m.clone());else if(child.material)child.material=child.material.clone();}});return copy;}
 function makeSnapshot(){return {objects:objectsRef.current.map(cloneForHistory),selectedId:selectedRef.current?.userData.id||null,project:projectRef.current};}
 function pushHistory(){if(!sceneRef.current)return;const history=historyRef.current;history.past.push(makeSnapshot());if(history.past.length>60)history.past.shift();history.future=[];setHistoryVersion(v=>v+1);}
 function restoreSnapshot(snapshot){transformRef.current?.detach();objectsRef.current.forEach(o=>sceneRef.current?.remove(o));objectsRef.current=snapshot.objects;objectsRef.current.forEach(o=>sceneRef.current?.add(o));selectedRef.current=objectsRef.current.find(o=>o.userData.id===snapshot.selectedId)||null;setSelected(selectedRef.current?.userData.id||null);if(selectedRef.current)transformRef.current?.attach(selectedRef.current);else transformRef.current?.detach();projectRef.current=snapshot.project||'Untitled Project';setProject(projectRef.current);sync();setHistoryVersion(v=>v+1);}
 function undo(){const history=historyRef.current;if(!history.past.length)return;history.future.push(makeSnapshot());restoreSnapshot(history.past.pop());}
 function redo(){const history=historyRef.current;if(!history.future.length)return;history.past.push(makeSnapshot());restoreSnapshot(history.future.pop());}
 function runMenuAction(action){try{action();}finally{setActiveMenu(null);}}
 function copySelected(){const object=selectedRef.current;if(!object){alert('Select an object first.');return;}clipboardRef.current=cloneForHistory(object);setHistoryVersion(v=>v+1);}
 function pasteCopied(){if(!clipboardRef.current){alert('Copy an object first.');return;}pushHistory();const copy=cloneForHistory(clipboardRef.current);copy.userData={...copy.userData,id:crypto.randomUUID()};copy.name=copy.name+' Copy';copy.position.x+=1;sceneRef.current.add(copy);objectsRef.current.push(copy);selectObject(copy);}
 function newProject(){if(!window.confirm('Create a new project? Unsaved changes will be cleared.'))return;healthRef.current=100;coinsRef.current=0;setHealth(100);setCoins(0);pushHistory();if(characterRef.current){sceneRef.current.remove(characterRef.current);characterRef.current=null;}gameActiveRef.current=false;setGameActive(false);setWorkspaceMode('model');objectsRef.current.forEach(o=>sceneRef.current.remove(o));objectsRef.current=[];selectObject(null);projectRef.current='Untitled Project';setProject(projectRef.current);sync();}
 function loadProjectData(data){if(!data||!Array.isArray(data.objects))throw new Error('Invalid TEX 3D project');healthRef.current=Math.max(0,Math.min(100,Number(data.playerStats?.health??100)));coinsRef.current=Math.max(0,Number(data.playerStats?.coins??0));setHealth(healthRef.current);setCoins(coinsRef.current);pushHistory();objectsRef.current.forEach(o=>sceneRef.current.remove(o));objectsRef.current=[];const worldKinds=['Terrain','Tree','Rock','Building','Vehicle','Energy Blaster','Gun','Crate','Barrel','Table','Chair','Bench','Lamp','Fence'];data.objects.forEach(d=>{const kind=d.kind||'Cube';let object;if(kind==='Character'){object=createCustomCharacter(d.characterConfig||characterConfig,false);}else if(kind==='NPC'){const savedPlayer=characterRef.current;object=createCustomCharacter(d.characterConfig||characterConfig,false);characterRef.current=savedPlayer;object.userData.kind='NPC';object.userData.npcBehavior=d.npcBehavior||'none';}else if(d.threeData&&(kind==='ImportedModel'||d.sculpted))object=new THREE.ObjectLoader().parse(d.threeData);else object=worldKinds.includes(kind)?addWorldAsset(kind,false):addObject(kind,false,d.label||'TEX 3D');object.userData={...object.userData,id:d.id||object.userData?.id||crypto.randomUUID(),kind};object.name=d.name||kind;object.userData.collider=d.collider||{enabled:false,type:'box'};object.userData.gameplay=d.gameplay||{};object.userData.gameplay=d.gameplay||{};if(kind==='NPC'){object.userData.npcBehavior=d.npcBehavior||'follow';object.userData.npcConfig=d.npcConfig||{speed:2.2,radius:5,followDistance:1.8,dialogue:'Hello!'};object.userData.aiState={homeX:Number(d.position?.[0])||0,homeZ:Number(d.position?.[2])||0,waypoint:0,targetX:null,targetZ:null,nextWanderAt:0};}if(Array.isArray(d.position))object.position.fromArray(d.position);if(Array.isArray(d.rotation))object.rotation.fromArray(d.rotation);if(Array.isArray(d.scale))object.scale.fromArray(d.scale);if(typeof d.visible==='boolean')object.visible=d.visible;if(kind==='Character')characterRef.current=object;if(kind==='ImportedModel')object.userData={...object.userData,id:crypto.randomUUID(),kind:'ImportedModel',sourceFileName:d.sourceFileName,sourceFormat:d.sourceFormat};if(d.sculpted)object.userData.sculpted=true;const meshes=[];object.traverse(child=>{if(child.isMesh)meshes.push(child)});const firstMaterial=meshes[0]?.material;if(firstMaterial?.color&&d.color)meshes.forEach(mesh=>{const materials=Array.isArray(mesh.material)?mesh.material:[mesh.material];materials.forEach(material=>{if(material?.color)material.color.set(d.color);if(material&&typeof d.metalness==='number'&&'metalness'in material)material.metalness=d.metalness;if(material&&typeof d.roughness==='number'&&'roughness'in material)material.roughness=d.roughness;});});if(!objectsRef.current.includes(object)){sceneRef.current.add(object);objectsRef.current.push(object);}});const loadedKeys=data.animations?.keys&&typeof data.animations.keys==='object'?data.animations.keys:{};keysRef.current=loadedKeys;setKeys(loadedKeys);frameRef.current=1;setFrame(1);playingRef.current=false;setPlaying(false);projectRef.current=data.project||'Imported Project';setProject(projectRef.current);selectObject(objectsRef.current[objectsRef.current.length-1]||null);sync();}
 function openSavedProject(){const saved=localStorage.getItem('tex3d-project');if(!saved){alert('No TEX 3D project is stored in this browser yet.');return;}try{loadProjectData(JSON.parse(saved));}catch{alert('The saved project could not be opened.');}}
 function focusSelected(){const object=selectedRef.current;if(!object)return;const bounds=new THREE.Box3().setFromObject(object);const center=bounds.getCenter(new THREE.Vector3());const size=bounds.getSize(new THREE.Vector3());const distance=Math.max(size.length()*1.8,5);orbitRef.current.target.copy(center);cameraRef.current.position.copy(center.clone().add(new THREE.Vector3(distance*.7,distance*.55,distance*.85)));cameraRef.current.lookAt(center);orbitRef.current.update();}
 function renameSelected(){const object=selectedRef.current;if(!object)return;const name=window.prompt('Object name',object.name);if(name!==null&&name.trim()){pushHistory();object.name=name.trim();sync();}}
 function toggleSelectedVisibility(){const object=selectedRef.current;if(!object)return;pushHistory();object.visible=!object.visible;sync();}
 function addTextLabel(){const text=window.prompt('Text label','TEX 3D');if(text!==null&&text.trim())addObject('Text',true,text.trim());}
 function fireEnergyPulse(){if(!gameActiveRef.current||!weaponEquippedRef.current||!characterRef.current||!sceneRef.current)return;const player=characterRef.current;const direction=new THREE.Vector3(-Math.sin(player.rotation.y),0,-Math.cos(player.rotation.y));const geometry=new THREE.SphereGeometry(.14,12,10);const material=new THREE.MeshBasicMaterial({color:'#63e8ff'});const orb=new THREE.Mesh(geometry,material);orb.position.copy(player.position).add(new THREE.Vector3(0,1.35,0)).addScaledVector(direction,.8);sceneRef.current.add(orb);projectilesRef.current.push({mesh:orb,velocity:direction.multiplyScalar(18),life:2});}
 function startGame(){
  if(!sceneRef.current)return;
  if(healthRef.current<=0){healthRef.current=100;setHealth(100);}
  const playable=objectsRef.current.find(object=>object.userData?.kind==='Character');
  if(!playable){alert('Create a character in Character Studio or add one from the Character Library first.');setLibraryTab('characters');return;}
  characterRef.current=playable;
  characterRef.current.position.y=0;verticalVelocityRef.current=0;groundedRef.current=true;
  gameActiveRef.current=true;setGameActive(true);setWorkspaceMode('game');transformRef.current?.detach();orbitRef.current.enabled=false;
 }
 function stopGame(){if(drivingVehicleRef.current){drivingVehicleRef.current=null;setDrivingVehicle(false);}gameActiveRef.current=false;groundedRef.current=true;verticalVelocityRef.current=0;setGameActive(false);setWorkspaceMode('model');orbitRef.current.enabled=true;if(characterRef.current){cameraRef.current.position.set(7,6,9);cameraRef.current.lookAt(0,0,0);}}
 function setGameCamera(mode){cameraModeRef.current=mode;setCameraMode(mode);}
 function addWorldAsset(kind,recordHistory=true){if(recordHistory)pushHistory();let group=new THREE.Group();group.name=kind;group.userData={id:crypto.randomUUID(),kind};const mat=(c,r=.8)=>new THREE.MeshStandardMaterial({color:c,roughness:r});if(kind==='Tree'){const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.18,.25,1.5,10),mat('#765033'));trunk.position.y=.75;const crown=new THREE.Mesh(new THREE.ConeGeometry(1,2.3,10),mat('#397b50'));crown.position.y=2.45;group.add(trunk,crown);}else if(kind==='Rock'){const rock=new THREE.Mesh(new THREE.DodecahedronGeometry(.8,1),mat('#737b83'));rock.scale.set(1.2,.7,.9);rock.position.y=.5;group.add(rock);}else if(kind==='Building'){const base=new THREE.Mesh(new THREE.BoxGeometry(2,3,2),mat('#9a9da5'));base.position.y=1.5;const roof=new THREE.Mesh(new THREE.ConeGeometry(1.6,.9,4),mat('#8c5946'));roof.position.y=3.45;roof.rotation.y=Math.PI/4;group.add(base,roof);}else if(kind==='Terrain'){const ground=new THREE.Mesh(new THREE.PlaneGeometry(60,60,40,40),mat('#526b4b'));ground.rotation.x=-Math.PI/2;ground.position.y=-.08;ground.receiveShadow=true;group.add(ground);}else if(kind==='Vehicle'){const chassis=new THREE.Mesh(new THREE.BoxGeometry(2.4,.65,1.2),mat('#bd623d',.35));chassis.position.y=.7;const cabin=new THREE.Mesh(new THREE.BoxGeometry(1.2,.65,1),mat('#4c718c',.25));cabin.position.set(-.15,1.3,0);group.add(chassis,cabin);for(const x of [-.8,.8])for(const z of [-.65,.65]){const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.28,.28,.18,16),mat('#202328'));wheel.rotation.x=Math.PI/2;wheel.position.set(x,.35,z);group.add(wheel);}}else if(kind==='Energy Blaster'||kind==='Gun'){const core=new THREE.Mesh(new THREE.BoxGeometry(.72,.2,.18),mat('#45bfd5',.22));core.position.y=.35;group.add(core);const grip=new THREE.Mesh(new THREE.BoxGeometry(.2,.38,.2),mat('#45515f'));grip.position.set(-.12,.08,0);group.add(grip);const glow=new THREE.Mesh(new THREE.SphereGeometry(.13,12,10),new THREE.MeshBasicMaterial({color:'#70efff'}));glow.position.set(.34,.35,0);group.add(glow);group.position.y=.08;}else if(kind==='Crate'){const box=new THREE.Mesh(new THREE.BoxGeometry(1.35,1.35,1.35),mat('#96643d'));box.position.y=.675;group.add(box);for(const x of [-.48,.48]){const rail=new THREE.Mesh(new THREE.BoxGeometry(.09,1.42,.09),mat('#d1a16d'));rail.position.set(x,.68,.69);group.add(rail);}}
 else if(kind==='Barrel'){const barrel=new THREE.Mesh(new THREE.CylinderGeometry(.48,.48,.95,24),mat('#8d5a36'));barrel.position.y=.48;group.add(barrel);for(const y of [.18,.75]){const hoop=new THREE.Mesh(new THREE.TorusGeometry(.49,.035,8,24),mat('#8f969d'));hoop.rotation.x=Math.PI/2;hoop.position.y=y;group.add(hoop);}}
 else if(kind==='Table'){const top=new THREE.Mesh(new THREE.BoxGeometry(2,.16,1.25),mat('#956b48'));top.position.y=1.25;group.add(top);for(const x of [-.82,.82])for(const z of [-.43,.43]){const leg=new THREE.Mesh(new THREE.BoxGeometry(.13,1.2,.13),mat('#6c4d36'));leg.position.set(x,.6,z);group.add(leg);}}
 else if(kind==='Chair'){const seat=new THREE.Mesh(new THREE.BoxGeometry(.9,.13,.85),mat('#8d6748'));seat.position.y=.85;group.add(seat);const back=new THREE.Mesh(new THREE.BoxGeometry(.9,1,.13),mat('#8d6748'));back.position.set(0,1.35,-.36);group.add(back);for(const x of [-.34,.34])for(const z of [-.3,.3]){const leg=new THREE.Mesh(new THREE.BoxGeometry(.1,.82,.1),mat('#604832'));leg.position.set(x,.41,z);group.add(leg);}}
 else if(kind==='Bench'){const seat=new THREE.Mesh(new THREE.BoxGeometry(2,.15,.65),mat('#956b48'));seat.position.y=.8;group.add(seat);for(const x of [-.75,.75]){const support=new THREE.Mesh(new THREE.BoxGeometry(.15,.8,.55),mat('#59616b'));support.position.set(x,.4,0);group.add(support);}}
 else if(kind==='Lamp'){const base=new THREE.Mesh(new THREE.CylinderGeometry(.34,.42,.13,24),mat('#454a55'));base.position.y=.07;const pole=new THREE.Mesh(new THREE.CylinderGeometry(.07,.09,2.1,12),mat('#737d8a'));pole.position.y=1.15;const shade=new THREE.Mesh(new THREE.ConeGeometry(.42,.55,20,1,true),mat('#d7b56d'));shade.position.y=2.25;shade.rotation.x=Math.PI;group.add(base,pole,shade);const light=new THREE.PointLight(0xffd38a,5,9);light.position.y=2.05;group.add(light);}
 else if(kind==='Fence'){for(let x=-1;x<=1;x+=.5){const post=new THREE.Mesh(new THREE.BoxGeometry(.12,1.25,.12),mat('#8e6745'));post.position.set(x,.62,0);group.add(post);}for(const y of [.4,1]){const rail=new THREE.Mesh(new THREE.BoxGeometry(2.2,.13,.12),mat('#ad855c'));rail.position.y=y;group.add(rail);}}
 group.position.set((Math.random()-.5)*8,0,(Math.random()-.5)*8);group.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});sceneRef.current.add(group);objectsRef.current.push(group);selectObject(group);return group;}
 function selectObject(o){selectedRef.current=o;setSelected(o?.userData.id||null);if(o)transformRef.current.attach(o);else transformRef.current.detach();if(o?.userData?.kind==='Character')characterRef.current=o;sync()}
 function addObject(kind,recordHistory=true,label='TEX 3D'){if(recordHistory)pushHistory();let geometry;switch(kind){case'Cube':geometry=new THREE.BoxGeometry(1.7,1.7,1.7);break;case'Sphere':geometry=new THREE.SphereGeometry(1,40,28);break;case'Cylinder':geometry=new THREE.CylinderGeometry(.8,.8,1.8,40);break;case'Cone':geometry=new THREE.ConeGeometry(1,2,40);break;case'Torus':geometry=new THREE.TorusGeometry(.85,.28,18,64);break;case'Plane':geometry=new THREE.PlaneGeometry(2.4,2.4);break;case'Pyramid':geometry=new THREE.ConeGeometry(1.2,1.8,4);break;case'Text':geometry=new THREE.PlaneGeometry(3,.8);break;default:geometry=new THREE.BoxGeometry()};let material;if(kind==='Text'){const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=256;const ctx=canvas.getContext('2d');ctx.clearRect(0,0,canvas.width,canvas.height);ctx.font='bold 116px Manrope, Arial, sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#ffffff';ctx.shadowColor='#000000';ctx.shadowBlur=14;ctx.fillText(label,canvas.width/2,canvas.height/2,canvas.width-40);const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;material=new THREE.MeshBasicMaterial({map:texture,transparent:true,side:THREE.DoubleSide});}else material=new THREE.MeshStandardMaterial({color:'#8b79d6',roughness:.48,metalness:.12});const object=new THREE.Mesh(geometry,material);object.name=kind==='Text'?label:kind;object.userData={id:crypto.randomUUID(),kind,...(kind==='Text'?{label}:{})};if(kind==='Plane')object.rotation.x=-Math.PI/2;object.position.set((Math.random()-.5)*2,kind==='Plane'?0:1,(Math.random()-.5)*2);object.castShadow=true;object.receiveShadow=true;sceneRef.current.add(object);objectsRef.current.push(object);selectObject(object);return object;}
 function setCharacterField(field,value){setCharacterConfig(current=>({...current,[field]:value}));}
 function geometryForCharacterPart(shape,width,height,depth){
  if(shape==='box')return new THREE.BoxGeometry(width,height,depth);
  if(shape==='sphere')return new THREE.SphereGeometry(.5,24,18).scale(width,height,depth);
  if(shape==='cylinder')return new THREE.CylinderGeometry(width*.48,width*.48,height,16);
  return new THREE.CapsuleGeometry(Math.min(width,depth)*.48,Math.max(.1,height-Math.min(width,depth)),6,12);
 }
 function createCustomCharacter(config=characterConfig,recordHistory=true){
  if(recordHistory)pushHistory();
  const group=new THREE.Group();group.name=(config.name||'My Character').trim()||'My Character';
  group.userData={id:crypto.randomUUID(),kind:'Character',characterConfig:{...config}};
  const height=Number(config.height)||1;
  const makeMat=color=>new THREE.MeshStandardMaterial({color,roughness:.62});
  const addPart=(name,shape,size,position,color,rotation=[0,0,0])=>{
   const mesh=new THREE.Mesh(geometryForCharacterPart(shape,size[0],size[1],size[2]),makeMat(color));
   mesh.name=name;mesh.position.set(...position);mesh.rotation.set(...rotation);mesh.castShadow=true;mesh.receiveShadow=true;
   mesh.userData={characterPart:true,partName:name};group.add(mesh);return mesh;
  };
  addPart('Torso',config.bodyShape||'capsule',[.78,1.05,.42],[0,1.25*height,0],config.bodyColor||'#4b92c8');
  addPart('Head',config.headShape||'sphere',[.58,.58,.58],[0,2.12*height,0],config.headColor||'#d5a078');
  for(const side of [-1,1]){
   addPart(side<0?'Left Arm':'Right Arm',config.armShape||'capsule',[.25,.82,.25],[side*.57,1.28*height,0],config.limbColor||'#34475d',[0,0,side*.07]);
   addPart(side<0?'Left Leg':'Right Leg',config.legShape||'capsule',[.3,.88,.3],[side*.22,.47*height,0],config.limbColor||'#34475d');
   addPart(side<0?'Left Hand':'Right Hand','sphere',[.22,.22,.22],[side*.59,.78*height,0],config.headColor||'#d5a078');
   addPart(side<0?'Left Foot':'Right Foot','box',[.34,.18,.48],[side*.22,.08,.1],config.accentColor||'#e4e8ef');
  }
  addPart('Chest Badge','sphere',[.18,.18,.08],[0,1.35*height,.22],config.accentColor||'#e4e8ef');
  group.position.set(2,0,2);sceneRef.current.add(group);objectsRef.current.push(group);characterRef.current=group;selectObject(group);sync();return group;
 }
 function addCharacterPreset(preset){createCustomCharacter({...characterConfig,...preset,name:preset.name});}
 function updateSelectedCharacter(){
  const current=selectedRef.current;
  if(!current||current.userData?.kind!=='Character'){alert('Select a character from the scene first.');return;}
  const position=current.position.clone(),rotation=current.rotation.clone(),scale=current.scale.clone();
  const id=current.userData.id;
  const config={...characterConfig};
  pushHistory();
  sceneRef.current.remove(current);
  objectsRef.current=objectsRef.current.filter(o=>o!==current);
  const rebuilt=createCustomCharacter(config,false);
  rebuilt.userData.id=id;rebuilt.position.copy(position);rebuilt.rotation.copy(rotation);rebuilt.scale.copy(scale);
  selectObject(rebuilt);sync();
 }
 function import3DModel(event){
  const input=event.target,file=input.files?.[0];if(!file)return;
  const ext=file.name.split('.').pop().toLowerCase();
  const url=URL.createObjectURL(file);
  const addImported=object=>{
   pushHistory();object.name=file.name.replace(/\.[^.]+$/,'')||'Imported Model';
   object.userData={...object.userData,id:crypto.randomUUID(),kind:'ImportedModel',sourceFormat:ext,sourceFileName:file.name};
   object.traverse(child=>{if(child.isMesh){child.castShadow=true;child.receiveShadow=true;}});
   sceneRef.current.add(object);objectsRef.current.push(object);selectObject(object);sync();
  };
  const fail=error=>{console.error('TEX 3D model import failed',error);alert('Could not import this file. Try a valid GLB, GLTF, OBJ or FBX model.');URL.revokeObjectURL(url);input.value='';};
  if(ext==='glb'||ext==='gltf'){
   new GLTFLoader().load(url,gltf=>{addImported(gltf.scene);URL.revokeObjectURL(url);input.value='';},undefined,fail);
  }else if(ext==='obj'){
   const reader=new FileReader();reader.onload=()=>{try{addImported(new OBJLoader().parse(String(reader.result)));URL.revokeObjectURL(url);input.value='';}catch(error){fail(error)}};reader.onerror=fail;reader.readAsText(file);
  }else if(ext==='fbx'){
   const reader=new FileReader();reader.onload=()=>{try{addImported(new FBXLoader().parse(reader.result,''));URL.revokeObjectURL(url);input.value='';}catch(error){fail(error)}};reader.onerror=fail;reader.readAsArrayBuffer(file);
  }else fail(new Error('Unsupported model format'));
 }
 function removeSelected(){const o=selectedRef.current;if(!o)return;pushHistory();sceneRef.current.remove(o);if(o===characterRef.current)characterRef.current=null;o.traverse?.(child=>{child.geometry?.dispose();if(Array.isArray(child.material))child.material.forEach(m=>m.dispose());else child.material?.dispose();});o.geometry?.dispose();o.material?.dispose();objectsRef.current=objectsRef.current.filter(x=>x!==o);selectObject(null);sync()}
 function duplicate(){const o=selectedRef.current;if(!o)return;pushHistory();const c=cloneForHistory(o);c.userData={...o.userData,id:crypto.randomUUID()};c.name=o.name+' Copy';c.position.x+=1;sceneRef.current.add(c);objectsRef.current.push(c);selectObject(c)}

 function prepareSculptMesh(mesh){
  if(mesh.userData.sculptReady)return;const attr=mesh.geometry.getAttribute('position');if(!attr)return;
  let positions=Array.from(attr.array),indices=mesh.geometry.index?Array.from(mesh.geometry.index.array):Array.from({length:attr.count},(_,i)=>i);
  for(let pass=0;pass<2;pass++){const cache=new Map(),next=[];const mid=(a,b)=>{const key=a<b?a+':'+b:b+':'+a;if(cache.has(key))return cache.get(key);const id=positions.length/3;for(let k=0;k<3;k++)positions.push((positions[a*3+k]+positions[b*3+k])*.5);cache.set(key,id);return id;};for(let i=0;i<indices.length;i+=3){const a=indices[i],b=indices[i+1],c=indices[i+2],ab=mid(a,b),bc=mid(b,c),ca=mid(c,a);next.push(a,ab,ca,ab,b,bc,ca,bc,c,ab,bc,ca);}indices=next;}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setIndex(indices);g.computeVertexNormals();mesh.geometry.dispose();mesh.geometry=g;
  const neighbours=Array.from({length:positions.length/3},()=>new Set());for(let i=0;i<indices.length;i+=3){const t=indices.slice(i,i+3);for(let j=0;j<3;j++){neighbours[t[j]].add(t[(j+1)%3]);neighbours[t[j]].add(t[(j+2)%3]);}}
  mesh.userData.sculptNeighbours=neighbours.map(x=>Array.from(x));mesh.userData.sculptReady=true;mesh.userData.sculpted=true;
 }
 function sculptAt(event){
  const root=selectedRef.current,renderer=rendererRef.current,camera=cameraRef.current;if(!root||!renderer||!camera)return;root.updateWorldMatrix(true,true);root.userData.sculpted=true;
  const rect=renderer.domElement.getBoundingClientRect(),pointer=new THREE.Vector2(((event.clientX-rect.left)/rect.width)*2-1,-((event.clientY-rect.top)/rect.height)*2+1),ray=new THREE.Raycaster();ray.setFromCamera(pointer,camera);
  const meshes=[];root.traverse(o=>{if(o.isMesh&&o.visible){prepareSculptMesh(o);meshes.push(o);}});const hit=ray.intersectObjects(meshes,false)[0];if(!hit)return;
  const mesh=hit.object,pos=mesh.geometry.attributes.position,inv=mesh.matrixWorld.clone().invert(),center=hit.point.clone().applyMatrix4(inv),normal=hit.face.normal.clone().normalize(),radius=sculptRef.current.size,strength=sculptRef.current.strength,brush=sculptRef.current.brush,neighbours=mesh.userData.sculptNeighbours||[],old=pos.array,next=old.slice(),scale=mesh.getWorldScale(new THREE.Vector3()).length()/Math.sqrt(3),localRadius=radius/Math.max(.001,scale);
  for(let i=0;i<pos.count;i++){const v=new THREE.Vector3(old[i*3],old[i*3+1],old[i*3+2]),d=v.distanceTo(center);if(d>localRadius)continue;const f=Math.pow(1-d/localRadius,2),o=i*3;
   if(brush==='draw'){next[o]+=normal.x*strength*f*.055;next[o+1]+=normal.y*strength*f*.055;next[o+2]+=normal.z*strength*f*.055;}
   else if(brush==='flatten'){v.addScaledVector(normal,-v.clone().sub(center).dot(normal)*strength*f);next[o]=v.x;next[o+1]=v.y;next[o+2]=v.z;}
   else if(brush==='smooth'&&neighbours[i]?.length){const avg=new THREE.Vector3();for(const n of neighbours[i])avg.add(new THREE.Vector3(old[n*3],old[n*3+1],old[n*3+2]));avg.multiplyScalar(1/neighbours[i].length);v.lerp(avg,strength*f*.65);next[o]=v.x;next[o+1]=v.y;next[o+2]=v.z;}
  }
  old.set(next);pos.needsUpdate=true;mesh.geometry.computeVertexNormals();mesh.geometry.computeBoundingSphere();mesh.geometry.computeBoundingBox();sync();
 }
 function toggleSculpt(){const next=!sculptMode;if(next){const root=selectedRef.current;let hasMesh=false;root?.traverse?.(child=>{if(child.isMesh&&child.geometry?.getAttribute('position'))hasMesh=true;});if(!root||!hasMesh){alert('Select an object that contains a 3D mesh before Sculpt Mode.');return;}}setSculptMode(next);if(next){transformRef.current?.detach();setTool('sculpt');}else{if(selectedRef.current)transformRef.current?.attach(selectedRef.current);setTool('translate');}}
 function setTransform(t){setSculptMode(false);sculptRef.current.enabled=false;setTool(t);transformRef.current?.setMode(t)}
 function updateProp(prop,val){const o=selectedRef.current;if(!o)return;pushHistory();let material=o.material;o.traverse?.(child=>{if(!material&&child.isMesh)material=child.material;});if(prop==='name')o.name=val;else if(prop==='color'&&material?.color)material.color.set(val);else if((prop==='metalness'||prop==='roughness')&&material)material[prop]=Number(val);else if(['x','y','z'].includes(prop))o.position[prop]=Number(val);else if(['rx','ry','rz'].includes(prop))o.rotation[prop.slice(1)]=THREE.MathUtils.degToRad(Number(val));else if(['sx','sy','sz'].includes(prop))o.scale[prop.slice(1)]=Number(val);sync()}
 function setColliderEnabled(enabled){const o=selectedRef.current;if(!o)return;pushHistory();o.userData.collider={...(o.userData.collider||{}),type:'box',enabled};sync()}
 function setNpcBehavior(behavior){const o=selectedRef.current;if(!o||o.userData.kind!=='NPC')return;pushHistory();o.userData.npcBehavior=behavior;sync()}
 function updateNpcConfig(field,value){const o=selectedRef.current;if(!o||o.userData.kind!=='NPC')return;o.userData.npcConfig={...(o.userData.npcConfig||{speed:2.2,radius:5,followDistance:1.8,dialogue:'Hello!'}),[field]:value};sync()}
 function updateGameplay(field,value){const o=selectedRef.current;if(!o)return;pushHistory();o.userData.gameplay={...(o.userData.gameplay||{}),[field]:value};sync()}
 function updateGameplay(field,value){const o=selectedRef.current;if(!o)return;pushHistory();o.userData.gameplay={...(o.userData.gameplay||{}),[field]:value};sync()}
 function createAdvancedNPC(){const previousPlayer=characterRef.current;const npc=createCustomCharacter({...characterConfig,name:(characterConfig.name||'Helper')+' NPC'},true);npc.userData={...npc.userData,kind:'NPC',npcBehavior:'helper',npcConfig:{speed:2.2,radius:5,followDistance:1.8,dialogue:'Hello! How can I help you?'},aiState:{homeX:3,homeZ:3,waypoint:0,targetX:null,targetZ:null,nextWanderAt:0},collider:{enabled:false,type:'box'}};npc.name=(characterConfig.name||'Helper')+' NPC';npc.position.set(3,0,3);npc.userData.aiState.homeX=npc.position.x;npc.userData.aiState.homeZ=npc.position.z;characterRef.current=previousPlayer;selectObject(npc);sync();}
 function addKey(){const o=selectedRef.current;if(!o)return;const next={...keysRef.current,[frame]:{...(keysRef.current[frame]||{}),[o.userData.id]:{p:o.position.toArray(),r:o.rotation.toArray(),s:o.scale.toArray()}}};keysRef.current=next;setKeys(next)}
 function applyAnimation(targetFrame=frameRef.current){const animKeys=keysRef.current;const allFrames=Object.keys(animKeys).map(Number).sort((a,b)=>a-b);if(!allFrames.length)return;let changed=false;for(const o of objectsRef.current){const id=o.userData?.id;if(!id)continue;const frames=allFrames.filter(f=>animKeys[f]?.[id]);if(!frames.length)continue;const a=frames.filter(f=>f<=targetFrame).pop()||frames[0],b=frames.find(f=>f>=targetFrame)||frames[frames.length-1];const ka=animKeys[a]?.[id],kb=animKeys[b]?.[id];if(!ka||!kb)continue;const t=a===b?0:(targetFrame-a)/(b-a);o.position.fromArray(ka.p).lerp(new THREE.Vector3(...kb.p),t);o.rotation.set(...ka.r.map((v,i)=>THREE.MathUtils.lerp(v,kb.r[i],t)));o.scale.fromArray(ka.s).lerp(new THREE.Vector3(...kb.s),t);changed=true;}if(changed)sync();}
 function sceneData(){return {app:'TEX 3D',version:4,project,playerStats:{health:healthRef.current,coins:coinsRef.current},animations:{fps:24,duration:250,keys:keysRef.current},objects:objectsRef.current.map(o=>{let m=o.material;o.traverse?.(child=>{if(!m&&child.isMesh)m=child.material;});const data={id:o.userData.id,name:o.name,kind:o.userData.kind,label:o.userData.label||null,characterConfig:o.userData.characterConfig||null,sourceFileName:o.userData.sourceFileName||null,sourceFormat:o.userData.sourceFormat||null,collider:o.userData.collider||{enabled:false,type:'box'},npcBehavior:o.userData.npcBehavior||'none',npcConfig:o.userData.npcConfig||null,gameplay:o.userData.gameplay||{},gameplay:o.userData.gameplay||{},visible:o.visible,position:o.position.toArray(),rotation:o.rotation.toArray(),scale:o.scale.toArray(),color:m?.color?'#'+m.color.getHexString():'#8b79d6',metalness:m?.metalness||0,roughness:m?.roughness??.7};if(o.userData.kind==='ImportedModel'||o.userData.sculpted){data.threeData=o.toJSON();data.sculpted=!!o.userData.sculpted;}return data;})}}
 function save(){localStorage.setItem('tex3d-project',JSON.stringify(sceneData()));alert('Project saved in this browser.')}
 function exportScene(){const blob=new Blob([JSON.stringify(sceneData(),null,2)],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=(project||'tex-3d-scene')+'.tex3d.json';a.click();URL.revokeObjectURL(a.href)}
 function importScene(e){const input=e.target;const file=input.files?.[0];if(!file)return;const reader=new FileReader();reader.onload=()=>{try{const data=JSON.parse(reader.result);loadProjectData(data);}catch{alert('Could not open this project file. Choose a valid TEX 3D .json project.');}finally{input.value='';}};reader.readAsText(file)}
 function screenshot(){const a=document.createElement('a');a.href=rendererRef.current.domElement.toDataURL('image/png');a.download='tex-3d-render.png';a.click()}
 useEffect(()=>{
  const onShortcut=e=>{
   const target=e.target;
   const typing=target instanceof HTMLElement&&(target.isContentEditable||['INPUT','TEXTAREA','SELECT'].includes(target.tagName));
   if(typing)return;
   const mod=e.ctrlKey||e.metaKey;
   const key=e.key.toLowerCase();
   if(mod){
    const actions={
     s:()=>e.shiftKey?exportScene():save(),
     o:()=>fileInputRef.current?.click(),
     n:()=>newProject(),
     z:()=>e.shiftKey?redo():undo(),
     y:()=>redo(),
     c:()=>copySelected(),
     v:()=>pasteCopied(),
     d:()=>duplicate()
    };
    if(actions[key]){e.preventDefault();actions[key]();return;}
   }
   if(e.key==='Delete'||e.key==='Backspace'){e.preventDefault();removeSelected();return;}
   if(e.key==='Escape'){if(gameActive)stopGame();else setActiveMenu(null);return;}
   if(e.key==='Enter'&&workspaceMode==='game'){e.preventDefault();gameActive?stopGame():startGame();return;}
   if(!mod&&!e.altKey){
    if(key==='g')setTransform('translate');
    else if(key==='r')setTransform('rotate');
    else if(key==='s')setTransform('scale');
    else if(key==='f')focusSelected();
   }
  };
  window.addEventListener('keydown',onShortcut);
  return()=>window.removeEventListener('keydown',onShortcut);
 },[selected,gameActive,workspaceMode]);
 useEffect(()=>{if(!playing)applyAnimation(frame);},[frame,keys,selected,playing]);
 frameRef.current=frame;keysRef.current=keys;playingRef.current=playing;const obj=objects.find(o=>o.id===selected);
 return <div className="app" data-history={historyVersion}><header className="top"><div className="brand"><div className="brandmark">N</div><div><b>TEX 3D</b><small>3D STUDIO</small></div></div><div className="menus" ref={menuRef}>
 <div className="menuwrap"><button className={activeMenu==='File'?'active':''} aria-expanded={activeMenu==='File'} onClick={()=>setActiveMenu(activeMenu==='File'?null:'File')}>File</button>{activeMenu==='File'&&<div className="dropdown" role="menu">
  <button className="menuitem" onClick={()=>runMenuAction(newProject)}>New Project</button>
  <button className="menuitem" onClick={()=>runMenuAction(openSavedProject)}>Open Saved Project</button>
  <div className="menudivider"/>
  <button className="menuitem" onClick={()=>runMenuAction(save)}>Save Project to Browser</button>
  <button className="menuitem" onClick={()=>runMenuAction(exportScene)}>Export Project (.tex3d.json)</button>
  <button className="menuitem" onClick={()=>{setActiveMenu(null);fileInputRef.current?.click()}}>Import Project (.json)</button>
  <div className="menudivider"/>
  <button className="menuitem" onClick={()=>runMenuAction(screenshot)}>Export View as PNG</button>
 </div>}</div>
 <div className="menuwrap"><button className={activeMenu==='Edit'?'active':''} aria-expanded={activeMenu==='Edit'} onClick={()=>setActiveMenu(activeMenu==='Edit'?null:'Edit')}>Edit</button>{activeMenu==='Edit'&&<div className="dropdown" role="menu">
  <button className="menuitem" disabled={!historyRef.current.past.length} onClick={()=>runMenuAction(undo)}>Undo</button>
  <button className="menuitem" disabled={!historyRef.current.future.length} onClick={()=>runMenuAction(redo)}>Redo</button>
  <div className="menudivider"/>
  <button className="menuitem" disabled={!selected} onClick={()=>runMenuAction(copySelected)}>Copy</button>
  <button className="menuitem" disabled={!clipboardRef.current} onClick={()=>runMenuAction(pasteCopied)}>Paste</button>
  <button className="menuitem" disabled={!selected} onClick={()=>runMenuAction(duplicate)}>Duplicate</button>
  <button className="menuitem danger" disabled={!selected} onClick={()=>runMenuAction(removeSelected)}>Delete</button>
 </div>}</div>
 <div className="menuwrap"><button className={activeMenu==='Object'?'active':''} aria-expanded={activeMenu==='Object'} onClick={()=>setActiveMenu(activeMenu==='Object'?null:'Object')}>Object</button>{activeMenu==='Object'&&<div className="dropdown" role="menu">
  <button className="menuitem" disabled={!selected} onClick={()=>runMenuAction(renameSelected)}>Rename</button>
  <button className="menuitem" disabled={!selected} onClick={()=>runMenuAction(focusSelected)}>Focus Selected</button>
  <button className="menuitem" disabled={!selected} onClick={()=>runMenuAction(toggleSelectedVisibility)}>Toggle Visibility</button>
  <div className="menudivider"/>
  <button className="menuitem" onClick={()=>runMenuAction(()=>setTransform('translate'))}>Move</button>  <button className="menuitem" onClick={()=>runMenuAction(()=>setTransform('rotate'))}>Rotate</button>
  <button className="menuitem" onClick={()=>runMenuAction(()=>setTransform('scale'))}>Scale</button>
 </div>}</div>
 <div className="menuwrap"><button className={activeMenu==='Add'?'active':''} aria-expanded={activeMenu==='Add'} onClick={()=>setActiveMenu(activeMenu==='Add'?null:'Add')}>Add</button>{activeMenu==='Add'&&<div className="dropdown adddropdown" role="menu">
  <div className="dropdownlabel">MESH PRIMITIVES</div>
  <button className="menuitem" onClick={()=>runMenuAction(()=>addObject('Cube'))}>Cube</button>
  <button className="menuitem" onClick={()=>runMenuAction(()=>addObject('Sphere'))}>Sphere</button>
  <button className="menuitem" onClick={()=>runMenuAction(()=>addObject('Cylinder'))}>Cylinder</button>
  <button className="menuitem" onClick={()=>runMenuAction(()=>addObject('Cone'))}>Cone</button>
  <button className="menuitem" onClick={()=>runMenuAction(()=>addObject('Torus'))}>Torus</button>
  <button className="menuitem" onClick={()=>runMenuAction(()=>addObject('Plane'))}>Plane</button>
  <button className="menuitem" onClick={()=>runMenuAction(()=>addObject('Pyramid'))}>Pyramid</button>
  <button className="menuitem" onClick={()=>runMenuAction(addTextLabel)}>Text Label</button>
  <div className="menudivider"/>
  <div className="dropdownlabel">WORLD ASSETS</div>
  <button className="menuitem" onClick={()=>runMenuAction(()=>addWorldAsset('Terrain'))}>Terrain</button>
  <button className="menuitem" onClick={()=>runMenuAction(()=>addWorldAsset('Tree'))}>Tree</button>
  <button className="menuitem" onClick={()=>runMenuAction(()=>addWorldAsset('Rock'))}>Rock</button>
  <button className="menuitem" onClick={()=>runMenuAction(()=>addWorldAsset('Building'))}>Building</button>
  <button className="menuitem" onClick={()=>runMenuAction(()=>addWorldAsset('Vehicle'))}>Vehicle</button>
 </div>}</div>
 <button className={workspaceMode==='game'?'active':''} onClick={()=>setWorkspaceMode('game')}>Game Engine</button>
 <button onClick={()=>setShowGrid(v=>{if(gridRef.current)gridRef.current.visible=!v;return !v})}>View</button>
 <button onClick={screenshot}>Render</button>
 <button onClick={()=>alert('TEX 3D SHORTCUTS\\nCtrl/Cmd + S: Save\\nCtrl/Cmd + Shift + S: Export project\\nCtrl/Cmd + O: Import project\\nCtrl/Cmd + N: New project\\nCtrl/Cmd + Z: Undo\\nCtrl/Cmd + Shift + Z or Ctrl/Cmd + Y: Redo\\nCtrl/Cmd + C / V: Copy / Paste\\nCtrl/Cmd + D: Duplicate\\nDelete / Backspace: Delete selected\\nG / R / S: Move / Rotate / Scale\\nF: Focus selected\\nEnter: Play / Stop in Game Engine\\nEsc: Stop game / Close menu')}>Help</button>
 </div><input className="projectname" value={project} onChange={e=>setProject(e.target.value)}/><a className="creator-credit" href="https://vortexbk.github.io/vortex_bk/" target="_blank" rel="noopener noreferrer" title="Visit vortex_bk website"><b>Aazim.bk</b><span>My Website ↗</span></a><div className="topactions"><button title="Online multiplayer" onClick={()=>setShowMultiplayer(v=>!v)}>🌐</button><button title="Save project" onClick={save}><Save size={16}/></button><button title="Export scene" onClick={exportScene}><Download size={16}/></button><label className="iconbtn" title="Import project"><FolderOpen size={16}/><input ref={fileInputRef} type="file" accept=".json,.tex3d.json,application/json" onChange={importScene}/></label><button title="Import 3D model" onClick={()=>modelInputRef.current?.click()}><FilePlus size={16}/></button><input ref={modelInputRef} type="file" accept=".glb,.gltf,.obj,.fbx" onChange={import3DModel} style={{display:'none'}}/></div></header>
 <div className="workspace"><aside className="toolbar"><div className="toolgroup"><button className={sculptMode?'active':''} onClick={toggleSculpt} title="Sculpt mesh"><Brush/></button><button className={tool==='select'?'active':''} onClick={()=>setTransform('translate')} title="Select"><Square/></button><button className={tool==='translate'?'active':''} onClick={()=>setTransform('translate')} title="Move"><Move/></button><button className={tool==='rotate'?'active':''} onClick={()=>setTransform('rotate')} title="Rotate"><Rotate3D/></button><button className={tool==='scale'?'active':''} onClick={()=>setTransform('scale')} title="Scale"><ZoomIn/></button></div><div className="toolgroup"><button onClick={()=>addObject('Cube')} title="Add cube"><Box/></button><button onClick={()=>addObject('Sphere')} title="Add sphere"><Circle/></button><button onClick={()=>addObject('Text')} title="Add text"><Type/></button></div><div className="toolbottom"><button onClick={()=>setShowGrid(v=>{if(gridRef.current)gridRef.current.visible=!v;return !v})} className={showGrid?'active':''}><Grid3X3/></button><button onClick={removeSelected}><Trash2/></button></div></aside>
 <main className="viewport"><div className="viewporttop"><div><span className="dot"/> {workspaceMode==='game'?'GAME VIEW':'PERSPECTIVE'} <span className="muted">|</span> USER VIEW</div><div className="viewmodes">{['solid','material','wireframe'].map(m=><button className={mode===m?'chosen':''} onClick={()=>{setMode(m);rendererRef.current?.setClearColor('#17191e');objectsRef.current.forEach(o=>{o.material.wireframe=m==='wireframe';o.material.needsUpdate=true})}}>{m.toUpperCase()}</button>)}</div></div><div className="canvas" ref={mount}/>{sculptMode&&<div className="sculpt-panel"><div className="sculpt-title"><Brush size={14}/> SCULPT MODE <button onClick={toggleSculpt}>DONE</button></div><label>Brush<select value={sculptBrush} onChange={e=>setSculptBrush(e.target.value)}><option value="draw">Draw / Inflate</option><option value="smooth">Smooth</option><option value="flatten">Flatten</option></select></label><label>Brush size <b>{sculptSize.toFixed(2)}</b><input type="range" min="0.08" max="1.8" step="0.02" value={sculptSize} onChange={e=>setSculptSize(Number(e.target.value))}/></label><label>Strength <b>{sculptStrength.toFixed(2)}</b><input type="range" min="0.05" max="1" step="0.05" value={sculptStrength} onChange={e=>setSculptStrength(Number(e.target.value))}/></label><small>Drag over the selected mesh to sculpt. Undo: Ctrl+Z.</small></div>}<div className="axis"><span>X</span><span>Y</span><span>Z</span></div><div className="viewportfoot"><span>● {workspaceMode==='game'?'GAME ENGINE':'Scene Collection'}</span><span> {objects.length} objects · GPU viewport</span></div>{workspaceMode==='game'&&<div className="gamehud"><div className="gamehudtitle">GAME ENGINE <small>PLAYABLE PREVIEW</small></div><div className="gamecontrols"><button onClick={gameActive?stopGame:startGame}>{gameActive?'STOP PLAY':'▶ PLAY'}</button><button onClick={()=>setGameCamera('third')} className={cameraMode==='third'?'on':''}>THIRD PERSON</button><button onClick={()=>setGameCamera('first')} className={cameraMode==='first'?'on':''}>FIRST PERSON</button></div><small>WASD / ARROWS move · SHIFT sprint · SPACE jump · E enter/exit vehicle, pick up nearby Gun, or talk · F fire</small><div className="game-action-row">{drivingVehicle&&<span>🚗 DRIVING</span>}{weaponEquipped&&<><span>⚡ ENERGY GUN READY</span><button onClick={fireEnergyPulse}>⚡ FIRE (F)</button></>}</div><button className="physics-toggle" onClick={()=>setPhysicsEnabled(v=>{physicsEnabledRef.current=!v;return !v;})}>{physicsEnabled?"COLLISIONS + GRAVITY: ON":"COLLISIONS + GRAVITY: OFF"}</button>{gameActive&&<div className="game-stats-overlay"><div className="game-stat-top"><span>♥ HEALTH</span><strong>{health}/100</strong><span>🪙 {coins} COINS</span></div><div className="game-health-track"><div style={{width:`${health}%`}}/></div>{health<=0&&<div className="game-over"><strong>PLAYER DOWN</strong><span>Restart the game to try again</span><button onClick={()=>{healthRef.current=100;setHealth(100);if(characterRef.current)characterRef.current.position.set(2,0,2);}}>RESTART</button></div>}</div>}</div>}</main>
 <aside className="right"><section className="panel"><div className="panelhead"><span>SCENE OUTLINER</span><Layers size={14}/></div><div className="outliner"><div className="treehead">▾ Scene Collection</div>{objects.map(o=><div className={'treeitem '+(selected===o.id?'selected':'')} onClick={()=>selectObject(objectsRef.current.find(x=>x.userData.id===o.id))}><span className="cubeicon">◈</span><span>{o.name}</span><button onClick={e=>{e.stopPropagation();const target=objectsRef.current.find(x=>x.userData.id===o.id);pushHistory();target.visible=!target.visible;sync()}}>{o.visible?<Eye size={13}/>:<EyeOff size={13}/>}</button></div>)}</div></section>
 <section className="panel properties"><div className="tabs"><button className={tab==='object'?'tabactive':''} onClick={()=>setTab('object')}>OBJECT</button><button className={tab==='material'?'tabactive':''} onClick={()=>setTab('material')}>MATERIAL</button></div>{obj?<><div className="propname">{obj.name}</div>{tab==='object'?<><div className="propsection">TRANSFORM</div>{[['Location','x','y','z'],['Rotation','rx','ry','rz'],['Scale','sx','sy','sz']].map((row,i)=><div className="vectorrow"><label>{row[0]}</label>{row.slice(1).map((axis,j)=><input type="number" step="0.1" value={i===0?obj.position[j]:i===1?THREE.MathUtils.radToDeg(obj.rotation[j]).toFixed(0):obj.scale[j]} onChange={e=>updateProp(axis,e.target.value)}/>)}</div>)}<div className="propsection">OBJECT</div><label className="field">Name<input value={obj.name} onChange={e=>updateProp('name',e.target.value)}/></label><div className="propsection">GAMEPLAY ROLE</div><label className="field">Category<select value={objectsRef.current.find(o=>o.userData.id===selected)?.userData.gameplay?.category||'none'} onChange={e=>updateGameplay('category',e.target.value)}><option value="none">None</option><option value="npc">NPC</option><option value="object">Object</option><option value="player">Player</option></select></label>{(objectsRef.current.find(o=>o.userData.id===selected)?.userData.gameplay?.category||'none')==='npc'&&<><label className="field">NPC role<select value={objectsRef.current.find(o=>o.userData.id===selected)?.userData.gameplay?.npcRole||'none'} onChange={e=>updateGameplay('npcRole',e.target.value)}><option value="helper">Helper</option><option value="none">None</option><option value="enemy">Enemy</option></select></label><label className="field">Behaviour<select value={objectsRef.current.find(o=>o.userData.id===selected)?.userData.gameplay?.npcMode||'tracker'} onChange={e=>updateGameplay('npcMode',e.target.value)}><option value="tracker">Tracker</option><option value="none">None</option><option value="custom">Custom Way</option></select></label>{objectsRef.current.find(o=>o.userData.id===selected)?.userData.gameplay?.npcMode==='custom'&&<label className="field">Custom option name<input value={objectsRef.current.find(o=>o.userData.id===selected)?.userData.gameplay?.npcCustom||''} placeholder="Your option" onChange={e=>updateGameplay('npcCustom',e.target.value)}/></label>}</>}{(objectsRef.current.find(o=>o.userData.id===selected)?.userData.gameplay?.category||'none')==='object'&&<><label className="field">Object type<select value={objectsRef.current.find(o=>o.userData.id===selected)?.userData.gameplay?.objectType||'vehicle'} onChange={e=>updateGameplay('objectType',e.target.value)}><option value="weapon">Weapon</option><option value="vehicle">Vehicle</option><option value="thread">Thread</option><option value="bonus">Bonus</option></select></label>{(objectsRef.current.find(o=>o.userData.id===selected)?.userData.gameplay?.objectType||'vehicle')==='weapon'&&<label className="field">Weapon style<select value={objectsRef.current.find(o=>o.userData.id===selected)?.userData.gameplay?.weaponStyle||'energy'} onChange={e=>updateGameplay('weaponStyle',e.target.value)}><option value="blade">Sword / Knife (fictional)</option><option value="energy">Energy blaster</option><option value="gun">Gun</option><option value="fist">Fist</option></select></label>}{objectsRef.current.find(o=>o.userData.id===selected)?.userData.gameplay?.weaponStyle==='fist'&&<label className="field">Fist effect<select value={objectsRef.current.find(o=>o.userData.id===selected)?.userData.gameplay?.fistEffect||'shock'} onChange={e=>updateGameplay('fistEffect',e.target.value)}><option value="shock">Shock</option><option value="flame">Flame</option></select></label>}{(objectsRef.current.find(o=>o.userData.id===selected)?.userData.gameplay?.objectType||'vehicle')==='thread'&&<label className="field">Touch mode<select value={objectsRef.current.find(o=>o.userData.id===selected)?.userData.gameplay?.touchMode||'one'} onChange={e=>updateGameplay('touchMode',e.target.value)}><option value="one">One touch</option><option value="high">High touch</option></select></label>}{(objectsRef.current.find(o=>o.userData.id===selected)?.userData.gameplay?.objectType||'vehicle')==='bonus'&&<label className="field">Bonus type<select value={objectsRef.current.find(o=>o.userData.id===selected)?.userData.gameplay?.bonusType||'coin'} onChange={e=>updateGameplay('bonusType',e.target.value)}><option value="coin">Coin</option><option value="health">Health</option></select></label>}</>}{(objectsRef.current.find(o=>o.userData.id===selected)?.userData.gameplay?.category||'none')==='player'&&<><label className="field">Player role<select value={objectsRef.current.find(o=>o.userData.id===selected)?.userData.gameplay?.playerRole||'none'} onChange={e=>updateGameplay('playerRole',e.target.value)}><option value="shooter">Shooter</option><option value="none">None</option><option value="flyer">Flyer</option><option value="runner">Runner</option></select></label></>}<small className="format-note">Gameplay selections are saved with the project and shared scene.</small><div className="propsection">GAMEPLAY ROLE</div><label className="field">Category<select value={objectsRef.current.find(o=>o.userData.id===selected)?.userData.gameplay?.category||'none'} onChange={e=>updateGameplay('category',e.target.value)}><option value="none">None</option><option value="npc">NPC</option><option value="object">Object</option><option value="player">Player</option></select></label>{(objectsRef.current.find(o=>o.userData.id===selected)?.userData.gameplay?.category||'none')==='npc'&&<><label className="field">NPC role<select value={objectsRef.current.find(o=>o.userData.id===selected)?.userData.gameplay?.npcRole||'none'} onChange={e=>updateGameplay('npcRole',e.target.value)}><option value="helper">Helper</option><option value="none">None</option><option value="enemy">Enemy</option></select></label><label className="field">Behaviour<select value={objectsRef.current.find(o=>o.userData.id===selected)?.userData.gameplay?.npcMode||'tracker'} onChange={e=>updateGameplay('npcMode',e.target.value)}><option value="tracker">Tracker</option><option value="none">None</option><option value="custom">Custom Way</option></select></label>{objectsRef.current.find(o=>o.userData.id===selected)?.userData.gameplay?.npcMode==='custom'&&<label className="field">Custom option name<input value={objectsRef.current.find(o=>o.userData.id===selected)?.userData.gameplay?.npcCustom||''} placeholder="Your option" onChange={e=>updateGameplay('npcCustom',e.target.value)}/></label>}</>}{(objectsRef.current.find(o=>o.userData.id===selected)?.userData.gameplay?.category||'none')==='object'&&<><label className="field">Object type<select value={objectsRef.current.find(o=>o.userData.id===selected)?.userData.gameplay?.objectType||'vehicle'} onChange={e=>updateGameplay('objectType',e.target.value)}><option value="weapon">Weapon</option><option value="vehicle">Vehicle</option><option value="thread">Thread</option><option value="bonus">Bonus</option></select></label>{(objectsRef.current.find(o=>o.userData.id===selected)?.userData.gameplay?.objectType||'vehicle')==='weapon'&&<label className="field">Weapon style<select value={objectsRef.current.find(o=>o.userData.id===selected)?.userData.gameplay?.weaponStyle||'energy'} onChange={e=>updateGameplay('weaponStyle',e.target.value)}><option value="blade">Sword / Knife (fictional)</option><option value="energy">Energy blaster</option><option value="fist">Fist</option></select></label>}{objectsRef.current.find(o=>o.userData.id===selected)?.userData.gameplay?.weaponStyle==='fist'&&<label className="field">Fist effect<select value={objectsRef.current.find(o=>o.userData.id===selected)?.userData.gameplay?.fistEffect||'shock'} onChange={e=>updateGameplay('fistEffect',e.target.value)}><option value="shock">Shock</option><option value="flame">Flame</option></select></label>}{(objectsRef.current.find(o=>o.userData.id===selected)?.userData.gameplay?.objectType||'vehicle')==='thread'&&<label className="field">Touch mode<select value={objectsRef.current.find(o=>o.userData.id===selected)?.userData.gameplay?.touchMode||'one'} onChange={e=>updateGameplay('touchMode',e.target.value)}><option value="one">One touch</option><option value="high">High touch</option></select></label>}{(objectsRef.current.find(o=>o.userData.id===selected)?.userData.gameplay?.objectType||'vehicle')==='bonus'&&<label className="field">Bonus type<select value={objectsRef.current.find(o=>o.userData.id===selected)?.userData.gameplay?.bonusType||'coin'} onChange={e=>updateGameplay('bonusType',e.target.value)}><option value="coin">Coin</option><option value="health">Health</option></select></label>}</>}{(objectsRef.current.find(o=>o.userData.id===selected)?.userData.gameplay?.category||'none')==='player'&&<><label className="field">Player role<select value={objectsRef.current.find(o=>o.userData.id===selected)?.userData.gameplay?.playerRole||'none'} onChange={e=>updateGameplay('playerRole',e.target.value)}><option value="shooter">Shooter</option><option value="none">None</option><option value="flyer">Flyer</option><option value="runner">Runner</option></select></label></>}<small className="format-note">Gameplay selections are saved with the project and shared scene.</small><div className="propsection">MANUAL COLLIDER</div><label className="field"><span>Enable Box Collider</span><input type="checkbox" checked={!!objectsRef.current.find(o=>o.userData.id===selected)?.userData.collider?.enabled} onChange={e=>setColliderEnabled(e.target.checked)}/></label><small className="format-note">Only objects with this option enabled block the player in Game Engine.</small>{obj.type==='NPC'&&<><div className="propsection">NPC BEHAVIOUR</div><label className="field">Behaviour<select value={objectsRef.current.find(o=>o.userData.id===selected)?.userData.npcBehavior||'none'} onChange={e=>setNpcBehavior(e.target.value)}><option value="none">None / Stand still</option><option value="enemy">Enemy (damage player)</option><option value="helper">Helper (heal / coins)</option><option value="follow">Follow player</option><option value="patrol">Patrol route</option><option value="wander">Wander area</option><option value="guard">Guard (protect player)</option><option value="interact">Interact (E)</option></select></label><label className="field">Move speed<input type="number" min="0.2" max="10" step="0.1" value={objectsRef.current.find(o=>o.userData.id===selected)?.userData.npcConfig?.speed??2.2} onChange={e=>updateNpcConfig('speed',Number(e.target.value))}/></label><label className="field">Patrol / wander radius<input type="number" min="1" max="30" step="0.5" value={objectsRef.current.find(o=>o.userData.id===selected)?.userData.npcConfig?.radius??5} onChange={e=>updateNpcConfig('radius',Number(e.target.value))}/></label><label className="field">Follow distance<input type="number" min="0.5" max="10" step="0.1" value={objectsRef.current.find(o=>o.userData.id===selected)?.userData.npcConfig?.followDistance??1.8} onChange={e=>updateNpcConfig('followDistance',Number(e.target.value))}/></label><label className="field">Dialogue<input value={objectsRef.current.find(o=>o.userData.id===selected)?.userData.npcConfig?.dialogue??'Hello!'} onChange={e=>updateNpcConfig('dialogue',e.target.value)}/></label><small className="format-note">Interact NPC: approach and press E during Play.</small></>}</>:<><div className="propsection">SURFACE</div><label className="field">Base Color<input type="color" value={obj.color} onChange={e=>updateProp('color',e.target.value)}/></label><label className="rangefield">Metallic <span>{obj.metalness.toFixed(2)}</span><input type="range" min="0" max="1" step=".01" value={obj.metalness} onChange={e=>updateProp('metalness',e.target.value)}/></label><label className="rangefield">Roughness <span>{obj.roughness.toFixed(2)}</span><input type="range" min="0" max="1" step=".01" value={obj.roughness} onChange={e=>updateProp('roughness',e.target.value)}/></label><div className="swatches">{['#d87538','#8b79d6','#5b9cbb','#a9b3be','#d5c19b','#24272d'].map(c=><button style={{background:c}} onClick={()=>updateProp('color',c)}/>)}</div></>}</>:<div className="empty">Select an object to edit its properties.</div>}</section>
 <section className="panel addpanel"><div className="panelhead"><span>{workspaceMode==='game'?'WORLD BUILDER':'QUICK ADD'}</span><FilePlus size={14}/></div><div className="addgrid">{(workspaceMode==='game'?['Terrain','Tree','Rock','Building','Vehicle','Energy Blaster','Gun','Crate','Barrel','Table','Chair','Bench','Lamp','Fence']:primitiveTypes).map(p=><button onClick={()=>workspaceMode==='game'?addWorldAsset(p):addObject(p)}><span>＋</span>{p}</button>)}</div>{workspaceMode==='game'&&<div className="gameassetnote">Create an NPC, then set its role to Enemy, Helper, Guard or None in Object properties.</div>}</section>
 <section className="panel assetlibrary"><div className="panelhead"><span>ASSET LIBRARY</span><Layers size={14}/></div><div className="asset-tabs"><button className={libraryTab==='characters'?'assetactive':''} onClick={()=>setLibraryTab('characters')}>CHARACTERS</button><button className={libraryTab==='objects'?'assetactive':''} onClick={()=>setLibraryTab('objects')}>3D ASSETS</button></div>
 {libraryTab==='characters'?<div className="characterbuilder">
  <div className="builder-title">BUILD YOUR OWN</div>
  <label className="assetfield">Character name<input value={characterConfig.name} onChange={e=>setCharacterField('name',e.target.value)}/></label>
  <div className="builder-selects">
   <label>Body<select value={characterConfig.bodyShape} onChange={e=>setCharacterField('bodyShape',e.target.value)}><option value="capsule">Capsule</option><option value="box">Box</option><option value="sphere">Sphere</option><option value="cylinder">Cylinder</option></select></label>
   <label>Head<select value={characterConfig.headShape} onChange={e=>setCharacterField('headShape',e.target.value)}><option value="sphere">Sphere</option><option value="box">Box</option><option value="capsule">Capsule</option></select></label>
   <label>Arms<select value={characterConfig.armShape} onChange={e=>setCharacterField('armShape',e.target.value)}><option value="capsule">Capsule</option><option value="cylinder">Cylinder</option><option value="box">Box</option></select></label>
   <label>Legs<select value={characterConfig.legShape} onChange={e=>setCharacterField('legShape',e.target.value)}><option value="capsule">Capsule</option><option value="cylinder">Cylinder</option><option value="box">Box</option></select></label>
  </div>
  <div className="builder-colors"><label>Body<input type="color" value={characterConfig.bodyColor} onChange={e=>setCharacterField('bodyColor',e.target.value)}/></label><label>Head<input type="color" value={characterConfig.headColor} onChange={e=>setCharacterField('headColor',e.target.value)}/></label><label>Limbs<input type="color" value={characterConfig.limbColor} onChange={e=>setCharacterField('limbColor',e.target.value)}/></label><label>Accent<input type="color" value={characterConfig.accentColor} onChange={e=>setCharacterField('accentColor',e.target.value)}/></label></div>
  <label className="assetfield">Character height <strong>{Number(characterConfig.height).toFixed(1)}×</strong><input type="range" min=".7" max="1.5" step=".1" value={characterConfig.height} onChange={e=>setCharacterField('height',e.target.value)}/></label>
  <button className="builder-primary" onClick={()=>createCustomCharacter()}>＋ CREATE CUSTOM CHARACTER</button><button className="builder-secondary" onClick={createAdvancedNPC}>＋ CREATE ADVANCED NPC</button>
  <button className="builder-secondary" disabled={!selected||objectsRef.current.find(o=>o.userData.id===selected)?.userData?.kind!=='Character'} onClick={updateSelectedCharacter}>UPDATE SELECTED CHARACTER</button>
  <div className="builder-title">READY-MADE CHARACTER LIBRARY</div>
  <div className="preset-grid">{characterPresets.map(p=><button onClick={()=>addCharacterPreset(p)}><span className="preset-dot" style={{background:p.bodyColor}}/>{p.name}<small>Editable 3D parts</small></button>)}</div>
  <div className="asset-note">Build from parts or start from a library character. You can change its shapes and colours.</div>
 </div>:<div className="libraryobjects"><div className="addgrid">{['Tree','Rock','Building','Vehicle','Crate','Barrel','Table','Chair','Bench','Lamp','Fence','Terrain'].map(p=><button onClick={()=>addWorldAsset(p)}><span>＋</span>{p}</button>)}</div><button className="builder-primary" onClick={()=>modelInputRef.current?.click()}>IMPORT 3D MODEL</button><small className="format-note">Supports GLB, GLTF, OBJ and FBX files.</small></div>}
 </section></aside></div>
 {npcDialogue&&<div className="npc-dialogue" style={{position:'absolute',left:'50%',bottom:24,transform:'translateX(-50%)',zIndex:8,background:'#202631',border:'1px solid #596579',borderRadius:12,padding:'14px 18px',display:'flex',gap:12,alignItems:'center',maxWidth:'80%',color:'#fff',boxShadow:'0 8px 30px #0008'}}><strong>{npcDialogue.name}</strong><span>{npcDialogue.text}</span><button onClick={()=>setNpcDialogue(null)}>CLOSE</button></div>}<MultiplayerPanel isOpen={showMultiplayer} onClose={()=>setShowMultiplayer(false)} onPlayerState={updateRemotePlayer} onPresence={syncRemotePresence} getLocalState={()=>({hasCharacter:!!characterRef.current,health:healthRef.current,coins:coinsRef.current,...(characterRef.current?{position:characterRef.current.position.toArray(),rotation:characterRef.current.rotation.y||0,name:characterRef.current.name||'Player',characterConfig:characterRef.current.userData?.characterConfig||characterConfig}:{})})} getSceneState={getCollaborativeSceneState} onSceneState={applyCollaborativeSceneState} gameActive={gameActive}/><footer className="timeline"><div className="timelinehead"><div className="timelineleft"><span className="timeline-title">TIMELINE</span><button onClick={()=>setPlaying(v=>{playingRef.current=!v;return !v;})}>{playing?<Pause size={15}/>:<Play size={15}/>}</button><button onClick={()=>{playingRef.current=false;setPlaying(false);frameRef.current=1;setFrame(1);applyAnimation(1)}}>■</button><button onClick={()=>setFrame(f=>Math.max(1,f-1))}>◀</button><button onClick={()=>setFrame(f=>Math.min(250,f+1))}>▶</button><button className="keybtn" onClick={addKey}>◆ KEYFRAME</button></div><div className="frameinput">FRAME <input type="number" min="1" max="250" value={frame} onChange={e=>setFrame(Number(e.target.value))}/><span>/ 250</span></div></div><div className="ruler"><div className="rulerlabels">{Array.from({length:11},(_,i)=><span>{i*25+1}</span>)}</div><input type="range" min="1" max="250" value={frame} onChange={e=>setFrame(Number(e.target.value))}/></div><div className="tracks"><div className="trackname">{obj?.name||'No object selected'} <small>Transform</small></div><div className="trackarea">{Object.keys(keys).map(k=><button className="keydiamond" style={{left:`${(Number(k)-1)/249*100}%`}} onClick={()=>setFrame(Number(k))} title={`Frame ${k}`}>◆</button>)}</div></div></footer>
 <div className="status"><span>READY</span><span>CREATE BEYOND DIMENSIONS.</span><span>LOCAL PROJECT · AUTOSAVE OFF</span></div></div>
}

createRoot(document.getElementById('root')).render(<App/>);