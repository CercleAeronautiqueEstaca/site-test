// La lumière suit la souris ou le doigt ; après deux secondes sans geste, elle repart se promener seule
{const scene=document.querySelector('.scene'),photo=document.getElementById('photo'),calme=matchMedia('(prefers-reduced-motion: reduce)').matches;
let x=.5,y=.6,but=null,geste=-1e9,visible=true,avant=0,phase=0;
const pose=()=>{photo.style.setProperty('--x',(x*100).toFixed(2)+'%');photo.style.setProperty('--y',(y*100).toFixed(2)+'%');};
const vise=e=>{const r=photo.getBoundingClientRect();but=[(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height];geste=performance.now();if(calme){[x,y]=but;pose();}};
scene.addEventListener('pointermove',vise);scene.addEventListener('pointerdown',vise);
new IntersectionObserver(e=>{visible=e[0].isIntersecting;}).observe(photo);
const image=t=>{requestAnimationFrame(image);if(!visible)return;const dt=Math.min(.05,(t-avant)/1000);avant=t;const suit=but&&t-geste<2000;
  if(!suit)phase+=dt; // la promenade reprend là où elle s'était arrêtée
  const [bx,by]=suit?but:[.5+.36*Math.sin(phase*.42),.56+.20*Math.sin(phase*.67+.4)],k=1-Math.exp(-dt*(suit?9:1.6));x+=(bx-x)*k;y+=(by-y)*k;pose();};
pose();if(!calme)requestAnimationFrame(image);}
