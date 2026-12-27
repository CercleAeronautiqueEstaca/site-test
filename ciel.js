// Commun à l'accueil et à Sport : nuages animés et vidéos d'avions détourés, dessinés par la carte graphique.
// Dans chaque vidéo, l'avion est en haut et sa transparence en bas ; les deux sont recomposés ici.
const Ciel=(()=>{
  const SOMMET='attribute vec2 p;varying vec2 u;void main(){u=p*.5+.5;gl_Position=vec4(p,0,1);}';
  function prepare(c,fragment){
    const g=c.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:false});if(!g)return null;
    const P=g.createProgram();
    for(const [t,s] of [[g.VERTEX_SHADER,SOMMET],[g.FRAGMENT_SHADER,fragment]]){const o=g.createShader(t);g.shaderSource(o,s);g.compileShader(o);g.attachShader(P,o);}
    g.linkProgram(P);if(!g.getProgramParameter(P,g.LINK_STATUS)){console.error(g.getProgramInfoLog(P));return null;}
    g.useProgram(P);g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),g.STATIC_DRAW);
    g.enableVertexAttribArray(0);g.bindAttribLocation(P,0,'p');g.vertexAttribPointer(g.getAttribLocation(P,'p'),2,g.FLOAT,false,0,0);
    return {g,lieu:n=>g.getUniformLocation(P,n)};}

  // Vidéo détourée. options : l, h (taille d'une moitié), clair (éclaircit), noir (couleurs déjà fondues sur du noir). Rend {film, image()} ; image() dessine si une nouvelle image est là.
  function avion(toile,source,{l,h,clair=false,noir=false},pret){
    const film=document.createElement('video');film.muted=film.loop=film.playsInline=true;film.preload='auto';film.src=source;
    toile.width=l;toile.height=h;
    const A=prepare(toile,`precision mediump float;varying vec2 u;uniform sampler2D f;
    void main(){float y=(1.-u.y)*.5;vec3 c=texture2D(f,vec2(u.x,min(y,.4985))).rgb;float a=smoothstep(${noir?'.02,1.':'.06,.95'},texture2D(f,vec2(u.x,max(y+.5,.5015))).g);${clair?'c=pow(c,vec3(.86,.88,.9))*1.1;':''}gl_FragColor=vec4(${noir?'min(c,vec3(a))':'min(c,1.)*a'},a);}`);
    if(A){const g=A.g;g.bindTexture(g.TEXTURE_2D,g.createTexture());for(const [k,v] of [[g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE],[g.TEXTURE_MIN_FILTER,g.LINEAR],[g.TEXTURE_MAG_FILTER,g.LINEAR]])g.texParameteri(g.TEXTURE_2D,k,v);}
    let instant=-1;
    return {film,image(){
      if(!A||film.readyState<2||film.currentTime===instant)return;instant=film.currentTime;const g=A.g;
      g.texImage2D(g.TEXTURE_2D,0,g.RGB,g.RGB,g.UNSIGNED_BYTE,film);g.drawArrays(g.TRIANGLES,0,3);pret?.();}};}

  // les nuages : fond (0), voile de premier plan (1), mer de nuages (2)
  const NUAGES=`precision highp float;varying vec2 u;uniform float t,r,v;
    float h(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
    float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
    float b(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.;a*=.5;}return s;}
    void main(){vec2 p=vec2(u.x*r,u.y);float a;
      if(v<.5){float loin=b(vec2(p.x*1.5-t*.10,p.y*4.2)+3.),pres=b(vec2(p.x*1.1-t*.24,p.y*3.+b(p*2.-vec2(t*.2,0))*.5)+11.);
        a=smoothstep(.42,.78,loin)*.55*smoothstep(1.,.35,u.y)+smoothstep(.46,.80,pres)*.8*smoothstep(.75,.12,u.y);}
      else if(v>1.5){
        // une mer de nuages : trois rangées de plus en plus proches et rapides
        vec3 c=vec3(0);a=0.;
        for(int i=0;i<3;i++){float k=float(i),q=b(vec2(p.x*(1.5-.25*k)-t*(.035+.045*k)+k*9.,p.y*2.2+k*5.)),d=b(vec2(p.x*(4.2-.6*k)-t*(.06+.08*k)+k*3.,p.y*5.+k*2.));
          float haut=.45-.12*k+(q-.5)*.55+(d-.5)*.26,m=smoothstep(haut+.03,haut-.05,u.y);
          vec3 w=mix(vec3(.74,.82,.90),vec3(1),clamp(.62+(u.y-haut+.16)*2.6+(d-.45)*1.5,0.,1.));w=mix(w,vec3(.949,.957,.965),smoothstep(.22,.0,u.y));
          c=c*(1.-m)+w*m;a=a*(1.-m)+m;}
        gl_FragColor=vec4(c,a);return;}
      else a=smoothstep(.56,.86,b(vec2(p.x*.7-t*.95,p.y*2.6)+23.))*.62*smoothstep(.98,.55,u.y);
      a=min(a,.95);gl_FragColor=vec4(vec3(.97,.985,1.)*a,a);}`;
  // toiles : liste de [canvas, sorte]. Rend une fonction dessine(secondes).
  function nuages(toiles){
    const N=toiles.map(([c,sorte])=>{const o=prepare(c,NUAGES);if(o){o.c=c;o.g.uniform1f(o.lieu('v'),sorte);o.t=o.lieu('t');o.r=o.lieu('r');}return o;}).filter(Boolean);
    function taille(){for(const o of N){const r=o.c.clientWidth/o.c.clientHeight||innerWidth/innerHeight;o.c.width=Math.round(Math.min(720,innerWidth*.55));o.c.height=Math.round(o.c.width/r);o.g.viewport(0,0,o.c.width,o.c.height);o.g.uniform1f(o.r,r);}}
    taille();addEventListener('resize',taille);
    return s=>{for(const o of N){o.g.uniform1f(o.t,s%2000);o.g.drawArrays(o.g.TRIANGLES,0,3);}};}
  return {avion,nuages};
})();
