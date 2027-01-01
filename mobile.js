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

// ---------- Contenus partagés par toutes les pages : menu (data/pages.json), projets, bas de page ----------
const Site=(()=>{const lus={},lis=f=>lus[f]||=fetch(`data/${f}.json`).then(r=>{if(!r.ok)throw r.status;return r.json();}),cree=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x)e.textContent=x;return e;};
  const lien=(t,l)=>{const a=cree('a','',t);a.href=l;if(/^http/i.test(l)){a.target='_blank';a.rel='noopener';}return a;},estLien=l=>/^(https?:|mailto:|tel:|#|[\w-]+\.html)/i.test(l||'');
  return{lis,cree,lien,estLien,ici:location.pathname.split('/').pop()||'index.html',montres:l=>(l||[]).filter(x=>!x.masque)};})();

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
 const DESSINS={accueil:'M3.5 11 12 4l8.5 7M6 9.5V20h12V9.5M10 20v-5h4v5',evenements:'M4 6h16v14H4zM4 10.5h16M8.5 3.5V8M15.5 3.5V8M8 14.5h3',sport:'M12 2.8c.9 0 1.4 1.2 1.4 2.6v3.7l7.6 4.6v2l-7.6-2.3v4.1l2.1 1.6v1.5L12 19.7l-3.5.9v-1.5l2.1-1.6v-4.1L3 15.7v-2l7.6-4.6V5.4c0-1.4.5-2.6 1.4-2.6z',projets:'M12 3.5 20 8v8l-8 4.5L4 16V8zM4 8l8 4.5L20 8M12 12.5v8',contact:'M3.5 6h17v12.5h-17zM3.5 7l8.5 6.5L20.5 7',menu:'M4 7h16M4 12h16M4 17h16',autre:'M6 3.5h8l4 4V20.5H6zM14 3.5v4h4M9 12h6M9 16h6'};
 const bas=cree('div','barre-bas'),cases=cree('ul'),volet=cree('ul','projets-bas');bas.setAttribute('role','navigation');bas.setAttribute('aria-label','Pages du site');volet.id='projets-bas';volet.hidden=true;bas.append(volet,cases);document.body.append(bas);
 let surProjet=!!document.querySelector('.scene');
 const deplie=o=>{volet.hidden=!o;cases.querySelector('[aria-controls]')?.setAttribute('aria-expanded',o);};
 function enBas(l){const trop=l.length>5,deja=!volet.hidden;
   cases.replaceChildren(...[...(trop?l.slice(0,4):l),...(trop?[{nom:'Menu',menu:true}]:[])].map(x=>{const i=cree('li'),bouton=x.projets||x.menu,c=bouton?cree('button'):Site.lien('',x.lien);
     const d=x.menu?'menu':x.projets?'projets':{'index.html':'accueil','evenements.html':'evenements','sport.html':'sport','contact.html':'contact'}[x.lien]||'autre';
     c.innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${DESSINS[d]}"/></svg>`;c.append(cree('span','',x.nom));
     if(bouton)c.type='button';if(x.menu)c.onclick=()=>menu.showModal();
     if(x.projets){c.setAttribute('aria-controls','projets-bas');c.setAttribute('aria-expanded','false');c.onclick=()=>deplie(volet.hidden);if(surProjet)c.classList.add('ici');}
     if(x.lien===Site.ici)c.setAttribute('aria-current','page');i.append(c);return i;}));deplie(deja);}
 enBas([...liste.children].map(i=>i.querySelector('a')).map(a=>a===liste.querySelector('a[href$="#projets"]')?{nom:a.textContent,projets:true}:{nom:a.textContent,lien:a.getAttribute('href')}));
 Site.lis('projets').then(({projets})=>{volet.append(...Site.montres(projets).filter(p=>p.page).map(p=>{const i=cree('li'),a=Site.lien(p.nom,p.page);if(Site.ici===p.page)a.setAttribute('aria-current','page');i.append(a);return i;}));}).catch(()=>{});
 document.addEventListener('pointerdown',e=>{if(!bas.contains(e.target))deplie(false);});bas.addEventListener('keydown',e=>{if(e.key==='Escape'&&!volet.hidden){deplie(false);cases.querySelector('[aria-controls]').focus();}});
 volet.addEventListener('click',()=>deplie(false));

 // barre du haut, quand celle du bas n'a pas la place (téléphone couché) : cachée en haut de page et quand on descend, visible dès qu'on remonte
 const barre=cree('div','haut-mobile'),l2=logo.cloneNode(true);l2.querySelector('img').style.filter=getComputedStyle(logo.querySelector('img')).filter;
 const adh2=adherer.cloneNode(true);adh.push(adh2);barre.append(l2,adh2,bouton());barre.inert=true;document.body.append(barre);
 let y0=scrollY,cumul=0,prevu=0;
 const suit=()=>{prevu=0;const y=Math.max(0,scrollY),d=y-y0;y0=y;cumul=d*cumul>0?cumul+d:d;
   const montre=y>innerHeight*.9&&(barre.inert?cumul<-24:cumul<24);if(montre===barre.inert){barre.inert=!montre;barre.classList.toggle('visible',montre);}};
 addEventListener('scroll',()=>{prevu||=requestAnimationFrame(suit);},{passive:true});}

// ---------- Bas de page : les cases du cartouche viennent de data/pied.json (mode admin) ; une case peut reprendre le menu ou la liste des projets ----------
{const c=document.querySelector('footer .cartouche'),{cree,lis,montres}=Site;
 if(c)Promise.all([lis('pied'),lis('projets').catch(()=>({})),lis('pages').catch(()=>({}))]).then(([{cases},{projets},{menu}])=>{
   c.replaceChildren(...cases.map((k,n)=>{if(k.masque)return'';const d=cree('div'),u=cree('ul');d.dataset.fiche='pied.cases.'+n;
     for(const [t,l] of [...(k.menu?montres(menu).filter(x=>!x.projets).map(x=>[x.nom,x.lien]):[]),...(k.projets?montres(projets).filter(p=>p.page).map(p=>[p.nom,p.page]):[]),...(k.lignes||[])]){const i=cree('li');Site.estLien(l)?i.append(Site.lien(t,l)):i.textContent=t;u.append(i);}
     d.append(cree('h3','',k.titre),u);return d;}).filter(Boolean));}).catch(e=>console.error(e));}

// ---------- « Nos autres projets », sur les pages projet ----------
{const n=document.querySelector('nav.autres');if(n)Site.lis('projets').then(({projets})=>{const l=Site.montres(projets).filter(p=>p.page&&p.page!==Site.ici);for(const a of n.querySelectorAll('a'))a.remove();n.append(...l.map(p=>Site.lien(p.nom,p.page)));n.hidden=!l.length;}).catch(()=>{});}

// Galerie : un clic agrandit la photo, avec sa légende (texte alt) ; on passe à la suivante au bouton, au clavier ou en balayant
{const vignettes=[...document.querySelectorAll('.galerie button')];
if(vignettes.length){
  const d=document.createElement('dialog');let rang=0;d.className='agrandi';d.setAttribute('aria-label','Photo agrandie');
  d.innerHTML='<img alt=""><p></p><div><button type="button" data-pas="-1">Précédente</button><button type="button" data-pas="0">Fermer</button><button type="button" data-pas="1">Suivante</button></div>';document.body.append(d);
  const montre=()=>{const i=vignettes[rang].querySelector('img');d.querySelector('img').src=i.src;d.querySelector('p').textContent=d.querySelector('img').alt=i.alt;};
  const pas=n=>{do rang=(rang+n+vignettes.length)%vignettes.length;while(vignettes[rang].closest('[data-masque]'));montre();};
  vignettes.forEach((v,i)=>v.addEventListener('click',()=>{rang=i;montre();d.showModal();}));
  d.addEventListener('click',e=>{const p=e.target.dataset?.pas;if(p==='1'||p==='-1')pas(+p);else if(e.target.tagName!=='IMG')d.close();});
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
