// Page Événements : tout le contenu vient de data/evenements.json (liste « aVenir » et liste « passes »).
Promise.all([fetch('data/evenements.json').then(r=>{if(!r.ok)throw r.status;return r.json();}),typesPrets,
  fetch('data/sport.json').then(r=>r.json()).then(({activites})=>{const a=activites.find(x=>x.id==='simulateur'&&!x.masque&&x.inscription==='formulaire'),j=a?joursOuverts(a):[];return j.length?{titre:a.titre,debut:j[0]}:null;}).catch(()=>null)]).then(([{aVenir,passes},,simu])=>{
  // une fois la date passée, un événement quitte « À venir » tout seul et rejoint « Déjà passés », même si personne ne l'a déplacé en mode admin
  const annonces=visibles(aVenir),reste=annonces.filter(([e])=>!estPasse(e));
  const finis=[...annonces.filter(([e])=>estPasse(e)).map(([e,n])=>[e,n,'aVenir']),...visibles(passes)].sort(([a],[b])=>b.debut.localeCompare(a.debut));
  tableau(reste,finis,simu);prochains(reste);if(simu)simulateur(simu);carnet(finis);
  suivreAncre(()=>{filtre('');deplie(document.getElementById(location.hash.slice(1))?.closest('.saison'));});
}).catch(e=>{console.error(e);$('#passes').append(el('p','','La liste ne s’est pas chargée. Rechargez la page.'));});

// Sur téléphone : trois lignes au panneau, le simulateur avec les prochaines dates, et les années passées repliées
const etroit=matchMedia('(max-width:800px)');

// ---------- Panneau à palettes ----------
function tableau(aVenir,passes,simu){
  const cases=[],liste=$('#tableau');let fini=calme;
  const lignes=[...aVenir.map(([e])=>[e,true]),...(simu&&etroit.matches?[[{...simu,panneau:'Simulateur de vol'},true]]:[]),...passes.map(([e])=>[e,false])].slice(0,etroit.matches?3:6);
  lignes.forEach(([e,ouvert],l)=>{
    const encours=ouvert&&!!e.id&&aCommence(e),a=el('a','ligne '+(ouvert?'ouvert':'passe'));a.href=!e.id?'sport.html#simulateur':ouvert?'#t-venir':'#'+e.id;
    a.setAttribute('aria-label',!e.id?`${e.titre}, réservation ouverte, prochain jour : ${long(e.debut)}`:`${e.titre}, ${typeDe(e)[0].toLowerCase()}, ${encours?'en cours, depuis le ':ouvert?'inscriptions ouvertes, date : ':'terminé, '}${long(e.debut)}`);
    const date=e.debut?e.debut.slice(2).split('-').reverse().join('.'):'BIENTÔT';let c=0;
    for(const [classe,texte,n] of [['quand-p',date,8],['nom',e.panneau||e.titre,24],['genre',typeDe(e)[0],10],['statut',encours?'En cours':ouvert?'Ouvert':'Terminé',8]]){
      const s=el('span',classe),debut=cases.length;s.setAttribute('aria-hidden','true');
      for(const x of texte.toUpperCase().padEnd(n).slice(0,n)){const b=el('b','',calme?x:'');s.append(b);cases.push([b,x,350+l*170+c++*16+Math.random()*260]);}
      a.append(s);
      // le panneau passe à « Complet » ou « Fermé » dès que le compte des places est connu
      if(classe==='statut'&&ouvert&&!encours&&e.inscription==='formulaire'){const maj=()=>{const t=etatDe(e),m=t.clos?'Fermé':t.bientot?'Bientôt':t.plein?'Complet':'Ouvert';[...m.toUpperCase().padEnd(n)].forEach((x,i)=>{const k=cases[debut+i];k[1]=x;if(calme||fini)k[0].textContent=x;});a.setAttribute('aria-label',`${e.titre}, ${typeDe(e)[0].toLowerCase()}, ${t.clos?'inscriptions closes':t.bientot?'inscriptions pas encore ouvertes':t.plein?'complet':'inscriptions ouvertes'}, date : ${long(e.debut)}`);};maj();addEventListener('cae:places',maj);}}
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
  if(!liste.length){zone.append(phrase('rienEvenements',el('p','chapo','Rien d’annoncé pour l’instant. Les prochaines dates s’afficheront ici.')));return;}
  zone.append(...liste.map(([e,n])=>annonce(e,'evenements.aVenir.'+n)));
}

// le simulateur se réserve sur la page Sport : un rappel, sur téléphone seulement
function simulateur(s){const d=el('aside','rappel'),t=el('div'),a=el('a','bouton','Réserver un créneau');a.href='sport.html#simulateur';
  t.append(el('h3','',s.titre),el('p','','Prochains créneaux '+jour(s.debut).toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'})+'.'));d.append(t,a);$('#venir').after(d);}

// ---------- Déjà passés, par année scolaire ----------
let filtre=()=>{},deplie=()=>{};
function carnet(liste){
  const zone=$('#passes'),saisons=new Map();
  for(const [e,n,ou='passes'] of liste){
    const j=jour(e.debut),an=j.getFullYear()-(j.getMonth()<8?1:0);
    if(!saisons.has(an)){const s=el('section','saison');s.dataset.nom=`Année ${an}-${an+1}`;s.append(el('h3','',s.dataset.nom));zone.append(s);saisons.set(an,s);}
    const v=ligneCarnet(e,'img/ev/',typeDe(e)[0],'evenements.'+ou+'.'+n,!zone.querySelector('.vol'));v.dataset.type=e.type;
    saisons.get(an).append(v);}
  const barre=$('.filtres');
  for(const [k,n] of [['','Tous'],...Object.entries(TYPES).filter(([k])=>liste.some(([e])=>e.type===k)).map(([k,v])=>[k,v[1]])]){const b=el('button','',n);b.type='button';b.dataset.type=k;b.onclick=()=>filtre(k);barre.append(b);}
  filtre=k=>{for(const b of barre.children)b.setAttribute('aria-pressed',b.dataset.type===k);
    for(const s of saisons.values()){let n=0;for(const v of s.querySelectorAll('.vol')){v.hidden=!!k&&v.dataset.type!==k;n+=!v.hidden;}s.hidden=!n;
      s.classList.toggle('replie',!k&&s!==zone.firstElementChild);}titres();};
  const titres=()=>{for(const s of saisons.values()){const h=s.querySelector('h3'),n=s.querySelectorAll('.vol:not([hidden])').length;
    if(!etroit.matches){h.textContent=s.dataset.nom;continue;}
    let b=h.querySelector('button');if(!b){b=el('button','',s.dataset.nom);b.type='button';b.append(el('span'));b.onclick=()=>{s.classList.toggle('replie');titres();};h.replaceChildren(b);}
    b.setAttribute('aria-expanded',!s.classList.contains('replie'));b.lastChild.textContent=n+(n>1?' événements':' événement');}};
  deplie=s=>{s?.classList.remove('replie');titres();};etroit.addEventListener('change',titres);
  filtre('');
}
