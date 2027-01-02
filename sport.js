// Page Sport : les activités viennent de data/sport.json, le Rafale de img/sp/rafale.mp4 (source et licence : img/sp/SOURCE.txt).
// Sur téléphone, le simulateur se réserve dès le haut de la page, sans chercher sa section plus bas.
function avecReserver(a,l){const r=el('div','rang'),b=el('button','bouton','Réserver');b.type='button';b.setAttribute('aria-label',`Réserver : ${a.titre}`);b.onclick=()=>embarquer({...a,mot:'Activité',debut:'',jours:joursOuverts(a)});r.append(l,b);return r;}
// Une rubrique liée à un type (« type » dans sa fiche) affiche les dates de ce type, lues dans data/activites.json.
Promise.all([fetch('data/sport.json',{cache:'no-cache'}).then(r=>{if(!r.ok)throw r.status;return r.json();}),lisActivites()]).then(([{activites},L])=>{
  const annonces=aVenirDe(L),finis=passeesDe(L);
  for(const [a,n] of visibles(activites)){
    const l=el('a','',a.titre);l.href='#'+a.id;l.append(el('span','',a.court));$('.activites').append(a.jourSemaine!==undefined&&a.inscription==='formulaire'&&joursOuverts(a).length?avecReserver(a,l):l);
    const s=el('section','activite'),h=el('h2','',a.titre),i=el('img'),c=el('div','corps'),g=el('div'),d=el('div'),dl=el('dl');
    s.id=a.id;s.dataset.fiche='sport.activites.'+n;h.id='t-'+a.id;s.setAttribute('aria-labelledby',h.id);if(a.photo)i.src=photoDe('img/sp/',a.photo);i.alt=a.alt||'';i.loading='lazy';
    g.append(...a.texte.map(t=>el('p','',t)));if(a.photos?.length)g.append(vignettes(a,'img/sp/'));
    const dates=a.type?annonces.filter(([e])=>e.type===a.type):[],debut=a.type?dates.find(([e])=>e.debut&&e.etat!=='annule')?.[0].debut:a.debut;
    // la date réglée dans la fiche remplace la ligne « Prochaine… »
    const faits=(a.faits||[]).map(([k,v])=>[k,debut&&/^prochaine/i.test(k)?(debut<iso(new Date())&&!a.type?'À préciser':long(debut)):v]);
    if(debut&&!faits.some(([k])=>/^prochaine/i.test(k)))faits.unshift(['Prochaine date',long(debut)]);
    // lieu, jours et public viennent des réglages de la fiche : écrits une seule fois, ils restent d'accord avec le billet
    if(!a.type&&a.inscription){const J=Object.keys(a.jourSemaine||{}).map(Number).sort((x,y)=>(x||7)-(y||7)).map(n=>['dimanche','lundi','mardi','mercredi','jeudi','vendredi','samedi'][n]+'s');
      if(a.adherents&&!faits.some(([k])=>/^pour qui/i.test(k)))faits.unshift(['Pour qui','Les adhérents du CAE']);if(a.lieu&&!faits.some(([k])=>/^lieu/i.test(k)))faits.unshift(['Lieu',a.lieu]);if(J.length&&!faits.some(([k])=>/^quand/i.test(k)))faits.unshift(['Quand','Tous les '+J.join(', ').replace(/, ([^,]*)$/,' et $1')]);}
    for(const [k,v] of faits)dl.append(el('dt','',k),el('dd','',v));d.append(dl);
    const mot=a.bouton||'S’inscrire';
    if(a.type){if(!dates.length)d.append(phrase('rienSport',el('p','etat','Aucune date ouverte pour l’instant. Les prochaines s’afficheront ici.')));}
    else if(a.inscription){const semaine='jourSemaine' in a,x={...a,mot:'Activité',debut:semaine?'':a.debut,jours:semaine?joursOuverts(a):null};
      // pour chaque jour ouvert, la prochaine séance : ses créneaux et les places qui restent
      if(semaine&&a.inscription==='formulaire'){const vus=new Set();for(const j of x.jours){const n=jour(j).getDay();if(vus.has(n)||!creneauxDe(a,j).length)continue;vus.add(n);
        const z=el('dd','seances'),maj=()=>z.replaceChildren(...creneauxDe(a,j).map(h=>{const s=etatDe(x,j+' '+h),l=el('span','',heures(h));l.append(el('small','',s.n===null?'Libre':s.plein?'Complet':s.su?pl(s.reste):pl(s.n)));return l;}));
        maj();addEventListener('cae:places',maj);dl.append(el('dt','',jour(j).toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'}).replace(/^./,m=>m.toUpperCase())),z);}}
      if(!semaine&&a.inscription==='formulaire'&&/\d/.test(a.places??'')){const p=el('dd'),maj=()=>p.textContent=motPlaces(x);maj();addEventListener('cae:places',maj);dl.append(el('dt','','Places'),p);}
      d.append(semaine&&!x.jours.length?phrase('rienSport',el('p','etat','Aucune date ouverte pour l’instant. Les prochaines s’afficheront ici.')):porte(x,mot));}
    c.append(g,d);s.append(h,...(a.photo?[i]:[]),c);
    if(a.type){const z=el('div','dates');z.dataset.collection='activites.activites';z.dataset.neuf=JSON.stringify({type:a.type});z.dataset.un={vol:'une journée vol',stage:'un stage',formation:'une formation'}[a.type];z.append(...dates.map(([e,k])=>annonce(e,'activites.activites.'+k)));s.append(z);}
    const avant=[...(a.type?finis.filter(([e])=>e.type===a.type).map(([e,k])=>[e,'img/sp/','activites.activites.'+k]):[])];
    if(avant.length)s.append(petitEcran?plie(s,avant.length):el('h3','','Déjà passés'),...avant.map(([e,dossier,fiche])=>ligneCarnet(e,dossier,'',fiche)));
    $('#liste').append(s);}
  suivreAncre(()=>deplie(document.getElementById(location.hash.slice(1))?.closest('.activite')));
}).catch(e=>{console.error(e);$('#liste').append(el('p','','Les activités ne se sont pas chargées. Rechargez la page.'));});

// téléphone : les dates passées sont repliées, pour que la page reste courte
function plie(s,n){const h=el('h3'),b=el('button','','Déjà passés');b.type='button';b.append(el('span','',n+(n>1?' dates':' date')));b.setAttribute('aria-expanded','false');s.classList.add('replie');
  b.onclick=()=>b.setAttribute('aria-expanded',!s.classList.toggle('replie'));h.append(b);return h;}
function deplie(s){s?.classList.remove('replie');s?.querySelector('h3 [aria-expanded]')?.setAttribute('aria-expanded','true');}

// ---------- Le Rafale ----------
// Vraie vidéo de l'avion, verrouillée au centre de l'image. Chaque image contient l'avion en haut et sa transparence en bas : la carte graphique recompose les deux.
// Les nuages défilent derrière et devant lui. Sans vidéo (vieux navigateur, animations réduites), la photo fixe reste affichée.
(()=>{
  const avion=$('#rafale'),toile=$('#rafale canvas'),scene=$('.ciel'),petit=telephone||matchMedia('(max-width:800px)').matches;
  if(calme)return;
  const {film,image}=Ciel.avion(toile,petit?'img/sp/rafale-p.mp4?v=d3e6b4d8':'img/sp/rafale.mp4?v=1d89d53b',petit?{l:960,h:448,clair:true}:{l:1600,h:752,clair:true},()=>avion.classList.add('film'));
  const nuages=Ciel.nuages([...document.querySelectorAll('.nuages')].map((c,i)=>[c,i]));

  let debut=0,avant=0,suivi=0;
  function tour(t){
    requestAnimationFrame(tour);
    const r=scene.getBoundingClientRect();
    if(r.bottom<=0){if(!film.paused)film.pause();return;}
    if(film.paused)film.play().catch(()=>{});
    if(!$('#rafale img').complete)return;
    if(!debut)debut=avant=t;
    const dt=Math.min(100,t-avant);avant=t;image();
    nuages(t/1000);
    const part=Math.min(1,Math.max(0,-r.top/(r.height-innerHeight)));suivi+=(part-suivi)*(1-Math.exp(-dt/120));
    const u=Math.min(1,(t-debut)/3000),reste=(1-u)**4,d=suivi**1.9,W=innerWidth,s=t/1000,k=W/1440;
    const x=1.1*W*reste-1.5*W*d+(Math.sin(s*.47)*16+Math.sin(s*.81+1)*7)*k,y=.12*W*reste-.55*W*d+(Math.sin(s*.63)*11+Math.sin(s*1.13+2)*5)*k;
    avion.style.transform=`translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0) rotate(${(5+7*d+4*reste+Math.sin(s*.55+.6)*1.1).toFixed(3)}deg) scale(${(1-.15*reste+.4*d).toFixed(4)})`;
    avion.style.visibility='visible';}
  requestAnimationFrame(tour);
})();
