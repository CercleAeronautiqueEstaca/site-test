// Commun aux trois pages projet : onglets
const onglets=[...document.querySelectorAll('[role=tab]')];
onglets.forEach(o=>o.addEventListener('click',()=>onglets.forEach(x=>{
  x.setAttribute('aria-selected',x===o);const p=document.getElementById(x.getAttribute('aria-controls'));p.hidden=x!==o;
  // téléphone : les onglets suivent le défilement ; on reprend alors la partie choisie à son début
  if(x===o)requestAnimationFrame(()=>{if(p.getBoundingClientRect().top<0)p.scrollIntoView({block:'start',behavior:'instant'});});})));
// téléphone : au bout de l'histoire, un bouton mène aux avancées
{const [,suite]=onglets,p=document.getElementById('histoire');if(suite&&p){const b=document.createElement('button');b.type='button';b.className='vers-suite';b.textContent='Voir les avancées';
  b.onclick=()=>{suite.click();suite.focus({preventScroll:true});};p.append(b);}}

// un lien qui vise « Avancées » ouvre le bon onglet
if(location.hash==='#avancees')onglets.find(o=>o.getAttribute('aria-controls')==='avancees')?.click();

// ---------- Avancées en photos et vidéos : les actus du projet (data/actus.json), en haut de l'onglet « Avancées » ou, sans onglets, à la fin de la page ----------
{const {cree,lis,montres}=Site,z=cree('section','journal'),liste=cree('ul'),p=document.getElementById('avancees');z.append(cree('h2','','Les dernières avancées'),liste);z.classList.add('rien');liste.dataset.collection='actus.actus';liste.dataset.un='une actu du projet';
 if(p)p.prepend(z);else document.querySelector('.blocs,nav.autres')?.before(z);
 if(!p)z.classList.add('seul');
 const ou=(n,s='')=>(n.includes('/')?n:'img/ajouts/'+n)+s+'.webp',jour=d=>new Date(d+'T12:00').toLocaleDateString('fr-FR',{day:'numeric',month:'long',year:'numeric'});
 // le bouton d'ajout du mode admin a besoin de la liste et du projet dès le départ
 z.pret=lis('projets').then(({projets})=>projets.find(x=>x.page===Site.ici)).then(async moi=>{if(!moi){z.remove();return;}
  liste.dataset.neuf=JSON.stringify({projet:moi.id});
  const {actus}=await lis('actus').catch(()=>({})),L=(actus||[]).map((e,n)=>[e,n]).filter(([e])=>!e.masque&&e.projet===moi.id&&e.debut).sort(([a],[b])=>b.debut.localeCompare(a.debut));
  z.classList.toggle('rien',!L.length);
  const carte=([e,n])=>{const l=cree('li'),post=Site.post(e.post),video=post&&(e.video||post.video),P=[...new Set([e.couverture,...(e.photos||[]).map(f=>f.image)].filter(Boolean))];l.dataset.fiche='actus.actus.'+n;
    const g=cree('div','galerie suite');
    P.forEach((f,k)=>{const b=cree('button'),i=cree('img');b.type='button';i.loading='lazy';i.alt=k?`${e.titre}, photo ${k+1}`:e.titre;i.dataset.grande=ou(f);i.onerror=()=>{i.onerror=null;i.src=ou(f);};i.src=k?ou(f,'-p'):ou(f);b.append(i);
      if(!k&&post){b.classList.add(video?'film':'lecture');if(!video){const s=cree('span','sigle');s.innerHTML=Site.sigle(post.reseau);b.append(s);}b.setAttribute('aria-label',(video?'Lire la vidéo : ':'Lire la publication : ')+e.titre);b.onclick=x=>{if(document.documentElement.classList.contains('cae-admin'))return;x.stopPropagation();Site.lit(e.post);};}
      if(k===3&&P.length>4){const s=cree('span','reste','+'+(P.length-4));b.append(s);}g.append(b);});
    if(!P.length&&post){const b=cree('button','film');b.type='button';b.setAttribute('aria-label','Lire la vidéo : '+e.titre);b.onclick=x=>{x.stopPropagation();Site.lit(e.post);};g.append(b);}
    if(g.children.length)l.append(g);const t=cree('time','',jour(e.debut));t.dateTime=e.debut;l.append(t,cree('h3','',e.titre),...(e.texte||[]).map(x=>cree('p','',x)));
    if(post){const a=Site.lien(video?'Voir la vidéo':'Lire la publication',e.post);a.className='vers-post';l.append(a);}else if(/^https?:/.test(e.post||'')){const a=Site.lien('En savoir plus',e.post);a.className='vers-post';l.append(a);}return l;};
  liste.append(...L.slice(0,6).map(carte));
  if(L.length>6){const b=cree('button','encore',`Voir les ${L.length-6} avancées plus anciennes`);b.type='button';b.onclick=()=>{liste.append(...L.slice(6).map(carte));b.remove();liste.children[6].querySelector('button,a')?.focus({preventScroll:true});};liste.after(b);}
 }).catch(e=>console.error(e));}

// Page projet créée en mode admin : le grand titre s'adapte à sa longueur
{const t=document.querySelector('.titre-projet');if(t){const f=()=>t.style.setProperty('--n',Math.max(4,...t.textContent.trim().split(/\s+/).map(m=>m.length),t.textContent.trim().length/2));f();t.addEventListener('cae:texte',f);}}
