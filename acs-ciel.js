// Le ciel derrière les vitres : une vraie photo de nuages, projetée au sol, au-dessus de laquelle on avance sans fin
{const toile=document.getElementById('ciel'),calme=matchMedia('(prefers-reduced-motion: reduce)').matches,gl=toile.getContext('webgl',{alpha:false,antialias:false});
const FOND=`precision highp float;uniform sampler2D nu;uniform vec2 taille;uniform float t;
const float VITESSE=.75,CYCLE=9.,HT=.322;   // HT : hauteur de l'horizon dans la photo de nuages
float alea(float n){return fract(sin(n*91.7)*4375.5);}
vec3 lit(vec2 p,float saut){return texture2D(nu,vec2(.5+p.x*.937+saut,1.-(HT+p.y*1.7))).rgb;}
vec3 passe(vec2 p,float ph,float suite){        // un passage : la photo grossit en venant vers nous
  float a=(ph-.36)*CYCLE*VITESSE,k=p.y>0.?1./max(.3,1.+p.y*1.6*a):1.;vec2 q=p*k;
  vec3 loin=lit(q,0.);float m=smoothstep(.024,.066,p.y);
  return m>0.?mix(loin,lit(q,(alea(suite)-.5)*2.6),m):loin;}
void main(){vec2 u=gl_FragCoord.xy/taille;u.y=1.-u.y;vec2 p=vec2(u.x-.5,(u.y-.262)*.6746);p.y-=.055*p.x*p.x; // horizon légèrement courbé par l'objectif, comme sur la photo
  float r=.0065*sin(t*.31)+.003*sin(t*.83+1.);p=mat2(cos(r),sin(r),-sin(r),cos(r))*p;p.y+=.0022*sin(t*.47)+.0009*sin(t*1.9);
  float c=t/CYCLE,a=fract(c),b=fract(c+.5);
  vec3 A=passe(p,a,floor(c)),B=passe(p,b,floor(c+.5)+37.);
  float wa=1.-abs(2.*a-1.),wb=1.-wa;wa*=exp(3.*A.r);wb*=exp(3.*B.r);vec3 n=(A*wa+B*wb)/(wa+wb);
  float soleil=exp(-pow((p.x-.17)/.30,2.)),h=max(0.,-p.y);
  vec3 air=mix(vec3(.98,.47,.17),vec3(.80,.50,.40),smoothstep(0.,.028,h));air=mix(air,vec3(.25,.38,.60),smoothstep(.014,.060,h));air=mix(air,vec3(.045,.11,.29),smoothstep(.040,.105,h));
  air*=.62+.38*soleil;air+=vec3(1.,.55,.2)*soleil*exp(-h*42.)*.32;
  float loin=exp(-max(0.,p.y)*24.);
  vec3 creux=mix(vec3(.050,.055,.105),vec3(.30,.17,.17),loin),clair=mix(vec3(.40,.31,.36),vec3(.98,.56,.33),clamp(loin*1.1*(.55+.6*soleil),0.,1.));
  vec3 nuage=mix(creux,clair,smoothstep(.12,.88,n.r));nuage+=(n.b-.5)*mix(vec3(.34,.25,.24),vec3(.85,.46,.24),loin*(.5+.5*soleil));
  vec3 trou=mix(vec3(.030,.040,.085),vec3(.42,.24,.20),loin);
  vec3 o=mix(mix(air,nuage,n.g*smoothstep(-.05,-.004,p.y)),mix(trou,nuage,n.g),smoothstep(-.004,.005,p.y));
  o=mix(o,vec3(.86,.46,.26)*(.65+.45*soleil),exp(-abs(p.y)*70.)*.42);          // brume sur l'horizon
  float bord=smoothstep(-.01,.14,min(u.x,1.-u.x));o=max(o,0.)*(.55+.45*bord);
  o+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.98,78.23)))*43758.5)-.5)/170.;gl_FragColor=vec4(o,1.);}`;
const pret=im=>{const pr=gl.createProgram();for(const[g,s]of[[gl.VERTEX_SHADER,'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'],[gl.FRAGMENT_SHADER,FOND]]){const o=gl.createShader(g);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(o));gl.attachShader(pr,o);}
  gl.linkProgram(pr);gl.useProgram(pr);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.bindAttribLocation(pr,0,'a');gl.vertexAttribPointer(gl.getAttribLocation(pr,'a'),2,gl.FLOAT,false,0,0);
  // texture carrée en puissance de deux : elle peut se répéter et rester nette au loin
  const c=document.createElement('canvas');c.width=c.height=Math.min(2048,gl.getParameter(gl.MAX_TEXTURE_SIZE));c.getContext('2d').drawImage(im,0,0,c.width,c.height);
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c);gl.generateMipmap(gl.TEXTURE_2D);
  for(const[k,v]of[[gl.TEXTURE_WRAP_S,gl.REPEAT],[gl.TEXTURE_WRAP_T,gl.MIRRORED_REPEAT],[gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR]])gl.texParameteri(gl.TEXTURE_2D,k,v);
  const L=toile.width,H=toile.height,uT=gl.getUniformLocation(pr,'t');gl.uniform2f(gl.getUniformLocation(pr,'taille'),L,H);gl.enable(gl.SCISSOR_TEST);gl.scissor(0,H*.53|0,L,H*.35|0); // seulement la bande des vitres
  let temps=4,avant=0,visible=true;const dessine=()=>{gl.uniform1f(uT,temps);gl.drawArrays(gl.TRIANGLES,0,3);};
  new IntersectionObserver(e=>{visible=e[0].isIntersecting;}).observe(toile);
  const image=t=>{requestAnimationFrame(image);if(!visible)return;temps+=Math.min(.05,(t-avant)/1000);avant=t;dessine();};
  dessine();toile.classList.add('pret');if(!calme)requestAnimationFrame(image);};
// sans WebGL, le ciel fixe placé en fond reste visible
if(gl){const im=new Image();im.onload=()=>{try{pret(im);}catch(e){console.warn('Ciel animé indisponible :',e.message);}};im.src='img/acs_nuages.webp';}}
