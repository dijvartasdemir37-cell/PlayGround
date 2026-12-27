import * as THREE from 'three';

const $=s=>document.querySelector(s), game=$('#game'), hud=$('#hud'), prompt=$('#prompt'), subtitle=$('#subtitle');
const scene=new THREE.Scene(); scene.background=new THREE.Color(0x070909); scene.fog=new THREE.FogExp2(0x080a09,.018);
const camera=new THREE.PerspectiveCamera(70,innerWidth/innerHeight,.05,180); camera.rotation.order='YXZ';
const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'}); renderer.setSize(innerWidth,innerHeight); renderer.setPixelRatio(Math.min(devicePixelRatio,1.7)); renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFSoftShadowMap; renderer.outputColorSpace=THREE.SRGBColorSpace; renderer.toneMapping=THREE.ACESFilmicToneMapping; renderer.toneMappingExposure=.72; game.appendChild(renderer.domElement);

const keys={}, clock=new THREE.Clock(); let started=false,paused=false,stage='gate',power=false,puzzle=false,carrying=false,glimpse=false,chasing=false,ended=false,health=100;
let playerPos=new THREE.Vector3(0,1.7,28), yaw=0,pitch=0,moveX=0,moveY=0,saveAt='gate';

const mat=(c,r=.35,m=0)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m});
const box=(x,y,z,sx,sy,sz,ma,cast=true)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(sx,sy,sz),ma);m.position.set(x,y,z);m.castShadow=cast;m.receiveShadow=true;scene.add(m);return m};
const cyl=(x,y,z,r,h,ma,n=16)=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,n),ma);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;scene.add(m);return m};

// World helpers
function wall(a,b,h=5,t=.35,c=0x282923){let dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz);let w=box((a.x+b.x)/2,h/2,(a.z+b.z)/2,len,h,t,mat(c,.92));w.rotation.y=-Math.atan2(dz,dx);return w}
function addLight(x,y,z,c=0xb56e35,i=2,d=14){let l=new THREE.PointLight(c,i,d);l.position.set(x,y,z);l.castShadow=true;l.shadow.mapSize.set(512,512);scene.add(l);return l}

// Environment: entry to lobby to production to chase corridor to elevator/lower facility
scene.add(new THREE.HemisphereLight(0x4b5d5a,0x11100d,.22));
const floorMat=mat(0x242724,.88), wallMat=mat(0x34352f,.95);
box(0,-.12,0,90,.2,100,floorMat,false);
// Entry exterior/loading bay
box(0,2.5,38,20,5,.5,wallMat); box(-10,2.5,24,1,5,28,wallMat); box(10,2.5,24,1,5,28,wallMat);
box(-7,2.5,10,7,.5,.5,mat(0x171816,.8)); box(7,2.5,10,7,.5,.5,mat(0x171816,.8));
// rusty main gate
for(let i=-8;i<=8;i+=2)box(i,2,10,.12,4,.35,mat(0x4d3b27,.7,.35)); box(0,4.35,10,18,.18,.45,mat(0x3d3124,.7,.35));

// Lobby shell
wall({x:-18,z:-10},{x:-18,z:-42}); wall({x:18,z:-10},{x:18,z:-42}); wall({x:-18,z:-42},{x:18,z:-42});
wall({x:-18,z:-10},{x:-7,z:-10}); wall({x:7,z:-10},{x:18,z:-10});
// lobby ceiling and signs
box(0,5,-26,36,.2,32,mat(0x262722,.9));
function poster(x,z,rx=0,text='GLIMBO\nOYUNCAKLARIMIZ\nSENİ BEKLİYOR'){let p=box(x,2.8,z,.08,3.5,2.6,mat(0x6a6048,.8));p.rotation.y=rx;let c=document.createElement('canvas');c.width=256;c.height=352;let q=c.getContext('2d');q.fillStyle='#b9a87a';q.fillRect(0,0,c.width,c.height);q.fillStyle='#1d1d18';q.font='bold 28px Arial';text.split('\n').forEach((t,i)=>q.fillText(t,18,70+i*55));let tex=new THREE.CanvasTexture(c);let face=new THREE.Mesh(new THREE.PlaneGeometry(2.45,3.35),new THREE.MeshBasicMaterial({map:tex}));face.position.set(x+(rx?0:.02),2.8,z+(rx?.02:0));face.rotation.y=rx?Math.PI/2:0;scene.add(face)}
poster(-17.5,-20,Math.PI/2); poster(17.5,-32,-Math.PI/2); poster(17.5,-16,-Math.PI/2);

// Lobby statue Glimbo (disappears on power cut)
const statue=new THREE.Group();
const orange=mat(0xb66b29,.5,.05),cream=mat(0xd1b98a,.7),dark=mat(0x17130f,.5);
let head=cyl(0,3.1,-25,1.65,.9,orange,24);head.scale.z=.78;statue.add(head);
let belly=cyl(0,1.45,-25,1.15,2.3,orange,24);belly.scale.z=.75;statue.add(belly);
for(let s of [-1,1]){let arm=cyl(s*2,1.55,-25,.28,2.7,orange,12);arm.rotation.z=s*.25;statue.add(arm);let hand=cyl(s*2.35,.25,-25,.38,.42,cream,12);statue.add(hand)}
let eyeMat=mat(0x070707,.25);for(let s of [-1,1]){let eye=cyl(s*.55,3.2,-24.12,.13,.08,eyeMat,12);eye.rotation.x=Math.PI/2;statue.add(eye)}
let smile=new THREE.Mesh(new THREE.TorusGeometry(.62,.07,8,28,Math.PI),dark);smile.position.set(0,2.72,-24.08);smile.rotation.z=Math.PI;statue.add(smile);scene.add(statue); addLight(0,4,-25,0xe18a3c,2.2,12);

// Production area
wall({x:-18,z:-42},{x:-18,z:-72}); wall({x:18,z:-42},{x:18,z:-72}); wall({x:-18,z:-72},{x:-7,z:-72}); wall({x:7,z:-72},{x:18,z:-72});
box(0,5,-57,36,.2,30,mat(0x20221f,.9));
for(let z=-46;z>-68;z-=6){box(-10,.8,z,12,.15,4,mat(0x555a52,.65,.15));box(10,.8,z,12,.15,4,mat(0x555a52,.65,.15));for(let x of [-14,-10,-6,6,10,14])cyl(x,.5,z+.8,.18,.9,mat(0x151715,.7,.5),12)}
// machinery
for(let z=-48;z>-68;z-=8){for(let x of [-15,15]){let m=box(x,2,z,2.5,4,3,mat(0x52605b,.55,.45));box(x,4,z,2.8,.45,3.2,mat(0x2d2d28,.7,.3));for(let i=-1;i<=1;i++)box(x+i*.7,2.1,z-1.55,.28,.28,.06,mat(0x93aa9a,.3,.6),false)}}
// fuse panel and power door
const panel=box(12,1.8,-42,1.1,2.4,.25,mat(0x4d5a57,.45,.35));let switchMesh=box(11.55,2,-41.85,.15,.65,.12,mat(0x9f2d24,.5,.1));
const gate=box(0,2.5,-72,14,5,.45,mat(0x313531,.8,.35)); gate.userData.closed=true;

// Corridor chase and elevator
wall({x:-7,z:-72},{x:-7,z:-108}); wall({x:7,z:-72},{x:7,z:-108}); wall({x:-7,z:-108},{x:-1,z:-108}); wall({x:1,z:-108},{x:7,z:-108});
box(0,5,-90,14,.2,36,mat(0x1d201e,.9));
// props: boxes/crates and debris
for(let i=0;i<18;i++){let x=((i*37)%12)-6,z=-75-(i*5)%28;let m=box(x,.55,z,1.1,.9,1.1,mat(i%3?0x49443a:0x653e25,.9));m.rotation.y=i*.7}

// Glimbo chase model
const monster=new THREE.Group(); const monOrange=mat(0x8d4f20,.55,.03),monCream=mat(0xc3ad7e,.75),monDark=mat(0x090909,.3);
let mh=cyl(0,2.15,0,1.25,.85,monOrange,20);mh.scale.z=.8;monster.add(mh);
let mb=cyl(0,.9,0,.8,1.6,monOrange,18);mb.scale.z=.75;monster.add(mb);
for(let s of [-1,1]){let ma=cyl(s*1.45,.9,0,.22,2.3,monOrange,12);ma.rotation.z=s*.18;monster.add(ma);let mm=cyl(s*1.65,-.25,0,.31,.38,monCream,12);monster.add(mm);let e=cyl(s*.42,2.2,-.98,.1,.07,monDark,12);e.rotation.x=Math.PI/2;monster.add(e)}
let grin=new THREE.Mesh(new THREE.TorusGeometry(.48,.06,8,24,Math.PI),monDark);grin.position.set(0,1.82,-.96);grin.rotation.z=Math.PI;monster.add(grin);monster.position.set(0,1.1,-103);monster.visible=false;scene.add(monster); const monsterLight=addLight(0,3,-103,0xff2a12,1.5,8);monsterLight.visible=false;

// Elevator
const elevator=box(0,1,-113,10,.2,8,mat(0x171918,.7,.3));
const elevatorDoor=box(0,2.5,-117,8,5,.3,mat(0x343934,.5,.2)); elevatorDoor.userData.closed=true;

// Interactions
const cassette=box(-8.5,.25,35,.8,.15,1.2,mat(0x171716,.8)); cassette.visible=false;
const redlight=new THREE.PointLight(0x6f1b12,.4,22);redlight.position.set(0,4,-60);scene.add(redlight);

function objective(t){$('#objectiveText').textContent=t}
function say(t,sec=3.5){subtitle.textContent=t;subtitle.style.opacity=1;clearTimeout(say.timer);say.timer=setTimeout(()=>subtitle.style.opacity=0,sec*1000)}

// Audio synthesis
let audio;
function initAudio(){if(audio)return;audio=new (window.AudioContext||window.webkitAudioContext)();const hum=audio.createOscillator(),gain=audio.createGain();hum.frequency.value=43;gain.gain.value=.018;hum.connect(gain).connect(audio.destination);hum.start()}
function beep(freq=70,d=.18){if(!audio)return;let o=audio.createOscillator(),g=audio.createGain();o.type='sawtooth';o.frequency.value=freq;g.gain.setValue(.08,audio.currentTime);g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+d);o.connect(g).connect(audio.destination);o.start();o.stop(audio.currentTime+d)}

function save(stageName){saveAt=stageName;localStorage.setItem('glimboSave',JSON.stringify({stage:stageName,power,puzzle,health}));}

function interact(){
  const p=camera.position, dir=new THREE.Vector3();camera.getWorldDirection(dir);const dist=(o)=>o.position.distanceTo(p);
  if(stage==='gate'&&p.z<12&&p.z>7){save('gate'); say('Demir kapı kilitli. Fabrika içinden başka bir rota olmalı.',4); return}
  if(stage==='gate'&&p.z>30&&p.z<38){stage='lobby';save('lobby');say('Bu kasetin sesini tanıyorum... ama kim kaydetmiş?',4);beep(110,.3);return}
  if(!power&&p.distanceTo(panel.position)<3.5){power=true;redlight.intensity=1.8;addLight(0,4,-40,0x7eb0a5,.7,13);say('Ana üretim hattı enerjiye geçti.');statue.visible=false;glimpse=true;save('lobby');beep(260,.2);return}
  if(!puzzle&&power&&p.distanceTo(switchMesh.position)<3.5){puzzle=true;say('Doğru akım sırası: 3 — 1 — 4 — 2',5);save('production');return}
  if(puzzle&&p.distanceTo(gate.position)<4.5){gate.userData.closed=false;gate.position.y=-3;stage='chase';chasing=true;monster.visible=true;monsterLight.visible=true;camera.position.set(0,1.7,-76);say('KAÇ!',4);beep(38,.8);save('chase');objective('Koridoru geç');return}
  if(chase&&p.z<-108&&p.z>-118){ended=true;chasing=false;showEnding();return}
}

function showEnding(){$('#ending').style.display='flex';hud.style.display='none';document.exitPointerLock?.();setTimeout(()=>{$('#ending').style.opacity=1},50);localStorage.removeItem('glimboSave')}

function reset(){camera.position.set(0,1.7,28);camera.rotation.set(0,0,0);stage='gate';power=false;puzzle=false;chasing=false;glimpse=false;monster.visible=false;monsterLight.visible=false;statue.visible=true;gate.position.y=2.5;gate.userData.closed=true;objective('Fabrikaya gir');started=true;$('#menu').style.display='none';$('#pause').style.display='none';hud.style.display='block';initAudio();renderer.domElement.requestPointerLock?.()}

$('#start').onclick=reset;$('#continue').onclick=()=>{let s=localStorage.getItem('glimboSave');reset();if(s){try{let d=JSON.parse(s);power=d.power||false;puzzle=d.puzzle||false;stage=d.stage||'gate';if(power)statue.visible=false;if(puzzle)gate.position.y=-3;if(stage==='chase'){chasing=true;monster.visible=true}}catch(e){}}};
$('#credits').onclick=()=>say('WASD / Oklar: hareket · Fare: bakış · E: etkileşim · ESC: duraklat');
$('#resume').onclick=()=>{paused=false;$('#pause').style.display='none';renderer.domElement.requestPointerLock?.()};$('#restart').onclick=reset;

document.addEventListener('mousemove',e=>{if(document.pointerLockElement===renderer.domElement&&!paused){yaw-=e.movementX*.0022;pitch-=e.movementY*.0022;pitch=Math.max(-1.35,Math.min(1.35,pitch))}});
document.addEventListener('keydown',e=>{keys[e.code]=true;if(e.code==='KeyE')interact();if(e.code==='Escape'){paused=!paused;$('#pause').style.display=paused?'flex':'none'}});document.addEventListener('keyup',e=>keys[e.code]=false);

// Mobile controls
let stickId=null,lookId=null,stickOrigin=[0,0],lookOrigin=[0,0];
function touchVec(el,id,origin){el.addEventListener('touchstart',e=>{let t=e.changedTouches[0];origin[0]=t.clientX;origin[1]=t.clientY;if(el.id==='stick')stickId=t.identifier;else lookId=t.identifier},{passive:true});el.addEventListener('touchmove',e=>{for(let t of e.changedTouches){if(t.identifier===lookId){yaw-=((t.clientX-lookOrigin[0])*.008);pitch-=((t.clientY-lookOrigin[1])*.008);pitch=Math.max(-1.35,Math.min(1.35,pitch));lookOrigin=[t.clientX,t.clientY]}if(t.identifier===stickId){moveX=(t.clientX-origin[0])/45;moveY=(t.clientY-origin[1])/45}}},{passive:true});el.addEventListener('touchend',()=>{if(el.id==='stick'){stickId=null;moveX=moveY=0}else lookId=null},{passive:true})}touchVec($('#stick'),0,stickOrigin);touchVec($('#look'),0,lookOrigin);$('#touchAction').addEventListener('touchstart',interact);

function collides(p){if(p.x<-17||p.x>17||p.z>38)return true;if(p.z<-10&&p.z>-42&&Math.abs(p.x)>17)return true;if(p.z<-42&&p.z>-72&&(p.x<-17||p.x>17||gate.userData.closed&&p.z<-69&&Math.abs(p.x)>7))return true;if(p.z<-72&&(p.x<-7||p.x>7))return true;return false}

function animate(){requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.05);if(started&&!paused&&!ended){camera.rotation.set(pitch,yaw,0);
 let forward=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0)-moveY;let side=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0)+moveX;let len=Math.hypot(forward,side)||1;forward/=len;side/=len;let speed=(keys.ShiftLeft?5.4:3.25)*dt;let sin=Math.sin(yaw),cos=Math.cos(yaw);let np=camera.position.clone();np.x+=(side*cos-forward*sin)*speed;np.z+=(-forward*cos-side*sin)*speed;if(!collides(np)&&np.z>-116)camera.position.copy(np);
 // Stage triggers
 if(stage==='gate'&&camera.position.z<10){objective('Güvenlik girişini bul')}
 if(stage==='gate'&&camera.position.z<30){camera.position.z=Math.max(camera.position.z,30)}
 if(stage==='lobby')objective(power?'Ana üretim hattına git':'Elektrik panosunu bul');
 if(stage==='production'||(power&&stage==='lobby'))objective(puzzle?'Üretim kapısını aç':'Uyarı kontrolünü çöz');
 if(stage==='chase'){objective('Asansöre ulaş');let to=new THREE.Vector3(camera.position.x,1.1,camera.position.z);let dir=to.clone().sub(monster.position);dir.y=0;if(dir.length()>1){dir.normalize();monster.position.add(dir.multiplyScalar(dt*(4.1+(camera.position.z<-95?.8:0))));monster.lookAt(camera.position.x,1.5,camera.position.z);let walk=Math.sin(clock.elapsedTime*7);monster.children[2]?.scale.set(1,1+walk*.04,1)}monsterLight.position.copy(monster.position).add(new THREE.Vector3(0,2,0));if(monster.position.distanceTo(camera.position)<2){health-=dt*42;$('#damage').style.opacity=Math.min(.9,health<50?.5:.18);if(health<=0){say('Sistemler yeniden başlatılıyor...',2);camera.position.set(0,1.7,-76);health=100;monster.position.set(0,1.1,-103);$('#damage').style.opacity=0}}else $('#damage').style.opacity=0}
 if(glimpse&&stage==='lobby'){glimpse=false;setTimeout(()=>{let g=monster.clone();g.position.set(12,1.1,-29);g.visible=true;scene.add(g);setTimeout(()=>scene.remove(g),900)},250)}
 }
 renderer.render(scene,camera)}animate();

window.addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});
