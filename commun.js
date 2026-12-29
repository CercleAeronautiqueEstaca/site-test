// Commun à Événements et Sport : petits outils, carnet, photo agrandie et carte d’embarquement (inscription).
const $=(s,p=document)=>p.querySelector(s), el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e;};
const jour=d=>new Date(d+'T12:00'), long=d=>d?jour(d).toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long',year:'numeric'}):'À préciser';
// Photo d'un contenu : « nom » dans le dossier de la page, ou « img/ajouts/nom » si elle vient du mode admin. suf « -p » = vignette
const photoDe=(dossier,nom,suf='')=>(nom.includes('/')?nom:dossier+nom)+suf+'.webp';
// Éléments visibles d'une liste, avec leur rang dans le fichier (le mode admin s'en sert pour les retrouver)
const visibles=l=>(l||[]).map((x,i)=>[x,i]).filter(([x])=>!x.masque);
const calme=matchMedia('(prefers-reduced-motion: reduce)').matches;

// Les six prochains jeudis (ou autre jour), sans les dates de « sansSeance »
function joursOuverts(n,sans=[]){const r=[],d=new Date();d.setHours(12,0,0,0);
  while(r.length<6){d.setDate(d.getDate()+1);const t=iso(d);if(d.getDay()===n&&!sans.includes(t))r.push(t);}
  return r;}

// ---------- Une ligne du carnet : date, titre, photo ; un clic ouvre la suite et les photos ----------
const petitEcran=matchMedia('(max-width:800px)').matches;
function ligneCarnet(e,dossier,genre,fiche,vedette){
  const v=el('details','vol'),s=el('summary'),q=el('div'),t=el('div'),c=el('img','couv'),mois=e.debut.length<8,j=jour(mois?e.debut+'-01':e.debut);v.id=e.id;v.dataset.fiche=fiche;
  if(mois)q.append(el('span','mois',j.toLocaleDateString('fr-FR',{month:'long',year:'numeric'})));
  else q.append(el('span','jour',j.getDate()+(e.fin?'-'+jour(e.fin).getDate():'')),el('span','mois',j.toLocaleDateString('fr-FR',{month:'long',year:'numeric'})));
  if(genre)t.append(el('span','genre-t',genre));
  t.append(el('h4','',e.titre),el('p','',e.texte[0]||''),el('span','plus'));
  c.loading='lazy';c.alt='';if(e.couverture){const grande=photoDe(dossier,e.couverture);c.src=grande;
    // téléphone : la vignette suffit ; si elle n'existe pas (photo ajoutée en mode admin), on prend la grande
    if(petitEcran&&!vedette){c.onerror=()=>{c.onerror=null;c.src=grande;};c.src=photoDe(dossier,e.couverture,'-p');}}s.append(q,t,...(e.couverture?[c]:[]));v.append(s);
  // le détail n'est construit qu'à l'ouverture : les photos ne se chargent pas avant
  v.addEventListener('toggle',()=>{if(!v.open||$('.detail',v))return;
    const d=el('div','detail');for(const x of e.texte.slice(1))d.append(x.startsWith('# ')?el('h5','',x.slice(2)):el('p','',x));
    if(e.photos?.length)d.append(vignettes(e,dossier));v.append(d);});
  return v;
}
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
      <div class="champs">
        <label>Prénom<input name="prenom" autocomplete="given-name" autocapitalize="words" enterkeyhint="next" required></label>
        <label>Nom<input name="nom" autocomplete="family-name" autocapitalize="words" enterkeyhint="next" required></label>
        <label class="large">Adresse e-mail<input name="mail" type="email" autocomplete="email" autocapitalize="none" spellcheck="false" enterkeyhint="done" required></label>
        <label class="large" data-creneau hidden>Jour souhaité<select name="creneau"></select></label>
        <label class="piege" aria-hidden="true">Ne pas remplir<input name="site" tabindex="-1" autocomplete="off"></label>
        <fieldset class="large"><legend>Adhérent du CAE</legend><label><input type="radio" name="adherent" value="Oui" required>Oui</label><label><input type="radio" name="adherent" value="Non">Pas encore</label></fieldset>
      </div>
      <button class="valider">S’inscrire</button>
      <p class="retour" role="status" tabindex="-1"></p>
      <p class="mention">Le CAE utilise ces informations uniquement pour organiser l’activité et les efface trois mois après. Pour les corriger ou les supprimer : <a href="mailto:cercleaero@estaca.eu">cercleaero@estaca.eu</a>.</p>
    </div>
    <div class="souche" aria-hidden="true">
      <img src="img/logo-blanc.png" alt="">
      <dl><dt>Passager</dt><dd data-s="nom"></dd><dt data-s="mot"></dt><dd data-s="titre"></dd><dt>Date</dt><dd data-s="date"></dd><dt>Lieu</dt><dd data-s="lieu"></dd></dl>
      <i class="barres"></i>
    </div>
  </form>
</dialog>

<dialog id="photo" aria-label="Photo agrandie"><img alt=""><p></p><div><button type="button" data-pas="-1">Précédente</button><button type="button" data-pas="0">Fermer</button><button type="button" data-pas="1">Suivante</button></div></dialog>`);
const vue=$('#photo');let suite=null,rang=0;
function montre(){const f=suite.photos[rang],i=$('img',vue);i.src=photoDe(suite.dossier,f.image);i.alt=suite.titre;$('p',vue).textContent=`${suite.titre}, ${rang+1} sur ${suite.photos.length}`;
  if(suite.photos.length>1)new Image().src=photoDe(suite.dossier,suite.photos[(rang+1)%suite.photos.length].image);}   // la suivante est déjà prête
function agrandir(e,i,dossier){suite={...e,dossier};rang=i;montre();vue.showModal();for(const b of vue.querySelectorAll('[data-pas="1"],[data-pas="-1"]'))b.hidden=e.photos.length<2;}
const pas=n=>{rang=(rang+n+suite.photos.length)%suite.photos.length;montre();};
vue.addEventListener('click',e=>{const p=e.target.dataset?.pas;if(p==='0'||e.target===vue)vue.close();else if(p)pas(+p);});
balayage(vue,n=>{if(suite.photos.length>1)pas(n);});
vue.addEventListener('keydown',e=>{if(e.key==='ArrowRight')pas(1);if(e.key==='ArrowLeft')pas(-1);});

// ---------- Places : le service d'inscription (adresse dans data/reglages.json) tient le compte ----------
const reglages=fetch('data/reglages.json').then(r=>r.json());
async function appel(corps){const {inscriptions}=await reglages,d=await (await fetch(inscriptions,{method:'POST',body:JSON.stringify(corps)})).json();if(d.erreur)throw Object.assign(new Error(d.erreur),{clair:true});return d;}
let comptes=null;                                        // {« id|date » : [inscrits, en attente]}, ou null tant qu'on ne sait pas
const compter=()=>appel({action:'places'}).then(c=>{comptes=c;dispatchEvent(new Event('cae:places'));}).catch(e=>console.error(e));
// adresse vide dans data/reglages.json : pas encore de service, on s'inscrit par e-mail
let parMail=false;reglages.then(r=>{if(r.inscriptions)compter();else{parMail=true;dispatchEvent(new Event('cae:places'));}});
const courrier=e=>`mailto:cercleaero@estaca.eu?subject=${encodeURIComponent('Inscription : '+e.titre)}&body=${encodeURIComponent(`Bonjour,\n\nJe souhaite m’inscrire : ${e.titre}.\n${e.jours?'Jour souhaité :':'Date : '+long(e.debut)}\n\nPrénom et nom :\nAdhérent du CAE (oui ou non) :\n`)}`;
const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
// Un événement est passé le lendemain de son dernier jour
const estPasse=e=>{const f=e.fin||e.debut;return !!f&&f<iso(new Date());};
const aCommence=e=>!!e.debut&&e.debut<iso(new Date());
// État d'un événement, ou d'une séance s'il y en a chaque semaine
function etatDe(e,date=e.debut||''){
  const auj=iso(new Date()),n=/^\d+$/.test(e.places??'')?+e.places:null,[pris,attente]=comptes?.[e.id+'|'+date]||[0,0];
  return{clos:[e.limite,e.debut].some(d=>d&&d<auj),n,su:!!comptes,reste:n===null?null:Math.max(0,n-pris),plein:n!==null&&!!comptes&&pris>=n,attente};}
const pl=n=>`${n} place${n>1?'s':''}`;
function motPlaces(e){if(e.inscription!=='formulaire')return e.places?String(e.places):'';const s=etatDe(e);
  return s.n===null?'Sans limite':!s.su||s.clos?pl(s.n):s.plein?`Complet (${pl(s.n)})`:`${s.reste} sur ${s.n} encore libre${s.reste>1?'s':''}`;}
// Bouton d'inscription, redessiné quand le compte des places change
function porte(e,mot='S’inscrire'){
  const z=el('div','porte'),dessine=()=>{z.replaceChildren();
    if(aCommence(e)){z.append(el('p','etat','Inscriptions closes.'));return;}
    if(/^https:/.test(e.inscription)){const b=el('a','bouton',mot);b.href=e.inscription;b.target='_blank';b.rel='noopener';z.append(b);return;}
    const s=etatDe(e);if(s.clos){z.append(el('p','etat','Inscriptions closes.'));return;}
    const regles=[e.adherents&&'Réservé aux adhérents du CAE.',e.limite&&`Inscriptions jusqu’au ${long(e.limite)}.`].filter(Boolean);
    if(parMail){const b=el('a','bouton',mot);b.href=courrier(e);z.append(b,el('p','etat',['L’inscription se fait par e-mail.',...regles].join(' ')));return;}
    const plein=s.plein&&!e.jours;if(plein&&!e.attente){z.append(el('p','etat','C’est complet.'));return;}
    const b=el('button','bouton',plein?'Rejoindre la liste d’attente':mot);b.type='button';b.onclick=()=>embarquer(e);z.append(b);
    const notes=[plein&&(s.attente?`C’est complet, ${s.attente} personne${s.attente>1?'s':''} en attente.`:'C’est complet pour l’instant.'),...regles].filter(Boolean);
    if(notes.length)z.append(el('p','etat',notes.join(' ')));};
  dessine();addEventListener('cae:places',dessine);return z;}

// ---------- Inscription ----------
const carte=$('#carte'),form=$('form',carte),souche=k=>$(`[data-s=${k}]`,carte),retour=$('.retour',carte),valider=$('.valider',carte);let choix=null,occupe=false;
const dit=(t,mal)=>{retour.textContent=t;retour.classList.toggle('mal',!!mal);};
function libelle(){const date=choix.jours?form.creneau.value:undefined,plein=(!choix.jours||date)&&etatDe(choix,date).plein;valider.textContent=plein&&choix.attente?'Rejoindre la liste d’attente':choix.bouton||'S’inscrire';
  if(choix.jours)souche('date').textContent=date?long(date):'À préciser';}
function embarquer(e){
  if(parMail){location.href=courrier(e);return;}
  choix=e;form.reset();form.classList.remove('valide');dit('');souche('nom').textContent='';valider.disabled=false;
  $('.quoi',carte).textContent=e.titre;souche('mot').textContent=e.mot||'Événement';
  // jours à choisir, pour les activités qui reviennent chaque semaine
  const c=form.creneau,bloc=$('[data-creneau]',carte);bloc.hidden=!e.jours;c.required=!!e.jours;
  c.replaceChildren(new Option('Choisir un jour',''),...(e.jours||[]).map(j=>{const s=etatDe(e,j),o=new Option(long(j)+(s.n===null||!s.su?'':s.plein?(e.attente?' (complet, liste d’attente)':' (complet)'):` (${pl(s.reste)})`),j);o.disabled=s.plein&&!e.attente;return o;}));
  form.adherent[1].parentElement.hidden=!!e.adherents;
  souche('titre').textContent=e.titre;souche('date').textContent=long(e.debut);souche('lieu').textContent=e.lieu||'À préciser';libelle();
  carte.showModal();if(!telephone)form.prenom.focus();      // sur téléphone, le clavier cacherait la carte dès l'ouverture
}
form.addEventListener('input',()=>{souche('nom').textContent=`${form.prenom.value} ${form.nom.value}`.trim();if(!occupe)dit('');libelle();});
form.addEventListener('submit',async ev=>{ev.preventDefault();if(occupe)return;if(form.classList.contains('valide')){carte.close();return;}
  occupe=true;valider.disabled=true;dit('Envoi en cours…');const f=form;
  try{const r=await appel({action:'inscrire',ev:choix.id,creneau:f.creneau.value,prenom:f.prenom.value,nom:f.nom.value,mail:f.mail.value,adherent:f.adherent.value,site:f.site.value}),mail=r.mail?' Vous recevez un e-mail de confirmation.':'';
    dit(r.etat==='attente'?`${r.deja?'Cette adresse est déjà sur la liste d’attente':'C’est complet, vous êtes sur la liste d’attente'}, en position ${r.rang}.${mail}`:r.deja?'Cette adresse est déjà inscrite. Votre place est réservée.':'Votre place est réservée.'+mail);
    f.classList.add('valide');valider.textContent='Fermer';retour.focus();
  }catch(e){dit(e.clair?e.message:'L’inscription n’est pas partie. Vérifiez votre connexion, puis réessayez.',true);}
  finally{occupe=false;valider.disabled=false;compter();}});
$('.fermer',carte).onclick=()=>carte.close();
carte.addEventListener('click',e=>{if(e.target===carte)carte.close();});
