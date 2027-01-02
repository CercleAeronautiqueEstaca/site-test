// Accueil : récit, choix du projet, réservation du simulateur, actus.
const charge=f=>fetch(`data/${f}.json`,{cache:'no-cache'}).then(r=>{if(!r.ok)throw r.status;return r.json();});

// ---------- Prochaines dates : toutes les activités à venir, et la prochaine séance de simulateur ----------
Promise.all([lisActivites(),charge('sport').catch(()=>({})),typesPrets]).then(([L,{activites=[]}])=>{
  const simu=visibles(activites).find(([a])=>a.jourSemaine&&a.inscription==='formulaire'),jours=simu?joursOuverts(simu[0]):[],R=aVenirDe(L).map(([e,n])=>({e,fiche:'activites.activites.'+n,lien:pageDe(e)+'#'+e.id,genre:typeDe(e)[0]}));
  if(jours.length)R.push({e:{titre:simu[0].titre,debut:jours[0],lieu:simu[0].lieu},fiche:'sport.activites.'+simu[1],lien:'sport.html#'+simu[0].id,genre:'Chaque semaine',mot:'Réserver un créneau'});
  R.sort((a,b)=>(a.e.debut||'9').localeCompare(b.e.debut||'9'));$('#dates').hidden=!R.length;
  $('.dates-liste').replaceChildren(...R.slice(0,6).map(({e,fiche,lien,genre,mot})=>{const l=el('li'),q=el('div','le-jour'),t=el('div'),h=el('h3'),a=el('a','',e.titre),s=el('span','ou'),j=e.debut&&jour(e.debut);l.dataset.fiche=fiche;a.href=lien;h.append(a);
    q.append(el('b','',j?j.getDate():'?'),el('span','',j?j.toLocaleDateString('fr-FR',{month:'long'}):'date à venir'));
    t.append(el('span','quand',genre),h,el('p','',[j&&j.toLocaleDateString('fr-FR',{weekday:'long'}).replace(/^./,m=>m.toUpperCase()),motHeure(e.heure),e.lieu].filter(Boolean).join(', ')));
    const maj=()=>{s.textContent=mot||phraseStatut(e);l.className=mot?'ouvert':statutDe(e);};maj();addEventListener('cae:places',maj);l.append(q,t,s);return l;}));
}).catch(e=>{console.error(e);$('#dates').hidden=true;});

// ---------- Actus : les quatre plus récentes ; les autres sont sur actus.html ----------
lisNouvelles().then(L=>{$('#actus').hidden=!L.length;$('.actus').replaceChildren(...L.slice(0,4).map((x,i)=>carteActu(x,!i)));}).catch(e=>{console.error(e);$('#actus').hidden=true;});

// ---------- Adhésion : l'année et le lien HelloAsso viennent de data/reglages.json (mode admin, Équipe) ----------
reglages.then(({adhesion:a})=>{if(!a)return;for(const n of document.querySelectorAll('[data-adhesion=annee]'))n.textContent=a.annee;for(const n of document.querySelectorAll('[data-adhesion=lien]'))n.href=a.lien;}).catch(()=>{});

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
const vise=location.hash.length>1&&document.getElementById(location.hash.slice(1));
if(vise){
  let suivi=true;const stop=()=>{suivi=false;};
  for(const e of ['wheel','touchstart','keydown','pointerdown'])addEventListener(e,stop,{once:true,passive:true});
  // on ne bouge que si la cible s'est déplacée, pour ne jamais lutter contre la personne qui défile
  let avant=null;const place=()=>{const y=Math.round(vise.getBoundingClientRect().top+scrollY);if(suivi&&y!==avant){avant=y;vise.scrollIntoView({behavior:'instant'});}};
  place();const tic=setInterval(place,150);addEventListener('load',()=>setTimeout(()=>{place();clearInterval(tic);},3000));
}
