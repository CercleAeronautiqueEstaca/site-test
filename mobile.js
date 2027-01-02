// Confort sur téléphone, commun à toutes les pages : barre du bas, menu, logo et Adhérer qui reviennent quand on remonte, balayage des photos, 3D allégée.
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

// ---------- Contenus partagés par toutes les pages : menu (data/pages.json), projets, bas de page ----------
const Site=(()=>{const lus={},lis=f=>lus[f]||=fetch(`data/${f}.json`,{cache:'no-cache'}).then(r=>{if(!r.ok)throw r.status;return r.json();}),cree=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x)e.textContent=x;return e;};
  const lien=(t,l)=>{const a=cree('a','',t);a.href=l;if(/^http/i.test(l)){a.target='_blank';a.rel='noopener';}return a;},estLien=l=>/^(https?:|mailto:|tel:|#|[\w-]+\.html)/i.test(l||'');
  return{lis,cree,lien,estLien,ici:location.pathname.split('/').pop()||'index.html',montres:l=>(l||[]).filter(x=>!x.masque)};})();

// ---------- Publications Instagram, LinkedIn et vidéos YouTube : lues sur le site ----------
// Tout lien vers une publication, où qu'il soit (actu, événement, texte, bouton), ouvre le lecteur ; un lien vers un profil s'ouvre normalement.
Site.post=u=>{let m;u=String(u||'');try{u=decodeURIComponent(u);}catch{}
  if(m=u.match(/^https?:\/\/(?:www\.|m\.)?instagram\.com\/(?:[\w.]+\/)?(p|reels?|tv)\/([\w-]{5,})/i))return m[0].includes('/share/')?null:{reseau:'Instagram',video:m[1]!=='p',cadre:`https://www.instagram.com/p/${m[2]}/embed/captioned/`};
  if(m=u.match(/^https?:\/\/(?:[a-z]+\.)?linkedin\.com\/(?:posts\/|feed\/update\/|embed\/feed\/update\/).*?(activity|share|ugcPost)[-:](\d{10,})/i))return{reseau:'LinkedIn',video:false,cadre:`https://www.linkedin.com/embed/feed/update/urn:li:${m[1]}:${m[2]}`};
  if(m=u.match(/^https?:\/\/(?:(?:www\.|m\.)?youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|live\/)|youtu\.be\/)([\w-]{11})/i))return{reseau:'YouTube',video:true,large:!/shorts/.test(u),cadre:`https://www.youtube-nocookie.com/embed/${m[1]}?autoplay=1&rel=0`};
  return null;};
Site.sigle=(r,c='#fff')=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true" fill="${c}">${r==='YouTube'?'<path d="M21.6 7.2a2.6 2.6 0 0 0-1.8-1.8C18.200 5 12 5 12 5s-6.200 0-7.800.4A2.600 2.600 0 0 0 2.400 7.200 27 27 0 0 0 2 12a27 27 0 0 0 .4 4.800 2.600 2.600 0 0 0 1.800 1.800C5.800 19 12 19 12 19s6.200 0 7.800-.4a2.600 2.600 0 0 0 1.800-1.800A27 27 0 0 0 22 12a27 27 0 0 0-.4-4.800zM10 15V9l5.200 3z"/>':r==='LinkedIn'?'<circle cx="5.2" cy="5.2" r="2.2"/><path d="M3.4 9h3.6v11.5H3.4zM9.3 9h3.4v1.6c.6-1 1.8-1.9 3.6-1.9 3.4 0 4.3 2.1 4.3 5.2v6.6H17v-5.9c0-1.5-.2-2.8-1.9-2.8s-2.2 1.3-2.2 2.8v5.9H9.3z"/>':`<g fill="none" stroke="${c}" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="5.2"/><circle cx="12" cy="12" r="4.1"/></g><circle cx="17.1" cy="6.9" r="1.35"/>`}</svg>`;
{let d,cadre,corps;const {cree}=Site,accord=r=>{try{return localStorage.getItem('cae-lecteur-'+r);}catch{}},bouton=(t,f,c)=>{const b=cree('button',c,t);b.type='button';b.onclick=f;return b;};
 const fabrique=()=>{d=cree('dialog','lecteur');d.setAttribute('aria-labelledby','lecteur-titre');const h=cree('header'),x=bouton('×',()=>d.close(),'fermer');x.setAttribute('aria-label','Fermer');
   const t=cree('h2');t.id='lecteur-titre';h.append(cree('span','sigle'),t,x);corps=cree('div','corps');const a=cree('a','vers');a.target='_blank';a.rel='noopener';d.append(h,corps,a);document.body.append(d);
   d.onclick=e=>{if(e.target===d)d.close();};d.addEventListener('close',()=>{if(!d.open)corps.replaceChildren();});                       // le cadre est retiré : la vidéo s'arrête
   addEventListener('message',e=>{if(!cadre||e.source!==cadre.contentWindow||e.origin!=='https://www.instagram.com')return;try{const m=JSON.parse(e.data);if(m.type==='MEASURE'&&m.details.height>100)cadre.style.height=Math.ceil(m.details.height)+'px';}catch{}});};
 const montre=(p)=>{cadre=cree('iframe');cadre.title='Publication '+p.reseau;cadre.allow='autoplay; encrypted-media; fullscreen; picture-in-picture';cadre.allowFullscreen=true;cadre.referrerPolicy='strict-origin-when-cross-origin';
   const attente=cree('p','attente',p.reseau+' charge la '+(p.video?'vidéo…':'publication…'));cadre.onload=()=>attente.remove();cadre.src=p.cadre;corps.className='corps '+p.reseau.toLowerCase();corps.replaceChildren(attente,cadre);corps.scrollTop=0;};
 Site.lit=(u,p=Site.post(u))=>{if(!p)return false;if(!d)fabrique();d.querySelector('.sigle').innerHTML=Site.sigle(p.reseau);d.querySelector('h2').textContent=(p.video?'Vidéo ':'Publication ')+p.reseau;
   const a=d.querySelector('.vers');a.href=u;a.textContent='Ouvrir sur '+p.reseau;
   d.classList.toggle('large',!!p.large);if(accord(p.reseau))montre(p);
   // la première fois, rien n'est demandé au réseau avant l'accord du visiteur ; le choix est gardé dans son navigateur
   else{const z=cree('div','accord'),s=cree('span');s.innerHTML=Site.sigle(p.reseau,'#12305c');z.append(s,cree('p','',`${p.reseau} affiche lui-même ${p.reseau==='YouTube'?'sa vidéo':'sa publication'} et peut déposer des cookies.`),bouton(p.video?'Lire la vidéo ici':'Lire la publication ici',()=>{try{localStorage.setItem('cae-lecteur-'+p.reseau,'1');}catch{}montre(p);}));corps.className='corps';corps.replaceChildren(z);}
   d.showModal();return true;};
 addEventListener('click',e=>{if(e.defaultPrevented||e.button||e.ctrlKey||e.metaKey||e.shiftKey||document.documentElement.classList.contains('cae-admin')||e.target.closest?.('.lecteur'))return;
   const a=e.target.closest?.('a[href]')||(e.target.matches?.('.publi img')&&e.target.closest('.publi').querySelector('a.lien-bloc'));if(!a)return;
   if(Site.lit(a.href))e.preventDefault();else if(!e.target.closest('a'))a.click();});}

// ---------- Menu ----------
{const nav=document.querySelector('header nav:not(.activites),.scene nav'),ul=nav.querySelector('ul'),logo=nav.querySelector('a'),adherer=ul.querySelector('.adherer');
 const {cree}=Site;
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
 Site.lis('projets').then(({projets})=>{for(const p of projets){if(p.masque||!p.page)continue;
   for(const z of [sous,liste2]){const l=cree('li'),a=cree('a','',p.nom);a.href=p.page;if(Site.ici===p.page)a.setAttribute('aria-current','page');l.append(a);z.append(l);}}}).catch(()=>{ouvre.replaceWith(lien);liste2.remove();});
 // le menu écrit dans la page sert de secours ; s'il a été changé en mode admin, celui de data/pages.json le remplace
 const adh=[adherer,cta],liA=adherer.parentElement,telP=liste.querySelector('a[href$="#projets"]');
 const suitMenu=Site.lis('pages').then(({menu:m})=>{const vus=Site.montres(m).filter(x=>x.projets||Site.estLien(x.lien)),b=vus.find(x=>x.bouton&&!x.projets);
   for(const z of [ul,liste])z.replaceChildren(...vus.map(x=>{if(x.projets){(z===ul?ouvre:telP).textContent=x.nom;return z===ul?li:telP.parentElement;}
     if(x===b)return z===ul?liA:null;const l=cree('li'),a=Site.lien(x.nom,x.lien);if(x.lien===Site.ici)a.setAttribute('aria-current','page');l.append(a);return l;}).filter(Boolean));
   ul.classList.toggle('dense',vus.length>6);enBas(vus.filter(x=>x!==b));
   for(const a of adh){if(!b){a.remove();continue;}a.href=b.lien;if(b.nom!=='Adhérer'||a!==cta)a.textContent=b.nom;if(/^http/i.test(b.lien)){a.target='_blank';a.rel='noopener';}}
 }).catch(e=>console.error(e));
 menu.addEventListener('click',e=>{if(e.target.closest('a'))menu.close();});
 // écran élargi (tablette tournée) : le menu normal reprend la main
 matchMedia('(max-width:800px)').addEventListener('change',e=>{if(!e.matches&&menu.open)menu.close();});

 // barre du bas, sur téléphone tenu debout : les pages à portée de pouce. Au-delà de cinq, la dernière case ouvre le menu complet
 // pictogrammes dessinés pour le CAE, 28 × 28 : .c est le corps (au trait, puis plein sur la page ouverte), .d les détails
 const c=(d,t='')=>`<path class="c" d="${d}"${t}/>`,d=(x,t='')=>`<path class="d" d="${x}"${t}/>`,PALE='M12.7 12.1C10.9 8.7 11 4.6 13.4 2.5c.9-.6 2.1-.1 2.5 1 .9 2.8.4 5.9-.7 8.5z';
 const DESSINS={
  accueil:'<path d="M14 5.6V2.6M6.6 24.6h14.8"/>'+c('M11 14.8h6l1.3 9.8H9.7z')+c('M7.7 5.7h12.6a.9.9 0 0 1 .9 1.1l-1.7 6.9a1.5 1.5 0 0 1-1.5 1.1H10a1.5 1.5 0 0 1-1.5-1.1L6.8 6.8a.9.9 0 0 1 .9-1.1z')+d('M8 9.3h12M12 9.3l.5 5M16 9.3l-.5 5M14 18.6v2.6'),
  evenements:`<g transform="rotate(-10 14 14)">${c('M5.4 7h11.3a1.6 1.6 0 0 0 3.2 0h2.7A2.4 2.4 0 0 1 25 9.4v9.2a2.4 2.4 0 0 1-2.4 2.4h-2.7a1.6 1.6 0 0 0-3.2 0H5.4A2.4 2.4 0 0 1 3 18.6V9.4A2.4 2.4 0 0 1 5.4 7z')+d('M18.3 11v.9M18.3 13.6v.9M18.3 16.2v.9M7 12h7.2M7 16h4.4')}</g>`,
  sport:`<g transform="rotate(42 14 14)">${c('M14 2.3c1.1 1.4 1.7 3.6 1.8 6.2l.1 2.1 9.3 7v2.5l-9-1.6-.3 3 2.8 2.1v1.6L14 24.1l-4.7 1.1v-1.6l2.8-2.1-.3-3-9 1.6v-2.5l9.3-7 .1-2.1c.1-2.6.7-4.8 1.8-6.2z')+d('M14 7.4v3.2')}</g>`,
  projets:`<g transform="translate(0 1)">${c(PALE)+c(PALE,' transform="rotate(120 14 14)"')+c(PALE,' transform="rotate(240 14 14)"')}<circle class="m" cx="14" cy="14" r="2.7"/></g>`,
  contact:c('M5.6 6.2h16.8A2.6 2.6 0 0 1 25 8.8v10.4a2.6 2.6 0 0 1-2.6 2.6H5.6A2.6 2.6 0 0 1 3 19.2V8.8a2.6 2.6 0 0 1 2.6-2.6z')+d('M4 8.1l8.3 6.3a2.8 2.8 0 0 0 3.4 0L24 8.1M8.3 17.6l-1 1.6M11.5 17.6l-1 1.6'),
  galerie:c('M5.400 5.400h17.200A2.400 2.400 0 0 1 25 7.800v12.400a2.400 2.400 0 0 1-2.400 2.400H5.400A2.400 2.400 0 0 1 3 20.200V7.800a2.400 2.400 0 0 1 2.400-2.400z')+d('M4.200 19.800l6.300-6.600 4.300 4.300 3-3 5.800 5.600M18.800 9.800v.1'),
  menu:d('M5 8.5h18M5 14h18M5 19.5h11'),
  autre:c('M7.5 3.8h8.6l5.4 5.4v12.6a2.4 2.4 0 0 1-2.4 2.4H8.9a2.4 2.4 0 0 1-2.4-2.4V4.8a1 1 0 0 1 1-1z')+d('M10.5 13.5h7M10.5 17.7h4.6')};
 const bas=cree('div','barre-bas'),cases=cree('ul'),volet=cree('ul','projets-bas');bas.setAttribute('role','navigation');bas.setAttribute('aria-label','Pages du site');volet.id='projets-bas';volet.hidden=true;bas.append(volet,cases);document.body.append(bas);
 let surProjet=!!document.querySelector('.scene');
 const deplie=o=>{volet.hidden=!o;cases.querySelector('[aria-controls]')?.setAttribute('aria-expanded',o);};
 function enBas(l){const trop=l.length>5,deja=!volet.hidden;
   cases.replaceChildren(...[...(trop?l.slice(0,4):l),...(trop?[{nom:'Menu',menu:true,ici:l.slice(4).some(x=>x.lien===Site.ici)}]:[])].map(x=>{const i=cree('li'),bouton=x.projets||x.menu,e=bouton?cree('button'):Site.lien('',x.lien);
     const k=x.menu?'menu':x.projets?'projets':{'index.html':'accueil','evenements.html':'evenements','sport.html':'sport','galerie.html':'galerie','contact.html':'contact'}[x.lien]||'autre';
     e.innerHTML=`<svg viewBox="0 0 28 28" aria-hidden="true">${DESSINS[k]}</svg>`;e.append(cree('span','',x.nom));
     if(bouton)e.type='button';if(x.menu){e.onclick=()=>menu.showModal();if(x.ici)e.classList.add('ici');}
     if(x.projets){e.setAttribute('aria-controls','projets-bas');e.setAttribute('aria-expanded','false');e.onclick=()=>deplie(volet.hidden);if(surProjet)e.classList.add('ici');}
     if(x.lien===Site.ici)e.setAttribute('aria-current','page');i.append(e);return i;}));deplie(deja);}
 enBas([...liste.children].map(i=>i.querySelector('a')).map(a=>a===liste.querySelector('a[href$="#projets"]')?{nom:a.textContent,projets:true}:{nom:a.textContent,lien:a.getAttribute('href')}));
 Site.lis('projets').then(({projets})=>{volet.append(...Site.montres(projets).filter(p=>p.page).map(p=>{const i=cree('li'),a=Site.lien('',p.page);if(p.ecusson){const m=cree('img');m.src=p.ecusson;m.alt='';m.loading='lazy';a.append(m);}else a.append(cree('i'));a.append(cree('span','',p.nom));if(Site.ici===p.page)a.setAttribute('aria-current','page');i.append(a);return i;}));}).catch(()=>{});
 document.addEventListener('pointerdown',e=>{if(!bas.contains(e.target))deplie(false);});bas.addEventListener('keydown',e=>{if(e.key==='Escape'&&!volet.hidden){deplie(false);cases.querySelector('[aria-controls]').focus();}});
 volet.addEventListener('click',()=>deplie(false));

 // barre du haut, avec le logo et Adhérer : cachée en haut de page et quand on descend, visible dès qu'on remonte. Téléphone couché, elle porte aussi le menu
 const barre=cree('div','haut-mobile'),l2=logo.cloneNode(true);l2.querySelector('img').style.filter=getComputedStyle(logo.querySelector('img')).filter;
 const adh2=adherer.cloneNode(true);adh.push(adh2);barre.append(l2,adh2,bouton());barre.inert=true;document.body.append(barre);
 let y0=scrollY,cumul=0,prevu=0;
 const suit=()=>{prevu=0;const y=Math.max(0,scrollY),d=y-y0;y0=y;cumul=d*cumul>0?cumul+d:d;
   const montre=y>innerHeight*.9&&(barre.inert?cumul<-24:cumul<24);if(montre===barre.inert){barre.inert=!montre;barre.classList.toggle('visible',montre);document.documentElement.classList.toggle('barre-haute',montre);}};
 addEventListener('scroll',()=>{prevu||=requestAnimationFrame(suit);},{passive:true});}

// ---------- Bas de page : les cases du cartouche viennent de data/pied.json (mode admin) ; une case peut reprendre le menu ou la liste des projets ----------
{const c=document.querySelector('footer .cartouche'),{cree,lis,montres}=Site;
 if(c)Promise.all([lis('pied'),lis('projets').catch(()=>({})),lis('pages').catch(()=>({}))]).then(([{cases},{projets},{menu}])=>{
   c.replaceChildren(...cases.map((k,n)=>{if(k.masque)return'';const d=cree('div',(k.menu||k.projets)&&!k.lignes?.length?'double':''),u=cree('ul');d.dataset.fiche='pied.cases.'+n;   // « double » : déjà dans la barre du bas sur téléphone
     for(const [t,l] of [...(k.menu?montres(menu).filter(x=>!x.projets).map(x=>[x.nom,x.lien]):[]),...(k.projets?montres(projets).filter(p=>p.page).map(p=>[p.nom,p.page]):[]),...(k.lignes||[])]){const i=cree('li');Site.estLien(l)?i.append(Site.lien(t,l)):i.textContent=t;u.append(i);}
     d.append(cree('h3','',k.titre),u);return d;}).filter(Boolean));}).catch(e=>console.error(e));}

// ---------- « Nos autres projets », sur les pages projet ----------
{const n=document.querySelector('nav.autres');if(n)Site.lis('projets').then(({projets})=>{const l=Site.montres(projets).filter(p=>p.page&&p.page!==Site.ici);for(const a of n.querySelectorAll('a'))a.remove();n.append(...l.map(p=>{const a=Site.lien('',p.page);if(p.ecusson){const i=Site.cree('img');i.src=p.ecusson;i.alt='';i.loading='lazy';a.append(i);}a.append(Site.cree('b','',p.nom));return a;}));n.hidden=!l.length;}).catch(()=>{});}

// ---------- Photos et plans : un clic les ouvre en grand, avec leur légende ----------
// Galeries sur toutes les pages ; sur les pages projet et les pages créées en mode admin, toutes les images du texte aussi.
// On passe à la suivante au bouton, au clavier ou en balayant ; sur téléphone, toucher l'image ouverte la rapproche, pour lire un plan.
{const TEXTE='body:not(.accueil,.contact,.event,.sport,.mur) :is(main,.blocs) :is(figure,.trio article,.bloc .photo,.bloc.cote) img:not(.publi img)',GALERIE='.galerie button img',sel=`${TEXTE},${GALERIE}`,toutes=[...document.querySelectorAll(sel)];
if(toutes.length||document.querySelector('.scene')){
  for(const i of toutes)if(!i.closest('button,a')){i.tabIndex=0;i.setAttribute('role','button');i.setAttribute('aria-label','Agrandir : '+(i.alt||'photo'));i.classList.add('agrandissable');i.parentElement.classList.add('a-agrandir');}
  const d=document.createElement('dialog'),petit=matchMedia('(max-width:800px)');let suite=[],rang=0;d.className='agrandi';d.setAttribute('aria-label','Photo agrandie');
  d.innerHTML='<div class="cadre"><img alt=""></div><p></p><p class="astuce">Touchez l’image pour la rapprocher.</p><div class="pas"><button type="button" data-pas="-1">Précédente</button><button type="button" data-pas="0">Fermer</button><button type="button" data-pas="1">Suivante</button></div>';document.body.append(d);
  const cadre=d.querySelector('.cadre'),grande=cadre.firstChild,astuce=d.querySelector('.astuce');
  const pres=(o,x=.5,y=.5)=>{cadre.classList.toggle('pres',o);astuce.textContent=o?'Glissez pour la parcourir, touchez pour revenir.':'Touchez l’image pour la rapprocher.';if(o){cadre.scrollLeft=x*cadre.scrollWidth-cadre.clientWidth/2;cadre.scrollTop=y*cadre.scrollHeight-cadre.clientHeight/2;}};
  const montre=()=>{const i=suite[rang];pres(false);grande.src=i.dataset.grande||i.src;d.querySelector('p').textContent=grande.alt=i.alt;};
  const pas=n=>{if(suite.length<2||cadre.classList.contains('pres'))return;rang=(rang+n+suite.length)%suite.length;montre();};
  // une galerie se feuillette à part ; les autres images, avec celles de la même partie de la page
  const ouvre=i=>{const g=i.closest('.galerie'),z=g||i.closest('[role=tabpanel],.bloc,main')||document;suite=[...z.querySelectorAll(sel)].filter(x=>!x.closest('[data-masque]')&&x.closest('.galerie')===g);rang=Math.max(0,suite.indexOf(i));
    for(const b of d.querySelectorAll('[data-pas="1"],[data-pas="-1"]'))b.hidden=suite.length<2;montre();d.showModal();};
  document.addEventListener('click',e=>{const i=e.target.matches?.(sel)?e.target:e.target.closest?.('.galerie button')?.querySelector('img');if(i&&!i.closest('a'))ouvre(i);});
  document.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches?.('img.agrandissable')){e.preventDefault();ouvre(e.target);}});
  d.addEventListener('click',e=>{const p=e.target.dataset?.pas;if(p==='1'||p==='-1')pas(+p);else if(e.target!==grande)d.close();
    else if(petit.matches){const r=grande.getBoundingClientRect();pres(!cadre.classList.contains('pres'),(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height);}});
  d.addEventListener('keydown',e=>{if(e.key==='ArrowRight')pas(1);if(e.key==='ArrowLeft')pas(-1);});balayage(d,pas);
}}

// ---------- Partenaires : bandeau défilant de l'accueil et des pages projets, data/partenaires.json ----------
{const bande=document.querySelector('.defile'),{cree,lis}=Site;
if(bande)lis('partenaires').then(async({partenaires})=>{
  const liste=bande.querySelector('ul'),cadre=bande.closest('.sponsors');
  for(const [n,p] of partenaires.entries()){if(p.masque)continue;const l=cree('li'),i=cree('img');l.dataset.fiche='partenaires.partenaires.'+n;i.src=p.logo;i.alt=p.nom;if(p.fond){i.style.background=p.fond;i.className='sombre';}
    if(p.lien){const a=cree('a');a.href=p.lien;a.target='_blank';a.rel='noopener';a.append(i);l.append(a);}else l.append(i);liste.append(l);}
  if(cadre)cadre.hidden=!liste.children.length;if(!liste.children.length)return;
  // chaque logo occupe la même surface, rond ou allongé ; la copie et la vitesse (en pixels par seconde) attendent que toutes les images soient là
  await Promise.all([...liste.querySelectorAll('img')].map(i=>i.decode().then(()=>i.style.setProperty('--q',Math.sqrt(i.naturalWidth/i.naturalHeight).toFixed(3))).catch(()=>{})));
  bande.style.animationDuration=liste.offsetWidth/(matchMedia('(max-width:800px)').matches?90:135)+'s';
  const copie=liste.cloneNode(true);copie.setAttribute('aria-hidden','true');for(const a of copie.querySelectorAll('a'))a.tabIndex=-1;bande.append(copie);
}).catch(e=>console.warn('Partenaires non chargés',e));}
