// Accueil : le Spitfire (modeles/spitfire.glb). z positif = avant de l'avion, 1 unité = environ 1,1 m.
const boite=document.getElementById('vue');
// Téléphone : une image de l'avion est déjà en place (img/accueil/spitfire-tel.webp, même pose) ; la 3D arrive après tout le reste et prend le relais sans saut. Jamais si l'on économise les données.
const pose=matchMedia('(max-width:800px) and (max-aspect-ratio:9/10)').matches&&boite.querySelector('picture');
if(pose){await new Promise(r=>document.readyState==='complete'?r():addEventListener('load',r,{once:true}));await new Promise(r=>setTimeout(r,400));}
if(!(pose&&(navigator.connection?.saveData||/2g/.test(navigator.connection?.effectiveType||''))))try{
const THREE=await import('three');
const [{OrbitControls},{GLTFLoader}]=await Promise.all([import('three/addons/controls/OrbitControls.js'),import('three/addons/loaders/GLTFLoader.js')]);
const V=(x,y,z)=>new THREE.Vector3(x,y,z),calme=matchMedia('(prefers-reduced-motion: reduce)').matches;

const rendu=new THREE.WebGLRenderer({antialias:true,alpha:true});
rendu.setPixelRatio(Math.min(devicePixelRatio,2));
rendu.shadowMap.enabled=true;rendu.shadowMap.type=THREE.PCFSoftShadowMap;
rendu.toneMapping=THREE.NeutralToneMapping;rendu.toneMappingExposure=1.1;
const scene=new THREE.Scene();
// Lumière d'altitude : grand ciel clair au-dessus, bleu du fond en dessous
{const st=new THREE.Scene();st.background=new THREE.Color(0x4a6c9c);
 const p=(c,i,w,h,x,y,z)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(i),side:THREE.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);st.add(m);};
 p(0xffffff,2,14,10,0,8,1);p(0xfff0d8,7,5,4,-7,5,6);p(0xbfd8ff,2.2,3,9,9,2,-3);p(0xbfd8ff,1.6,3,9,-9,1,-5);p(0x9db9dd,.9,24,24,0,-8,0);
 scene.environment=new THREE.PMREMGenerator(rendu).fromScene(st,.03).texture;}
scene.environmentIntensity=.75;
const soleil=new THREE.DirectionalLight(0xfff1dc,3.4);soleil.position.set(-6,9,8);soleil.castShadow=true;soleil.shadow.mapSize.setScalar(telephone?1024:2048);soleil.shadow.radius=3;soleil.shadow.normalBias=.03;
Object.assign(soleil.shadow.camera,{left:-6,right:6,top:6,bottom:-6,near:1,far:30});scene.add(soleil);
scene.add(new THREE.HemisphereLight(0xffffff,0x9fb8da,.5));
const contre=new THREE.DirectionalLight(0xa9ccff,.7);contre.position.set(5,4,-9);scene.add(contre);

const modele=(await new GLTFLoader().loadAsync('modeles/spitfire.glb?v=15d8cf50')).scene;
const avion=new THREE.Group(),vol=new THREE.Group();avion.add(modele);vol.add(avion);scene.add(vol);modele.position.set(0,-.2,-1);
const lisse=rendu.capabilities.getMaxAnisotropy();
modele.traverse(o=>{if(!o.isMesh)return;o.castShadow=o.name!=='verriere';o.receiveShadow=true;o.material.roughness=1.25;for(const k of ['map','normalMap','roughnessMap'])if(o.material[k])o.material[k].anisotropy=lisse;});
modele.getObjectByName('verriere').material=new THREE.MeshPhysicalMaterial({color:0xcfe2f2,roughness:.04,metalness:0,transparent:true,opacity:.22,envMapIntensity:2.4,side:THREE.DoubleSide,depthWrite:false});

// Hélice : à plein régime on ne voit plus les pales, seulement leur flou et le cercle jaune des extrémités
const pales=modele.getObjectByName('helice'),cone=modele.getObjectByName('casserole');let flou=null;
if(!calme){
  const n=512,c=document.createElement('canvas');c.width=c.height=n;const x=c.getContext('2d'),I=x.createImageData(n,n);
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){const u=(i+.5)/n*2-1,v=1-(j+.5)/n*2,r=Math.hypot(u,v),k=4*(j*n+i);if(r>1)continue;
    const a=(Math.atan2(u,v)/(2*Math.PI)*3+3)%1,pale=Math.max(0,Math.cos((a<.5?a:a-1)*Math.PI*1.25))**2.2,jaune=r>.95;
    const bord=Math.min(1,(1-r)/.02),pied=Math.min(1,r/.2);
    I.data.set(jaune?[214,168,60]:[22,25,28],k);I.data[k+3]=255*bord*pied*(jaune?.07+.30*pale:.08+.46*pale*(1-.35*r));}
  x.putImageData(I,0,0);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=lisse;
  flou=new THREE.Mesh(new THREE.CircleGeometry(1.465,96),new THREE.MeshBasicMaterial({map:t,transparent:true,opacity:.3,side:THREE.DoubleSide,depthWrite:false}));
  flou.position.copy(cone.position);flou.position.z+=.08;modele.add(flou);pales.visible=false;
}

boite.appendChild(rendu.domElement);
const cam=new THREE.PerspectiveCamera(20,1,.5,400),centre=V(0,0,0);
const ctl=new OrbitControls(cam,rendu.domElement);ctl.enableZoom=ctl.enablePan=false;ctl.enableDamping=true;ctl.rotateSpeed=.7;
rendu.domElement.style.touchAction='pan-y';
const depart=V(0,.09,1).normalize();let distance=30,large=true;
cam.position.copy(depart);
function taille(){const l=boite.clientWidth,h=boite.clientHeight;rendu.setSize(l,h);cam.aspect=l/h;
  large=l/h>.9;const envergure=large?Math.min(.84*l,1.36*h):1.12*l;     // largeur de l'avion à l'écran
  distance=10.1*l/envergure/(2*Math.tan(THREE.MathUtils.degToRad(10))*cam.aspect);
  const c=new THREE.PerspectiveCamera(20,cam.aspect,.5,400);c.position.copy(depart).multiplyScalar(distance);c.lookAt(0,0,0);c.updateMatrixWorld();
  const moyeu=cone.position.clone().add(modele.position).project(c);
  cam.setViewOffset(l,h,0,Math.round((1-moyeu.y)/2*h-h*(large?.335:.3)),l,h);cam.position.setLength(distance);}
taille();addEventListener('resize',taille);
await rendu.compileAsync(scene,cam);rendu.render(scene,cam);      // tout est prêt avant de lancer l'arrivée
const regle=fluide(rendu);let visible=true;new IntersectionObserver(e=>visible=e[0].isIntersecting).observe(boite);
const entete=document.querySelector('.envol'),haut=V(0,0,0),vers=V(0,0,0);let debut=0,avant=0,suivi=0;
rendu.setAnimationLoop(t=>{
  if(!visible)return;regle(t);
  if(!debut){debut=avant=t;rendu.domElement.classList.add('pret');if(pose)setTimeout(()=>pose.remove(),650);}
  const dt=Math.min(100,t-avant)/1000,s=t/1000;avant=t;
  ctl.update();cam.position.setLength(distance);
  if(!calme){
    flou.rotation.z=cone.rotation.z+=21*dt;
    const r=entete.getBoundingClientRect(),part=Math.min(1,Math.max(0,-r.top/(r.height-innerHeight)));suivi+=(part-suivi)*(1-Math.exp(-dt*8));
    const reste=pose?0:(1-Math.min(1,(t-debut)/2600))**3,d=suivi**1.6,k=pose?Math.min(1,Math.max(0,(t-debut-650)/2500)):1;
    // arrivée du lointain ; au défilement, il cabre et passe au-dessus de nous
    haut.set(0,1,0).applyQuaternion(cam.quaternion);vers.copy(cam.position).normalize();
    vol.position.copy(vers).multiplyScalar(-150*reste+distance*.72*d).addScaledVector(haut,9*reste+distance*.17*d);
    avion.position.set(k*.10*Math.sin(s*.5),k*.07*Math.sin(s*.83),0);
    avion.rotation.set(-.55*d+k*.018*Math.sin(s*.7+1),(large?0:-.62)+k*.10*Math.sin(s*.27),.5*reste-.22*d+k*.045*Math.sin(s*.45));
  }else if(!large)avion.rotation.y=-.62;
  rendu.render(scene,cam);});
window.__maquette={pret:Math.round(performance.now()),cam,rendu,scene,avion,vol,modele,ctl,soleil,contre};
}catch(e){console.error(e);if(!pose&&!boite.querySelector('canvas')){const i=new Image();i.className='secours';i.alt='';i.src='img/accueil/spitfire-fixe.webp';boite.append(i);}}                                  // sans 3D, l'arrivée garde les lettres et le texte
