// Confort sur téléphone, commun à toutes les pages : menu plein écran, barre qui revient quand on remonte, balayage des photos, 3D allégée.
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
 // sur ordinateur, « Projets » ouvre un sous-menu : on va droit au projet, sans repasser par l'accueil
 const lien=ul.querySelector('a[href$="#projets"]'),li=lien.parentElement,ouvre=cree('button','ouvre-projets','Projets'),liste2=cree('ul','sous-menu');let delai,survol=0;
 ouvre.type='button';ouvre.setAttribute('aria-expanded','false');liste2.id='sous-projets';ouvre.setAttribute('aria-controls','sous-projets');if(lien.hasAttribute('aria-current'))ouvre.setAttribute('aria-current','true');
 lien.replaceWith(ouvre);li.classList.add('a-sous-menu');li.append(liste2);
 const montre=o=>{clearTimeout(delai);li.classList.toggle('ouvert',o);ouvre.setAttribute('aria-expanded',o);};
 ouvre.onclick=()=>montre(!li.classList.contains('ouvert')||Date.now()-survol<500);   // le survol vient de l'ouvrir : le clic ne le referme pas
 li.addEventListener('pointerenter',e=>{if(e.pointerType!=='mouse')return;if(!li.classList.contains('ouvert'))survol=Date.now();montre(true);});
 li.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse')delai=setTimeout(()=>montre(false),220);});
 li.addEventListener('focusout',e=>{if(!li.contains(e.relatedTarget)&&!li.matches(':hover'))montre(false);});
 li.addEventListener('keydown',e=>{if(e.key==='Escape'&&li.classList.contains('ouvert')){montre(false);ouvre.focus();}});
 document.addEventListener('pointerdown',e=>{if(!li.contains(e.target))montre(false);});
 fetch('data/projets.json').then(r=>r.json()).then(({projets})=>{for(const p of projets){if(p.masque||!p.page)continue;
   for(const z of [sous,liste2]){const l=cree('li'),a=cree('a','',p.nom);a.href=p.page;if(location.pathname.endsWith('/'+p.page))a.setAttribute('aria-current','page');l.append(a);z.append(l);}}}).catch(()=>{ouvre.replaceWith(lien);liste2.remove();});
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

// ---------- Bas de page : les cases du cartouche viennent de data/pied.json (mode admin), les projets de data/projets.json ----------
{const c=document.querySelector('footer .cartouche'),lis=f=>fetch(`data/${f}.json`).then(r=>{if(!r.ok)throw r.status;return r.json();}),cree=(t,x)=>{const e=document.createElement(t);if(x)e.textContent=x;return e;};
 if(c)Promise.all([lis('pied'),lis('projets').catch(()=>({projets:[]}))]).then(([{cases},{projets}])=>{
   c.replaceChildren(...cases.map((k,n)=>{if(k.masque)return'';const d=cree('div'),u=cree('ul');d.dataset.fiche='pied.cases.'+n;
     for(const [t,l] of [...(k.projets?projets.filter(p=>!p.masque&&p.page).map(p=>[p.nom,p.page]):[]),...(k.lignes||[])]){const i=cree('li');
       if(/^(https?:|mailto:|[\w-]+\.html)/i.test(l||'')){const a=cree('a',t);a.href=l;if(/^http/i.test(l)){a.target='_blank';a.rel='noopener';}i.append(a);}else i.textContent=t;u.append(i);}
     d.append(cree('h3',k.titre),u);return d;}).filter(Boolean));}).catch(e=>console.error(e));}
