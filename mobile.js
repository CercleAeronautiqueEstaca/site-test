// Confort sur téléphone, commun aux six pages : menu plein écran, barre qui revient quand on remonte, balayage des photos, 3D allégée.
// Chargé avant les autres scripts. Sans JavaScript, le menu d'origine reste affiché (voir html.js dans projet.css).
const telephone=matchMedia('(pointer:coarse)').matches&&Math.min(screen.width,screen.height)<700;

// Balayer du doigt : pas(1) vers la gauche, pas(-1) vers la droite. Ignoré pendant un zoom à deux doigts.
function balayage(zone,pas){
  let x=null,y=0;
  zone.addEventListener('touchstart',e=>{x=e.touches.length>1?null:e.touches[0].clientX;y=e.touches[0].clientY;},{passive:true});
  zone.addEventListener('touchend',e=>{if(x===null||(window.visualViewport?.scale||1)>1.05)return;
    const dx=e.changedTouches[0].clientX-x,dy=e.changedTouches[0].clientY-y;x=null;
    if(Math.abs(dx)>45&&Math.abs(dx)>1.5*Math.abs(dy))pas(dx<0?1:-1);},{passive:true});
}

// 3D : si l'appareil peine (moins de 25 images par seconde), on baisse la finesse plutôt que la fluidité. À appeler à chaque image.
function fluide(rendu){
  let n=0,avant=0,somme=0;
  return t=>{const d=t-avant;avant=t;if(d>250)return;somme+=d;if(++n<50)return;
    const lent=somme/n>40,r=rendu.getPixelRatio();n=somme=0;if(lent&&r>1)rendu.setPixelRatio(Math.max(1,r*.75));};
}

// ---------- Menu ----------
{const nav=document.querySelector('header nav:not(.activites),.scene nav'),ul=nav.querySelector('ul'),logo=nav.querySelector('a'),adherer=ul.querySelector('.adherer');
 const cree=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x)e.textContent=x;return e;};
 const menu=cree('dialog','menu-mobile');menu.setAttribute('aria-label','Menu');
 const bouton=()=>{const b=cree('button','ouvre-menu','Menu');b.type='button';b.setAttribute('aria-haspopup','dialog');b.onclick=()=>menu.showModal();return b;};
 nav.append(bouton());

 const fermer=cree('button','ferme-menu','Fermer');fermer.type='button';fermer.onclick=()=>menu.close();
 const liste=ul.cloneNode(true);liste.querySelector('.adherer').parentElement.remove();
 const sous=cree('ul');liste.querySelector('a[href$="#projets"]').after(sous);
 const cta=adherer.cloneNode(true);cta.textContent='Adhérer au CAE';
 menu.append(fermer,liste,cta);document.body.append(menu);
 // les projets sont ceux de data/projets.json, comme sur l'accueil
 fetch('data/projets.json').then(r=>r.json()).then(({projets})=>{for(const p of projets){if(p.masque||!p.page)continue;
   const l=cree('li'),a=cree('a','',p.nom);a.href=p.page;if(location.pathname.endsWith('/'+p.page))a.setAttribute('aria-current','page');l.append(a);sous.append(l);}}).catch(()=>{});
 menu.addEventListener('click',e=>{if(e.target.closest('a'))menu.close();});
 // écran élargi (tablette tournée) : le menu normal reprend la main
 matchMedia('(max-width:800px)').addEventListener('change',e=>{if(!e.matches&&menu.open)menu.close();});

 // barre fixe : cachée en haut de page et quand on descend, visible dès qu'on remonte
 const barre=cree('div','haut-mobile'),l2=logo.cloneNode(true);l2.querySelector('img').style.filter=getComputedStyle(logo.querySelector('img')).filter;
 barre.append(l2,adherer.cloneNode(true),bouton());barre.inert=true;document.body.append(barre);
 let y0=scrollY,cumul=0,prevu=0;
 const suit=()=>{prevu=0;const y=Math.max(0,scrollY),d=y-y0;y0=y;cumul=d*cumul>0?cumul+d:d;
   const montre=y>innerHeight*.9&&(barre.inert?cumul<-24:cumul<24);if(montre===barre.inert){barre.inert=!montre;barre.classList.toggle('visible',montre);}};
 addEventListener('scroll',()=>{prevu||=requestAnimationFrame(suit);},{passive:true});}
