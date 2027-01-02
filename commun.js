// Commun à Événements et Sport : petits outils, carnet, photo agrandie et carte d’embarquement (inscription).
const $=(s,p=document)=>p.querySelector(s), el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e;};
// une date « 2027-01-28 », ou un créneau « 2027-01-28 14:00-14:30 »
const heures=h=>h.split('-').map(t=>t.replace(/^0/,'').replace(':00','\u00a0h').replace(':','\u00a0h\u00a0')).join(' à ');
const jour=d=>new Date(d.slice(0,10)+'T12:00'), long=d=>d?jour(d).toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long',year:'numeric'})+(d[10]?', '+heures(d.slice(11)):''):'À préciser';
// heure d'une fiche : « 13:00 », « 13:00-17:00 », ou un texte libre. Ouverture et fermeture des inscriptions : « 2027-01-12 » ou « 2027-01-12T18:00 »
const motHeure=h=>/^\d\d:\d\d(-\d\d:\d\d)?$/.test(h||'')?heures(h):h||'', moment=d=>long(d.slice(0,10))+(d[10]?' à '+heures(d.slice(11)):'');
// Photo d'un contenu : « nom » dans le dossier de la page, ou « img/ajouts/nom » si elle vient du mode admin. suf « -p » = vignette
const photoDe=(dossier,nom,suf='')=>(nom.includes('/')?nom:dossier+nom)+suf+'.webp';
// Éléments visibles d'une liste, avec leur rang dans le fichier (le mode admin s'en sert pour les retrouver)
// « masque » : un brouillon. L'adresse ?relire=identifiant le montre à qui on l'envoie, avec un bandeau
const aRelire=new URLSearchParams(location.search).get('relire');
const visibles=l=>(l||[]).map((x,i)=>[x,i]).filter(([x])=>!x.masque||(aRelire&&x.id===aRelire));
// Toutes les activités datées, avec leur rang : une seule liste, data/activites.json. Le type décide de la page.
const SPORT=['vol','stage','formation'],surSport=e=>SPORT.includes(e.type),pageDe=e=>surSport(e)?'sport.html':'evenements.html';
// no-cache : le navigateur demande à chaque page si la liste a changé, sinon une mise à jour peut mettre dix minutes à se voir
const lisActivites=()=>fetch('data/activites.json',{cache:'no-cache'}).then(r=>{if(!r.ok)throw r.status;return r.json();}).then(d=>visibles(d.activites).map(([e,n])=>[surSport(e)?{...e,mot:'Activité'}:e,n]));
// à venir : la plus proche d'abord, les dates à préciser à la fin. Passées : la plus récente d'abord, sans celles qui ont été annulées
const aVenirDe=L=>L.filter(([e])=>!estPasse(e)).sort(([a],[b])=>(a.debut||'9').localeCompare(b.debut||'9')),passeesDe=L=>L.filter(([e])=>estPasse(e)&&e.etat!=='annule').sort(([a],[b])=>b.debut.localeCompare(a.debut));
// résumé d'un texte : son premier paragraphe, sans une fin laissée en suspens (« Au programme : »)
const resume=(e,max=220)=>{let t=((e.texte||[]).find(x=>!x.startsWith('# '))||'').split('\n')[0].trim();if(/:$/.test(t))t=t.replace(/[^.!?]*:$/,'').trim()||t.replace(/\s*:$/,'.');if(t.length>max)t=t.slice(0,max).replace(/\s+\S*$/,'')+'…';return t;};
const calme=matchMedia('(prefers-reduced-motion: reduce)').matches;

// Activité qui revient chaque semaine : « jourSemaine » donne les jours ouverts et leurs créneaux, 0 pour dimanche : {"4":["14:00-14:30"],"5":[]}. Liste vide : une séance sans heure.
// « sansSeance » : dates fermées, ou un seul créneau (« 2027-01-28 14:00-14:30 »)
const creneauxDe=(e,j)=>(e.jourSemaine?.[jour(j).getDay()]||[]).filter(h=>!(e.sansSeance||[]).includes(j+' '+h));
// jours ouverts des six prochaines semaines, ou le suivant s'il est plus loin (le service d'inscription accepte jusqu'à dix semaines)
function joursOuverts(e){const r=[],d=new Date();d.setHours(12,0,0,0);
  for(let k=1;k<=70&&(k<=42||!r.length);k++){d.setDate(d.getDate()+1);const t=iso(d),H=e.jourSemaine[d.getDay()];if(H&&!(e.sansSeance||[]).includes(t)&&(!H.length||creneauxDe(e,t).length))r.push(t);}
  return r;}

// Types d'événements : [au singulier, au pluriel]. Journées vol, stages et formations sont seulement sur la page Sport (data/sport.json), le reste seulement sur Événements.
let TYPES={conference:['Conférence','Conférences'],visite:['Visite','Visites'],voyage:['Voyage','Voyages'],soiree:['Soirée','Soirées'],vol:['Journée vol','Journées vol'],stage:['Stage','Stages'],formation:['Formation','Formations']};

// Réglages du site (data/reglages.json) : service d'inscription, types d'événements, phrases modifiables en mode admin
const reglages=fetch('data/reglages.json',{cache:'no-cache'}).then(r=>r.json());
const typesPrets=reglages.then(r=>{if(r.types?.length)TYPES={...Object.fromEntries(r.types.map(t=>[t.id,[t.nom,t.pluriel||t.nom]])),vol:TYPES.vol,stage:TYPES.stage,formation:TYPES.formation};}).catch(()=>{});
const typeDe=e=>TYPES[e.type]||['Événement','Événements'];
// une phrase du site : le texte d'origine, remplacé par celui des réglages s'il y en a un
const phrase=(cle,n)=>{reglages.then(r=>{const t=r.textes?.[cle];if(t)n.textContent=t;}).catch(()=>{});return n;};

// ---------- Les actus : celles de data/actus.json, et les activités passées, qui s'y ajoutent toutes seules ----------
const quandCourt=d=>d.length<8?jour(d+'-01').toLocaleDateString('fr-FR',{month:'long',year:'numeric'}):jour(d).toLocaleDateString('fr-FR',{day:'numeric',month:'long',year:'numeric'});
// [{e, fiche, lien, genre, theme, une}], la plus récente d'abord ; celle mise en avant passe devant
async function lisNouvelles(){const [L,{actus},{projets}]=await Promise.all([lisActivites(),Site.lis('actus'),Site.lis('projets').catch(()=>({projets:[]})),typesPrets]),act=new Map(L.map(([e])=>[e.id,e])),R=[];
  for(const [e,n] of passeesDe(L))R.push({e,fiche:'activites.activites.'+n,lien:pageDe(e)+'#'+e.id,genre:typeDe(e)[0],theme:surSport(e)?'sport':'evenements'});
  for(const [e,n] of visibles(actus)){if(!e.debut)continue;const p=projets.find(x=>x.id===e.projet&&!x.masque),a=act.get(e.activite);if(e.projet&&!p)continue;
    // une publication se lit sur place ; sinon l'actu mène à son lien, à son activité ou à la page de son projet
    R.push({e,fiche:'actus.actus.'+n,lien:e.post||(a?pageDe(a)+'#'+a.id:p?.page?p.page+'#avancees':''),genre:p?p.nom:a?typeDe(a)[0]:'',brut:!!p,theme:p?'projets':a?(surSport(a)?'sport':'evenements'):'cae',une:e.une});}
  return R.sort((a,b)=>!!b.une-!!a.une||b.e.debut.localeCompare(a.e.debut));}
function carteActu(x,grande){const {e}=x,l=el('li'),t=el('div'),h=el('h3'),post=Site.post(x.lien),video=post&&(e.video||post.video),P=(e.texte||[]).filter(y=>!y.startsWith('# ')),couv=e.couverture||e.photos?.[0]?.image;
  l.dataset.fiche=x.fiche;t.append(el('span','quand',[quandCourt(e.debut),x.brut?x.genre:x.genre.toLowerCase()].filter(Boolean).join(', ')));
  // un lien : toute la case y mène
  if(x.lien){const a=el('a','',e.titre);a.href=x.lien;if(/^https?:/.test(x.lien)){a.target='_blank';a.rel='noopener';}h.append(a);}else h.textContent=e.titre;
  if(post)l.classList.add('post');if(video)l.classList.add('video');t.append(h);
  if(P.length)t.append(...(x.lien?[el('p','court',resume(e))]:P.map(y=>el('p','',y))));
  if(x.lien)t.append(el('span','plus',video?'Voir la vidéo':post?'Lire la publication':/instagram\.|linkedin\.|facebook\./.test(x.lien)?'Voir la page':/^https?:/.test(x.lien)?'En savoir plus':'Lire la suite'));
  if(couv){const im=el('img'),g=photoDe('img/ajouts/',couv);im.alt='';im.loading='lazy';if(!grande)im.onerror=()=>{im.onerror=null;im.src=g;};im.src=grande?g:photoDe('img/ajouts/',couv,'-p');l.append(im);}
  // une publication se reconnaît au sigle du réseau ; sans photo, le sigle prend sa place
  if(post){const s=el('span','sigle');s.innerHTML=video?'<svg viewBox="0 0 24 24" aria-hidden="true" fill="#fff"><path d="M8 5v14l11-7z"/></svg>':Site.sigle(post.reseau);if(!couv){const v=el('div','vignette');v.append(s);l.append(v);}else l.append(s);}
  l.append(t);return l;}

// ---------- Une annonce : description, infos pratiques et inscription ----------
function annonce(e,fiche){
  const a=el('article','prochain'),g=el('div'),d=el('div'),dl=el('dl');a.dataset.fiche=fiche;a.id=e.id;
  if(e.exemple)g.append(el('span','exemple','Exemple à remplacer'));
  g.append(el('h3','',e.titre),...e.texte.map(t=>el('p','',t)));if(e.pieces?.length)g.append(pieces(e));if(e.post)g.append(versPost(e));
  for(const [k,v] of [['Type',typeDe(e)[0]],['Date',e.fin&&e.fin!==e.debut?`Du ${long(e.debut)} au ${long(e.fin)}`:long(e.debut)],['Heure',motHeure(e.heure)],['Lieu',e.lieu]])dl.append(el('dt','',k),el('dd','',v||'À préciser'));
  if(motPlaces(e)){const p=el('dd'),maj=()=>p.textContent=motPlaces(e);maj();addEventListener('cae:places',maj);dl.append(el('dt','','Places'),p);}
  // inscription : « formulaire » ouvre la carte d'embarquement, une adresse https ouvre HelloAsso ou autre, vide = entrée libre
  d.append(dl,e.inscription?porte(e):phrase('libre',el('p','','Entrée libre, sans inscription.')));
  if(!e.exemple){const p=el('p','demander'),q=phrase('question',el('a','','Une question sur cette date ?'));q.href=`contact.html?sujet=question&ev=${encodeURIComponent(e.id)}`;p.append(q);d.append(p);}
  // photo ou affiche : montrée en entier, un clic l'agrandit
  if(e.couverture){const dossier=fiche.startsWith('sport')?'img/sp/':'img/ev/',b=el('button','affiche'),i=el('img');b.type='button';b.setAttribute('aria-label',`Agrandir la photo : ${e.titre}`);i.alt='';i.loading='lazy';i.src=photoDe(dossier,e.couverture);b.append(i);b.onclick=()=>agrandir({titre:e.titre,photos:[{image:e.couverture}]},0,dossier);a.classList.add('illustre');a.append(b);}
  a.append(g,d);if(e.masque)a.prepend(el('p','bandeau','Brouillon à relire : cette fiche n’est pas encore sur le site.'));
  if(e.etat==='annule'||e.etat==='reporte'){a.classList.add(e.etat);const b=el('p','bandeau');b.append(el('b','',e.etat==='annule'?'Annulé':e.debut?'Nouvelle date':'Reporté'),' '+(e.motif||(e.etat==='annule'?'Cette activité n’aura pas lieu.':e.debut?'':'La nouvelle date sera annoncée ici.')));a.prepend(b);}
  return a;}

// ---------- Une ligne du carnet : date, titre, photo ; un clic ouvre la suite et les photos ----------
const petitEcran=matchMedia('(max-width:800px)').matches;
function ligneCarnet(e,dossier,genre,fiche,vedette){
  const v=el('details','vol'),s=el('summary'),q=el('div'),t=el('div'),c=el('img','couv'),mois=e.debut.length<8,j=jour(mois?e.debut+'-01':e.debut);v.id=e.id;v.dataset.fiche=fiche;
  if(mois)q.append(el('span','mois',j.toLocaleDateString('fr-FR',{month:'long',year:'numeric'})));
  else q.append(el('span','jour',j.getDate()+(e.fin?'-'+jour(e.fin).getDate():'')),el('span','mois',j.toLocaleDateString('fr-FR',{month:'long',year:'numeric'})));
  if(genre)t.append(el('span','genre-t',genre));
  t.append(el('h4','',e.titre),el('p','',resume(e,400)),el('span','plus'));
  c.loading='lazy';c.alt='';if(e.couverture){const grande=photoDe(dossier,e.couverture);c.src=grande;
    // téléphone : la vignette suffit ; si elle n'existe pas (photo ajoutée en mode admin), on prend la grande
    if(petitEcran&&!vedette){c.onerror=()=>{c.onerror=null;c.src=grande;};c.src=photoDe(dossier,e.couverture,'-p');}}s.append(q,t,...(e.couverture?[c]:[]));v.append(s);
  // le détail n'est construit qu'à l'ouverture : les photos ne se chargent pas avant
  v.addEventListener('toggle',()=>{if(!v.open||$('.detail',v))return;
    const d=el('div','detail');for(const x of resume(e,400)===e.texte[0]?e.texte.slice(1):e.texte)d.append(x.startsWith('# ')?el('h5','',x.slice(2)):el('p','',x));
    if(e.photos?.length)d.append(vignettes(e,dossier));if(e.pieces?.length)d.append(pieces(e));if(e.post)d.append(versPost(e));v.append(d);});
  return v;
}
// lien vers la publication Instagram ou LinkedIn : elle s'ouvre dans le lecteur (mobile.js)
function versPost(e){const p=Site.post(e.post),a=el('a','vers-post');a.href=e.post;a.target='_blank';a.rel='noopener';if(p)a.innerHTML=Site.sigle(p.reseau,'currentColor');a.append(p?(p.video?'Voir la vidéo ':'Lire la publication ')+p.reseau:'Voir la publication');return a;}
// pièces jointes : PDF ou image, à ouvrir dans un nouvel onglet
function pieces(e){const u=el('ul','pieces');u.append(...e.pieces.map(p=>{const l=el('li'),a=el('a','',p.nom);a.href=p.fichier;a.target='_blank';a.rel='noopener';a.append(el('span','',/\.pdf$/.test(p.fichier)?'PDF':'Image'));l.append(a);return l;}));return u;}
function vignettes(e,dossier){
  const p=el('div','photos');
  e.photos.forEach((f,i)=>{const b=el('button'),m=el('img');b.type='button';m.src=photoDe(dossier,f.image,'-p');m.alt=f.affiche?`Affiche, ${e.titre}`:`${e.titre}, photo ${i+1}`;b.append(m);b.onclick=()=>agrandir(e,i,dossier);p.append(b);});
  return p;
}
// un lien #identifiant ouvre la ligne correspondante
function suivreAncre(avant){const vise=()=>{const d=document.getElementById(location.hash.slice(1));if(d?.matches('.vol')){avant?.();d.open=true;}d?.scrollIntoView();};addEventListener('hashchange',vise);if(location.hash)vise();}

// ---------- Photo agrandie ----------
document.body.insertAdjacentHTML('beforeend',`<dialog id="carte" aria-labelledby="carte-titre">
  <form>
    <div class="billet">
      <div class="haut"><h2 id="carte-titre">Carte d’embarquement</h2><button type="button" class="fermer" aria-label="Fermer">×</button></div>
      <p class="quoi"></p>
      <p class="demo" hidden>Démonstration : rien n’est envoyé ni enregistré.</p>
      <p class="etape" tabindex="-1" hidden></p>
      <div class="champs">
        <fieldset class="large jours" data-creneau hidden><legend data-t="choixJour">Choisissez votre jour</legend><div></div></fieldset>
        <fieldset class="large creneaux" data-horaires hidden><legend data-t="choixCreneau">Choisissez votre créneau</legend><div></div></fieldset>
        <h3 class="large" data-t="passager">Le passager</h3>
        <label>Prénom<input name="prenom" autocomplete="given-name" autocapitalize="words" enterkeyhint="next" required></label>
        <label>Nom<input name="nom" autocomplete="family-name" autocapitalize="words" enterkeyhint="next" required></label>
        <label>Numéro étudiant<input name="numero" autocomplete="off" autocapitalize="characters" spellcheck="false" enterkeyhint="next" maxlength="15" pattern="[A-Za-z0-9\\-]{3,15}" title="Des chiffres et des lettres, sans espace" required></label>
        <label>E-mail ESTACA<input name="mail" type="email" autocomplete="email" autocapitalize="none" spellcheck="false" enterkeyhint="done" required></label>
        <label class="piege" aria-hidden="true">Ne pas remplir<input name="site" tabindex="-1" autocomplete="off"></label>
        <label class="large coche" data-adherent hidden><input type="checkbox" name="adherent" value="Oui"><span><span data-t="adherent">Je suis adhérent du CAE cette année</span><small data-t="adherentNote">Cette activité est réservée aux adhérents.</small></span></label>
        <h3 class="large" data-reste data-t="reste" hidden>Avant d’embarquer</h3>
        <div class="large" data-questions></div>
        <p class="large ensuite" hidden></p>
      </div>
      <p class="retour" role="status" tabindex="-1"></p>
      <p class="suite" hidden></p>
      <a class="agenda" target="_blank" rel="noopener" hidden data-t="agenda">Ajouter à mon agenda</a>
      <button class="valider">S’inscrire</button>
      <p class="mention">Le CAE utilise ces informations uniquement pour organiser l’activité et les efface trois mois après<span data-docs hidden> (les documents, un mois après)</span>. Pour les corriger ou les supprimer : <a href="mailto:cercleaero@estaca.eu">cercleaero@estaca.eu</a>.</p>
    </div>
    <div class="fente"><div class="pass" aria-hidden="true">
      <div class="date"><span data-s="haut"></span><b data-s="gros"></b><span data-s="bas"></span><strong data-s="heure"></strong></div>
      <div class="vol-infos"><img src="img/logo-blanc.png" alt="">
        <dl><div class="nom"><dt data-t="billetNom">Passager</dt><dd data-s="nom"></dd></div><div><dt data-s="mot"></dt><dd data-s="titre"></dd></div><div><dt data-t="billetLieu">Lieu</dt><dd data-s="lieu"></dd></div></dl>
        <i class="barres"></i></div>
    </div></div>
  </form>
</dialog>

<dialog id="photo" aria-label="Photo agrandie"><img alt=""><p></p><div><button type="button" data-pas="-1">Précédente</button><button type="button" data-pas="0">Fermer</button><button type="button" data-pas="1">Suivante</button></div></dialog>`);
const vue=$('#photo');let suite=null,rang=0;
const grandeDe=f=>suite.brut?f.image:photoDe(suite.dossier,f.image);   // « brut » : adresse complète, donnée par la galerie
function montre(){const f=suite.photos[rang],i=$('img',vue);i.src=grandeDe(f);i.alt=suite.titre;$('p',vue).textContent=suite.titre+(suite.photos.length>1?`, ${rang+1} sur ${suite.photos.length}`:'');
  if(suite.photos.length>1)new Image().src=grandeDe(suite.photos[(rang+1)%suite.photos.length]);}   // la suivante est déjà prête
function agrandir(e,i,dossier){suite={...e,dossier};rang=i;montre();vue.showModal();for(const b of vue.querySelectorAll('[data-pas="1"],[data-pas="-1"]'))b.hidden=e.photos.length<2;}
const pas=n=>{rang=(rang+n+suite.photos.length)%suite.photos.length;montre();};
vue.addEventListener('click',e=>{const p=e.target.dataset?.pas;if(p==='0'||e.target===vue)vue.close();else if(p)pas(+p);});
balayage(vue,n=>{if(suite.photos.length>1)pas(n);});
vue.addEventListener('keydown',e=>{if(e.key==='ArrowRight')pas(1);if(e.key==='ArrowLeft')pas(-1);});

// ---------- Places : le service d'inscription (adresse dans data/reglages.json) tient le compte ----------
// « demo » (version test, avant le branchement de Google) : le formulaire répond, mais rien ne sort de cette page
async function appel(corps){const {inscriptions}=await reglages;if(inscriptions==='demo')return corps.action==='places'?{}:{etat:'confirme',demo:true};
  const d=await (await fetch(inscriptions,{method:'POST',body:JSON.stringify(corps)})).json();if(d.erreur)throw Object.assign(new Error(d.erreur),{clair:true});return d;}
// beaucoup de monde à la même seconde : Google refuse parfois un appel. On réessaie tout seul ; la place garde son rang
async function insiste(corps){for(let n=0;;n++)try{return await appel(corps);}catch(e){if(n>3||e.clair&&!/Réessayez\.$/.test(e.message)||e.clair&&/Trop de/.test(e.message))throw e;await new Promise(o=>setTimeout(o,800*(n+1)+Math.random()*1500));}}
let comptes=null;                                        // {« id|date » : [inscrits, en attente]}, ou null tant qu'on ne sait pas
const compter=()=>appel({action:'places'}).then(c=>{comptes=c;dispatchEvent(new Event('cae:places'));}).catch(e=>console.error(e));
// adresse vide dans data/reglages.json : pas encore de service, on s'inscrit par e-mail
let demo=false,parMail=false,domaines=["estaca.eu"];reglages.then(r=>{if(r.domaines?.length)domaines=r.domaines;demo=r.inscriptions==='demo';if(r.inscriptions)compter();else{parMail=true;dispatchEvent(new Event('cae:places'));}});
const courrier=e=>`mailto:cercleaero@estaca.eu?subject=${encodeURIComponent('Inscription : '+e.titre)}&body=${encodeURIComponent(`Bonjour,\n\nJe souhaite m’inscrire : ${e.titre}.\n${e.jours?'Jour souhaité :':'Date : '+long(e.debut)}\n\nNom :\nPrénom :\nNuméro étudiant :\nE-mail ESTACA :\n${e.adherents?'Adhérent du CAE (oui ou non) :\n':''}${(e.questions||[]).map(q=>q.q+(q.t==='fichier'?' : à joindre à cet e-mail':' :')+'\n').join('')}`)}`;
const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
// Un événement est passé à son heure de fin, ou le lendemain de son dernier jour s'il n'en a pas
// L'heure est celle de Paris. Une date sans heure compte jusqu'au soir.
const maintenant=()=>new Date().toLocaleString('sv-SE',{timeZone:'Europe/Paris'}).slice(0,16).replace(' ','T');
const fini=(d,m=maintenant())=>!!d&&(d.length>10?m>=d:m.slice(0,d.length)>d);
const bornes=e=>/^\d\d:\d\d/.test(e.heure||'')?e.heure.split('-'):[];
const debutDe=e=>e.debut&&e.debut+(bornes(e)[0]?'T'+bornes(e)[0]:'');
const estPasse=e=>{const f=e.fin||e.debut,h=bornes(e)[1];return fini(f&&f+(h?'T'+h:''));};
const aCommence=e=>fini(debutDe(e));
// État d'un événement, ou d'une séance s'il y en a chaque semaine
function etatDe(e,date=e.debut||''){
  const m=maintenant(),n=/^\d+$/.test(e.places??'')?+e.places:null,[pris,attente]=comptes?.[e.id+'|'+date]||[0,0];
  return{clos:fini(e.limite,m)||fini(debutDe(e),m),bientot:!!e.ouverture&&!fini(e.ouverture.length>10?e.ouverture:e.ouverture+'T00:00',m),n,su:!!comptes,reste:n===null?null:Math.max(0,n-pris),plein:n!==null&&!!comptes&&pris>=n,attente};}
const pl=n=>`${n} place${n>1?'s':''}`;
// l'étape où en est une activité : la même partout (panneau, accueil, fiche, mode admin)
function statutDe(e){if(e.etat==='annule')return'annule';if(estPasse(e))return'passe';if(e.etat==='reporte'&&!e.debut)return'reporte';if(aCommence(e))return'encours';if(!e.inscription)return'libre';const s=etatDe(e);return s.bientot?'bientot':s.clos?'ferme':s.plein?'complet':'ouvert';}
const STATUTS={annule:'Annulé',passe:'Terminé',reporte:'Reporté',encours:'En cours',libre:'Libre',bientot:'Bientôt',ferme:'Fermé',complet:'Complet',ouvert:'Ouvert'};
// la même chose en une phrase
const phraseStatut=e=>({annule:'Annulé',reporte:'Reporté, nouvelle date à venir',encours:'En cours',libre:'Entrée libre',bientot:e.ouverture?'Inscriptions le '+jour(e.ouverture).toLocaleDateString('fr-FR',{day:'numeric',month:'long'})+(e.ouverture[10]?' à '+heures(e.ouverture.slice(11)):''):'',ferme:'Inscriptions closes',complet:e.attente?'Complet, liste d’attente ouverte':'Complet',ouvert:'Inscriptions ouvertes'}[statutDe(e)]||'');
function motPlaces(e){if(e.etat)return '';if(e.inscription!=='formulaire')return e.places?String(e.places):'';const s=etatDe(e);
  return s.n===null?'Sans limite':!s.su||s.clos?pl(s.n):s.plein?`Complet (${pl(s.n)})`:`${s.reste} sur ${s.n} encore libre${s.reste>1?'s':''}`;}
// Bouton d'inscription, redessiné quand le compte des places change
function porte(e,mot='S’inscrire'){
  let attend;const z=el('div','porte'),dessine=()=>{z.replaceChildren();clearTimeout(attend);
    const s=etatDe(e);if(e.etat==='annule')return;if(e.etat==='reporte'&&!e.debut){z.append(el('p','etat','Les inscriptions reprendront avec la nouvelle date.'));return;}if(s.clos){z.append(el('p','etat','Inscriptions closes.'));return;}
    // la page restée ouverte montre le bouton à l'heure dite
    if(s.bientot){z.append(el('p','etat',`Les inscriptions ouvrent le ${moment(e.ouverture)}.`));attend=setTimeout(dessine,Math.max(250,Math.min(10000,Date.parse((e.ouverture+'T00:00').slice(0,16))-Date.now()+100)));if(e.inscription==='formulaire'&&!parMail&&!e.masque)z.append(previensMoi(e));return;}
    const regles=[e.adherents&&'Réservé aux adhérents du CAE.',e.limite&&`Inscriptions jusqu’au ${moment(e.limite)}.`].filter(Boolean);
    if(/^https:/.test(e.inscription)){const b=el('a','bouton',mot==='S’inscrire'&&/helloasso\.com/.test(e.inscription)?'S’inscrire sur HelloAsso':mot);b.href=e.inscription;b.target='_blank';b.rel='noopener';z.append(b);if(regles.length)z.append(el('p','etat',regles.join(' ')));return;}
    if(parMail){const b=el('a','bouton',mot);b.href=courrier(e);z.append(b,el('p','etat',['L’inscription se fait par e-mail.',...regles].join(' ')));return;}
    const plein=s.plein&&!e.jours;if(plein&&!e.attente){z.append(phrase('complet',el('p','etat','C’est complet.')));return;}
    const b=el('button','bouton',plein?'Rejoindre la liste d’attente':mot);b.type='button';b.onclick=()=>embarquer(e);z.append(b);
    const notes=[plein&&(s.attente?`C’est complet, ${s.attente} personne${s.attente>1?'s':''} en attente.`:'C’est complet pour l’instant.'),...regles].filter(Boolean);
    if(notes.length)z.append(el('p','etat',notes.join(' ')));};
  dessine();addEventListener('cae:places',dessine);return z;}

// « Me prévenir » : l'adresse part au service d'inscription, qui écrit une seule fois, la veille de l'ouverture
const alertesFaites=new Set();
function previensMoi(e){const z=el('div','alerte');if(alertesFaites.has(e.id)){z.append(el('p','etat','C’est noté : vous recevrez un e-mail avant l’ouverture.'));return z;}
  const b=el('button','lien','Me prévenir par e-mail');b.type='button';z.append(b);
  b.onclick=()=>{const f=el('form'),l=el('label','','Votre e-mail ESTACA'),i=el('input'),o=el('button','bouton','Me prévenir'),r=el('p','etat');r.setAttribute('role','status');i.type='email';i.required=true;i.autocomplete='email';i.name='mail';l.append(i);f.append(l,o,r);
    f.onsubmit=async ev=>{ev.preventDefault();if(!mailEcole(i.value)){r.textContent='Utilisez votre adresse de l’école, en @'+domaines.join(' ou @')+'.';i.focus();return;}o.disabled=true;r.textContent='Un instant…';
      try{await appel({action:'alerter',ev:e.id,mail:i.value});alertesFaites.add(e.id);z.replaceChildren(el('p','etat','C’est noté : vous recevrez un e-mail avant l’ouverture.'));}catch(x){r.textContent=x.clair&&x.message!=='Demande inconnue.'?x.message:'Cela n’a pas marché. Réessayez plus tard.';o.disabled=false;}};
    b.replaceWith(f);i.focus();};
  return z;}

// ---------- Inscription ----------
phrase('carte',$('#carte-titre'));
// textes de la carte et du billet, modifiables en mode admin (Billets et e-mails)
let dits={};const mot=(cle,origine)=>dits[cle]||origine;
reglages.then(r=>{dits=r.textes||{};for(const n of document.querySelectorAll('#carte [data-t]'))if(dits[n.dataset.t])n.textContent=dits[n.dataset.t];if(dits.mention)$('#carte .mention').textContent=dits.mention;}).catch(()=>{});
const carte=$('#carte'),form=$('form',carte),sur=k=>$(`[data-s=${k}]`,carte),retour=$('.retour',carte),valider=$('.valider',carte);let choix=null,occupe=false;
const dit=(t,mal)=>{retour.textContent=t;retour.classList.toggle('mal',!!mal);};
// date choisie, avec l'heure si l'activité a des créneaux : « 2027-01-28 14:00-14:30 » ; vide tant que le choix n'est pas complet
const coche=n=>form.querySelector(`[name=${n}]:checked`)?.value||'';
function creneauChoisi(){const j=coche('creneau'),h=coche('horaire');return !j||!creneauxDe(choix,j).length?j:h?j+' '+h:'';}
// le code-barres est un dessin : il change avec ce qu'on tape
function barres(t){let n=7,x=0;const L=[];for(let i=0;x<100;i++){n=(n*31+(t.charCodeAt(i%(t.length||1))||7)+i)>>>0;const l=.5+(n>>3)%4*.42,v=.5+(n>>7)%3*.42;L.push(`currentColor ${x.toFixed(2)}% ${(x+l).toFixed(2)}%`,`transparent ${(x+l).toFixed(2)}% ${(x+l+v).toFixed(2)}%`);x+=l+v;}return `linear-gradient(90deg,${L.join()})`;}
// la carte suit la saisie : grande date (ou rang sur la liste d'attente), passager, vol
function dessinePass(rang){const d=choix.jours?creneauChoisi()||coche('creneau'):choix.debut||'',nom=`${form.prenom.value} ${form.nom.value}`.trim(),dit=o=>jour(d).toLocaleDateString('fr-FR',o);
  const [haut,gros,bas]=rang?['Votre rang',rang+(rang>1?'e':'er'),'sur la liste']:d?[dit({weekday:'long'}),jour(d).getDate(),dit({month:'long',year:'numeric'})]:['Date','?',choix.jours?'à choisir':'à préciser'];
  sur('haut').textContent=haut;sur('gros').textContent=gros;sur('bas').textContent=bas;sur('heure').textContent=rang?(d?long(d):''):d[10]?heures(d.slice(11)):d&&motHeure(choix.heure)||'';
  sur('nom').textContent=nom||mot('billetVide','Votre nom');sur('nom').classList.toggle('attend',!nom);sur('titre').textContent=choix.titre;sur('mot').textContent=choix.mot==='Activité'?mot('billetActivite','Activité'):mot('billetEvenement','Événement');sur('lieu').textContent=choix.lieu||'À préciser';
  $('.barres',carte).style.backgroundImage=barres(nom+d+choix.titre+form.numero.value);}
// même lien que dans l'e-mail de confirmation : ouvre l'agenda Outlook, sur le créneau ou sur la journée
function lienAgenda(d){const j=d.slice(0,10),b=bornes(choix),h=d[10]?d.slice(11).split('-'):b[1]?b:null,z=choix.fin||j,l=new Date(z+'T12:00');l.setDate(l.getDate()+1);
  return 'https://outlook.office.com/calendar/deeplink/compose?'+new URLSearchParams({path:'/calendar/action/compose',rru:'addevent',...(h?{startdt:`${j}T${h[0]}:00`,enddt:`${d[10]?j:z}T${h[1]}:00`}:{allday:'true',startdt:j,enddt:iso(l)}),subject:'CAE : '+choix.titre+(!h&&choix.heure?` (${motHeure(choix.heure)})`:''),location:choix.lieu||''}).toString().replace(/\+/g,'%20');}
// une case par jour ouvert, avec les places qui restent
function dessineJours(){const z=$('[data-creneau]',carte),pris=coche('creneau');z.hidden=!choix.jours;
  $('div',z).replaceChildren(...(choix.jours||[]).map(j=>{const H=creneauxDe(choix,j),S=(H.length?H.map(h=>j+' '+h):[j]).map(k=>etatDe(choix,k)),n=S.every(s=>s.su&&s.n!==null)?S.reduce((t,s)=>t+s.reste,0):null,ferme=n===0&&!choix.attente,l=el('label'),r=el('input'),d=o=>jour(j).toLocaleDateString('fr-FR',o);
    r.type='radio';r.name='creneau';r.value=j;r.required=true;r.disabled=ferme;r.checked=j===pris&&!ferme;l.append(r,el('span','',d({weekday:'long'})),el('b','',jour(j).getDate()),el('span','',d({month:'long'})),el('small','',n===null?'':n?pl(n):choix.attente?'Liste d’attente':'Complet'));return l;}));}
// les places restantes de chaque créneau, redessinées quand le compte change
function dessineHoraires(){const j=coche('creneau'),z=$('[data-horaires]',carte),pris=coche('horaire'),H=j?creneauxDe(choix,j):[];z.hidden=!H.length;
  $('div',z).replaceChildren(...H.map(h=>{const s=etatDe(choix,j+' '+h),l=el('label'),r=el('input'),ferme=s.plein&&!choix.attente;r.type='radio';r.name='horaire';r.value=h;r.required=true;r.disabled=ferme;r.checked=h===pris&&!ferme;
    l.append(r,el('span','',heures(h)),el('small','',s.n===null||!s.su?'':s.plein?(choix.attente?'Liste d’attente':'Complet'):pl(s.reste)));return l;}));}
addEventListener('cae:places',()=>{if(carte.open&&choix?.jours&&!form.matches('.valide,.envoyee,.questions')){const ou=document.activeElement?.closest('#carte [type=radio]');dessineJours();dessineHoraires();if(ou)$(`[name=${ou.name}][value="${ou.value}"]`,carte)?.focus();libelle();}});
// Questions de la fiche : {id,q,t,facultatif,choix,si:{q,r}}. « si » : posée seulement si la question q a reçu une des réponses r.
const CHOIX_Q=q=>q.t==='ouinon'?['Oui','Non']:q.choix||[], zoneQ=id=>$(`[data-q="${id}"]`,carte);
function dessineQuestion(q){
  const z=el('fieldset','q-'+q.t),n='q_'+q.id,nom=q.q+(q.facultatif?' (facultatif)':'');z.dataset.q=q.id;if(q.si)z.classList.add('liee');
  if(['ouinon','choix','cases'].includes(q.t)){z.append(el('legend','',nom));const g=el('div','options');
    g.append(...CHOIX_Q(q).map(v=>{const l=el('label'),i=el('input');i.type=q.t==='cases'?'checkbox':'radio';i.name=n;i.value=v;i.required=q.t!=='cases'&&!q.facultatif;l.append(i,el('span','',v));return l;}));z.append(g);return z;}
  const l=el('label',q.t==='fichier'?'fichier':'case'),i=el(q.t==='long'?'textarea':'input');i.name=n;i.required=!q.facultatif;
  if(q.t==='fichier'){const t=el('span','',nom),p=el('small','','PDF ou photo, 5 Mo max'),b=el('i','','Choisir');i.type='file';i.accept='application/pdf,image/jpeg,image/png';
    i.onchange=()=>{const x=i.files[0];l.classList.toggle('plein',!!x);p.textContent=x?x.name:'PDF ou photo, 5 Mo max';b.textContent=x?'Changer':'Choisir';};t.append(p);l.append(i,t,b);}
  else{if(q.t==='date')i.type='date';if(q.t==='nombre'){i.type='number';i.inputMode='decimal';i.step='any';}if(q.t==='long')i.rows=3;if(q.t!=='date')i.autocomplete='off';i.maxLength=q.t==='long'?1000:200;l.append(nom,i);}
  z.append(l);return z;}
const reponsesDe=q=>{const z=zoneQ(q.id),i=[...z.querySelectorAll('input,textarea')];return ['ouinon','choix','cases'].includes(q.t)?i.filter(x=>x.checked).map(x=>x.value):q.t==='fichier'?[...i[0].files]:[i[0].value.trim()].filter(Boolean);};
// une question cachée est désactivée : le navigateur ne la réclame pas et elle ne part pas
function suitQuestions(){const vu={};for(const q of choix.questions||[]){const z=zoneQ(q.id),oui=!q.si||(vu[q.si.q]||[]).some(v=>q.si.r.includes(v));z.hidden=z.disabled=!oui;if(oui)vu[q.id]=reponsesDe(q);
    if(q.t==='cases')$('input',z).setCustomValidity(oui&&!q.facultatif&&!vu[q.id].length?'Cochez au moins une réponse.':'');}return vu;}
function libelle(){if(form.matches('.questions'))return;const date=choix.jours?creneauChoisi():undefined,plein=(!choix.jours||date)&&etatDe(choix,date).plein;valider.textContent=plein&&choix.attente?'Rejoindre la liste d’attente':choix.bouton||mot('envoyer','S’inscrire');dessinePass();}
// la carte, remise à zéro pour une activité
function prepare(e){choix=e;pose=null;form.reset();form.noValidate=false;form.mail.setCustomValidity('');form.classList.remove('valide','en-attente','a-valider','envoyee','questions');for(const i of form.querySelectorAll('.champs input'))i.disabled=false;
  $('[data-questions]',carte).replaceChildren();$('[data-docs]',carte).hidden=$('[data-reste]',carte).hidden=$('.etape',carte).hidden=$('.ensuite',carte).hidden=true;
  $('.pass',carte).setAttribute('aria-hidden','true');$('.agenda',carte).hidden=true;$('.suite',carte).hidden=true;$('.demo',carte).hidden=!e.apercu&&!demo;$('.demo',carte).textContent=(e.apercu?'Aperçu':'Démonstration')+' : rien n’est envoyé ni enregistré.';dit('');valider.disabled=false;
  $('.quoi',carte).textContent=e.titre+(e.jours||!e.debut?'':`, ${long(e.debut)}${e.debut[10]?', '+heures(e.debut.slice(11)):e.heure?', '+motHeure(e.heure):''}`);}
// Deuxième étape : la place est prise, on répond aux questions de la fiche. envoie(reponses, docs) rend la réponse du service
let pose=null;
function demandeReponses(r,bouton,note,envoie){pose=envoie;form.noValidate=false;form.classList.add('questions');for(const i of form.querySelectorAll('.champs input'))i.disabled=true;
  $('[data-questions]',carte).replaceChildren(...choix.questions.map(dessineQuestion));suitQuestions();$('.ensuite',carte).hidden=true;$('[data-reste]',carte).hidden=false;$('[data-docs]',carte).hidden=!choix.questions.some(q=>q.t==='fichier');
  const t=$('.etape',carte);t.textContent=(r.etat==='attente'?`Votre rang est gardé : ${r.rang}${r.rang>1?'e':'er'} sur la liste d’attente.`:'Votre place est prise.')+' Prenez votre temps pour répondre.';t.hidden=false;
  $('.suite',carte).textContent=note;$('.suite',carte).hidden=!note;dit('');valider.textContent=bouton;dessinePass(r.etat==='attente'?r.rang:0);carte.scrollTop=0;t.focus({preventScroll:true});}
function embarquer(e){
  if(parMail&&!e.apercu){location.href=courrier(e);return;}
  prepare(e);  dessineJours();dessineHoraires();if(e.jours)compter();      // places à jour à l'ouverture
  $('[data-adherent]',carte).hidden=!e.adherents;form.adherent.required=!!e.adherents;
  // les questions viennent après, une fois la place prise : personne ne perd de temps à cause d'elles
  const n=e.questions?.length,s=$('.ensuite',carte);s.hidden=!n;s.textContent=n>1?'Quelques questions suivront, une fois votre place prise.':'Une question suivra, une fois votre place prise.';form.noValidate=!!e.apercu;
  libelle();
  carte.showModal();carte.scrollTop=0;if(!telephone)(form.querySelector('[name=creneau]:enabled')||form.prenom).focus();      // sur téléphone, le clavier cacherait la carte dès l'ouverture
}
form.addEventListener('input',ev=>{if(ev.target.name==='creneau')dessineHoraires();if(ev.target.closest('[data-questions]'))suitQuestions();if(!occupe)dit('');libelle();});
// l'adresse doit être celle de l'école (domaines réglés dans data/reglages.json) ; le service d'inscription le vérifie aussi
const mailEcole=m=>domaines.some(d=>m.trim().toLowerCase().endsWith('@'+d));
form.mail.addEventListener('input',()=>form.mail.setCustomValidity(!form.mail.value||mailEcole(form.mail.value)?'':'Utilisez votre adresse de l’école, en @'+domaines.join(' ou @')+'.'));
// Document joint : une photo est réduite et convertie, un PDF part tel quel
async function piece(f,nom){
  const trop=()=>Object.assign(new Error(`« ${nom} » dépasse 5 Mo. Choisissez un fichier plus léger.`),{clair:true});let b=f;
  if(f.type!=='application/pdf'){let i;try{i=await createImageBitmap(f);}catch{throw Object.assign(new Error(`« ${nom} » : choisissez un PDF ou une photo JPEG ou PNG.`),{clair:true});}
    const k=Math.min(1,2200/Math.max(i.width,i.height)),t=document.createElement('canvas');t.width=Math.round(i.width*k);t.height=Math.round(i.height*k);const x=t.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,t.width,t.height);x.drawImage(i,0,0,t.width,t.height);b=await new Promise(o=>t.toBlob(o,'image/jpeg',.85));}
  if(b.size>5e6)throw trop();
  return new Promise((o,n)=>{const r=new FileReader();r.onload=()=>o({nom,contenu:r.result.split(',')[1]});r.onerror=n;r.readAsDataURL(b);});}
form.addEventListener('submit',async ev=>{ev.preventDefault();if(occupe)return;if(form.matches('.valide,.envoyee')){carte.close();return;}
  occupe=true;valider.disabled=true;dit('Envoi en cours…');const f=form;
  try{if(!pose){const r=choix.apercu?{etat:'confirme'}:await insiste({action:'inscrire',etapes:true,ev:choix.id,creneau:creneauChoisi(),prenom:f.prenom.value,nom:f.nom.value,numero:f.numero.value,mail:f.mail.value,adherent:f.adherent.checked?'Oui':'',site:f.site.value});
      if(!choix.questions?.length||!(r.suite||choix.apercu||r.demo)){termine(r);return;}
      demandeReponses(r,'Envoyer mes réponses',r.valider?`Vous pouvez aussi fermer et répondre plus tard, depuis l’e-mail envoyé à ${f.mail.value}, jusqu’au ${moment(r.valider)}.`:'',async(reponses,docs)=>r.suite?insiste({action:'repondre',cle:r.suite,reponses,docs}):r);return;}
    const docs=[],reponses={},vu=suitQuestions();for(const q of choix.questions||[]){const v=vu[q.id];if(!v?.length)continue;if(q.t==='fichier')docs.push({...await piece(v[0],q.q),q:q.id});else reponses[q.id]=q.t==='cases'?v:v[0];}
    termine(await pose(reponses,docs));
  }catch(e){dit(e.clair?e.message:pose?'Vos réponses ne sont pas parties. Votre place reste prise. Vérifiez votre connexion, puis réessayez.':'L’inscription n’est pas partie. Vérifiez votre connexion, puis réessayez.',true);}
  finally{occupe=false;valider.disabled=false;compter();}});
// le dernier écran : place à confirmer, réservée ou en attente
function termine(r){const f=form,mail=choix.apercu?' C’est un aperçu : rien n’a été enregistré.':r.demo?' C’est une démonstration : aucune inscription n’a été enregistrée.':r.mail?' '+mot('okMail','Vous recevez un e-mail de confirmation.'):'';
    f.classList.remove('questions');$('.etape',carte).hidden=true;const aValider=r.valider&&!choix.apercu;form.classList.toggle('a-valider',!!aValider);
    dit(aValider?`${r.etat==='attente'?`C’est complet : vous êtes en position ${r.rang} sur la liste d’attente.`:'Votre place est prise.'} ${mot('okValider','Dernière étape : confirmez-la depuis l’e-mail que nous vous envoyons.')} Vous avez jusqu’au ${moment(r.valider)}.`:r.etat==='attente'?`${r.deja?'Cette adresse est déjà sur la liste d’attente':mot('okAttente','C’est complet, vous êtes sur la liste d’attente')}, en position ${r.rang}.${mail}`:(r.deja?'Cette adresse est déjà inscrite. ':'')+mot('ok','Votre place est réservée.')+(r.deja?'':mail));
    $('.suite',carte).textContent=aValider?`L’e-mail arrive en quelques minutes à ${f.mail.value}. Rien reçu\u00a0? Regardez dans les indésirables, ou refaites l’inscription\u00a0: vous gardez votre ${r.etat==='attente'?'rang':'place'}.`:choix.message||'';$('.suite',carte).hidden=!aValider&&(!choix.message||r.etat==='attente');
    const d=choix.jours?creneauChoisi():choix.debut||'',ag=$('.agenda',carte);dessinePass(r.etat==='attente'?r.rang:0);if(!aValider)$('.pass',carte).removeAttribute('aria-hidden');ag.hidden=!d||aValider||r.etat==='attente';if(!ag.hidden)ag.href=lienAgenda(d);
    f.classList.toggle('en-attente',r.etat==='attente');f.classList.toggle('valide',!aValider);if(aValider)f.classList.add('envoyee');valider.textContent='Fermer';carte.scrollTop=0;retour.focus({preventScroll:true});}
$('.fermer',carte).onclick=()=>carte.close();
carte.addEventListener('click',e=>{if(e.target===carte)carte.close();});

// ---------- Liens des e-mails : ?valider=identifiant (confirmer sa place) et ?annuler=identifiant (la libérer) ----------
// ici et pas sur une page Google : Google refuse ses pages à qui a plusieurs comptes ouverts. Toujours un clic de plus : certaines messageries ouvrent les liens toutes seules
{const veut=new URLSearchParams(location.search),valide=veut.get('valider'),id=valide||veut.get('annuler');
if(/^[0-9a-f]{32}$/.test(id||'')){
  document.body.insertAdjacentHTML('beforeend','<dialog id="annuler" aria-labelledby="annuler-titre"><div class="billet"><div class="haut"><h2 id="annuler-titre">Votre inscription</h2><button type="button" class="fermer" aria-label="Fermer">×</button></div><p class="quoi" hidden></p><p class="retour" role="status">Un instant…</p><button type="button" class="valider" hidden></button></div></dialog>');
  const d=$('#annuler'),titre=$('h2',d),quoi=$('.quoi',d),mot=$('.retour',d),b=$('.valider',d),dire=(t,mal)=>{mot.textContent=t;mot.classList.toggle('mal',!!mal);},fin=(t,x)=>{titre.textContent=t;dire(x);b.hidden=true;};
  const demande=async(oui)=>{b.disabled=true;
    try{const r=await appel({action:valide?'valider':'annuler',id,...(oui&&{oui})}),attente=r.etat==='attente';if(r.titre){quoi.textContent=r.titre+(r.creneau?`, ${long(r.creneau)}`:'');quoi.hidden=false;}
      const bouton=t=>{b.textContent=t;b.onclick=()=>{dire('Un instant…');demande(true);};b.hidden=false;};
      if(valide){
        if(!r.titre)fin('Cette place n’est plus gardée','Le délai est passé, ou l’inscription a été retirée. Vous pouvez vous inscrire de nouveau sur cette page.');
        else if(r.fait||r.deja){fin(attente?'Vous êtes sur la liste d’attente':'Votre place est confirmée',attente?`Vous êtes en position ${r.rang}. Si une place se libère, vous recevez un e-mail.`:r.deja?'Votre billet vous a déjà été envoyé par e-mail.':'Votre billet arrive par e-mail dans quelques minutes.');compter();}
        // pas encore répondu aux questions : la carte s'ouvre dessus, et les envoyer confirme la place
        else if(r.questions){d.close();prepare({titre:r.titre,debut:r.creneau,heure:r.heure,lieu:r.lieu,questions:r.questions,message:r.message,mot:r.sport?'Activité':''});form.prenom.value=r.prenom;form.nom.value=r.nom;
          demandeReponses(r,attente?'Confirmer mon rang':'Confirmer ma place',`À envoyer avant le ${moment(r.attend)}.`,(reponses,docs)=>insiste({action:'valider',id,oui:true,reponses,docs}).then(x=>({...x,mail:true,deja:false})));carte.showModal();}
        else{titre.textContent=attente?'Confirmer votre rang':'Confirmer votre place';dire(`${attente?'Votre rang est gardé':'Votre place est gardée'} jusqu’au ${moment(r.attend)}.`);bouton(attente?'Confirmer mon rang':'Confirmer ma place');}}
      else if(r.fait){fin('C’est fait','Votre place est libérée. Merci d’avoir prévenu.');compter();}
      else if(!r.titre)fin('Inscription introuvable','Elle a déjà été retirée, ou l’événement est passé.');
      else{titre.textContent=attente?'Quitter la liste d’attente':'Libérer votre place';dire(attente?'Votre nom sera retiré de la liste.':'Quelqu’un d’autre pourra en profiter.');bouton(attente?'Quitter la liste':'Libérer ma place');}
    }catch(e){dire(e.clair?e.message:'Cela n’a pas marché. Vérifiez votre connexion, puis réessayez.',true);b.textContent='Réessayer';b.onclick=()=>{dire('Un instant…');demande(oui);};b.hidden=false;}
    finally{b.disabled=false;}};
  $('.fermer',d).onclick=()=>d.close();d.addEventListener('close',()=>history.replaceState(null,'',location.pathname));
  d.showModal();demande();
}}
