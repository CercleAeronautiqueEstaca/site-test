// Mode admin : on clique sur la page pour modifier un texte, une photo ou une liste ; les contenus répétés (événements, sponsors…) ont leur fiche.
// Chaque changement est écrit dans le brouillon (depot.js), sur le fichier de la page lui-même : ce qu'on voit est ce qui sera publié.
import * as D from './depot.js';
import {JOURS,COLLECTIONS,PAGES,ORIGINE,TYPES,TYPES_SPORT,PROJETS,PHRASES,BILLETS} from './modeles.js';
import {questions} from './questions.js';
import {BLOCS,bloc,pageNeuve,couleurs} from './gabarits.js';

const hote=document.createElement('div');document.body.append(hote);const R=hote.attachShadow({mode:'open'});
const h=(t,p={},...e)=>{const n=document.createElement(t);for(const [k,v] of Object.entries(p||{})){if(v==null||v===false)continue;if(k.startsWith('on'))n.addEventListener(k.slice(2),v);else if(k in n&&k!=='list'&&k!=='form')n[k]=v;else n.setAttribute(k,v===true?'':v);}n.append(...e.flat().filter(x=>x!=null&&x!==false));return n;};
const bouton=(t,f,c='b',p={})=>h('button',{type:'button',className:c,onclick:f,...p},t);
const css=h('link',{rel:'stylesheet',href:new URL('admin.css',import.meta.url).href});R.append(css);const stylePret=new Promise(o=>{css.onload=css.onerror=o;});
const page=location.pathname.split('/').pop()||'index.html',court=(t,n=48)=>{t=t.replace(/\s+/g,' ').trim();return t.length>n?t.slice(0,n-1).trimEnd()+'…':t;};

// ---------- Icônes : un trait, 24 × 24 ----------
const TRAITS={menu:'M4 7h16M4 12h16M4 17h10',annuler:'M9 7 4 12l5 5M4 12h10a6 6 0 0 1 6 6',evenement:'M5 6h14v14H5zM5 10h14M9 3v4M15 3v4',vol:'M21 4 3 11l6 3 3 6zM9 14l5-4',stage:'M4 20 12 5l8 15zM12 5v15',formation:'M2 9l10-5 10 5-10 5zM6 11.5V17c3 2.5 9 2.5 12 0v-5.500M22 9v6',actu:'M4 5h13v14H6a2 2 0 0 1-2-2zM17 9h3v8a2 2 0 0 1-3 1.700M7.500 9h6M7.500 13h6',avancee:'M4 18 10 11l4 4 6-9M15 6h5v5',galerie:'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15.500 9h.01',partenaire:'M12 20S4 15.500 4 9.500A4.200 4.200 0 0 1 12 7a4.200 4.200 0 0 1 8 2.500C20 15.500 12 20 12 20z',contact:'M4 6h16v12H4zM4 7l8 6 8-6',rubrique:'M4 5h7v7H4zM13 5h7v7h-7zM4 14h7v5H4zM13 14h7v5h-7z',projet:'M12 3l8 4.500v9L12 21l-8-4.500v-9zM4 7.500l8 4.500 8-4.500M12 12v9',inscrits:'M9 11a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7zM3 20c0-4 2.500-6 6-6s6 2 6 6M16 4.500a3.500 3.500 0 0 1 0 6.500M17.500 14.300c2.200.7 3.500 2.600 3.500 5.700',billet:'M3 7h18v4a2 2 0 0 0 0 3v4H3v-4a2 2 0 0 0 0-3zM14 7v2M14 11.500v2M14 16v2',pages:'M6 3h8l4 4v14H6zM14 3v4h4',haut:'M3 5h18v14H3zM3 9h18M6 7h.01',bas:'M3 5h18v14H3zM3 15h18',reglages:'M4 8h9M17 8h3M4 16h3M11 16h9M15 10.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5zM9 18.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z',historique:'M4 12a8 8 0 1 0 2.500-5.800L4 8.500M4 4v4.500h4.500M12 8v4.500l3 2',cle:'M14 10a4 4 0 1 0-3.500 4L12 12.500h2V10.500M13.500 10.500 20 4M17 7l2.500 2.500',sortir:'M10 4H5v16h5M14 8l4 4-4 4M8 12h10'};
const ico=n=>{const t=document.createElement('template');t.innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${TRAITS[n]}"/></svg>`;return t.content.firstChild;};

// ---------- Entrée ----------
const COURT='Il faut au moins 12 caractères.';   // vérifié ici aussi : le navigateur ne contrôle pas ce qu'un gestionnaire de mots de passe remplit
export async function entrer(){await stylePret;R.querySelector('dialog')?.remove();
  const a=await D.acces(),d=h('dialog',{className:'entree'}),err=h('p',{className:'erreur',role:'alert'}),ok=h('button',{className:'b fort'},a?'Entrer':'Créer et entrer');
  const champ=(nom,ac)=>h('input',{type:'password',autocomplete:ac,required:true,name:nom,minLength:a?0:12});
  const m=champ('mdp',a?'current-password':'new-password'),m2=a?null:champ('mdp2','new-password');
  d.append(h('form',{onsubmit:async e=>{e.preventDefault();err.textContent='';if(m2&&m.value!==m2.value){err.textContent='Les deux mots de passe sont différents.';return;}
    if(m2&&m.value.length<12){err.textContent=COURT;m.select();return;}
    ok.disabled=true;try{if(a){if(!await D.ouvre(m.value,a)){err.textContent='Mot de passe incorrect.';m.select();return;}}else await D.installe(m.value);location.reload();}catch(x){err.textContent=x.message;}finally{ok.disabled=false;}}},
    h('h2',{},a?'Administration':'Choisir le mot de passe'),h('p',{},a?'Entrez le mot de passe de l’équipe pour modifier le site.':'Il servira à toute l’équipe pour modifier le site. Au moins 12 caractères : quatre mots sans rapport font très bien l’affaire.'),
    h('label',{},'Mot de passe',m),m2&&h('label',{},'Encore une fois',m2),err,h('div',{},ok,bouton('Annuler',()=>d.close())),a&&h('details',{},h('summary',{},'Mot de passe oublié ?'),h('p',{},a.enLigne?'Il n’est écrit nulle part, personne ne peut le retrouver. Le responsable communication en choisit un nouveau sur l’ordinateur du site, puis recopie le script dans Google. Le contenu du site ne bouge pas.':'Il n’est écrit nulle part, personne ne peut le retrouver. Sur l’ordinateur du site, supprimez le fichier « acces.json » du dossier « maquette/admin », rechargez la page et choisissez-en un nouveau. Le contenu du site ne bouge pas. Si les inscriptions passent par Google, recopiez ensuite le script (Inscriptions, Connexion Google).'))));
  d.addEventListener('close',()=>d.remove());R.append(d);d.showModal();m.focus();}

// ---------- Messages ----------
let minuteur;function dis(t,{mal,action,fait}={}){R.querySelector('.mot')?.remove();clearTimeout(minuteur);const m=h('div',{className:'mot'+(mal?' mal':''),role:'status'},h('span',{},t),action&&bouton(action,()=>{m.remove();fait();},''));R.append(m);minuteur=setTimeout(()=>m.remove(),mal?9000:6000);}
const essaie=f=>async(...a)=>{try{return await f(...a);}catch(e){console.error(e);dis(e.message,{mal:1});}};
const recharge=cible=>{sessionStorage.setItem('cae-retour',JSON.stringify({y:scrollY,cible}));location.reload();};
const annuler=essaie(async()=>{terminer();const l=await D.annule();if(l)await rentre();});
const choisisFichier=(plusieurs,accept='image/*')=>new Promise(o=>{const i=h('input',{type:'file',accept,multiple:!!plusieurs});i.onchange=()=>o([...i.files]);i.click();});

// ---------- Fichier de la page : tout changement est fait à l'écran et dans ce document ----------
let doc,barre;
const src=e=>doc.querySelector(`[data-m="${e.dataset.m}"]`),neuf=()=>'n'+Math.random().toString(36).slice(2,9);
async function garde(libelle){const f=doc.body.lastChild;if(f?.nodeType===3)f.data='\n';await D.ecrire(page,'<!DOCTYPE html>\n'+doc.documentElement.outerHTML+'\n',libelle);etat();}
function etat(){const n=D.journal().length;barre.publier.replaceChildren('Publier',...(n?[h('span',{},n)]:[]));barre.publier.disabled=!n;barre.annuler.disabled=!D.annulable();}

export async function demarrer(){
  await stylePret;const reste=document.getElementById('cae-reste');if(!document.getElementById('acces-admin'))return;reste?.remove();R.addEventListener('error',e=>window.caePhoto?.(e),true);
  doc=new DOMParser().parseFromString(await D.lire(page),'text/html');document.documentElement.classList.add('cae-admin');
  for(const p of (await ouvreFichier('pages')).pages)PAGES[p.fichier]=p.nom;TYPES.splice(0,9e9,...((await ouvreFichier('reglages')).types||[]).map(t=>[t.id,t.nom]));PROJETS.splice(0,9e9,...((await ouvreFichier('projets')).projets||[]).map(p=>[p.id,p.nom]));
  document.head.append(h('style',{},`.cae-admin [data-m]:not(li,section,article,button:has(img)){pointer-events:auto}
.cae-admin [data-m].cae-vise,.cae-admin [data-fiche].cae-vise{outline:2px dashed #e8791c!important;outline-offset:3px;box-shadow:0 0 0 2px rgba(255,255,255,.5);cursor:pointer}
.cae-admin [data-m][contenteditable]{outline:2.5px solid #e8791c!important;outline-offset:4px;cursor:text;opacity:1!important}
.cae-admin [data-masque]{opacity:.35!important}.cae-admin .cae-glisse{opacity:.55!important}
.cae-ajout{all:unset;box-sizing:border-box;display:block;width:fit-content;margin:18px auto;padding:10px 20px;border:2px dashed currentColor;border-radius:8px;font:600 .95rem Poppins,sans-serif;cursor:pointer;opacity:.75;grid-column:1/-1}.cae-ajout:hover{opacity:1}.cae-ajout:focus-visible{outline:3px solid #e8791c;outline-offset:3px}
.cae-admin .accueil .titre{bottom:96px!important}.cae-admin .acces{padding-bottom:96px}`));
  barre={publier:bouton('Publier',()=>ouvrePublier(),'fort'),annuler:bouton(ico('annuler'),annuler,'rond',{title:'Annuler le dernier changement',ariaLabel:'Annuler le dernier changement'})};
  const s=h('select',{ariaLabel:'Page à modifier',onchange:async()=>{terminer();await D.attend();location.href=s.value;}},...Object.entries(PAGES).map(([v,n])=>h('option',{value:v,selected:v===page},n)));
  R.append(h('div',{className:'barre',role:'toolbar',ariaLabel:'Mode admin'},h('button',{type:'button',className:'menu',onclick:()=>ouvreMenu()},ico('menu'),'Menu'),s,h('button',{type:'button',className:'inscrits',onclick:()=>ouvreInscriptions(),ariaLabel:'Inscriptions'},ico('inscrits'),h('span',{},'Inscriptions')),barre.annuler,barre.publier));
  document.getElementById('acces-admin').parentElement.firstChild.hidden=true;
  boutonsAjout();etat();D.menage().catch(()=>{});
  const r=JSON.parse(sessionStorage.getItem('cae-retour')||'null');sessionStorage.removeItem('cae-retour');
  if(sessionStorage.getItem('cae-carte')&&window.embarquer){sessionStorage.removeItem('cae-carte');setTimeout(()=>window.embarquer(carteExemple()),700);}
  if(r){document.documentElement.style.scrollBehavior='auto';scrollTo(0,r.y);const t=Date.now(),v=()=>{const e=r.cible&&document.querySelector(r.cible);if(e){const t=e.closest('[role=tabpanel][hidden]');if(t)document.querySelector(`[aria-controls="${t.id}"]`)?.click();e.scrollIntoView({block:'center'});montreOutils(e);}else if(Date.now()-t<2500){if(!r.cible)scrollTo(0,r.y);setTimeout(v,120);}};v();setTimeout(()=>document.documentElement.style.scrollBehavior='',2600);}
}
function boutonsAjout(){
  for(const l of document.querySelectorAll('[data-blocs]')){l.after(bouton('+ Ajouter un bloc',()=>ouvreBlocs(l),'cae-ajout cae-bloc'));}
  for(const l of document.querySelectorAll('[data-liste]'))if(l.dataset.liste)l.after(bouton('+ '+l.dataset.liste,essaie(()=>ajoute(l)),'cae-ajout'));
  for(const l of document.querySelectorAll('[data-collection]')){if(l.closest('nav'))continue;const c=COLLECTIONS[l.dataset.collection];l.after(bouton('+ Ajouter '+(l.dataset.un||c.un),()=>ouvreFiche(l.dataset.collection,null,JSON.parse(l.dataset.neuf||'{}')),'cae-ajout'));}
}

// ---------- Repérer ce qui est sous la souris ----------
const dansAdmin=e=>e.composedPath().includes(hote)||e.target.closest?.('.cae-ajout,.acces,dialog');
const cible=e=>{let c=e.target.closest?.('[data-m],[data-fiche]');if(!c)c=document.elementsFromPoint(e.clientX,e.clientY).find(x=>x.matches('span[data-m],h1[data-m],p[data-m]'));return c;};
const LIGNE='a,b,strong,em,i,br';
const estTexte=e=>e.matches('[data-m]')&&!e.matches('img')&&(e.matches('.vide:not(.photo)')||(e.textContent.trim()&&[...src(e)?.querySelectorAll('*')||[]].every(x=>x.matches(LIGNE))));
const element=e=>{for(let x=e;x;x=x.parentElement)if(x.dataset?.fiche||(x.dataset?.m&&x.parentElement?.dataset.liste!=null))return x;};
let vise,actif,delai;   // le délai laisse le temps d'atteindre les outils sans que l'élément voisin les prenne
document.addEventListener('pointerover',e=>{if(!barre)return;clearTimeout(delai);if(dansAdmin(e))return;const c=cible(e);if(c===vise&&(!c||!outils||ancre===element(c)))return;vise?.classList.remove('cae-vise');vise=c;if(!c)return;if(!c.matches('section[data-m]'))c.classList.add('cae-vise');if(!actif&&e.pointerType==='mouse'){if(outils)delai=setTimeout(()=>{if(!actif)montreOutils(c);},220);else montreOutils(c);}});
document.addEventListener('click',e=>{if(!barre||dansAdmin(e))return;const c=cible(e);if(actif&&actif.contains(e.target)){e.preventDefault();e.stopPropagation();return;}terminer();if(!c){cacheOutils();return;}
  if(c.dataset.fiche){if(e.target.closest('[role=tab],.photos')||(!c.matches('li,article.prochain')&&!e.target.closest('h2,h3,h4,p,dl,img,a')))return;if(c.matches('.vol')&&c.open===false&&e.target.closest('summary'))return montreOutils(c);e.preventDefault();e.stopPropagation();montreOutils(c);return;}
  if(!c.dataset.m)return;e.preventDefault();e.stopPropagation();
  if(c.matches('img'))outilsImage(c);else if(c.matches('.vide.photo'))essaie(remplacePlace)(c);else if(estTexte(c))edite(c,e.clientX,e.clientY);else if(c.querySelector('img')&&c.matches('button'))outilsImage(c.querySelector('img'));else montreOutils(c);},true);

// ---------- Textes ----------
function edite(e,x,y){
  actif=e;const s=src(e);e.dataset.avant=s.innerHTML;if(e.closest('.recit'))e.innerHTML=s.innerHTML;
  e.contentEditable='true';e.focus({preventScroll:true});const r=document.caretRangeFromPoint?.(x,y)||(()=>{const p=document.caretPositionFromPoint?.(x,y);if(!p)return;const r=document.createRange();r.setStart(p.offsetNode,p.offset);return r;})();
  const l=getSelection();if(r&&e.contains(r.startContainer)){l.removeAllRanges();l.addRange(r);}else{l.selectAllChildren(e);l.collapseToEnd();}
  outilsTexte(e);}
function nettoie(e){const f=document.createElement('div');const copie=(de,vers)=>{for(const n of de.childNodes){if(n.nodeType===3)vers.append(n.data.replace(/(?<!«)\u00a0(?![:;!?»%])/g,' '));else if(n.nodeType===1){const t=n.tagName.toLowerCase();
    if(t==='br')vers.append(document.createElement('br'));else if(/^(b|strong|em|i|a)$/.test(t)&&n.textContent){const x=document.createElement(t),u=t==='a'&&n.getAttribute('href');if(u){x.setAttribute('href',u);externe(x);}copie(n,x);vers.append(x);}else copie(n,vers);}}};copie(e,f);
  while(f.lastChild?.nodeName==='BR')f.lastChild.remove();return f.innerHTML.trim();}
const externe=a=>{const u=a.getAttribute('href')||'';if(/^https?:/.test(u)){a.target='_blank';a.rel='noopener';}else{a.removeAttribute('target');a.removeAttribute('rel');}};
function lien(u){u=u.trim();if(!u)return'';if(/^[^\s@/]+@[^\s@/]+\.\w+$/.test(u))return'mailto:'+u;if(/^(https?:\/\/|mailto:|tel:|#)/i.test(u)||/^[\w-]+\.html(\?[\w=&-]*)?(#[\w-]*)?$/.test(u))return u;if(/^[\w-]+(\.[\w-]+)+(\/\S*)?$/.test(u))return'https://'+u;throw new Error('Ce lien n’est pas valable. Exemple : https://www.exemple.fr');}
function terminer(){const e=actif;if(!e)return;actif=null;const s=src(e),avant=e.dataset.avant,t=nettoie(e);e.removeAttribute('contenteditable');delete e.dataset.avant;cacheOutils();
  const vide=!t.replace(/<br>/g,'').trim();
  if(vide&&e.matches('p')&&e.parentElement.querySelectorAll(':scope>p').length>1){s.remove();e.remove();if(avant)essaie(garde)('Paragraphe supprimé');return;}
  if(vide||t===avant){e.innerHTML=avant;e.dispatchEvent(new Event('cae:texte',{bubbles:true}));return;}
  s.innerHTML=t;e.innerHTML=t;for(const x of [s,e])x.classList.remove('vide');if(!s.className)s.removeAttribute('class');e.dispatchEvent(new Event('cae:texte',{bubbles:true}));essaie(garde)('Texte modifié : « '+court(e.textContent)+' »');}
document.addEventListener('keydown',e=>{if(!barre)return;
  if(!actif){if((e.ctrlKey||e.metaKey)&&e.key==='z'&&!/INPUT|TEXTAREA|SELECT/.test(e.composedPath()[0].tagName)){e.preventDefault();annuler();}return;}
  if(!actif.contains(e.composedPath()[0]))return;
  if(e.key==='Escape'){e.preventDefault();actif.innerHTML=actif.dataset.avant;terminer();}
  else if(e.key==='Enter'&&e.shiftKey){e.preventDefault();document.execCommand('insertLineBreak');}
  else if(e.key==='Enter'){e.preventDefault();const p=actif;terminer();if(p.isConnected&&p.matches('p')&&!p.closest('.recit,.credit,.titre')){const n=doc.createElement('p');if(src(p).className)n.className=src(p).className;n.dataset.m=neuf();src(p).after(n);const v=document.importNode(n,true);p.after(v);const r=v.getBoundingClientRect();edite(v,r.left,r.top);}}
  else if(e.key===' '&&actif.closest('button,summary')){e.preventDefault();document.execCommand('insertText',false,' ');}
  else if(e.key==='Backspace'&&!actif.textContent&&actif.matches('p')){e.preventDefault();terminer();}},true);
document.addEventListener('keyup',e=>{if(actif&&e.key===' '&&actif.closest('button,summary'))e.preventDefault();},true);
document.addEventListener('paste',e=>{if(!actif?.contains(e.target))return;e.preventDefault();document.execCommand('insertText',false,e.clipboardData.getData('text/plain').replace(/\s*\n\s*/g,' '));},true);
addEventListener('pagehide',terminer);

// ---------- Outils posés sur la page ----------
let outils,ancre;
function cacheOutils(){outils?.remove();outils=ancre=null;}
function place(){if(!outils||!ancre?.isConnected)return;const r=ancre.getBoundingClientRect(),w=outils.offsetWidth,k=outils.offsetHeight;outils.style.left=Math.max(8,Math.min(innerWidth-w-8,r.left))+'px';outils.style.top=Math.max(8,Math.min(innerHeight-k-80,r.top-k+3>8?r.top-k+3:(r.bottom<innerHeight-k-80?r.bottom-3:8)))+'px';outils.style.visibility=r.bottom<0||r.top>innerHeight?'hidden':'';}
addEventListener('scroll',place,{passive:true});addEventListener('resize',place);
function pose(a,...e){cacheOutils();ancre=a;outils=h('div',{className:'outils'},...e);R.append(outils);place();}
const titre=e=>e.matches('.bloc')?'Bloc':e.matches('section')?'Section':e.querySelector('.quand,h3,h4,b,h2')?court((e.querySelector('h3,h4,h2,b')||e).textContent,26):'';
function montreOutils(e){if(e.dataset.fiche)return outilsFiche(e);const x=element(e);if(!x){if(!actif)cacheOutils();return;}if(ancre===x)return;pose(x,...actions(x));}
function actions(x){
  const l=x.parentElement,section=x.matches('section'),ajoute=x.matches('.bloc'),freres=()=>[...l.children].filter(c=>c.dataset.m&&(!section||c.matches('section'))),i=freres().indexOf(x),n=freres().length;
  const refait=()=>{ancre=null;montreOutils(x);};
  const bouge=essaie(async d=>{const v=freres()[i+d];if(!v)return;echange(x,v,d);await garde((d<0?'Remonté : ':'Descendu : ')+(titre(x)||'élément'));refait();x.scrollIntoView({block:'nearest',behavior:'smooth'});});
  const cote=getComputedStyle(l).display.includes('grid')&&!section&&n>1&&Math.abs(freres()[0].getBoundingClientRect().top-freres()[1].getBoundingClientRect().top)<4;
  return[h('span',{className:'nom'},titre(x)),!section&&h('button',{type:'button',className:'poignee',onpointerdown:e=>glisse(e,x,freres,essaie(async()=>{const o=freres().map(f=>f.dataset.m),s=src(l.querySelector(`[data-m="${o[0]}"]`)).parentElement;range(s,o);await garde('Ordre changé : '+(titre(x)||'liste'));refait();}))},'Glisser'),
    bouton(cote?'Avant':'Monter',()=>bouge(-1),'',{disabled:!i}),bouton(cote?'Après':'Descendre',()=>bouge(1),'',{disabled:i===n-1}),
    x.matches('ol>li')&&bouton('Ajouter une photo',essaie(()=>ajoutePhoto(x)),''),
    (!section||ajoute)&&bouton('Dupliquer',essaie(async()=>{const c=copie(src(x));src(x).after(c);const v=document.importNode(c,true);x.after(v);await garde('Dupliqué : '+(titre(x)||'élément'));montreOutils(v);}),''),
    bouton(x.hasAttribute('data-masque')?'Afficher':'Masquer',essaie(async()=>{const oui=!x.hasAttribute('data-masque');for(const y of [x,src(x)])oui?y.setAttribute('data-masque',''):y.removeAttribute('data-masque');await garde((oui?'Masqué : ':'Affiché : ')+(section?court(x.querySelector('h2')?.textContent||'section'):titre(x)||'élément'));refait();}),''),
    (!section||ajoute)&&bouton('Supprimer',essaie(async()=>{if(n<2&&!ajoute)throw new Error('C’est le dernier élément de la liste. Vous pouvez le masquer.');const t=titre(x);src(x).remove();x.remove();cacheOutils();await garde('Supprimé : '+(t||'élément'));dis('Élément supprimé.',{action:'Annuler',fait:annuler});}),'')];}
const echange=(x,v,d)=>{const a=src(x),b=src(v);if(d<0){v.before(x);b.before(a);}else{v.after(x);b.after(a);}};
// remet les enfants dans l'ordre voulu sans toucher aux espaces du fichier
const range=(s,o)=>{const k=[...s.children].filter(c=>c.dataset.m),places=k.map(c=>{const t=s.ownerDocument.createComment('');c.replaceWith(t);return t;});o.forEach((m,i)=>places[i].replaceWith(k.find(c=>c.dataset.m===m)));};
function copie(s){const c=s.cloneNode(true);for(const x of [c,...c.querySelectorAll('*')]){if(x.dataset.m)x.dataset.m=neuf();x.removeAttribute('id');}c.removeAttribute('data-masque');return c;}
async function ajoute(l){
  const s=doc.querySelector(`[data-m="${[...l.children].find(c=>c.dataset.m).dataset.m}"]`).parentElement,m=[...s.children].filter(c=>c.dataset.m).at(-1);
  const photo=m.matches('img')||m.matches('button:has(img)');
  if(photo){const fs=await choisisFichier(1);let v;for(const f of fs){const p=await D.importe(f),c=copie(m),i=c.matches('img')?c:c.querySelector('img');metImage(i,p);i.alt='';s.append(c,'\n');v=document.importNode(c,true);l.append(v);}if(v){await garde(fs.length>1?`${fs.length} photos ajoutées`:'Photo ajoutée');v.scrollIntoView({block:'center'});outilsImage(v.matches('img')?v:v.querySelector('img'));}return;}
  const c=copie(m);c.querySelectorAll('figure,.vide.photo').forEach(f=>{if(!c.matches('figure'))f.remove();});c.querySelectorAll('p~p').forEach(p=>p.remove());
  const met=(q,t)=>c.querySelectorAll(q).forEach(e=>{if(!e.querySelector('img'))e.textContent=t;});met('.quand','Date');met('h3','Nouveau titre');met('p','Texte à compléter.');met('b','Nouveau titre');met('span:not(.quand)','Texte à compléter.');if(c.matches('li')&&c.children.length===1&&c.firstElementChild.matches('a')&&!c.querySelector('b'))c.firstElementChild.textContent='Nouveau lien';
  m.after('\n      ',c);const v=document.importNode(c,true);l.append(v);await garde(l.dataset.liste.replace('Ajouter','Ajouté :'));v.scrollIntoView({block:'center',behavior:'smooth'});montreOutils(v);dis('Ajouté. Cliquez sur chaque texte pour le remplir.');}
function glisse(e,x,freres,fin){e.preventDefault();const b=e.currentTarget;b.setPointerCapture(e.pointerId);x.classList.add('cae-glisse','glisse');let bouge=false;
  const va=m=>{const y=m.clientY,X=m.clientX;if(y<90)scrollBy(0,-14);else if(y>innerHeight-110)scrollBy(0,14);
    const v=freres().find(f=>{const r=f.getBoundingClientRect();return f!==x&&X>=r.left&&X<=r.right&&y>=r.top&&y<=r.bottom;});if(!v)return;const r=v.getBoundingClientRect(),avant=!!(v.compareDocumentPosition(x)&4),p=x.getBoundingClientRect();
    // on n'échange qu'une fois le milieu dépassé, sinon deux éléments de tailles différentes clignotent
    const cote=Math.abs(r.top-p.top)<4,ok=cote?(avant?X<r.left+r.width*.6:X>r.left+r.width*.4):(avant?y<r.top+r.height*.6:y>r.top+r.height*.4);if(ok){avant?v.before(x):v.after(x);bouge=true;place();}};
  const stop=()=>{b.removeEventListener('pointermove',va);x.classList.remove('cae-glisse','glisse');if(bouge)fin();};
  b.addEventListener('pointermove',va);b.addEventListener('pointerup',stop,{once:true});b.addEventListener('pointercancel',stop,{once:true});}

const champLien=(a,quand)=>{const i=h('input',{value:a?.getAttribute('href')||'',placeholder:'https://…',spellcheck:false,onkeydown:e=>{if(e.key==='Enter'){e.preventDefault();i.blur();}},onchange:essaie(()=>quand(lien(i.value)))});return h('label',{},'Lien',i);};
const changeLien=a=>async u=>{for(const x of [a,src(a)]){x.setAttribute('href',u||'#');externe(x);}await garde('Lien modifié : '+(u||'aucun'));};
function outilsTexte(e){
  const a=e.closest('a[data-m]'),riche=!a&&e.matches('p,figcaption,footer,address,li,div'),tenir={onmousedown:x=>x.preventDefault()};let sel;
  const zone=h('span',{});
  pose(e,riche&&bouton('Gras',()=>document.execCommand('bold'),'',tenir),riche&&bouton('Lien',()=>{const s=getSelection();if(!s.rangeCount)return;sel=s.getRangeAt(0).cloneRange();const l=(s.anchorNode.nodeType===1?s.anchorNode:s.anchorNode.parentElement).closest('a');if(!l&&s.isCollapsed){dis('Sélectionnez d’abord les mots à transformer en lien.');return;}
      const c=champLien(l,async u=>{if(l){u?l.setAttribute('href',u):l.replaceWith(...l.childNodes);}else if(u){s.removeAllRanges();s.addRange(sel);document.execCommand('createLink',false,u);}zone.replaceChildren();place();});zone.replaceChildren(c);place();c.querySelector('input').focus();},'',tenir),zone,
    a&&champLien(a,changeLien(a)),element(e)&&bouton('Déplacer, masquer…',()=>{terminer();montreOutils(element(e));},''),bouton('Terminé',terminer,'',{style:'font-weight:600'}));}

// ---------- Photos ----------
function metImage(i,p){i.setAttribute('src',p.chemin);i.removeAttribute('srcset');i.removeAttribute('sizes');if(p.l&&i.hasAttribute('width')){i.setAttribute('width',p.l);i.setAttribute('height',p.h);}else{i.removeAttribute('width');i.removeAttribute('height');}}
const remplace=essaie(async(i,f)=>{f||=(await choisisFichier())[0];if(!f)return;dis('Préparation de la photo…');const p=await D.importe(f);for(const x of [i,src(i)])metImage(x,p);await garde('Photo remplacée'+(i.alt?' : '+court(i.alt,40):''));dis('Photo remplacée.',{action:'Annuler',fait:annuler});place();});
function outilsImage(i){const a=i.closest('a[data-m]'),x=element(i),etape=i.closest('figure')&&!i.closest('.logos,.frise');
  pose(i,bouton('Remplacer la photo',()=>remplace(i),'',{style:'font-weight:600'}),h('label',{},'Description',h('input',{value:i.alt,placeholder:'Ce que montre la photo',onchange:essaie(async e=>{for(const y of [i,src(i)])y.setAttribute('alt',e.target.value);await garde('Description de photo modifiée');})})),a&&champLien(a,changeLien(a)),
    etape&&bouton('Retirer la photo',essaie(async()=>{const f=i.closest('figure'),s=src(i),g=s.closest('figure');for(const [y,z] of [[i,f],[s,g]]){y.remove();if(!z.querySelector('img'))z.remove();}cacheOutils();await garde('Photo retirée');dis('Photo retirée.',{action:'Annuler',fait:annuler});}),''),
    x&&bouton('Déplacer, supprimer…',()=>{ancre=null;montreOutils(x);},''));}
async function ajoutePhoto(li,fs){fs||=await choisisFichier(1);const s=src(li);for(const f of fs){const p=await D.importe(f);let g=s.querySelector('figure'),v=li.querySelector('figure');if(!g){s.querySelector('.vide.photo')?.remove();li.querySelector('.vide.photo')?.remove();g=doc.createElement('figure');s.append(g);v=document.createElement('figure');li.append(v);}
    const i=doc.createElement('img');i.dataset.m=neuf();metImage(i,p);i.alt='';i.setAttribute('loading','lazy');const der=[...g.querySelectorAll('img')].at(-1),derv=[...v.querySelectorAll('img')].at(-1),c=document.importNode(i,true);der?der.after(i):g.prepend(i);derv?derv.after(c):v.prepend(c);}
  if(fs.length){await garde(fs.length>1?`${fs.length} photos ajoutées`:'Photo ajoutée');outilsImage([...li.querySelectorAll('figure img')].at(-1));}}
const remplacePlace=async(e,fs)=>{const c=e.closest('article');if(!c)return ajoutePhoto(e.closest('li,.cote'),fs);
  const [f]=fs||await choisisFichier();if(!f)return;const p=await D.importe(f),s=src(e),i=doc.createElement('img');i.dataset.m=neuf();metImage(i,p);i.alt='';i.setAttribute('loading','lazy');s.replaceWith(i);const v=document.importNode(i,true);e.replaceWith(v);await garde('Photo ajoutée');outilsImage(v);};
// on peut aussi déposer une photo directement dessus
document.addEventListener('dragover',e=>{if(barre&&e.dataTransfer.types.includes('Files'))e.preventDefault();});
document.addEventListener('drop',e=>{if(!barre||!e.dataTransfer.files.length)return;e.preventDefault();if(e.composedPath().includes(hote))return;const f=[...e.dataTransfer.files],c=cible(e),i=c?.matches('img')?c:c?.querySelector?.(':scope>img'),li=e.target.closest('ol>li,.bloc.cote'),place=e.target.closest('.vide.photo');if(i?.dataset.m)remplace(i,f[0]);else if(place)essaie(remplacePlace)(place,f);else if(li)essaie(ajoutePhoto)(li,f);else dis('Déposez la photo sur une image existante ou sur une étape.');});

// ---------- Fiches : événements, activités, projets, sponsors ----------
const imageDe=(c,v)=>!v?'':c?.dossier?(v.includes('/')?v:c.dossier+v)+'.webp':v,dateLisible=d=>d?new Date((d+'-01').slice(0,10)+'T12:00').toLocaleDateString('fr-FR',{...(d.length>7?{day:'numeric'}:{}),month:'long',year:'numeric'}):'';
// « evenements.passes.3 »
function chemin(p){const m=p.split('.'),nom=m.slice(0,2).join('.'),C=COLLECTIONS[nom];return{C,fichier:C.fichier,liste:nom,i:+m[2],lire:d=>(d[C.cle]||=[])};}
// même règle que sur le site : passé à l'heure de fin, ou le lendemain du dernier jour
const estPasse=x=>{const f=x.fin||x.debut,t=(x.heure||'').split('-')[1],m=new Date().toLocaleString('sv-SE',{timeZone:'Europe/Paris'});return !!f&&(t?m.slice(0,16)>=f+' '+t:m.slice(0,f.length)>f);};
const ouvreFichier=async f=>JSON.parse(await D.lire(`data/${f}.json`)),ecrisFichier=async(f,d,l)=>{await D.ecrire(`data/${f}.json`,JSON.stringify(d,null,1)+'\n',l);etat();};
function outilsFiche(e){if(ancre===e)return;const p=e.dataset.fiche,k=chemin(p),z=e.matches('[role=tabpanel]')?e.querySelector('p')||e:e;pose(z,h('span',{className:'nom'},court(e.querySelector('h2,h3,h4,b')?.textContent||e.querySelector('img')?.alt||e.textContent,30)),bouton('Modifier',()=>ouvreFiche(k.liste,k.i),'',{style:'font-weight:600'}),/^(evenements\.aVenir|sport\.aVenir|sport\.activites)$/.test(k.liste)&&bouton('Inscrits',essaie(async()=>{const x=k.lire(await ouvreFichier(k.fichier))[k.i];ouvreInscriptions(x.id,x.titre);}),''),bouton('Voir toute la liste',()=>ouvreListe(k.liste),''));}

let volet;const ferme=()=>{volet?.remove();volet=null;};
function ouvreVolet(nom,corps,pied,retour){terminer();cacheOutils();ferme();volet=h('aside',{className:'panneau',role:'dialog',ariaLabel:nom},h('header',{},retour&&bouton('‹',retour,'rond',{title:'Retour',ariaLabel:'Retour'}),h('h2',{},nom),bouton('×',fermeVolet,'rond',{title:'Fermer',ariaLabel:'Fermer'})),h('div',{className:'corps'},corps),pied&&h('footer',{},pied));R.append(volet);volet.querySelector('header button').focus({preventScroll:true});}
let change=false;function fermeVolet(){ferme();if(change){change=false;recharge();}}
R.addEventListener('keydown',e=>{if(e.key==='Escape'&&volet&&!R.querySelector('dialog')&&!/INPUT|TEXTAREA/.test(e.target.tagName))fermeVolet();});

// ---------- Menu : ajouter, prochaines dates, puis tout le reste ----------
// chaque tuile porte la couleur de la page où le contenu s'affiche
const TUILES=[['Événement','evenement','ev','evenements.aVenir',{}],['Journée vol','vol','sp','sport.aVenir',{type:'vol'}],['Stage','stage','sp','sport.aVenir',{type:'stage'}],['Formation','formation','sp','sport.aVenir',{type:'formation'}],['Actu','actu','ac','actus.actus',{}],['Avancée de projet','avancee','pr','journal.nouvelles',{}]];
const ICONES={'evenements.aVenir':'evenement','sport.aVenir':'vol','sport.activites':'rubrique','actus.actus':'actu','journal.nouvelles':'avancee','galerie.albums':'galerie','projets.projets':'projet','partenaires.partenaires':'partenaire','contacts.sujets':'contact','pages.menu':'haut','pied.cases':'bas'};
const ligneMenu=(icone,nom,note,f)=>h('button',{type:'button',className:'entree-menu',onclick:f},ico(icone),h('span',{},h('b',{},nom),note&&h('small',{},note)));
function ouvreMenu(){const n=D.journal().length,dates=h('div',{className:'dates'}),liste=k=>ligneMenu(ICONES[k],COLLECTIONS[k].nom,null,()=>ouvreListe(k)),part=(t,...e)=>h('section',{className:'part'},h('h3',{},t),h('div',{className:'entrees'},...e));
  ouvreVolet('Menu',[h('h3',{},'Ajouter'),h('div',{className:'tuiles'},...TUILES.map(([nom,i,c,l,x])=>h('button',{type:'button',className:'tuile '+c,onclick:()=>ouvreFiche(l,null,x)},ico(i),h('span',{},nom)))),
    h('section',{className:'part'},h('h3',{},'Prochaines dates'),dates),
    part('Contenus',...['evenements.aVenir','sport.aVenir','sport.activites','actus.actus','journal.nouvelles','galerie.albums','projets.projets','partenaires.partenaires','contacts.sujets'].map(liste)),
    part('Inscriptions',ligneMenu('inscrits','Inscrits','Listes, documents, e-mails',()=>ouvreInscriptions()),ligneMenu('billet','Billets et e-mails','Textes de la carte, du billet et des e-mails',ouvreBillets)),
    part('Le site',ligneMenu('pages','Pages','Créer, régler, supprimer',ouvrePages),liste('pages.menu'),liste('pied.cases'),ligneMenu('reglages','Réglages','Types d’événements, adresses, phrases',ouvreReglages)),
    part('L’équipe',ligneMenu('historique','Historique','Revenir à une version',ouvreHistorique),ligneMenu('cle','Mot de passe',null,ouvreMotDePasse),ligneMenu('sortir','Quitter',null,quitte))]);
  volet.classList.add('accueil');volet.querySelector('header').prepend(h('img',{src:new URL('img/logo-blanc.png',D.BASE).href,alt:''}));
  volet.querySelector('h2').append(h('small',{},n?`${n} changement${n>1?'s':''} à publier`:'Tout est publié'));remplisDates(dates).catch(e=>console.error(e));}
// les quatre prochaines dates, avec les places prises
async function remplisDates(z){const L=[];for(const c of ['evenements.aVenir','sport.aVenir'])(await ouvreFichier(c.split('.')[0])).aVenir?.forEach((x,i)=>{if(!x.masque&&!x.exemple&&!estPasse(x))L.push({x,i,c});});
  L.sort((a,b)=>(a.x.debut||'9').localeCompare(b.x.debut||'9'));if(!L.length){z.append(h('p',{},'Aucune date annoncée. Choisissez une tuile ci-dessus pour en ajouter une.'));return;}
  const J=L.slice(0,4).map(({x,i,c})=>{const d=x.debut&&new Date(x.debut+'T12:00'),n=+x.places||0,mot=h('small',{},x.inscription==='formulaire'?(n?`${n} place${n>1?'s':''}`:'Sans limite de places'):x.inscription?'Inscription ailleurs':'Sans inscription'),jauge=h('i',{className:'jauge',hidden:!n||x.inscription!=='formulaire'});
    const e=h('div',{className:'date-ligne '+(c[0]==='e'?'ev':'sp')},h('button',{type:'button',className:'va',onclick:()=>ouvreFiche(c,i)},h('span',{className:'jour'},h('b',{},d?d.getDate():'?'),d?d.toLocaleDateString('fr-FR',{month:'short'}):'date'),h('span',{className:'quoi'},h('b',{},x.titre),mot,jauge)),x.inscription==='formulaire'&&bouton('Inscrits',()=>ouvreInscriptions(x.id,x.titre),'petit'));
    return{x,n,mot,jauge,e};});z.append(...J.map(j=>j.e));
  const P=await D.inscrits('places').catch(()=>null);if(!P)return;for(const {x,n,mot,jauge} of J){if(x.inscription!=='formulaire')continue;const [a,b]=P[x.id+'|'+(x.debut||'')]||[0,0];mot.textContent=compteMot(a,b,n);jauge.style.setProperty('--part',n?Math.min(1,a/n):0);}}
const quitte=async()=>{terminer();const n=D.journal().length;await D.sors();sessionStorage.removeItem('cae-retour');if(n)alert('Vos changements non publiés sont gardés dans ce navigateur. Vous les retrouverez en revenant dans l’administration.');location.reload();};
const rang=(nom,note,f,...x)=>h('div',{className:'rang'},h('button',{type:'button',className:'ouvre',onclick:f},h('span',{},h('b',{},nom),note&&h('small',{},note))),...x);

// ---------- Blocs : à la fin de la page, puis on les déplace ----------
function ouvreBlocs(zone){
  const met=essaie(async type=>{let ph=[];if(type==='galerie'){for(const f of await choisisFichier(1)){dis('Préparation des photos…');ph.push(await D.importe(f));}if(!ph.length)return;}
    const z=doc.querySelector(zone.matches('main')?'main[data-blocs]':'.blocs'),t=doc.createElement('template');t.innerHTML=bloc(type,ph);const b=t.content.firstChild;z.append('\n  ',b,'\n');
    await garde('Bloc ajouté : '+BLOCS.find(x=>x[0]===type)[1]);recharge(`section[data-m="${b.dataset.m}"]`);});
  ouvreVolet('Ajouter un bloc',[h('p',{},'Il s’ajoute en bas de la page. Vous pourrez ensuite le remplir en cliquant dessus, le monter ou le supprimer.'),...BLOCS.map(([k,n,d])=>rang(n,d,()=>met(k)))]);}

// ---------- Pages : créer, régler, supprimer ----------
const nomFichier=t=>t.normalize('NFD').replace(/\p{M}/gu,'').replace(/[^\w]+/g,'-').replace(/_/g,'-').replace(/^-+|-+$/g,'').toLowerCase().slice(0,40);
const texteJson=d=>JSON.stringify(d,null,1)+'\n',PRIS=['event','contacts','savannah','404','index','page'];
const champSimple=(nom,e,aide)=>h('label',{className:'champ'},h('span',{},nom),e,aide&&h('small',{},aide));
const ouvrePages=essaie(async()=>{const {pages,menu}=await ouvreFichier('pages'),va=p=>async()=>{terminer();await D.attend();location.href=p;},note=p=>p===page?'Page affichée':menu.some(m=>m.lien===p&&!m.masque)||p==='index.html'?'Dans le menu':/^(ACS|Heritage|evtol)/.test(p)||pages.find(x=>x.fichier===p)?.type==='projet'?'Dans « Projets »':'Hors du menu';
  ouvreVolet('Pages',[h('p',{},'Ouvrez une page pour la modifier. Ses réglages (nom, couleur, titre Google) s’ouvrent depuis la page affichée.'),...Object.entries(PAGES).map(([p,n])=>rang(n,note(p),p===page?()=>ouvrePage(p):va(p),p===page&&bouton('Réglages',()=>ouvrePage(p),'petit')))],[bouton('Nouvelle page',ouvreNouvelle,'b fort')],ouvreMenu);});
function ouvreNouvelle(){
  const nom=h('input',{required:true,maxLength:50,placeholder:'Par exemple : Voyage 2027'}),intro=h('textarea',{maxLength:300,style:'min-height:90px'}),c=h('input',{type:'color',value:'#12305c'}),m=h('input',{type:'checkbox',checked:true}),u=h('small',{}),bloc1=h('label',{className:'choix'},m,'L’afficher dans le menu du haut');
  const g=h('fieldset',{className:'champ'},h('legend',{},'Modèle'),...[['simple','Page simple','Un titre, puis les blocs de votre choix.'],['projet','Page projet','Comme ACS ou Héritage : grand titre, Histoire et Avancées. Ajoutée aux projets de l’accueil et à la page Contact.']].map(([k,n,d],i)=>h('label',{className:'choix modele'},h('input',{type:'radio',name:'modele',value:k,checked:!i,onchange:()=>{bloc1.hidden=k==='projet';}}),h('span',{},h('b',{},n),h('small',{},d)))));
  nom.oninput=()=>u.textContent=nomFichier(nom.value)?'Adresse : '+(/^(127|localhost)/.test(D.BASE.hostname)?'cercleaero.estaca.eu/':D.BASE.host+D.BASE.pathname)+nomFichier(nom.value)+'.html':'';
  ouvreVolet('Nouvelle page',[g,h('label',{className:'champ'},h('span',{},'Nom'),nom,u),champSimple('Présentation en une phrase',intro,'Sous le titre, et dans les résultats Google. Modifiable ensuite.'),champSimple('Couleur',c,'Elle est assombrie si besoin, pour que les textes restent lisibles.'),bloc1],
    [bouton('Créer la page',essaie(async e=>{const n=nom.value.trim(),id=nomFichier(n),f=id+'.html',type=g.querySelector(':checked').value;if(!id)throw new Error('Donnez un nom à la page.');
      if(PRIS.includes(id)||Object.keys(PAGES).some(p=>p.toLowerCase()===f)||await D.existe(f))throw new Error('Une page porte déjà ce nom. Choisissez-en un autre.');
      e.currentTarget?.setAttribute('disabled','');const p=type==='projet',i=intro.value.trim()||(p?'Un projet du Cercle Aéronautique de l’ESTACA.':'Une page du Cercle Aéronautique de l’ESTACA.'),d=await ouvreFichier('pages');
      d.pages.push({fichier:f,nom:n,type,...(p?{sujet:id}:{})});if(!p&&m.checked){const k=d.menu.findIndex(x=>x.lien==='contact.html'||x.bouton);d.menu.splice(k<0?d.menu.length:k,0,{nom:n,lien:f});}
      const masque=document.head.querySelector('meta[name=robots]')?.outerHTML;   // site caché de Google : ses nouvelles pages aussi
      await D.ecrire(f,pageNeuve({type,nom:n,intro:i,couleur:c.value,sujet:p&&id}).replace('<meta charset="UTF-8">',x=>x+(masque||'')),'Page créée : '+n);await D.ecrire('data/pages.json',texteJson(d),'',1);
      if(p){const q=await ouvreFichier('projets'),k=await ouvreFichier('contacts');q.projets.push({id,nom:n,texte:i,page:f,couleur:couleurs(c.value,1).style.match(/--pied:(#\w+)/)[1],plan:'img/accueil/plan-dessus-marine.webp',alt:''});const s=k.sujets.findLastIndex(x=>q.projets.some(y=>y.id===x.id));k.sujets.splice(s<0?k.sujets.length:s+1,0,{id,nom:n,court:'L’équipe du projet'});
        await D.ecrire('data/projets.json',texteJson(q),'',1);await D.ecrire('data/contacts.json',texteJson(k),'',1);}
      sessionStorage.setItem('cae-dit','Page créée dans le brouillon. Cliquez sur chaque texte pour le remplir, puis publiez.');await D.attend();location.href=f;}),'b fort')],ouvrePages);nom.focus();}
const ouvrePage=essaie(async p=>{   // toujours la page affichée : ses réglages sont dans son fichier
  const libre=!ORIGINE.includes(p),d=await ouvreFichier('pages'),fiche=d.pages.find(x=>x.fichier===p),m=doc.querySelector('meta[name=description]'),nom=h('input',{value:PAGES[p],maxLength:50}),t=h('input',{value:doc.title}),r=h('textarea',{value:m?.content||'',style:'min-height:110px'}),
    projet=fiche?.type==='projet',couleur=libre&&h('input',{type:'color',value:doc.body.style.getPropertyValue('--choix').trim()||'#12305c'}),avantC=couleur&&couleur.value,entree=d.menu.find(x=>x.lien===p),dans=h('input',{type:'checkbox',checked:!!entree&&!entree.masque}),onglets=[...doc.querySelectorAll('.choix [role=tab]')].map(o=>[o,h('input',{value:o.textContent,maxLength:30})]);
  ouvreVolet('Réglages : '+PAGES[p],[libre&&champSimple('Nom de la page',nom,'Partout sur le site. L’adresse ne change pas : '+p),
    p!=='index.html'&&!projet&&!/^(ACS|Heritage|evtol)/.test(p)&&h('label',{className:'choix',style:'margin-bottom:18px'},dans,'Afficher dans le menu du haut'),
    couleur&&champSimple('Couleur',couleur),onglets.length&&h('fieldset',{className:'champ'},h('legend',{},'Noms des onglets'),...onglets.map(([o,i])=>h('div',{className:'ligne'},i))),
    champSimple('Titre',t,'Nom de l’onglet, et titre dans les résultats Google.'),champSimple('Description',r,'Affichée par Google. Une à deux phrases, 160 caractères environ.')],
    [bouton('Enregistrer',essaie(async()=>{const n=nom.value.trim();if(!t.value.trim()||(libre&&!n))throw new Error('Le nom et le titre sont obligatoires.');if(onglets.some(([,i])=>!i.value.trim()))throw new Error('Chaque onglet doit avoir un nom.');
      if(libre&&n!==PAGES[p]){const g=doc.querySelector('h1');if(g?.textContent.trim()===PAGES[p])g.textContent=n;if(t.value===PAGES[p])t.value=n;}
      doc.title=t.value.trim();let x=m;if(!x){x=doc.createElement('meta');x.name='description';doc.head.append(x);}x.content=r.value.trim();for(const [o,i] of onglets)o.textContent=i.value.trim();
      if(couleur&&couleur.value!==avantC){const c=couleurs(couleur.value,projet);doc.body.setAttribute('style',c.style);const th=doc.querySelector('meta[name=theme-color]');if(th)th.content=c.fond;}
      await garde('Réglages de la page : '+(libre?n:PAGES[p]));const avant=texteJson(d);
      if(libre){fiche.nom=n;if(entree&&entree.nom===PAGES[p])entree.nom=n;}
      if(p!=='index.html'&&!projet&&dans.checked!==(!!entree&&!entree.masque)){if(!dans.checked)entree.masque=true;else if(entree)delete entree.masque;else{const k=d.menu.findIndex(y=>y.lien==='contact.html'||y.bouton);d.menu.splice(k<0?d.menu.length:k,0,{nom:libre?n:PAGES[p],lien:p});}}
      if(texteJson(d)!==avant)await D.ecrire('data/pages.json',texteJson(d),'',1);
      if(projet&&(n!==PAGES[p]||couleur.value!==avantC)){const q=await ouvreFichier('projets'),y=q.projets.find(z=>z.page===p);if(y){if(y.nom===PAGES[p])y.nom=n;y.couleur=doc.body.style.getPropertyValue('--pied').trim();await D.ecrire('data/projets.json',texteJson(q),'',1);}
        const k=await ouvreFichier('contacts'),w=k.sujets.find(z=>z.id===fiche.sujet);if(w&&w.nom===PAGES[p]&&n!==w.nom){w.nom=n;await D.ecrire('data/contacts.json',texteJson(k),'',1);}}
      sessionStorage.setItem('cae-dit','Réglages enregistrés dans le brouillon.');recharge();}),'b fort'),
     libre&&enDeux('Supprimer la page','Cliquer encore pour supprimer',essaie(async()=>{d.pages=d.pages.filter(x=>x!==fiche);d.menu=d.menu.filter(x=>x.lien!==p);await D.ecrire(p,null,'Page supprimée : '+PAGES[p]);await D.ecrire('data/pages.json',texteJson(d),'',1);
       if(projet){const q=await ouvreFichier('projets'),k=await ouvreFichier('contacts');q.projets=q.projets.filter(x=>x.page!==p);k.sujets=k.sujets.filter(x=>x.id!==fiche.sujet);await D.ecrire('data/projets.json',texteJson(q),'',1);await D.ecrire('data/contacts.json',texteJson(k),'',1);}
       sessionStorage.setItem('cae-dit','Page supprimée du brouillon. « Annuler » la fait revenir ; publiez pour l’enlever du site.');await D.attend();location.href='index.html';}),'b danger')].filter(Boolean),ouvrePages);});

// ---------- Textes du site : [clé, nom, texte d'origine] ----------
const champsTextes=(L,r)=>L.map(([k,n,o])=>({k,o,e:champSimple(n,o.length>70?h('textarea',{value:r.textes?.[k]||o,style:'min-height:'+(o.length>150?150:84)+'px'}):h('input',{value:r.textes?.[k]||o}))}));
const poseTextes=(r,C)=>{r.textes||={};for(const {k,o,e} of C){const v=e.querySelector('input,textarea').value.replace(/\s+/g,' ').trim();if(v&&v!==o)r.textes[k]=v;else delete r.textes[k];}};
const carteExemple=()=>({titre:'Visite d’exemple',debut:new Date(Date.now()+30*864e5).toLocaleDateString('sv-SE'),heure:'14:00-17:00',lieu:'Aérodrome de Toussus-le-Noble',adherents:true,questions:[{id:'a',q:'Venez-vous en voiture ?',t:'ouinon'},{id:'b',q:'Plaque d’immatriculation',t:'court',si:{q:'a',r:['Oui']}}],apercu:true});
const ouvreBillets=essaie(async()=>{const r=await ouvreFichier('reglages'),C=BILLETS.map(([t,L])=>[t,champsTextes(L,r)]),sauve=carte=>essaie(async()=>{poseTextes(r,C.flatMap(([,c])=>c));await D.ecrire('data/reglages.json',texteJson(r),'Textes des billets et des e-mails');
    sessionStorage.setItem('cae-dit','Textes enregistrés dans le brouillon.');if(!carte)return recharge();sessionStorage.setItem('cae-carte','1');await D.attend();window.embarquer?recharge():location.href='evenements.html';});
  ouvreVolet('Billets et e-mails',[h('p',{},'Ces textes servent à toutes les inscriptions. Videz une case pour retrouver le texte d’origine. Un message propre à un événement s’écrit dans sa fiche, à « Message aux inscrits ».'),
    ...C.map(([t,c],i)=>h('details',{className:'groupe',open:!i},h('summary',{},t),h('div',{className:'grille'},...c.map(x=>x.e)))),h('p',{style:'margin-top:18px'},'Pour recevoir un vrai billet, publiez, puis Inscrits > Connexion Google > Envoyer un e-mail d’essai. Il arrive à cercleaero@estaca.eu.')],
    [bouton('Enregistrer',sauve(),'b fort'),bouton('Enregistrer et voir la carte',sauve(1))],ouvreMenu);});

// ---------- Réglages du site ----------
const ouvreReglages=essaie(async()=>{const r=await ouvreFichier('reglages'),z=h('div',{}),ligne=(t={})=>{const e=h('div',{className:'ligne'},h('input',{value:t.nom||'',placeholder:'Visite',ariaLabel:'Nom du type'}),h('input',{value:t.pluriel||'',placeholder:'Visites',ariaLabel:'Au pluriel'}),bouton('Retirer',()=>e.remove(),'petit'));e.t=t;return e;};
  z.append(...(r.types||[]).map(ligne));const dom=h('input',{value:(r.domaines||[]).join(', '),spellcheck:false}),ph=champsTextes(PHRASES,r);
  ouvreVolet('Réglages du site',[h('fieldset',{className:'champ'},h('legend',{},'Types d’événements'),h('small',{style:'margin:0 0 8px'},'Au singulier, puis au pluriel pour les filtres.'),z,bouton('Ajouter un type',()=>{const e=ligne();z.append(e);e.querySelector('input').focus();})),
    champSimple('Adresses e-mail acceptées à l’inscription',dom,'Ce qui suit le @. Plusieurs : séparez par une virgule.'),h('h3',{},'Phrases du site'),h('p',{},'Videz une case pour retrouver le texte d’origine.'),...ph.map(x=>x.e)],
    [bouton('Enregistrer',essaie(async()=>{const types=[...z.children].map(e=>{const [a,b]=[...e.querySelectorAll('input')].map(i=>i.value.trim());return a&&{id:e.t.id||nomFichier(a),nom:a,pluriel:b||a};}).filter(Boolean);
      if(!types.length)throw new Error('Gardez au moins un type d’événement.');if(new Set(types.map(t=>t.id)).size<types.length||types.some(t=>!t.id||['vol','stage','formation'].includes(t.id)))throw new Error('Deux types portent le même nom, ou un nom réservé à la page Sport.');
      const ev=await ouvreFichier('evenements'),pris=[...ev.aVenir,...ev.passes].find(e=>!types.some(t=>t.id===e.type));if(pris)throw new Error(`Ce type sert encore, par exemple pour « ${court(pris.titre,40)} ». Changez d’abord cette fiche.`);
      const ds=[...new Set(dom.value.toLowerCase().split(/[\s,;]+/).map(x=>x.replace(/^@/,'')).filter(Boolean))];if(!ds.length||ds.some(x=>!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(x)))throw new Error('Adresses acceptées : écrivez par exemple estaca.eu');
      r.types=types;r.domaines=ds;poseTextes(r,ph);
      await D.ecrire('data/reglages.json',texteJson(r),'Réglages du site');sessionStorage.setItem('cae-dit','Réglages enregistrés dans le brouillon.');recharge();}),'b fort')],ouvreMenu);});

const ouvreListe=essaie(async nom=>{const k=chemin(nom+'.0'),{C}=k;if(C.avec)return ouvreListe(C.avec);const d=await ouvreFichier(k.fichier),l=k.lire(d),zone=h('div',{});
  const maj=essaie(async lib=>{await ecrisFichier(k.fichier,d,lib);change=true;dessine();});
  const ligne=(nom,l,i)=>{const x=l[i],r=h('div',{className:'rang'+(x.masque?' masque':'')});r.x=x;const im=C.image&&imageDe(C,x[C.image]);
    r.append(!C.tri&&h('button',{type:'button',className:'poignee',title:'Glisser pour changer l’ordre',onpointerdown:e=>glisse(e,r,()=>[...zone.children],()=>{const o=[...zone.children].map(c=>c.x);l.splice(0,l.length,...o);maj('Ordre changé : '+C.nom);}),onkeydown:e=>{const p={ArrowUp:-1,ArrowDown:1}[e.key];if(!p||!l[i+p])return;e.preventDefault();[l[i],l[i+p]]=[l[i+p],l[i]];maj('Ordre changé : '+C.nom);}},'⋮⋮')||'',
      h('button',{type:'button',className:'ouvre',onclick:()=>ouvreFiche(nom,i)},im&&h('img',{src:new URL(im,D.BASE).href,alt:'',loading:'lazy',style:x.fond?'background:'+x.fond:''}),h('span',{},h('b',{},x[C.titre]||'Sans titre'),(x.debut||x.masque||C.dates)&&h('small',{},[x.debut?dateLisible(x.debut):C.dates&&'Date à préciser',C.dates&&[...TYPES,...TYPES_SPORT].find(t=>t[0]===x.type)?.[1].toLowerCase(),x.masque&&'masqué'].filter(Boolean).join(', ')))),
      bouton(x.masque?'Afficher':'Masquer',()=>{x.masque?delete x.masque:x.masque=true;maj((x.masque?'Masqué : ':'Affiché : ')+x[C.titre]);},'petit'),
      bouton('Supprimer',()=>{l.splice(i,1);maj('Supprimé : '+x[C.titre]);dis(`« ${court(x[C.titre]||'')} » supprimé.`,{action:'Annuler',fait:async()=>{await D.annule();change=true;etat();ouvreListe(nom);}});},'petit'));return r;};
  // événements : une seule liste, les dates passées se rangent toutes seules en dessous
  const dessine=()=>{if(!C.dates){zone.replaceChildren(...(l.length?l.map((x,i)=>ligne(nom,l,i)):[h('p',{},'La liste est vide.')]));return;}
    const p=chemin(C.dates+'.0').lire(d),T=[...l.map((x,i)=>[nom,l,i]),...p.map((x,i)=>[C.dates,p,i])],q=([,m,i])=>m[i].debut||'9',passe=([n,m,i])=>n!==nom||estPasse(m[i]),A=T.filter(t=>!passe(t)).sort((a,b)=>q(a).localeCompare(q(b))),B=T.filter(passe).sort((a,b)=>q(b).localeCompare(q(a)));
    zone.replaceChildren(h('h3',{},'À venir'),...(A.length?A.map(t=>ligne(...t)):[h('p',{},'Rien d’annoncé.')]),h('h3',{},'Déjà passés'),...(B.length?B.map(t=>ligne(...t)):[h('p',{},'Les dates passées arriveront ici toutes seules.')]));};dessine();
  const I=C.interrupteur;
  ouvreVolet(C.nom,[I&&h('label',{className:'choix'},h('input',{type:'checkbox',checked:!!d[I[0]],onchange:e=>{d[I[0]]=e.target.checked;maj(`${e.target.checked?'Affiché':'Masqué'} : bandeau ${C.nom}`);}}),I[1]),C.dates?h('p',{},'Une date passée descend toute seule dans « Déjà passés ». Ouvrez sa fiche pour y ajouter les photos.'):C.tri&&h('p',{},'Classés automatiquement par date.'),zone],[bouton('Ajouter '+C.un,()=>ouvreFiche(nom,null),'b fort')],ouvreMenu);});

const ouvreFiche=essaie(async(nom,i,depart={})=>{
  const k=chemin(nom+'.0'),{C}=k,d=await ouvreFichier(k.fichier),l=k.lire(d),neuve=i==null,x=neuve?{...structuredClone(C.neuf||{}),...structuredClone(depart)}:structuredClone(l[i]),f=h('form',{noValidate:true}),champs=C.champs.filter(c=>c.c),date=!!(C.dates||C.avec);if(!x)throw new Error('Cette fiche a changé. Rechargez la page.');
  const lisTout=()=>{for(const c of champs)c.lit&&c.lit();
    if(x.fin&&x.fin<x.debut)throw new Error('La date de fin tombe avant la date de début.');if(x.fin===x.debut)delete x.fin;
    const [a,b]=date?(x.heure||'').split('-'):[];if(b&&!x.fin&&b<=a)throw new Error('L’heure de fin doit être après l’heure de début.');
    if(x.limite&&x.ouverture&&x.limite.slice(0,x.ouverture.length)<x.ouverture.slice(0,x.limite.length))throw new Error('Les inscriptions ferment avant d’ouvrir. Vérifiez les deux dates.');};
  const sauve=async()=>{const m=f.querySelector(':invalid');if(m){const g=m.closest('details');if(g)g.open=true;m.reportValidity();return;}
    lisTout();for(const c of champs)if(c.requis&&!x[c.c]){dis(`Il manque : ${c.nom.toLowerCase()}.`,{mal:1});return;}
    if(x.exemple){delete x.exemple;delete x.id;if(x.panneau==='PROCHAIN ÉVÉNEMENT')delete x.panneau;}if(!x.id&&champs.some(c=>c.c==='debut'||c.c==='page'||c.c==='court'))x.id=(x[C.titre].normalize('NFD').replace(/\p{M}/gu,'').replace(/[^\w]+/g,'-').replace(/^-|-$/g,'').toLowerCase().slice(0,30)||'fiche')+'-'+Date.now().toString(36).slice(-4);
    if('debut' in x&&!x.titre)return;if(C.tri&&!Array.isArray(x.texte))x.texte=[];
    if(neuve)l.push(x);else l[i]=x;if(C.tri)l.sort(C.tri);
    await ecrisFichier(k.fichier,d,(neuve?'Ajouté : ':'Modifié : ')+court(x[C.titre]));return l.indexOf(x);};
  const fini=async(la)=>{ferme();change=false;const p=C.partout||C.aussi?.includes(page)||(C.journal&&document.querySelector('.journal'))?page:C.page;if(p===page)recharge(`[data-fiche="${nom}.${la}"]`);else dis('Enregistré dans le brouillon.',{action:'Voir la page '+PAGES[p],fait:()=>{sessionStorage.setItem('cae-retour',JSON.stringify({y:0,cible:`[data-fiche="${nom}.${la}"]`}));location.href=p;}});};
  // « Voir le formulaire » : la vraie carte d'embarquement, avec la fiche telle qu'elle est à l'écran
  const apercu=window.embarquer&&essaie(async()=>{lisTout();window.embarquer({...x,titre:x.titre||'Sans titre',mot:C.fichier==='sport'?'Activité':'',jours:null,inscription:'formulaire',apercu:true});});
  let zone=f;const passee=date&&(C.avec||estPasse(x)),groupes=[];
  for(const c of C.champs){if(c.groupe){const g=h('details',{className:'groupe',open:!(c.inscrits&&passee)},h('summary',{},c.groupe),zone=h('div',{className:'grille'}));g.apres=c.apres;groupes.push(g);continue;}
    const e=champ(c,x,apercu);if(c.form)e.dataset.form=c.form;if(c.ici)e.dataset.ici='';if(c.demi)e.classList.add('demi');zone.append(e);}
  f.append(...(passee?groupes.sort((a,b)=>!!b.apres-!!a.apres):groupes));f.onsubmit=e=>{e.preventDefault();};
  const reglages=()=>{const v=f.querySelector('.modes input:checked')?.value;f.classList.toggle('ailleurs',!!v&&v!=='formulaire');f.classList.toggle('sans',v==='');f.classList.toggle('par-date',!!champs.some(c=>c.ici)&&!!f.querySelector('[name=type]')?.value);};f.addEventListener('change',reglages);reglages();
  ouvreVolet(neuve?'Ajouter '+(date?({vol:'une journée vol',stage:'un stage',formation:'une formation'}[x.type]||C.un):C.un):x[C.titre],[passee&&h('p',{},'Cette date est passée. Ajoutez ses photos ci-dessous : elles s’affichent sur la page et dans la galerie.'),f],[bouton('Enregistrer',essaie(async()=>{const n=await sauve();if(n!=null)await fini(n);}),'b fort'),
    !neuve&&date&&bouton('Dupliquer',()=>{const {id,debut,fin,ouverture,limite,photos,masque,...y}=structuredClone(x);if(C.avec&&!('inscription' in y))Object.assign(y,{inscription:'formulaire',attente:true});ouvreFiche(C.avec||nom,null,y);dis('Copie prête : choisissez la nouvelle date, puis enregistrez.');}),
    !neuve&&/^(evenements|sport)\.(aVenir|activites)$/.test(nom)&&bouton('Inscrits',()=>ouvreInscriptions(x.id,x.titre)),
    !neuve&&bouton('Supprimer',essaie(async()=>{l.splice(i,1);await ecrisFichier(k.fichier,d,'Supprimé : '+court(x[C.titre]));change=true;ouvreListe(nom);dis('Fiche supprimée.',{action:'Annuler',fait:async()=>{await D.annule();change=true;etat();ouvreListe(nom);}});}),'b danger')],()=>ouvreListe(nom));volet.classList.add('fiche');});

// Un champ de fiche. « lit » recopie la saisie dans la fiche au moment d'enregistrer.
function champ(c,x,apercu){
  const v=x[c.c],cadre=(e,groupe)=>h(groupe?'fieldset':'label',{className:'champ'},h(groupe?'legend':'span',{},c.nom+(c.requis?' (obligatoire)':'')),e,c.aide&&h('small',{},c.aide)),mets=n=>{if(n===''||n==null||(Array.isArray(n)&&!n.length&&!Array.isArray(v)))delete x[c.c];else x[c.c]=n;};
  const simple=(p)=>{const i=h('input',{value:v??'',required:!!c.requis,...p});c.lit=()=>mets(i.value.trim());return cadre(i);};
  c.lit=null;
  if(!c.t)return simple({maxLength:c.long||300});
  if(c.t==='texte'){const t=h('textarea',{value:v||''});c.lit=()=>{x[c.c]=t.value.replace(/\s*\n\s*/g,' ').trim();};return cadre(t);}
  if(c.t==='paragraphes'){const t=h('textarea',{value:(v||[]).join('\n\n'),style:'min-height:190px'});c.lit=()=>{x[c.c]=t.value.split(/\n[^\S\n]*\n\s*/).map(p=>p.replace(/[^\S\n]*\n[^\S\n]*/g,'\n').trim()).filter(Boolean);};return cadre(t);}
  if(c.t==='long'){const t=h('textarea',{value:v||'',maxLength:1000,style:'min-height:96px'});c.lit=()=>mets(t.value.trim());return cadre(t);}
  // « 2024-06 » : une ancienne date sans jour, gardée tant qu'on ne la change pas
  if(c.t==='date'){const i=h('input',{type:'date',value:v??'',required:!!c.requis});c.lit=()=>mets(i.value||(v?.length===7?v:''));return cadre(i);}
  if(c.t==='heures'){const [a,b]=/^\d\d:\d\d/.test(v||'')?v.split('-'):[],i=h('input',{type:'time',value:a||''}),j=h('input',{type:'time',value:b||''});c.lit=()=>{if(j.value&&!i.value)throw new Error('Indiquez aussi l’heure de début.');mets([i.value,j.value].filter(Boolean).join('-'));};
    return h('div',{className:'paire'},h('label',{className:'champ'},h('span',{},'Heure de début'),i),h('label',{className:'champ'},h('span',{},'Heure de fin'),j));}
  if(c.t==='moment'){const [a,b='']=(v||'').split('T'),i=h('input',{type:'date',value:a||'',ariaLabel:c.nom+', date'}),j=h('input',{type:'time',value:b,ariaLabel:c.nom+', heure'});c.lit=()=>{if(j.value&&!i.value)throw new Error(`« ${c.nom} » : choisissez aussi la date.`);mets(i.value&&i.value+(j.value?'T'+j.value:''));};return cadre(h('div',{className:'paire'},i,j),1);}
  if(c.t==='questions'){const q=questions(h,bouton,v,apercu);c.lit=()=>mets(q.lit());return cadre(q.e,1);}
  // pièces jointes : un nom lisible et un fichier public
  if(c.t==='fichiers'){let val=structuredClone(v||[]);const z=h('div',{}),b=h('button',{type:'button',className:'depose'},'Ajouter un PDF ou une image, ou le déposer ici'),
      vue=()=>z.replaceChildren(...val.map((p,i)=>h('div',{className:'ligne'},h('input',{value:p.nom,ariaLabel:'Nom affiché',maxLength:80,oninput:e=>{p.nom=e.target.value;}}),h('small',{style:'flex:none;margin:0'},/\.pdf$/.test(p.fichier)?'PDF':'Image'),bouton('Retirer',()=>{val.splice(i,1);vue();},'petit')))),
      prend=essaie(async fs=>{try{for(const f of fs){b.textContent='Préparation…';val.push({nom:f.name.replace(/\.\w+$/,'').replace(/[_-]+/g,' ').trim(),fichier:await D.importePiece(f)});vue();}}finally{b.textContent='Ajouter un PDF ou une image, ou le déposer ici';}});
    b.onclick=async()=>prend(await choisisFichier(1,'application/pdf,image/*'));depot(b,prend);vue();c.lit=()=>mets(val.map(p=>({...p,nom:p.nom.trim()||'Document'})));return cadre(h('div',{},z,b),1);}
  if(c.t==='mails'){const i=h('input',{value:v??'',placeholder:'cercleaero@estaca.eu',spellcheck:false,autocapitalize:'none'});c.lit=()=>{const l=[...new Set(i.value.split(/[\s,;]+/).filter(Boolean))];if(l.length===1&&l[0].toLowerCase()==='non')return mets('non');if(l.length>5||l.some(m=>!/^[^\s@,;<>"]+@[^\s@,;<>"]+\.[A-Za-z]{2,}$/.test(m)))throw new Error(`« ${c.nom} » : écrivez une adresse e-mail complète, cinq au plus.`);mets(l.join(', '));};return cadre(i);}
  if(c.t==='nombre'){const i=h('input',{type:'number',min:1,max:9999,step:1,value:v??'',style:'max-width:150px'});c.lit=()=>mets(i.value===''?'':+i.value);return cadre(i);}
  if(c.t==='oui'){const i=h('input',{type:'checkbox',checked:!!v});c.lit=()=>mets(i.checked||'');return cadre(h('label',{className:'choix'},i,c.mot),1);}
  if(c.t==='lien'){const i=h('input',{value:v??'',placeholder:'https://…',spellcheck:false});c.lit=()=>mets(lien(i.value));if(!c.post)return cadre(i);
    // dit tout de suite si l'adresse est bien celle d'une publication
    const m=h('small',{role:'status',style:'font-weight:600'}),e=cadre(i),dit=()=>{const u=i.value.trim(),p=Site.post(u);m.textContent=p?(p.reseau==='YouTube'?'Vidéo YouTube':'Publication '+p.reseau)+' reconnue : elle se lira sur le site.':/instagram\.com\/share\//.test(u)?'Adresse de partage : ouvrez-la dans un navigateur, puis recopiez l’adresse affichée en haut.':/instagram\.com|linkedin\.com|lnkd\.in/.test(u)?'Cette adresse ne mène pas à une publication précise : elle s’ouvrira à part.':'';};i.oninput=dit;dit();i.after(m);return e;}
  if(c.t==='choix'){const s=h('select',{name:c.c},...c.choix.map(([k,n])=>h('option',{value:k,selected:String(v??'')===k},n)));c.lit=()=>mets(c.nombre&&s.value!==''?+s.value:s.value);return cadre(s);}
  if(c.t==='couleur'){const i=h('input',{type:'color',value:v||'#12305c'}),o=h('input',{type:'checkbox',checked:!!v});i.oninput=()=>o.checked=true;c.lit=()=>mets(o.checked?i.value:'');return cadre(h('div',{className:'choix'},o,'Utiliser cette couleur',i),1);}
  if(c.t==='inscription'){const MODES=[['formulaire','Formulaire du site','Places, questions, billet'],['helloasso','HelloAsso','Pour une activité payante'],['forms','Forms ou autre lien','Microsoft, Google…'],['','Sans inscription','Entrée libre']],type=!v?'':!/^https:/.test(v)?'formulaire':/helloasso\.com/.test(v)?'helloasso':'forms',n='ins'+Math.random(),u=h('input',{value:/^https:/.test(v||'')?v:'',spellcheck:false,ariaLabel:'Adresse de la page d’inscription'}),
      montre=k=>{u.hidden=!k||k==='formulaire';u.placeholder=k==='helloasso'?'https://www.helloasso.com/…':'https://forms.office.com/…';},z=h('div',{},h('div',{className:'modes'},...MODES.map(([k,t,d])=>h('label',{},h('input',{type:'radio',name:n,value:k,checked:type===k,onchange:()=>{montre(k);if(!u.hidden)u.focus();}}),h('b',{},t),h('small',{},d)))),u);montre(type);
    c.lit=()=>{const k=z.querySelector('.modes :checked').value;if(!k||k==='formulaire'){x[c.c]=k;return;}const a=lien(u.value);if(!/^https:/.test(a))throw new Error('Collez le lien de la page d’inscription. Il commence par https://');if(k==='helloasso'&&!/helloasso\.com/.test(a))throw new Error('Ce lien n’est pas une page HelloAsso. Choisissez « Forms ou autre lien ».');x[c.c]=a;};return cadre(z,1);}
  if(c.t==='photo'||c.t==='image'){let val=v||'';const im=h('img',{className:'apercu',alt:''}),b=h('button',{type:'button',className:'depose'}),o=bouton('Retirer',()=>{val='';vue();},'petit');
    const vue=()=>{im.hidden=o.hidden=!val;if(val)im.src=new URL(imageDe(c,val),D.BASE).href;b.textContent=val?'Remplacer, ou déposer une autre image':'Choisir une image, ou la déposer ici';},prend=essaie(async f=>{if(!f)return;b.textContent='Préparation…';try{const p=await D.importe(f,{max:c.max,vignette:c.t==='photo'});val=c.t==='photo'?p.nom:p.chemin;}finally{vue();}});
    b.onclick=async()=>prend((await choisisFichier())[0]);depot(b,fs=>prend(fs[0]));vue();c.lit=()=>mets(val);return cadre(h('div',{},im,b,o),1);}
  if(c.t==='album'){let val=structuredClone(v||[]);const g=h('div',{className:'album'}),b=h('button',{type:'button',className:'depose'},'Ajouter des photos, ou les déposer ici');
    const vue=()=>g.replaceChildren(...val.map((p,i)=>{const e=h('div',{className:'photo'});e.p=p;const im=h('img',{src:new URL((p.image.includes('/')?p.image:c.dossier+p.image)+'-p.webp',D.BASE).href,alt:`Photo ${i+1}`,ondragstart:ev=>ev.preventDefault(),title:'Glisser pour changer l’ordre',onpointerdown:ev=>glisse(ev,e,()=>[...g.children],()=>{val=[...g.children].map(z=>z.p);vue();})});
      e.append(im,h('label',{},h('input',{type:'checkbox',checked:!!p.affiche,onchange:ev=>{ev.target.checked?p.affiche=true:delete p.affiche;}}),'Affiche'),bouton('Retirer',()=>{val.splice(val.indexOf(p),1);vue();},'petit'));return e;}));
    const prend=essaie(async fs=>{let n=0;try{for(const f of fs){b.textContent=`Préparation ${++n} sur ${fs.length}…`;val.push({image:(await D.importe(f,{max:1600,vignette:true})).nom});vue();}}finally{b.textContent='Ajouter des photos, ou les déposer ici';}});b.onclick=async()=>prend(await choisisFichier(1));depot(b,prend);vue();c.lit=()=>mets(val);return cadre(h('div',{},g,b),1);}
  if(c.t==='paires'||c.t==='dates'){const z=h('div',{}),l=(a,b)=>{const r=h('div',{className:'ligne'},c.t==='dates'?h('input',{type:'date',value:a||'',ariaLabel:'Date'}):[h('input',{value:a||'',placeholder:'Intitulé',ariaLabel:'Intitulé',style:'flex:0 1 38%'}),h('input',{value:b||'',placeholder:'Valeur',ariaLabel:'Valeur'})],bouton('Retirer',()=>r.remove(),'petit'));return r;};
    for(const p of v||[])z.append(c.t==='dates'?l(p):l(...p));c.lit=()=>{const r=[...z.children].map(e=>[...e.querySelectorAll('input')].map(i=>i.value.trim())).filter(e=>e[0]);mets(c.t==='dates'?r.map(e=>e[0]):r);};return cadre(h('div',{},z,bouton('Ajouter une ligne',()=>{const r=l();z.append(r);r.querySelector('input').focus();})),1);}
  // jours de la semaine ouverts, chacun avec ses créneaux : {"4":["14:00-14:30"]}
  if(c.t==='semaine'){const jours=JOURS.map(([n,nomJour])=>{const z=h('div',{}),lis=()=>[...z.children].map(e=>[...e.querySelectorAll('input')].map(i=>i.value)),heure=(t,quoi)=>h('input',{type:'time',value:t||'',ariaLabel:`${nomJour}, ${quoi}`}),l=(a,b)=>{const r=h('div',{className:'ligne'},heure(a,'début'),h('span',{},'à'),heure(b,'fin'),bouton('Retirer',()=>r.remove(),'petit'));return r;},
      // le créneau ajouté reprend la durée et la pause des précédents
      ajoute=()=>{const L=lis().filter(([a,b])=>a&&b),m=t=>+t.slice(0,2)*60+ +t.slice(3),t=x=>String(x/60|0).padStart(2,'0')+':'+String(x%60).padStart(2,'0'),d=L.at(-1),p=L.at(-2),debut=d&&m(d[1])+(p?Math.max(0,m(d[0])-m(p[1])):0),fin=d&&debut+m(d[1])-m(d[0]),r=d&&fin<1440?l(t(debut),t(fin)):l();z.append(r);r.querySelector('input').focus();},
      bloc=h('div',{className:'creneaux-jour',hidden:!v?.[n]},z,bouton('Ajouter un créneau',ajoute)),coche=h('input',{type:'checkbox',checked:!!v?.[n],onchange:()=>{bloc.hidden=!coche.checked;}});
      z.append(...(v?.[n]||[]).map(p=>l(...p.split('-'))));
      return{n,nomJour,coche,lis,e:h('div',{},h('label',{className:'choix'},coche,nomJour),bloc)};});
    c.lit=()=>{const r={};for(const {n,nomJour,coche,lis} of jours){if(!coche.checked)continue;const L=lis().filter(([a,b])=>a||b).sort(([a],[b])=>a.localeCompare(b));
        L.forEach(([a,b],i)=>{if(!a||!b||a>=b)throw new Error(`${nomJour} : indiquez le début du créneau, puis une fin plus tard dans la journée.`);if(i&&a<L[i-1][1])throw new Error(`${nomJour} : le créneau de ${a} commence avant la fin du précédent.`);});r[n]=L.map(p=>p.join('-'));}
      mets(Object.keys(r).length?r:'');};return cadre(h('div',{},...jours.map(j=>j.e)),1);}
  // dates sans séance : toute la journée, ou un seul créneau de ce jour-là
  if(c.t==='annulations'){const z=h('div',{}),l=(p='')=>{const [j,k='']=p.split(' '),s=h('select',{ariaLabel:'Créneau'}),d=h('input',{type:'date',value:j,ariaLabel:'Date',onchange:()=>vue('')}),
      vue=k=>{const H=d.value&&x.jourSemaine?.[new Date(d.value+'T12:00').getDay()]||[];s.replaceChildren(...[['','Toute la journée'],...[...new Set([...H,...(k?[k]:[])])].map(y=>[y,y.replace('-',' à ')])].map(([y,n])=>h('option',{value:y,selected:y===k},n)));s.hidden=s.length<2;},r=h('div',{className:'ligne'},d,s,bouton('Retirer',()=>r.remove(),'petit'));vue(k);return r;};
    z.append(...(v||[]).map(p=>l(p)));c.lit=()=>mets([...new Set([...z.children].map(e=>[e.querySelector('input').value,e.querySelector('select').value]).filter(([j])=>j).map(e=>e.filter(Boolean).join(' ')))].sort());
    return cadre(h('div',{},z,bouton('Ajouter une date',()=>{const r=l();z.append(r);r.querySelector('input').focus();})),1);}
}
function depot(e,f){e.addEventListener('dragover',x=>{x.preventDefault();e.classList.add('dessus');});e.addEventListener('dragleave',()=>e.classList.remove('dessus'));e.addEventListener('drop',x=>{x.preventDefault();e.classList.remove('dessus');f([...x.dataTransfer.files]);});}

// ---------- Inscriptions : la liste est privée, elle vient du service d'inscription et n'entre jamais dans le site ----------
const jourLong=d=>new Date(d.slice(0,10)+'T12:00').toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long',year:'numeric'})+(d[10]?', '+d.slice(11).replace('-',' à '):'');
const compteMot=(o,a,n)=>[`${o} inscrit${o>1?'s':''}${n?` sur ${n}`:''}`,a&&`${a} en attente`].filter(Boolean).join(', ');
// deux clics pour les gestes qu'« Annuler » ne rattrape pas
const enDeux=(t,sur,f,c)=>bouton(t,async e=>{const b=e.currentTarget;if(!b.dataset.sur){b.dataset.sur=1;b.textContent=sur;setTimeout(()=>{delete b.dataset.sur;b.textContent=t;},5000);return;}b.disabled=true;await f();b.disabled=false;},c);
const ouvreInscriptions=essaie(async(id,nomFiche,creneau)=>{
  const google=await D.adresseGoogle(),ligneOuverte=await D.enLigne();let L;
  try{L=await D.inscrits('liste');}catch(e){if(!google||D.source.essais)throw e;dis(e.message,{mal:1});return ouvreGoogle();}   // Google ne répond pas : on montre le branchement
  const publie=async f=>{const r=await fetch(new URL(`data/${f}.json?direct=${Date.now()}`,D.BASE));return r.json();},[e,s]=await Promise.all([publie('evenements'),publie('sport')]),fiches=[...e.aVenir||[],...s.aVenir||[],...s.activites||[]],places=x=>fiches.find(f=>f.id===x)?.places;
  const groupes=new Map();for(const x of L){const c=x.ev+'|'+x.creneau;if(!groupes.has(c))groupes.set(c,{ev:x.ev,creneau:x.creneau,titre:fiches.find(f=>f.id===x.ev)?.titre||x.titre,l:[]});groupes.get(c).l.push(x);}
  const tous=[...groupes.values()].sort((a,b)=>(a.creneau||'9').localeCompare(b.creneau||'9')),oui=g=>g.l.filter(x=>x.etat==='confirme'),non=g=>g.l.filter(x=>x.etat!=='confirme'),mot=g=>compteMot(oui(g).length,non(g).length,places(g.ev));
  const g=creneau!=null&&groupes.get(id+'|'+creneau);
  if(!g){const vus=id?tous.filter(x=>x.ev===id):tous;if(id&&vus.length===1)return ouvreInscriptions(id,nomFiche,vus[0].creneau);
    return ouvreVolet(id?'Inscrits : '+nomFiche:'Inscriptions',[!vus.length&&h('p',{},id&&!fiches.some(f=>f.id===id)?'Publiez d’abord cette fiche : les inscriptions s’ouvriront ensuite.':'Aucune inscription pour l’instant. Elles apparaîtront ici dès la première.'),
      ...vus.map(g=>h('div',{className:'rang'},h('button',{type:'button',className:'ouvre',onclick:()=>ouvreInscriptions(g.ev,g.titre,g.creneau)},h('span',{},h('b',{},g.titre),h('small',{},g.creneau?jourLong(g.creneau):'Date à préciser'),h('small',{},mot(g)))))),h('p',{style:'margin-top:18px'},google?(D.source.essais?'Essais faits sur la maquette, gardés sur cet ordinateur.':'Vraies inscriptions, gardées dans votre tableau Google.')+' Elles sont effacées trois mois après la date.':'Essais faits sur la maquette. Les vraies inscriptions arriveront ici une fois Google branché.')],
      id?null:[bouton('Connexion Google',()=>ouvreGoogle(),'b'),google&&!ligneOuverte&&bouton(D.source.essais?'Voir les vraies inscriptions':'Voir les essais de la maquette',()=>{D.source.essais=!D.source.essais;ouvreInscriptions();},'b')].filter(Boolean),id?()=>ouvreInscriptions():ouvreMenu);}
  const encore=()=>ouvreInscriptions(id,g.titre,creneau),suite=(r,t)=>dis(r.promus?.length?`${t} ${r.promus.map(p=>p.nom).join(', ')} : place obtenue depuis la liste d’attente. ${r.mail?'Un e-mail vient de partir.':'À prévenir : '+r.promus.map(p=>p.mail).join(', ')}`:t);
  // un document ne passe que par ici : il n'a aucune adresse publique
  const telecharge=async(x,n)=>{const d=await D.inscrits('document',{id:x.id,n}),a=h('a',{href:URL.createObjectURL(new Blob([Uint8Array.from(atob(d.contenu),c=>c.charCodeAt(0))],{type:d.type})),download:`${x.nom}-${x.prenom}-${d.nom}`.normalize('NFD').replace(/\p{M}/gu,'').replace(/[^\w-]+/g,'-')+'.'+d.ext});a.click();setTimeout(()=>URL.revokeObjectURL(a.href),9000);};
  const ligne=x=>h('div',{className:'rang'},h('span',{style:'flex:1;min-width:0;overflow-wrap:anywhere'},h('b',{},x.prenom+' '+x.nom),h('small',{},x.mail),h('small',{},[x.numero&&'N° '+x.numero,x.adherent==='Oui'&&'se dit adhérent'].filter(Boolean).join(', ')),...Object.entries(x.reponses||{}).map(([q,r])=>h('small',{},`${q}${/[?:]$/.test(q)?'':' :'} ${r}`)),...(x.docs||[]).map((d,n)=>bouton('Ouvrir : '+d.nom,essaie(()=>telecharge(x,n)),'petit'))),enDeux('Retirer','Confirmer',essaie(async()=>{const r=await D.inscrits('retirer',{id:x.id});await encore();suite(r,`${x.prenom} ${x.nom} : inscription retirée.`);}),'petit'));
  const partie=(t,l)=>l.length?[h('h3',{},`${t} (${l.length})`),...l.map(ligne)]:[];
  ouvreVolet(g.titre,[h('p',{},(g.creneau?jourLong(g.creneau):'Date à préciser')+'. '+mot(g)+'.'),...partie('Inscrits',oui(g)),...partie('Liste d’attente',non(g))],
    [bouton('Copier les e-mails',essaie(async()=>{await navigator.clipboard.writeText(oui(g).map(x=>x.mail).join(', '));dis('E-mails des inscrits copiés. Collez-les en « Cci » pour ne pas les montrer à tout le monde.');}),'b fort'),
     bouton('Télécharger la liste',()=>{const t=v=>{v=String(v);return '"'+(/^[=+\-@]/.test(v)?"'"+v:v).replace(/"/g,'""')+'"';},tout=[...oui(g),...non(g)],Q=[...new Set(tout.flatMap(x=>Object.keys(x.reponses||{})))],c=[['Nom','Prénom','Numéro étudiant','E-mail','Adhérent',...Q,'Documents','État','Inscription le'],...tout.map(x=>[x.nom,x.prenom,x.numero||'',x.mail,x.adherent,...Q.map(q=>x.reponses?.[q]||''),(x.docs||[]).map(d=>d.nom).join(', '),x.etat==='confirme'?'Inscrit':'En attente',x.quand.replace('T',' ')])].map(r=>r.map(t).join(';')).join('\r\n');
       const a=h('a',{href:URL.createObjectURL(new Blob(['\ufeff'+c],{type:'text/csv'})),download:`inscrits-${id}${creneau?'-'+creneau.replace(/[ :]+/g,'-'):''}.csv`});a.click();setTimeout(()=>URL.revokeObjectURL(a.href),9000);}),
     enDeux('Effacer cette liste','Cliquer encore pour tout effacer',essaie(async()=>{await D.inscrits('effacer',{ev:id,creneau});await ouvreInscriptions();dis('Liste effacée.');}),'b danger')],()=>ouvreInscriptions());});

// ---------- Connexion Google : le tableau du CAE qui reçoit les inscriptions du site en ligne ----------
const versSite=(t,u)=>h('a',{href:u,target:'_blank',rel:'noopener'},t);
const copieScript=essaie(async()=>{await navigator.clipboard.writeText(await D.scriptGoogle());dis('Script copié. Collez-le dans Apps Script.');});
const regleGoogle=async(u,libelle)=>{const c='data/reglages.json',r=JSON.parse(await D.lire(c));if(u)r.google=u;else delete r.google;await D.ecrire(c,JSON.stringify(r,null,1)+'\n',libelle);etat();};
const ouvreGoogle=essaie(async()=>{const enLigne=await D.enLigne(),u=enLigne?await D.adresseGoogle():JSON.parse(await D.lire('data/reglages.json')).google||'';
  if(u){let e=null,err='';try{e=await D.inscrits('etat',{},u);}catch(x){err=x.message;}
    const retour=()=>{if(!e&&!enLigne)D.source.essais=true;ouvreInscriptions();};
    return ouvreVolet('Connexion Google',[h('p',{className:'signal'+(e?'':' mal')},e?'Branché. Le tableau Google répond.':'Google ne répond pas comme prévu : '+err),
      e&&h('dl',{className:'infos'},h('dt',{},'Tableau'),h('dd',{},/^https:/.test(e.tableau)?versSite('Ouvrir dans Google',e.tableau):'Introuvable'),h('dt',{},'Événements lus sur'),h('dd',{},e.site),h('dt',{},'E-mails encore possibles aujourd’hui'),h('dd',{},String(e.restants))),
      enLigne&&h('p',{},'Ce script reçoit les inscriptions et publie le site. Il se met à jour depuis l’ordinateur du responsable communication.'),
      !e&&!enLigne&&h('p',{},'Si l’accès a été recréé après un mot de passe oublié, ou après une mise à jour du script : copiez-le de nouveau, collez-le dans Apps Script à la place de l’ancien, puis Déployer > Gérer les déploiements > Modifier > Nouvelle version. L’adresse reste la même.')],
      [e&&bouton('Envoyer un e-mail d’essai',essaie(async()=>{const r=await D.inscrits('essai',{},u);dis(r.mail?'E-mail d’essai envoyé à cercleaero@estaca.eu.':'L’e-mail n’est pas parti : limite du jour atteinte.',{mal:!r.mail});}),'b fort'),!enLigne&&bouton('Copier le script',copieScript,'b'),
       !enLigne&&enDeux('Débrancher','Confirmer',essaie(async()=>{await regleGoogle('','Connexion Google : débranchée');await ouvreGoogle();dis('Débranché dans le brouillon. Publiez pour l’appliquer. Le tableau Google et ses données ne bougent pas.');}),'b danger')].filter(Boolean),retour);}
  const champ=h('input',{type:'url',placeholder:'https://script.google.com/macros/s/…/exec',ariaLabel:'Adresse de l’application Web'}),etape=(t,...x)=>h('li',{},h('b',{},t),...x.map(y=>typeof y==='string'?h('p',{},y):y));
  ouvreVolet('Connexion Google',[h('p',{},'À faire une seule fois, sur ordinateur, avec le compte Google de l’association (pas un compte personnel). Comptez une dizaine de minutes.'),
    h('ol',{className:'etapes'},
      etape('Créer le tableau','Il s’ouvre dans un nouvel onglet. Nommez-le « Inscriptions CAE » et ne le partagez qu’avec le bureau.',versSite('Créer un tableau Google','https://sheets.new')),
      etape('Coller le script','Dans le tableau : Extensions > Apps Script. Effacez ce qui s’y trouve, collez le script, enregistrez.',bouton('Copier le script',copieScript,'b')),
      etape('L’autoriser','En haut, choisissez la fonction « installer », puis Exécuter. Google prévient qu’il n’a pas validé l’application : c’est normal, c’est la vôtre. Paramètres avancés > Accéder au projet, puis Autoriser.'),
      etape('Le mettre en service','Déployer > Nouveau déploiement > Application Web. Exécuter en tant que : Moi. Qui a accès : Tout le monde. Copiez l’adresse qui finit par /exec.'),
      etape('Relier le site','Collez l’adresse ici. Rien n’est changé tant que Google n’a pas répondu.',h('div',{className:'champ',style:'margin-top:8px'},champ)))],
    [bouton('Vérifier et brancher',essaie(async e=>{const b=e.currentTarget,a=champ.value.trim();if(!/^https:\/\/script\.google\.com\/(a\/)?macros\/[\w./-]+\/exec$/.test(a))throw new Error('Cette adresse n’est pas la bonne : elle commence par https://script.google.com/ et finit par /exec.');
      b.disabled=true;b.textContent='Vérification…';try{await D.inscrits('etat',{},a);}catch(x){throw /^Session refusée/.test(x.message)?new Error('Ce script ne reconnaît pas l’équipe. Copiez-le de nouveau avec le bouton de l’étape 2, puis déployez une nouvelle version.'):/ne répond pas/.test(x.message)?new Error('Google ne répond pas. Vérifiez l’étape 4 : « Qui a accès » doit être sur « Tout le monde ».'):x;}finally{b.disabled=false;b.textContent='Vérifier et brancher';}
      await regleGoogle(a,'Connexion Google : branchée');await ouvreGoogle();dis('Google répond. Publiez pour enregistrer la connexion.');}),'b fort')],()=>ouvreInscriptions());});

// après un retour en arrière, la page affichée peut ne plus exister
async function rentre(){change=false;await D.existe(page)?recharge():location.href='index.html';}

// ---------- Mot de passe ----------
function ouvreMotDePasse(){const c=(nom,ac,min)=>h('input',{type:'password',autocomplete:ac,required:true,name:nom,minLength:min}),a=c('actuel','current-password',0),n=c('nouveau','new-password',12),n2=c('nouveau2','new-password',12),err=h('p',{className:'erreur',role:'alert'}),ok=h('button',{className:'b fort',style:'margin-top:6px'},'Changer le mot de passe');
  ouvreVolet('Mot de passe',[h('p',{},'Il est commun à toute l’équipe. Changez-le à chaque passation, ou si quelqu’un qui l’avait quitte l’association.'),
    h('form',{onsubmit:async e=>{e.preventDefault();err.textContent='';if(n.value!==n2.value){err.textContent='Les deux nouveaux mots de passe sont différents.';n2.select();return;}if(n.value.length<12){err.textContent=COURT;n.select();return;}if(n.value===a.value){err.textContent='Le nouveau mot de passe est le même que l’ancien.';n.select();return;}
      ok.disabled=true;try{await D.changeMdp(a.value,n.value);fermeVolet();dis('Mot de passe changé. Donnez le nouveau à l’équipe.');}catch(x){err.textContent=x.message;}finally{ok.disabled=false;}}},
      h('label',{className:'champ'},h('span',{},'Mot de passe actuel'),a),h('label',{className:'champ'},h('span',{},'Nouveau mot de passe'),n,h('small',{},'Au moins 12 caractères : quatre mots sans rapport font très bien l’affaire.')),h('label',{className:'champ'},h('span',{},'Encore une fois'),n2),err,ok),
    h('p',{style:'margin-top:22px'},'Le changement est immédiat, sans « Publier ». Les personnes déjà connectées le restent jusqu’à la fermeture de leur onglet.')],null,ouvreMenu);a.focus();}

// ---------- Publier, historique ----------
function ouvrePublier(){terminer();const j=D.journal(),vieux=h('p',{className:'signal mal',hidden:true},'Le script Google n’est pas à jour. Les questions, les heures d’ouverture et les PDF ne marcheront qu’une fois le nouveau script recopié, depuis l’ordinateur du site (Inscrits > Connexion Google > Copier le script).');D.scriptAncien().then(o=>{vieux.hidden=!o;}).catch(()=>{});
  ouvreVolet('Publier',[vieux,h('p',{},`${j.length} changement${j.length>1?'s':''} à mettre en ligne. Les visiteurs les verront dès la publication.`),h('ul',{className:'changements'},...j.map(x=>h('li',{},x))),...D.aCompleter().map(([c,n])=>h('p',{},`${PAGES[c]||c} : ${n} texte${n>1?'s':''} « À compléter ». Dans vos blocs et vos pages, les visiteurs ne les voient pas tant qu’ils ne sont pas remplis.`))],
    [bouton('Publier maintenant',async e=>{const b=e.currentTarget;b.disabled=true;b.textContent='Publication…';try{await D.publie();sessionStorage.setItem('cae-dit',await D.enLigne()?'Publié. Les visiteurs le verront dans une minute environ.':'Publié. Le site est à jour.');change=false;recharge();}catch(x){b.disabled=false;b.textContent='Publier maintenant';if(x.code===409)dis('Quelqu’un a publié entre-temps. Notez vos changements, puis « Tout abandonner » pour repartir de la version en ligne.',{mal:1});else dis(x.message,{mal:1});}},'b fort'),
     bouton('Tout abandonner',async e=>{const b=e.currentTarget;if(!b.dataset.sur){b.dataset.sur=1;b.textContent='Cliquer encore pour tout effacer';return;}await D.vide();await rentre();},'b danger')]);}
const ouvreHistorique=essaie(async()=>{terminer();await D.attend();const l=await D.envoie('historique'),n=D.journal().length,quand=t=>new Date(t).toLocaleString('fr-FR',{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'});
  const rend=id=>bouton('Revenir à cette version',essaie(async()=>{if(n)throw new Error('Publiez ou abandonnez d’abord vos changements en cours.');await D.envoie('restaurer',{id});sessionStorage.setItem('cae-dit',await D.enLigne()?'Version rétablie. Elle s’affichera dans une minute environ, rechargez la page.':'Version rétablie.');await rentre();}));
  ouvreVolet('Historique',[!l.length&&h('p',{},'Aucune publication depuis le mode admin.'),...l.map((v,i)=>h('div',{className:'champ'},h('h3',{},quand(v.quand)+(i?'':', en ligne')),h('ul',{className:'changements'},...((m)=>[...m.slice(0,6).map(t=>h('li',{},t)),m.length>6&&h('li',{},`et ${m.length-6} autre${m.length>7?'s':''}`)])(v.message.split('\n'))),i?h('div',{style:'margin-top:10px'},rend(v.id)):'')),l.length&&h('div',{className:'champ'},h('h3',{},'Avant la première publication'),h('div',{style:'margin-top:10px'},rend('')))],null,ouvreMenu);});
const mot=sessionStorage.getItem('cae-dit');if(mot){sessionStorage.removeItem('cae-dit');stylePret.then(()=>dis(mot));}
