// Galerie : rassemble les photos déjà présentes sur le site, sans rien recopier. Ajouter une photo à un album ou à un projet suffit, elle arrive ici toute seule.
// Sources : événements et activités du pôle Sport (data/evenements.json, data/sport.json), nouvelles des projets (data/journal.json), images de la partie « Avancées » des pages projet, albums à part (data/galerie.json).
const lisJson=f=>fetch('data/'+f+'.json').then(r=>{if(!r.ok)throw r.status;return r.json();});
const THEMES=[['','Tout'],['evenements','Événements'],['sport','Sport'],['projets','Projets']],anScolaire=d=>{const j=jour(d.length<8?d+'-01':d);return j.getFullYear()-(j.getMonth()<8?1:0);};
Promise.all([lisJson('evenements'),lisJson('sport'),lisJson('journal').catch(()=>({})),lisJson('galerie').catch(()=>({})),lisJson('projets').catch(()=>({})),fetch('img/proportions.json').then(r=>r.json()).catch(()=>({})),typesPrets]).then(async([ev,sp,jo,ga,pr,prop])=>{
  const albums=[],projets=visibles(pr.projets).map(([p])=>p),nomDe=id=>projets.find(p=>p.id===id);
  const met=(l,theme,dossier,fiche,genre)=>{for(const [e,n] of visibles(l)){const p=e.photos?.length?e.photos:e.couverture?[{image:e.couverture}]:[];if(!e.exemple&&e.debut&&p.length)albums.push({titre:e.titre,debut:e.debut,theme,dossier,photos:p,genre:genre(e),fiche:fiche+'.'+(e.rang??n),post:e.post});}};
  met(ev.passes,'evenements','img/ev/','evenements.passes',e=>typeDe(e)[0]);met(ev.aVenir.map((e,rang)=>({...e,rang})).filter(e=>e.debut&&estPasse(e)),'evenements','img/ev/','evenements.aVenir',e=>typeDe(e)[0]);
  met(sp.passes,'sport','img/sp/','sport.passes',e=>typeDe(e)[0]);met((sp.aVenir||[]).map((e,rang)=>({...e,rang})).filter(e=>e.debut&&estPasse(e)),'sport','img/sp/','sport.aVenir',e=>typeDe(e)[0]);for(const [a,k] of visibles(sp.activites)){if(a.photos?.length)albums.push({titre:a.titre,debut:'',theme:'sport',dossier:'img/sp/',photos:a.photos,genre:'',fiche:'sport.activites.'+k});}
  met((jo.nouvelles||[]).map((e,rang)=>({...e,rang})).filter(e=>nomDe(e.projet)).map(e=>({...e,photos:[...new Set([e.couverture,...(e.photos||[]).map(f=>f.image)].filter(Boolean))].map(image=>({image}))})),'projets','img/ajouts/','journal.nouvelles',e=>nomDe(e.projet).nom);
  for(const [e,n] of visibles(ga.albums))if(e.photos?.length)albums.push({...e,dossier:'img/ajouts/',genre:'',debut:e.debut||'',fiche:'galerie.albums.'+n});
  // images des pages projet : la partie « Avancées » et les blocs ajoutés, pas les documents d'histoire
  await Promise.all(projets.filter(p=>/^[\w-]+\.html$/.test(p.page||'')).map(async p=>{try{const d=new DOMParser().parseFromString(await (await fetch(p.page)).text(),'text/html'),vus=new Set(),photos=[];
    for(const i of d.querySelectorAll('#avancees img,.blocs img')){const s=i.getAttribute('src')||'';if(!/^img\//.test(s)||/\.svg/.test(s)||i.closest('[data-masque]')||vus.has(s))continue;vus.add(s);photos.push({src:s,petite:(i.getAttribute('srcset')||'').split(' ')[0],alt:i.alt});}
    if(photos.length)albums.push({titre:p.nom,debut:'',theme:'projets',photos,genre:'Projet'});}catch(e){console.error(e);}}));
  const src=(a,f,p='')=>f.src?(p&&f.petite)||f.src:photoDe(a.dossier,f.image,p);
  // ---------- Photo agrandie : on feuillette l'album ----------
  const voit=(a,k)=>{const l=a.photos.map(f=>({image:src(a,f)}));agrandir({titre:[a.titre,quand(a)].filter(Boolean).join(', '),photos:l,brut:true},k,'');};
  const quand=a=>a.debut?a.debut.length<8?jour(a.debut+'-01').toLocaleDateString('fr-FR',{month:'long',year:'numeric'}):jour(a.debut).toLocaleDateString('fr-FR',{day:'numeric',month:'long',year:'numeric'}):'';
  const tuile=(a,f,k)=>{const b=el('button'),i=el('img'),t=el('span','',a.titre),s=src(a,f,'-p'),cle=(f.src?f.src:photoDe(a.dossier,f.image)).split('?')[0];b.type='button';b.style.setProperty('--r',prop[cle]||1.5);t.append(el('small','',[a.genre,quand(a)].filter(Boolean).join(', ')));
    i.alt=f.alt||`${a.titre}, photo ${k+1}`;i.loading='lazy';i.decoding='async';
    i.onload=()=>{if(!prop[cle]&&i.naturalWidth)b.style.setProperty('--r',(i.naturalWidth/i.naturalHeight).toFixed(3));};      // photo ajoutée en mode admin : proportions lues à l'arrivée
    b.affiche=!!f.affiche;if(a.fiche)b.dataset.fiche=a.fiche;                                        // en mode admin, un clic sur la photo ouvre sa fiche
    if(s!==src(a,f))i.onerror=()=>{i.onerror=null;i.src=src(a,f);};i.src=s;b.append(i,t);b.onclick=()=>voit(a,k);return b;};
  // une publication vidéo prend place à côté des photos de son album
  const film=a=>{const b=el('button','film'),i=el('img'),t=el('span','',a.titre),c=a.photos[0];b.type='button';b.style.setProperty('--r',prop[photoDe(a.dossier,c.image)]||1.5);i.alt='Vidéo : '+a.titre;i.loading='lazy';i.src=src(a,c);t.append(el('small','',quand(a)));if(a.fiche)b.dataset.fiche=a.fiche;b.append(i,t);b.onclick=()=>Site.lit(a.post);return b;};
  const estVideo=a=>{const p=a.post&&Site.post(a.post);return !!p&&(a.video||p.video);};
  const murs=$('#murs'),barre=$('.filtres'),annee=$('#annee');let theme='';
  albums.sort((a,b)=>b.debut.localeCompare(a.debut));
  const dessine=()=>{const an=annee.value,vus=albums.filter(a=>(!theme||a.theme===theme)&&(!an||(a.debut&&anScolaire(a.debut)===+an))),par=new Map();
    for(const a of vus){const c=a.debut?anScolaire(a.debut):'sans';if(!par.has(c))par.set(c,[]);par.get(c).push(a);}
    murs.replaceChildren(...[...par].map(([c,l])=>{const s=el('section','an'),r=el('div','rangees'),T=l.flatMap(a=>{const v=estVideo(a),P=a.photos.map((f,k)=>tuile(a,f,k));return v?[film(a),...(a.theme==='projets'?P.slice(1):P)]:P;}),n=matchMedia('(max-width:800px)').matches?12:24,V=[...T.filter(b=>!b.affiche),...T.filter(b=>b.affiche)],max=T.length>n+4?n:T.length;
      s.append(el('h2','',c==='sans'?(theme==='sport'?'Au fil de l’année':'Projets et installations'):`Année ${c}-${c+1}`),r);r.append(...V.slice(0,max));
      if(T.length>max){const b=el('button','encore',`Voir les ${T.length-max} autres photos`);b.type='button';b.onclick=()=>{r.append(...V.slice(max));b.remove();r.children[max].focus({preventScroll:true});};s.append(b);}return s;}));
    if(!vus.length)murs.append(el('p','','Aucune photo pour ce choix.'));};
  for(const [k,n] of THEMES){if(k&&!albums.some(a=>a.theme===k))continue;const b=el('button','',n);b.type='button';b.setAttribute('aria-pressed',k===theme);b.onclick=()=>{theme=k;for(const x of barre.children)x.setAttribute('aria-pressed',x===b);dessine();};barre.append(b);}
  for(const c of [...new Set(albums.filter(a=>a.debut).map(a=>anScolaire(a.debut)))].sort((a,b)=>b-a)){const o=el('option','',`${c}-${c+1}`);o.value=c;annee.append(o);}
  annee.onchange=dessine;dessine();
}).catch(e=>{console.error(e);$('#murs').replaceChildren(el('p','','Les photos ne se sont pas chargées. Rechargez la page.'));});
