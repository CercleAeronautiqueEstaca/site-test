// Accueil : récit, choix du projet, réservation du simulateur, actus.
const charge=f=>fetch(`data/${f}.json`).then(r=>{if(!r.ok)throw r.status;return r.json();});

// ---------- Actus : data/actus.json, complétées toutes seules par les événements et les activités ----------
// ordre : ce qui est épinglé, puis les deux prochaines dates, puis le plus récent ; quatre en tout
Promise.all([charge('actus'),charge('evenements'),charge('sport'),charge('journal').catch(()=>({})),charge('projets'),typesPrets]).then(([{actus},ev,sp,jo,{projets}])=>{
  const auj=iso(new Date()),L=[],met=(liste,fiche,dossier,page,genre)=>{for(const [e,n] of visibles(liste))if(!e.exemple&&(e.debut||page==='')){const futur=!!page&&!estPasse(e);L.push({e,fiche:fiche+'.'+n,dossier,lien:page?page+'#'+e.id:e.lien||'',genre:genre||(page?typeDe(e)[0]:''),futur,rang:e.une?0:futur?1:2});}};
  met(actus,'actus.actus','img/ajouts/','');
  met(ev.aVenir,'evenements.aVenir','img/ev/','evenements.html');met(ev.passes,'evenements.passes','img/ev/','evenements.html');
  met(sp.aVenir,'sport.aVenir','img/sp/','sport.html');met(sp.passes,'sport.passes','img/sp/','sport.html');
  sp.activites.forEach((a,k)=>{if(!a.masque)met(a.editions,`sport.activites.${k}.editions`,'img/sp/','sport.html',a.type?typeDe(a)[0]:a.titre);});
  // avancées des projets : une vidéo ou une publication se lit tout de suite, sinon on ouvre la page du projet
  for(const [e,n] of visibles(jo.nouvelles)){const p=projets.find(x=>x.id===e.projet&&!x.masque);if(p&&e.debut)L.push({e,fiche:'journal.nouvelles.'+n,dossier:'img/ajouts/',lien:Site.post(e.post)?e.post:p.page?p.page+'#avancees':'',genre:p.nom,brut:1,futur:false,rang:2});}
  const d=x=>x.e.debut||'';L.sort((a,b)=>a.rang-b.rang||(a.rang===1?d(a).localeCompare(d(b)):d(b).localeCompare(d(a))));
  let prochains=0;const choix=L.filter(x=>x.rang!==1||++prochains<=2).slice(0,4);
  $('#actus').hidden=!choix.length;
  $('.actus').replaceChildren(...choix.map((x,i)=>{const {e}=x,l=el('li'),t=el('div'),h=el('h3'),quand=d(x)&&(d(x).length<8?jour(d(x)+'-01').toLocaleDateString('fr-FR',{month:'long',year:'numeric'}):jour(d(x)).toLocaleDateString('fr-FR',{day:'numeric',month:'long',year:'numeric'}));
    l.dataset.fiche=x.fiche;t.append(el('span','quand',[x.futur&&'À venir',quand,x.brut?x.genre:x.genre.toLowerCase()].filter(Boolean).join(', ')));
    // un lien : toute la case y mène
    if(x.lien){const a=el('a','',e.titre);a.href=x.lien;if(/^https?:/.test(x.lien)){a.target='_blank';a.rel='noopener';}h.append(a);}else h.textContent=e.titre;
    const post=Site.post(x.lien),video=post&&(e.video||post.video);if(post)l.classList.add('post');if(video)l.classList.add('video');
    t.append(h);const p=(e.texte||[]).filter(y=>!y.startsWith('# '));if(p.length)t.append(...(x.lien?p.slice(0,1):p).map(y=>el('p',x.lien?'court':'',y)));
    if(x.lien)t.append(el('span','plus',x.futur?(e.inscription?'Voir et s’inscrire':'Voir l’événement'):video?'Voir la vidéo':post?'Lire la publication':/instagram\.|linkedin\.|facebook\./.test(x.lien)?'Voir la page':/^https?:/.test(x.lien)?'En savoir plus':'Lire la suite'));
    if(e.couverture){const im=el('img'),grande=photoDe(x.dossier,e.couverture);im.alt='';im.loading='lazy';if(i)im.onerror=()=>{im.onerror=null;im.src=grande;};im.src=i?photoDe(x.dossier,e.couverture,'-p'):grande;l.append(im);}
    // une publication se reconnaît au sigle du réseau ; sans photo, le sigle prend sa place
    if(post){const s=el('span','sigle');s.innerHTML=video?'<svg viewBox="0 0 24 24" aria-hidden="true" fill="#fff"><path d="M8 5v14l11-7z"/></svg>':Site.sigle(post.reseau);if(!e.couverture){const v=el('div','vignette');v.append(s);l.append(v);}else l.append(s);}
    l.append(t);return l;}));
}).catch(e=>{console.error(e);$('#actus').hidden=true;});

// ---------- Simulateur : mêmes jours et mêmes textes que la page Sport ----------
charge('sport').then(({activites})=>{
  const a=activites.find(x=>x.id==='simulateur'),jours=joursOuverts(a);
  if(jours.length)$('#jeudi').textContent=jour(jours[0]).toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'});
  $('#simu').onclick=()=>a.inscription==='formulaire'&&jours.length?embarquer({...a,mot:'Activité',jours}):location.href='sport.html#simulateur';
}).catch(e=>{console.error(e);$('#simu').onclick=()=>{location.href='sport.html#simulateur';};});

// ---------- Billets : leur code-barres, dessiné comme celui des cartes d'embarquement ----------
for(const t of document.querySelectorAll('.talon'))$('.barres',t).style.backgroundImage=barres(t.parentElement.querySelector('h3').textContent);

// Téléphone : au chargement, seul le haut de la page est calculé (accueil.css, .debut) ; tout le reste une fois la page chargée
addEventListener('load',()=>setTimeout(()=>document.documentElement.classList.remove('debut'),300));

// ---------- Récit : les mots s'allument quand on arrive sur l'histoire ----------
{const recit=$('.recit'),p=$('p',recit);let mots=[];const coupe=()=>{let debut=true;mots=p.textContent.split(' ').map(m=>{const s=el('span',debut?'amorce':'',m);if(debut&&/[.!?]$/.test(m)){s.classList.add('fin');debut=false;}return s;});p.replaceChildren(...mots.flatMap(m=>[m,' ']));};coupe();
 if(!calme){let prevu=0;
  const avance=()=>{prevu=0;const d=Math.min(1,Math.max(0,(innerHeight*.92-recit.getBoundingClientRect().top)/(innerHeight*.6)))*(mots.length+5);
    mots.forEach((m,i)=>m.style.opacity=.13+.87*Math.min(1,Math.max(0,(d-i)/4)));};
  const demande=()=>{prevu||=requestAnimationFrame(avance);};p.addEventListener('cae:texte',()=>{coupe();demande();});addEventListener('scroll',demande,{passive:true});addEventListener('resize',demande);avance();}}

// ---------- Projets : data/projets.json ; on en choisit un, son plan s'affiche ----------
charge('projets').then(({projets})=>{
  const onglets=[],liste=$('.atelier .liste'),vitrine=$('.vitrine');
  for(const [p,n] of visibles(projets)){
    const o=el('button'),e=el('img'),a=el('article'),i=el('img'),d=el('div');o.type='button';
    o.setAttribute('role','tab');o.id='c-'+p.id;o.setAttribute('aria-controls','p-'+p.id);a.setAttribute('role','tabpanel');a.id='p-'+p.id;a.setAttribute('aria-labelledby',o.id);
    o.dataset.fiche=a.dataset.fiche='projets.projets.'+n;for(const x of [o,a])x.style.setProperty('--monde',p.couleur||'#12305c');
    if(p.ecusson){e.src=p.ecusson;e.alt='';o.append(e);}else o.append(el('i'));o.append(el('b','',p.nom));
    d.append(el('p','',p.texte));if(p.page){const l=el('a','bouton','Voir le projet');l.href=p.page;l.setAttribute('aria-label','Voir le projet '+p.nom);d.append(l);}
    if(p.plan){i.src=p.plan;i.alt=p.alt||'';a.append(i);}a.append(d);liste.append(o);vitrine.append(a);onglets.push(o);}
  // ordinateur : des onglets, le plan à droite. Téléphone : un accordéon, chaque projet s'ouvre juste sous son nom, et se referme si on le touche encore
  const etroit=matchMedia('(max-width:800px)'),panneau=o=>document.getElementById(o.getAttribute('aria-controls'));let ouvert=onglets[0];
  const choisit=o=>{ouvert=o;onglets.forEach(x=>{const oui=x===o;x.classList.toggle('actif',oui);x.setAttribute(etroit.matches?'aria-expanded':'aria-selected',oui);x.tabIndex=oui||etroit.matches?0:-1;panneau(x).hidden=!oui;});};
  const range=()=>{const m=etroit.matches;m?liste.removeAttribute('role'):liste.setAttribute('role','tablist');for(const o of onglets){const a=panneau(o);o.removeAttribute(m?'aria-selected':'aria-expanded');m?o.removeAttribute('role'):o.setAttribute('role','tab');a.setAttribute('role',m?'region':'tabpanel');m?o.after(a):vitrine.append(a);}choisit(ouvert||(m?null:onglets[0]));};
  // le nom et son panneau au centre de l'écran, sous la barre du menu ; s'ils sont trop hauts, le nom juste sous la barre
  const centre=o=>{const h0=s=>document.querySelector(s)?.offsetHeight||0,barre=h0('.haut-mobile'),r=o.getBoundingClientRect(),h=panneau(o).getBoundingClientRect().bottom-r.top,libre=innerHeight-barre-h0('.barre-bas');
    scrollBy({top:r.top-barre-Math.max(8,(libre-h)/2),behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'});};
  onglets.forEach((o,i)=>{o.onclick=()=>{if(!etroit.matches)return choisit(o);const y=o.getBoundingClientRect().top;choisit(ouvert===o?null:o);scrollBy({top:o.getBoundingClientRect().top-y,behavior:'instant'});if(ouvert)centre(o);};o.onkeydown=e=>{if(etroit.matches)return;const pas={ArrowDown:1,ArrowRight:1,ArrowUp:-1,ArrowLeft:-1}[e.key];if(!pas)return;e.preventDefault();const s=onglets[(i+pas+onglets.length)%onglets.length];choisit(s);s.focus();};});
  range();etroit.addEventListener('change',range);
}).catch(e=>console.error(e));

// ---------- Arrivée depuis une autre page (Adhérer, Projets) : on se place au bon endroit, et on y reste pendant que la page se remplit ----------
if(location.hash.length>1){
  const vise=document.getElementById(location.hash.slice(1));let suivi=!!vise;const stop=()=>{suivi=false;};
  for(const e of ['wheel','touchstart','keydown','pointerdown'])addEventListener(e,stop,{once:true,passive:true});
  // on ne bouge que si la cible s'est déplacée, pour ne jamais lutter contre la personne qui défile
  let avant=null;const place=()=>{const y=Math.round(vise.getBoundingClientRect().top+scrollY);if(suivi&&y!==avant){avant=y;vise.scrollIntoView({behavior:'instant'});}};
  place();const tic=setInterval(place,150);addEventListener('load',()=>setTimeout(()=>{place();clearInterval(tic);},3000));
}
