// Page Événements : tout le contenu vient de data/evenements.json (liste « aVenir » et liste « passes »).
const TYPES={conference:['Conférence','Conférences'],visite:['Visite','Visites'],voyage:['Voyage','Voyages'],soiree:['Soirée','Soirées']};

fetch('data/evenements.json').then(r=>{if(!r.ok)throw r.status;return r.json();}).then(({aVenir,passes})=>{
  // une fois la date passée, un événement quitte « À venir » tout seul et rejoint « Déjà passés », même si personne ne l'a déplacé en mode admin
  const annonces=visibles(aVenir),reste=annonces.filter(([e])=>!estPasse(e));
  const finis=[...annonces.filter(([e])=>estPasse(e)).map(([e,n])=>[e,n,'aVenir']),...visibles(passes)].sort(([a],[b])=>b.debut.localeCompare(a.debut));
  tableau(reste,finis);prochains(reste);carnet(finis);
  suivreAncre(()=>filtre(''));
}).catch(e=>{console.error(e);$('#passes').append(el('p','','La liste ne s’est pas chargée. Rechargez la page.'));});

// ---------- Panneau à palettes ----------
function tableau(aVenir,passes){
  const cases=[],liste=$('#tableau');let fini=calme;
  const lignes=[...aVenir.map(([e])=>[e,true]),...passes.map(([e])=>[e,false])].slice(0,6);
  lignes.forEach(([e,ouvert],l)=>{
    const encours=ouvert&&aCommence(e),a=el('a','ligne '+(ouvert?'ouvert':'passe'));a.href=ouvert?'#t-venir':'#'+e.id;
    a.setAttribute('aria-label',`${e.titre}, ${TYPES[e.type][0].toLowerCase()}, ${encours?'en cours, depuis le ':ouvert?'inscriptions ouvertes, date : ':'terminé, '}${long(e.debut)}`);
    const date=e.debut?e.debut.slice(2).split('-').reverse().join('.'):'BIENTÔT';let c=0;
    for(const [classe,texte,n] of [['quand-p',date,8],['nom',e.panneau||e.titre,24],['genre',TYPES[e.type][0],10],['statut',encours?'En cours':ouvert?'Ouvert':'Terminé',8]]){
      const s=el('span',classe),debut=cases.length;s.setAttribute('aria-hidden','true');
      for(const x of texte.toUpperCase().padEnd(n).slice(0,n)){const b=el('b','',calme?x:'');s.append(b);cases.push([b,x,350+l*170+c++*16+Math.random()*260]);}
      a.append(s);
      // le panneau passe à « Complet » ou « Fermé » dès que le compte des places est connu
      if(classe==='statut'&&ouvert&&!encours&&e.inscription==='formulaire'){const maj=()=>{const t=etatDe(e),m=t.clos?'Fermé':t.plein?'Complet':'Ouvert';[...m.toUpperCase().padEnd(n)].forEach((x,i)=>{const k=cases[debut+i];k[1]=x;if(calme||fini)k[0].textContent=x;});a.setAttribute('aria-label',`${e.titre}, ${TYPES[e.type][0].toLowerCase()}, ${t.clos?'inscriptions closes':t.plein?'complet':'inscriptions ouvertes'}, date : ${long(e.debut)}`);};maj();addEventListener('cae:places',maj);}}
    // un lien déjà suivi doit rouvrir l'événement
    a.addEventListener('click',()=>{if(location.hash===a.hash)dispatchEvent(new Event('hashchange'));});
    const li=el('li');li.append(a);liste.append(li);});
  if(calme)return;
  const lettres='ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789',depart=performance.now();
  const tic=setInterval(()=>{const t=performance.now()-depart;let reste=0;
    for(const [b,x,fin] of cases){if(t>=fin)b.textContent=x;else{reste++;if(t>fin-650)b.textContent=lettres[Math.random()*36|0];}}
    if(!reste){fini=true;clearInterval(tic);}},55);
}

// ---------- À venir ----------
function prochains(liste){
  const zone=$('#venir');
  if(!liste.length){zone.append(el('p','chapo','Rien d’annoncé pour l’instant. Les prochaines dates s’afficheront ici.'));return;}
  for(const [e,n] of liste){
    const a=el('article','prochain'),g=el('div'),d=el('div'),dl=el('dl');
    a.dataset.fiche='evenements.aVenir.'+n;
    if(e.exemple)g.append(el('span','exemple','Exemple à remplacer'));
    g.append(el('h3','',e.titre),...e.texte.map(t=>el('p','',t)));
    for(const [k,v] of [['Type',TYPES[e.type][0]],['Date',long(e.debut)],['Heure',e.heure],['Lieu',e.lieu]])dl.append(el('dt','',k),el('dd','',v||'À préciser'));
    if(motPlaces(e)){const p=el('dd'),maj=()=>p.textContent=motPlaces(e);maj();addEventListener('cae:places',maj);dl.append(el('dt','','Places'),p);}
    d.append(dl);
    // inscription : « formulaire » ouvre la carte d'embarquement, une adresse https ouvre HelloAsso ou autre, vide = entrée libre
    d.append(e.inscription?porte(e):el('p','','Entrée libre, sans inscription.'));
    a.append(g,d);zone.append(a);}
}

// ---------- Déjà passés, par année scolaire ----------
let filtre=()=>{};
function carnet(liste){
  const zone=$('#passes'),saisons=new Map();
  for(const [e,n,ou='passes'] of liste){
    const j=jour(e.debut),an=j.getFullYear()-(j.getMonth()<8?1:0);
    if(!saisons.has(an)){const s=el('section','saison');s.append(el('h3','',`Année ${an}-${an+1}`));zone.append(s);saisons.set(an,s);}
    const v=ligneCarnet(e,'img/ev/',TYPES[e.type][0],'evenements.'+ou+'.'+n,!zone.querySelector('.vol'));v.dataset.type=e.type;
    saisons.get(an).append(v);}
  const barre=$('.filtres');
  for(const [k,n] of [['','Tous'],...Object.entries(TYPES).map(([k,v])=>[k,v[1]])]){const b=el('button','',n);b.type='button';b.dataset.type=k;b.onclick=()=>filtre(k);barre.append(b);}
  filtre=k=>{for(const b of barre.children)b.setAttribute('aria-pressed',b.dataset.type===k);
    for(const s of saisons.values()){let n=0;for(const v of s.querySelectorAll('.vol')){v.hidden=!!k&&v.dataset.type!==k;n+=!v.hidden;}s.hidden=!n;}};
  filtre('');
}
