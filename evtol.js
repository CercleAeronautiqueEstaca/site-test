// eVTOL : modèle 3D du Jetson ONE (modeles/jetson-one.glb), matières et lumière réglées ici. z négatif = avant.
const boite=document.getElementById('vue'), message=document.getElementById('message');
try{
const THREE=await import('three');
const [{OrbitControls},{GLTFLoader},{DecalGeometry}]=await Promise.all([import('three/addons/controls/OrbitControls.js'),import('three/addons/loaders/GLTFLoader.js'),import('three/addons/geometries/DecalGeometry.js')]);
const V=(x,y,z)=>new THREE.Vector3(x,y,z), D=THREE.DoubleSide;

const rendu=new THREE.WebGLRenderer({antialias:true,alpha:true});
rendu.setPixelRatio(Math.min(devicePixelRatio,2));
rendu.shadowMap.enabled=true;rendu.shadowMap.type=THREE.PCFShadowMap;
rendu.toneMapping=THREE.NeutralToneMapping;
const scene=new THREE.Scene();
// Studio : grands panneaux lumineux qui se reflètent dans la carrosserie
{const st=new THREE.Scene();st.background=new THREE.Color(0x7d8f86);
 const p=(c,i,w,h,x,y,z)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(i),side:D}));m.position.set(x,y,z);m.lookAt(0,0,0);st.add(m);};
 p(0xffffff,6,8,3,-3,7,-3);p(0xfff6e4,5,2,7,-8,2,-3);p(0xe6fff2,4,2,7,8,3,-2);p(0xffffff,3,9,1.5,0,2,9);p(0x5f7a6c,.7,24,24,0,-6,0);p(0x0d1a14,1,3,7,5,2,-8);
 scene.environment=new THREE.PMREMGenerator(rendu).fromScene(st,.02).texture;}
scene.environmentIntensity=.85;
const cam=new THREE.PerspectiveCamera(30,1,.1,60);
const soleil=new THREE.DirectionalLight(0xfff4e0,2.3);soleil.position.set(-3,6,-3);soleil.castShadow=true;soleil.shadow.mapSize.setScalar(telephone?2048:4096);soleil.shadow.radius=5;soleil.shadow.normalBias=.012;
Object.assign(soleil.shadow.camera,{left:-2.6,right:2.6,top:2.6,bottom:-2.6});scene.add(soleil);

const P=o=>new THREE.MeshPhysicalMaterial({side:D,...o});
const M={blanc:P({color:0xf1f2ee,roughness:.3,clearcoat:1,clearcoatRoughness:.06}),
 carbone:P({color:0x15181a,roughness:.38,metalness:.35,clearcoat:.9,clearcoatRoughness:.12}),
 siege:P({color:0x1c1f1f,roughness:.85,sheen:.6,sheenColor:0x6b7770}),
 alu:P({color:0xc9cdcf,roughness:.3,metalness:1}),
 noir:P({color:0x0f1011,roughness:.6,metalness:.2}),
 feuAvant:new THREE.MeshBasicMaterial({color:0xffffff,side:D}),feuArriere:new THREE.MeshBasicMaterial({color:0xff2a1c,side:D})};
const matiere=n=>/^LEDHEAD/.test(n)?M.feuAvant:/^LEDTAIL/.test(n)?M.feuArriere:/^(HEAD|TAIL)/.test(n)?M.blanc:/^chair/.test(n)?M.siege:/^(FRAME|ARM|FOOT|prop)/.test(n)?M.carbone:/^(MOTOR|MOUNT|CLICK)/.test(n)?M.alu:M.noir;

const engin=new THREE.Group();scene.add(engin);
const modele=(await new GLTFLoader().loadAsync('modeles/jetson-one.glb?v=6760a921')).scene;
modele.scale.setScalar(1.55);engin.add(modele);
const calme=matchMedia('(prefers-reduced-motion: reduce)').matches;
const helices=[];
modele.traverse(o=>{if(!o.isMesh)return;o.material=matiere(o.name);o.castShadow=o.receiveShadow=true;});
// Comme sur le vrai Jetson ONE, chaque bras porte deux moteurs : ceux du dessous sont le reflet de ceux du dessus
const pieces=[...modele.children].filter(o=>/^(MOTOR|prop)/.test(o.name));
for(const o of pieces){const axe=o.position.z<0||o.name==='MOTOR2'?.068:.365,bas=o.clone();bas.position.y=2*axe-o.position.y;bas.scale.y*=-1;bas.userData.bas=true;modele.add(bas);}
// Hélices en rotation, avec le voile flou qu'elles laissent
const voile=new THREE.MeshBasicMaterial({color:0xe9fff2,transparent:true,opacity:.10,side:D,depthWrite:false}),bord=new THREE.MeshBasicMaterial({color:0xe9fff2,transparent:true,opacity:.22,side:D,depthWrite:false});
for(const o of [...modele.children])if(/^prop_\d_slow/.test(o.name)){o.userData.sens=(o.position.x*o.position.z>0?1:-1)*(o.userData.bas?-1:1);helices.push(o);
  if(!calme)for(const [g,m] of [[new THREE.CircleGeometry(.262,72),voile],[new THREE.RingGeometry(.256,.262,72),bord]]){const d=new THREE.Mesh(g,m);d.rotation.x=-Math.PI/2;d.position.copy(o.position);modele.add(d);}}
// Logo du CAE, imprimé sur le nez en suivant sa courbe
{const nez=modele.getObjectByName('HEAD'),logo=await new THREE.TextureLoader().loadAsync('img/logo-blanc.png');logo.colorSpace=THREE.SRGBColorSpace;logo.anisotropy=16;
 engin.updateMatrixWorld(true);const vu=new THREE.Raycaster(V(.02,2,-1.36),V(0,-1,0)).intersectObject(nez)[0];
 if(vu){const n=vu.face.normal.clone().transformDirection(nez.matrixWorld);if(n.y<0)n.negate();n.x=0;n.normalize();const haut=V(0,0,1).addScaledVector(n,-n.z).normalize(),droite=haut.clone().cross(n);
  const l=.42,h=l*logo.image.height/logo.image.width,tour=new THREE.Euler().setFromRotationMatrix(new THREE.Matrix4().makeBasis(droite,haut,n));
  const d=new THREE.Mesh(new DecalGeometry(nez,vu.point,tour,V(l,h,.10)),P({map:logo,color:0x0d3324,transparent:true,roughness:.35,clearcoat:1,clearcoatRoughness:.08,side:THREE.FrontSide,polygonOffset:true,polygonOffsetFactor:-4,depthWrite:false}));d.receiveShadow=true;engin.add(d);}}
const sol=new THREE.Mesh(new THREE.PlaneGeometry(30,30),new THREE.ShadowMaterial({color:0x02140c,opacity:.34}));sol.rotation.x=-Math.PI/2;sol.position.y=-.46;sol.receiveShadow=true;scene.add(sol);

message.remove();boite.appendChild(rendu.domElement);
const centre=V(0,.36,.1);
const ctl=new OrbitControls(cam,rendu.domElement);ctl.target.copy(centre);ctl.enableZoom=ctl.enablePan=false;ctl.enableDamping=true;ctl.maxPolarAngle=Math.PI*.78;
rendu.domElement.style.touchAction='pan-y';
let distance=6.4;
function taille(){const l=boite.clientWidth,h=boite.clientHeight;rendu.setSize(l,h);cam.aspect=l/h;cam.setViewOffset(l,h,0,-Math.round(h*(l>h?.09:.02)),l,h);
  distance=Math.max(6.4,(l>h?1.5:1.82)/(Math.tan(THREE.MathUtils.degToRad(15))*cam.aspect));}
taille();addEventListener('resize',taille);
cam.position.copy(V(-.62,.36,-1).normalize().multiplyScalar(distance).add(centre));
const regle=fluide(rendu);let visible=true;new IntersectionObserver(e=>visible=e[0].isIntersecting).observe(boite);
rendu.setAnimationLoop(t=>{if(!visible)return;regle(t);
  cam.position.sub(centre).setLength(distance).add(centre);
  if(!calme){t/=1000;helices.forEach(h=>h.rotation.y+=.33*h.userData.sens);engin.position.y=.02*Math.sin(t*1.1);engin.rotation.set(.012*Math.sin(t*.7),0,.014*Math.sin(t*.9+1));} // vol stationnaire
  ctl.update();rendu.render(scene,cam);});
window.__maquette={helices,cam,rendu,engin,modele,M,centre,scene};
}catch(e){console.error(e);message.textContent="Le modèle 3D ne peut pas s'afficher sur cet appareil. L'histoire du projet est juste en dessous.";}
