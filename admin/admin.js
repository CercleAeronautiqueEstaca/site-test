// Mode admin : on clique sur la page pour modifier un texte, une photo ou une liste ; les contenus répétés (événements, sponsors…) ont leur fiche.
// Chaque changement est écrit dans le brouillon (depot.js), sur le fichier de la page lui-même : ce qu'on voit est ce qui sera publié.
import * as D from './depot.js';
import {JOURS,COLLECTIONS,PAGES,ORIGINE,TYPES,TYPES_SPORT,PROJETS,PHRASES,BILLETS,auSport} from './modeles.js';
import {questions} from './questions.js';
import {BLOCS,bloc,pageNeuve,couleurs} from './gabarits.js';

const hote=document.createElement('div');document.body.append(hote);const R=hote.attachShadow({mode:'open'});
const h=(t,p={},...e)=>{const n=document.createElement(t);for(const [k,v] of Object.entries(p||{})){if(v==null||v===false)continue;if(k.startsWith('on'))n.addEventListener(k.slice(2),v);else if(k in n&&k!=='list'&&k!=='form')n[k]=v;else n.setAttribute(k,v===true?'':v);}n.append(...e.flat().filter(x=>x!=null&&x!==false));return n;};
const bouton=(t,f,c='b',p={})=>h('button',{type:'button',className:c,onclick:f,...p},t);
const css=h('link',{rel:'stylesheet',href:new URL('admin.css',import.meta.url).href});R.append(css);const stylePret=new Promise(o=>{css.onload=css.onerror=o;});
const page=location.pathname.split('/').pop()||'index.html',court=(t,n=48)=>{t=t.replace(/\s+/g,' ').trim();return t.length>n?t.slice(0,n-1).trimEnd()+'…':t;};

// ---------- Icônes : un trait, 24 × 24 ----------
const TRAITS={menu:'M4 7h16M4 12h16M4 17h10',annuler:'M9 7 4 12l5 5M4 12h10a6 6 0 0 1 6 6',evenement:'M5 6h14v14H5zM5 10h14M9 3v4M15 3v4',vol:'M21 4 3 11l6 3 3 6zM9 14l5-4',stage:'M4 20 12 5l8 15zM12 5v15',formation:'M2 9l10-5 10 5-10 5zM6 11.5V17c3 2.5 9 2.5 12 0v-5.500M22 9v6',actu:'M4 5h13v14H6a2 2 0 0 1-2-2zM17 9h3v8a2 2 0 0 1-3 1.700M7.500 9h6M7.500 13h6',avancee:'M4 18 10 11l4 4 6-9M15 6h5v5',galerie:'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15.500 9h.01',partenaire:'M12 20S4 15.500 4 9.500A4.200 4.200 0 0 1 12 7a4.200 4.200 0 0 1 8 2.500C20 15.500 12 20 12 20z',contact:'M4 6h16v12H4zM4 7l8 6 8-6',rubrique:'M4 5h7v7H4zM13 5h7v7h-7zM4 14h7v5H4zM13 14h7v5h-7z',projet:'M12 3l8 4.500v9L12 21l-8-4.500v-9zM4 7.500l8 4.500 8-4.500M12 12v9',inscrits:'M9 11a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7zM3 20c0-4 2.500-6 6-6s6 2 6 6M16 4.500a3.500 3.500 0 0 1 0 6.500M17.500 14.300c2.200.7 3.500 2.600 3.500 5.700',billet:'M3 7h18v4a2 2 0 0 0 0 3v4H3v-4a2 2 0 0 0 0-3zM14 7v2M14 11.500v2M14 16v2',pages:'M6 3h8l4 4v14H6zM14 3v4h4',haut:'M3 5h18v14H3zM3 9h18M6 7h.01',bas:'M3 5h18v14H3zM3 15h18',reglages:'M4 8h9M17 8h3M4 16h3M11 16h9M15 10.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5zM9 18.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z',historique:'M4 12a8 8 0 1 0 2.500-5.800L4 8.500M4 4v4.500h4.500M12 8v4.500l3 2',cle:'M14 10a4 4 0 1 0-3.500 4L12 12.500h2V10.500M13.500 10.500 20 4M17 7l2.500 2.500',sortir:'M10 4H5v16h5M14 8l4 4-4 4M8 12h10',bilan:'M5 20V11M12 20V4M19 20v-6M3 20h18',annee:'M5 6h14v14H5zM5 10h14M9 3v4M15 3v4M12 17.500v-4.500M9.800 15l2.200-2.200 2.200 2.200',carte:'M3 6h18v12H3zM7 14.500c0-3 4-3 4 0M9 11.500a1.300 1.300 0 1 0 0-2.600 1.300 1.300 0 0 0 0 2.600zM14 10h4M14 14h4',google:'M12 3v10M8 9l4 4 4-4M5 16v4h14v-4'};
const ico=n=>{const t=document.createElement('template');t.innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${TRAITS[n]}"/></svg>`;return t.content.firstChild;};

// ---------- Entrée : un code reçu par e-mail. Le mot de passe de secours ne sert que si les e-mails ne partent plus ----------
const COURT='Il faut au moins 12 caractères.';   // vérifié ici aussi : le navigateur ne contrôle pas ce qu'un gestionnaire de mots de passe remplit
export async function entrer(){await stylePret;R.querySelector('dialog')?.remove();
  try{if(await D.reprend())return location.reload();}catch(e){return dis(e.message,{mal:1});}
  const d=h('dialog',{className:'entree'}),err=()=>h('p',{className:'erreur',role:'alert'}),envoi=(f,e,b)=>async x=>{x.preventDefault();e.textContent='';b.disabled=true;try{await f();}catch(y){e.textContent=y.message;}finally{b.disabled=false;}};
  const mail=h('input',{type:'email',name:'mail',autocomplete:'email',required:true,placeholder:'prenom.nom@estaca.eu'}),e1=err(),b1=h('button',{className:'b fort'},'Recevoir un code'),code=h('input',{inputMode:'numeric',autocomplete:'one-time-code',required:true,maxLength:9,className:'code'}),reste=h('input',{type:'checkbox',checked:true}),e2=err(),b2=h('button',{className:'b fort'},'Entrer');
  const m=h('input',{type:'password',autocomplete:'current-password',required:true,name:'mdp'}),e3=err(),b3=h('button',{className:'b'},'Entrer avec le mot de passe');
  const un=h('form',{},h('h2',{},'Administration'),h('p',{},'Entrez l’adresse que le responsable du site a inscrite dans l’équipe. Vous recevrez un code.'),h('label',{},'Votre e-mail',mail),e1,h('div',{},b1,bouton('Annuler',()=>d.close()))),
    deux=h('form',{hidden:true},h('h2',{},'Entrez le code'),h('p',{}),h('label',{},'Code à 6 chiffres',code),h('label',{className:'choix'},reste,'Rester connecté 30 jours sur cet appareil'),e2,h('div',{},b2,bouton('Autre adresse',()=>{deux.hidden=true;un.hidden=false;mail.focus();})));
  un.addEventListener('submit',envoi(async()=>{await D.demandeCode(mail.value.trim());deux.querySelector('p').textContent=`Si ${mail.value.trim()} fait partie de l’équipe, un code vient d’être demandé. Il arrive en quelques minutes et reste valable une demi-heure. Gardez cette fenêtre ouverte.`;un.hidden=true;deux.hidden=false;code.focus();},e1,b1));
  deux.addEventListener('submit',envoi(async()=>{await D.entreCode(mail.value.trim(),code.value,reste.checked);location.reload();},e2,b2));
  const trois=h('details',{},h('summary',{},'Entrer avec le mot de passe de secours'),h('form',{onsubmit:envoi(async()=>{if(!await D.ouvre(m.value)){m.select();throw new Error('Mot de passe incorrect.');}location.reload();},e3,b3)},h('p',{},'Pour les responsables, si les e-mails n’arrivent plus.'),h('label',{},'Mot de passe',m),e3,h('div',{},b3)));
  d.append(un,deux,trois);d.addEventListener('close',()=>d.remove());R.append(d);d.showModal();mail.focus();}

// ---------- Qui peut quoi : le script Google le vérifie aussi à chaque publication ----------
const MOI=D.moi(),chef=MOI.role==='responsable',maPage=()=>chef||(MOI.role==='projet'&&page===pageProjet);let pageProjet='';
const peut=l=>chef||l==='actus.actus'||(MOI.role==='pole'&&/^(activites|sport)\./.test(l));
const maFiche=(l,x)=>MOI.role!=='projet'||x?.projet===MOI.projet;

// ---------- Messages ----------
// une question au milieu de l'écran : rend ce que le bouton choisi vaut, ou undefined si on ferme
const demande=(titre,corps,choix)=>new Promise(o=>{let rep;const d=h('dialog',{className:'entree question'},h('h2',{},titre),...corps,h('div',{},...choix.map(([t,v,c])=>bouton(t,()=>{rep=typeof v==='function'?v():v;d.close();},c||'b'))));d.addEventListener('close',()=>{d.remove();o(rep);});R.append(d);d.showModal();});
let minuteur;function dis(t,{mal,action,fait}={}){R.querySelector('.mot')?.remove();clearTimeout(minuteur);const m=h('div',{className:'mot'+(mal?' mal':''),role:'status'},h('span',{},t),action&&bouton(action,()=>{m.remove();fait();},''));R.append(m);minuteur=setTimeout(()=>m.remove(),mal?9000:6000);}
const essaie=f=>async(...a)=>{try{return await f(...a);}catch(e){console.error(e);dis(e.message,{mal:1});}};
const recharge=cible=>{sessionStorage.setItem('cae-retour',JSON.stringify({y:scrollY,cible}));location.reload();};
const annuler=essaie(async()=>{terminer();const l=await D.annule();if(l)await rentre();});
const choisisFichier=(plusieurs,accept='image/*')=>new Promise(o=>{const i=h('input',{type:'file',accept,multiple:!!plusieurs});i.onchange=()=>o([...i.files]);i.click();});

// ---------- Fichier de la page : tout changement est fait à l'écran et dans ce document ----------
let doc,barre;
const src=e=>doc.querySelector(`[data-m="${e.dataset.m}"]`),neuf=()=>'n'+Math.random().toString(36).slice(2,9);
async function garde(libelle){const f=doc.body.lastChild;if(f?.nodeType===3)f.data='\n';await D.ecrire(page,'<!DOCTYPE html>\n'+doc.documentElement.outerHTML+'\n',libelle);etat();}
function etat(){const n=D.journal().length;barre.publier.replaceChildren(n?'Publier':'Tout est publié',...(n?[h('span',{},n)]:[]));barre.publier.disabled=!n;barre.annuler.disabled=!D.annulable();}

export async function demarrer(){
  await stylePret;const reste=document.getElementById('cae-reste');if(!document.getElementById('acces-admin'))return;reste?.remove();R.addEventListener('error',e=>window.caePhoto?.(e),true);
  doc=new DOMParser().parseFromString(await D.lire(page),'text/html');document.documentElement.classList.add('cae-admin');
  for(const p of (await ouvreFichier('pages')).pages)PAGES[p.fichier]=p.nom;TYPES.splice(0,9e9,...((await ouvreFichier('reglages')).types||[]).map(t=>[t.id,t.nom]));{const P=(await ouvreFichier('projets')).projets||[];PROJETS.splice(0,9e9,...P.map(p=>[p.id,p.nom]));pageProjet=P.find(p=>p.id===MOI.projet)?.page||'';}
  document.head.append(h('style',{},`.cae-admin [data-m]:not(li,section,article,button:has(img)){pointer-events:auto}
.cae-admin [data-m].cae-vise,.cae-admin [data-fiche].cae-vise{outline:2px dashed #e8791c!important;outline-offset:3px;box-shadow:0 0 0 2px rgba(255,255,255,.5);cursor:pointer}
.cae-admin [data-m][contenteditable]{outline:2.5px solid #e8791c!important;outline-offset:4px;cursor:text;opacity:1!important}
.cae-admin [data-masque]{opacity:.35!important}.cae-admin .cae-glisse{opacity:.55!important}
.cae-ajout{all:unset;box-sizing:border-box;display:block;width:fit-content;margin:18px auto;padding:10px 20px;border:2px dashed currentColor;border-radius:8px;font:600 .95rem Poppins,sans-serif;cursor:pointer;opacity:.75;grid-column:1/-1}.cae-ajout:hover{opacity:1}.cae-ajout:focus-visible{outline:3px solid #e8791c;outline-offset:3px}
.cae-admin .accueil .titre{bottom:96px!important}.cae-admin .acces{padding-bottom:96px}`));
  barre={publier:bouton('Publier',()=>ouvrePublier(),'fort'),annuler:bouton(ico('annuler'),annuler,'rond',{title:'Annuler le dernier changement',ariaLabel:'Annuler le dernier changement'})};
  const s=h('select',{ariaLabel:'Page à modifier',onchange:async()=>{terminer();await D.attend();location.href=s.value;}},...Object.entries(PAGES).map(([v,n])=>h('option',{value:v,selected:v===page},n)));
  R.append(h('div',{className:'barre',role:'toolbar',ariaLabel:'Mode admin'},h('button',{type:'button',className:'menu',onclick:()=>ouvreMenu()},ico('menu'),'Menu'),s,...(MOI.role==='projet'?[]:[h('button',{type:'button',className:'inscrits',onclick:()=>ouvreInscriptions(),ariaLabel:'Inscrits'},ico('inscrits'),h('span',{},'Inscrits'))]),barre.annuler,barre.publier));
  document.getElementById('acces-admin').parentElement.firstChild.hidden=true;
  boutonsAjout();etat();D.menage().catch(()=>{});
  const r=JSON.parse(sessionStorage.getItem('cae-retour')||'null');sessionStorage.removeItem('cae-retour');
  if(sessionStorage.getItem('cae-carte')&&window.embarquer){sessionStorage.removeItem('cae-carte');setTimeout(()=>window.embarquer(carteExemple()),700);}
  if(r){document.documentElement.style.scrollBehavior='auto';scrollTo(0,r.y);const t=Date.now(),v=()=>{const e=r.cible&&document.querySelector(r.cible);if(e){const t=e.closest('[role=tabpanel][hidden]');if(t)document.querySelector(`[aria-controls="${t.id}"]`)?.click();e.scrollIntoView({block:'center'});montreOutils(e);}else if(Date.now()-t<2500){if(!r.cible)scrollTo(0,r.y);setTimeout(v,120);}};v();setTimeout(()=>document.documentElement.style.scrollBehavior='',2600);}
}
function boutonsAjout(){
  if(maPage()){
  for(const l of document.querySelectorAll('[data-blocs]')){l.after(bouton('+ Ajouter un bloc',()=>ouvreBlocs(l),'cae-ajout cae-bloc'));}
  for(const l of document.querySelectorAll('[data-liste]'))if(l.dataset.liste)l.after(bouton('+ '+l.dataset.liste,essaie(()=>ajoute(l)),'cae-ajout'));}
  for(const l of document.querySelectorAll('[data-collection]')){if(l.closest('nav')||!peut(l.dataset.collection)||(MOI.role==='projet'&&JSON.parse(l.dataset.neuf||'{}').projet!==MOI.projet))continue;const c=COLLECTIONS[l.dataset.collection];l.after(bouton('+ Ajouter '+(l.dataset.un||c.un),()=>ouvreFiche(l.dataset.collection,null,JSON.parse(l.dataset.neuf||'{}')),'cae-ajout'));}
}

// ---------- Repérer ce qui est sous la souris ----------
const dansAdmin=e=>e.composedPath().includes(hote)||e.target.closest?.('.cae-ajout,.acces,dialog');
const cible=e=>{const Q=maPage()?'[data-m],[data-fiche]':'[data-fiche]';let c=e.target.closest?.(Q);if(c?.dataset.fiche&&!peut(c.dataset.fiche.replace(/\.\d+$/,'')))return null;if(!c&&maPage())c=document.elementsFromPoint(e.clientX,e.clientY).find(x=>x.matches('span[data-m],h1[data-m],p[data-m]'));return c;};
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
// « activites.activites.3 »
function chemin(p){const m=p.split('.'),nom=m.slice(0,2).join('.'),C=COLLECTIONS[nom];return{C,fichier:C.fichier,liste:nom,i:+m[2],lire:d=>(d[C.cle]||=[])};}
// même règle que sur le site : passé à l'heure de fin, ou le lendemain du dernier jour
const estPasse=x=>{const f=x.fin||x.debut,t=(x.heure||'').split('-')[1],m=new Date().toLocaleString('sv-SE',{timeZone:'Europe/Paris'});return !!f&&(t?m.slice(0,16)>=f+' '+t:m.slice(0,f.length)>f);};
const ouvreFichier=async f=>JSON.parse(await D.lire(`data/${f}.json`)),ecrisFichier=async(f,d,l,x)=>{await D.ecrire(`data/${f}.json`,JSON.stringify(d,null,1)+'\n',l,0,x&&D.cleFiche(x));etat();};
function outilsFiche(e){if(ancre===e)return;const p=e.dataset.fiche,k=chemin(p),z=e.matches('[role=tabpanel]')?e.querySelector('p')||e:e;pose(z,h('span',{className:'nom'},court(e.querySelector('h2,h3,h4,b')?.textContent||e.querySelector('img')?.alt||e.textContent,30)),bouton('Modifier',()=>ouvreFiche(k.liste,k.i),'',{style:'font-weight:600'}),/^(activites|sport)\.activites$/.test(k.liste)&&bouton('Inscrits',essaie(async()=>{const x=k.lire(await ouvreFichier(k.fichier))[k.i];ouvreInscriptions(x.id,x.titre);}),''),bouton('Voir toute la liste',()=>ouvreListe(k.liste),''));}

let volet;const ferme=()=>{volet?.remove();volet=null;};
function ouvreVolet(nom,corps,pied,retour){terminer();cacheOutils();ferme();volet=h('aside',{className:'panneau',role:'dialog',ariaLabel:nom},h('header',{},retour&&bouton('‹',retour,'rond',{title:'Retour',ariaLabel:'Retour'}),h('h2',{},nom),bouton('×',fermeVolet,'rond',{title:'Fermer',ariaLabel:'Fermer'})),h('div',{className:'corps'},corps),pied&&h('footer',{},pied));R.append(volet);volet.querySelector('header button').focus({preventScroll:true});}
let change=false;function fermeVolet(){ferme();if(change){change=false;recharge();}}
R.addEventListener('keydown',e=>{if(e.key==='Escape'&&volet&&!R.querySelector('dialog')&&!/INPUT|TEXTAREA/.test(e.target.tagName))fermeVolet();});

// ---------- Où en est une activité : la même suite d'étapes partout ----------
const maintenant=()=>new Date().toLocaleString('sv-SE',{timeZone:'Europe/Paris'}).slice(0,16).replace(' ','T');
const compteDe=(P,x)=>Object.entries(P||{}).filter(([k])=>k.startsWith(x.id+'|')).reduce((t,[,[a,b]])=>[t[0]+a,t[1]+b],[0,0]);
function etape(x,P){if(x.masque)return['brouillon','Brouillon'];if(x.etat==='annule')return['annule','Annulée'];if(estPasse(x))return x.photos?.length?['raconte','Racontée']:['termine','Terminée'];if(x.etat==='reporte'&&!x.debut)return['annule','Reportée'];
  if(!x.inscription)return['annonce','Annoncée'];const m=maintenant();if(x.ouverture&&m<(x.ouverture+'T00:00').slice(0,16))return['annonce','Annoncée'];if(x.limite&&(x.limite.length>10?m>=x.limite:m.slice(0,10)>x.limite))return['termine','Inscriptions closes'];
  return x.places&&P&&compteDe(P,x)[0]>=x.places?['complet','Complète']:['ouvert','Ouverte'];}
const badge=([c,t])=>h('span',{className:'etape '+c},t);
// ce qui manque encore sur une fiche
const manque=x=>estPasse(x)?(x.etat!=='annule'&&!x.photos?.length&&x.debut>=new Date(Date.now()-60*864e5).toLocaleDateString('sv-SE')?['les photos']:[]):x.etat==='annule'?[]:[!x.debut&&x.etat!=='reporte'&&'la date',!x.lieu&&'le lieu',!x.texte?.length&&'la description',!x.couverture&&'une photo'].filter(Boolean);
const motManque=L=>'Il manque '+L.join(', ').replace(/, ([^,]*)$/,' et $1')+'.';

// ---------- Menu : cinq entrées, ce qui reste à faire, les prochaines dates ----------
const ICONES={'activites.activites':'evenement','sport.activites':'rubrique','actus.actus':'actu','projets.projets':'projet','partenaires.partenaires':'partenaire','contacts.sujets':'contact','pages.menu':'haut','pied.cases':'bas'};
const ligneMenu=(icone,nom,note,f)=>h('button',{type:'button',className:'entree-menu',onclick:f},ico(icone),h('span',{},h('b',{},nom),note&&h('small',{},note)));
const versListe=(k,note)=>ligneMenu(ICONES[k],COLLECTIONS[k].nom,note,()=>ouvreListe(k));
const neuveActu=()=>ouvreFiche('actus.actus',null,MOI.role==='projet'?{projet:MOI.projet}:{});
function ouvreMenu(){const n=D.journal().length,dates=h('div',{}),faire=h('div',{className:'faire'}),pole=MOI.role!=='projet';
  const T=[pole&&['Activités','evenement','ev grande',()=>ouvreListe('activites.activites')],['Actus','actu','ac grande',()=>ouvreListe('actus.actus')],pole&&['Inscrits','inscrits','sp',()=>ouvreInscriptions()],chef&&['Pages','pages','pr',ouvrePages],chef&&['Équipe','cle','eq',ouvreEquipe],!pole&&pageProjet&&['Ma page','pages','pr grande',async()=>{await D.attend();page===pageProjet?fermeVolet():location.href=pageProjet;}]].filter(Boolean);
  ouvreVolet('Menu',[h('div',{className:'tuiles'},...T.map(([nom,i,c,f])=>h('button',{type:'button',className:'tuile '+c,onclick:f},ico(i),h('span',{},nom)))),
    h('div',{className:'ajouts'},pole&&bouton('Ajouter une activité',()=>ouvreFiche('activites.activites',null),'b fort'),bouton('Ajouter une actu',neuveActu,pole?'b':'b fort')),
    faire,pole&&h('section',{className:'part'},h('h3',{},'Prochaines dates'),dates),h('section',{className:'part'},h('div',{className:'entrees'},ligneMenu('sortir','Quitter',null,quitte)))],null);
  volet.classList.add('accueil');volet.querySelector('header').prepend(h('img',{src:new URL('img/logo-blanc.png',D.BASE).href,alt:''}));
  volet.querySelector('h2').replaceChildren(MOI.secours?'Administration':MOI.nom,h('small',{},n?`${n} changement${n>1?'s':''} à publier`:'Tout est publié'));if(pole)remplisMenu(dates,faire).catch(e=>console.error(e));}
// prochaines dates avec les places prises, puis tout ce qui attend quelqu'un : fiches incomplètes, messages pas partis, pannes
async function remplisMenu(z,faire){const nom='activites.activites',L=(await ouvreFichier('activites')).activites.map((x,i)=>({x,i})),futur=L.filter(({x})=>!estPasse(x)&&!x.masque).sort((a,b)=>(a.x.debut||'9').localeCompare(b.x.debut||'9'));
  const J=futur.slice(0,4).map(({x,i})=>{const d=x.debut&&new Date(x.debut+'T12:00'),n=+x.places||0,b=h('span',{}),mot=h('small',{},x.inscription==='formulaire'?(n?`${n} place${n>1?'s':''}`:'Sans limite de places'):x.inscription?'Inscription ailleurs':'Sans inscription'),jauge=h('i',{className:'jauge',hidden:!n||x.inscription!=='formulaire'});b.append(badge(etape(x)));
    const e=h('div',{className:'date-ligne '+(auSport(x)?'sp':'ev')},h('button',{type:'button',className:'va',onclick:()=>ouvreFiche(nom,i)},h('span',{className:'jour'},h('b',{},d?d.getDate():'?'),d?d.toLocaleDateString('fr-FR',{month:'short'}):'date'),h('span',{className:'quoi'},h('b',{},x.titre),mot,jauge)),b,x.inscription==='formulaire'&&bouton('Inscrits',()=>ouvreInscriptions(x.id,x.titre),'petit'));
    return{x,n,mot,jauge,b,e};});z.replaceChildren(...(J.length?J.map(j=>j.e):[h('p',{},'Aucune date annoncée. « Ajouter une activité » en crée une.')]));
  const tache=(t,note,f)=>h('button',{type:'button',className:'tache',onclick:f},h('b',{},t),h('small',{},note)),A=[];
  for(const a of D.avisPrets())if(!D.journal().length)A.push(tache('Messages pas encore partis',`${a.titre} : ${a.n} inscrit${a.n>1?'s':''} à prévenir. Touchez pour envoyer.`,essaie(async()=>{const n=await D.avise();dis(`${n} inscrit${n>1?'s':''} prévenu${n>1?'s':''}.`);ouvreMenu();})));
  for(const {x,i} of L)if(x.masque)A.push(tache(x.titre,'Brouillon, pas encore sur le site.',()=>ouvreFiche(nom,i)));
  for(const {x,i} of L)if(!x.masque&&manque(x).length)A.push(tache(x.titre,motManque(manque(x)),()=>ouvreFiche(nom,i)));
  const montre=()=>faire.replaceChildren(...(A.length?[h('h3',{},'À faire'),...A.slice(0,5),A.length>5&&h('p',{},`Et ${A.length-5} autre${A.length>6?'s':''}, signalée${A.length>6?'s':''} dans Activités.`)].filter(Boolean):[]));montre();
  const [P,e]=await Promise.all([D.inscrits('places').catch(()=>null),chef?D.inscrits('etat').catch(()=>null):null]);
  if(e){for(const [mal,t] of sante(e))if(mal)A.unshift(tache('À vérifier',t,ouvreEquipe));montre();}
  if(P)for(const {x,n,mot,jauge,b} of J){if(x.inscription!=='formulaire')continue;const [a,c]=compteDe(P,x);mot.textContent=compteMot(a,c,n);jauge.style.setProperty('--part',n?Math.min(1,a/n):0);b.replaceChildren(badge(etape(x,P)));}}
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
const texteJson=d=>JSON.stringify(d,null,1)+'\n',PRIS=['event','contacts','savannah','404','index','page','actus','galerie'];
const champSimple=(nom,e,aide)=>h('label',{className:'champ'},h('span',{},nom),e,aide&&h('small',{},aide));
const ouvrePages=essaie(async()=>{const {pages,menu}=await ouvreFichier('pages'),va=p=>async()=>{terminer();await D.attend();location.href=p;},note=p=>p===page?'Page affichée':menu.some(m=>m.lien===p&&!m.masque)||p==='index.html'?'Dans le menu':/^(ACS|Heritage|evtol)/.test(p)||pages.find(x=>x.fichier===p)?.type==='projet'?'Dans « Projets »':'Hors du menu';
  ouvreVolet('Pages',[h('p',{},'Ouvrez une page pour la modifier. Ses réglages (nom, couleur, titre Google) s’ouvrent depuis la page affichée.'),...Object.entries(PAGES).map(([p,n])=>rang(n,note(p),p===page?()=>ouvrePage(p):va(p),p===page&&bouton('Réglages',()=>ouvrePage(p),'petit'))),h('section',{className:'part'},h('h3',{},'Partagé entre les pages'),h('div',{className:'entrees'},versListe('pages.menu'),versListe('pied.cases'),versListe('projets.projets'),versListe('sport.activites'),versListe('partenaires.partenaires'),versListe('contacts.sujets'),ligneMenu('billet','Billets et e-mails','Carte, billet, e-mails',ouvreBillets),ligneMenu('reglages','Réglages du site','Types, adresses acceptées, phrases',ouvreReglages)))],[bouton('Nouvelle page',ouvreNouvelle,'b fort')],ouvreMenu);});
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
    ...C.map(([t,c],i)=>h('details',{className:'groupe',open:!i},h('summary',{},t),h('div',{className:'grille'},...c.map(x=>x.e)))),h('p',{style:'margin-top:18px'},'Pour recevoir un vrai billet, publiez, puis Équipe > Connexion Google > Envoyer un e-mail d’essai. Il arrive à cercleaero@estaca.eu.')],
    [bouton('Enregistrer',sauve(),'b fort'),bouton('Enregistrer et voir la carte',sauve(1))],ouvrePages);});

// ---------- Réglages du site ----------
const ouvreReglages=essaie(async()=>{const r=await ouvreFichier('reglages'),z=h('div',{}),ligne=(t={})=>{const e=h('div',{className:'ligne'},h('input',{value:t.nom||'',placeholder:'Visite',ariaLabel:'Nom du type'}),h('input',{value:t.pluriel||'',placeholder:'Visites',ariaLabel:'Au pluriel'}),bouton('Retirer',()=>e.remove(),'petit'));e.t=t;return e;};
  z.append(...(r.types||[]).map(ligne));const dom=h('input',{value:(r.domaines||[]).join(', '),spellcheck:false}),ph=champsTextes(PHRASES,r),conf=h('input',{type:'checkbox',checked:r.confirmer!==false});
  ouvreVolet('Réglages du site',[h('fieldset',{className:'champ'},h('legend',{},'Types d’événements'),h('small',{style:'margin:0 0 8px'},'Au singulier, puis au pluriel pour les filtres.'),z,bouton('Ajouter un type',()=>{const e=ligne();z.append(e);e.querySelector('input').focus();})),
    champSimple('Adresses e-mail acceptées à l’inscription',dom,'Ce qui suit le @. Plusieurs : séparez par une virgule.'),h('fieldset',{className:'champ'},h('legend',{},'Confirmation par e-mail'),h('label',{className:'choix'},conf,'La personne confirme sa place depuis l’e-mail reçu, dans les 24 heures'),h('small',{},'La place est prise dès l’inscription. Le délai ne court pas tant que l’e-mail n’est pas parti, et un rappel part au bout de douze heures. Cela évite les inscriptions faites au nom de quelqu’un d’autre et les adresses mal écrites.')),h('h3',{},'Phrases du site'),h('p',{},'Videz une case pour retrouver le texte d’origine.'),...ph.map(x=>x.e)],
    [bouton('Enregistrer',essaie(async()=>{const types=[...z.children].map(e=>{const [a,b]=[...e.querySelectorAll('input')].map(i=>i.value.trim());return a&&{id:e.t.id||nomFichier(a),nom:a,pluriel:b||a};}).filter(Boolean);
      if(!types.length)throw new Error('Gardez au moins un type d’événement.');if(new Set(types.map(t=>t.id)).size<types.length||types.some(t=>!t.id||['vol','stage','formation'].includes(t.id)))throw new Error('Deux types portent le même nom, ou un nom réservé à la page Sport.');
      const pris=(await ouvreFichier('activites')).activites.find(e=>!auSport(e)&&!types.some(t=>t.id===e.type));if(pris)throw new Error(`Ce type sert encore, par exemple pour « ${court(pris.titre,40)} ». Changez d’abord cette fiche.`);
      const ds=[...new Set(dom.value.toLowerCase().split(/[\s,;]+/).map(x=>x.replace(/^@/,'')).filter(Boolean))];if(!ds.length||ds.some(x=>!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(x)))throw new Error('Adresses acceptées : écrivez par exemple estaca.eu');
      r.types=types;r.domaines=ds;r.confirmer=conf.checked;poseTextes(r,ph);
      await D.ecrire('data/reglages.json',texteJson(r),'Réglages du site');sessionStorage.setItem('cae-dit','Réglages enregistrés dans le brouillon.');recharge();}),'b fort')],ouvrePages);});

// ---------- Listes ----------
const ouvreListe=essaie(async nom=>{const k=chemin(nom+'.0'),{C}=k,d=await ouvreFichier(k.fichier),l=k.lire(d),zone=h('div',{}),retour=/^(activites|actus)\./.test(nom)||!chef?ouvreMenu:ouvrePages;let P=null;
  const maj=essaie(async(lib,x)=>{await ecrisFichier(k.fichier,d,lib,x);change=true;dessine();});
  const ligne=(x,i)=>{const r=h('div',{className:'rang'+(x.masque&&!C.dates?' masque':'')});r.x=x;const im=C.image&&imageDe(C,x[C.image]),note=[x.debut?dateLisible(x.debut):C.dates&&'Date à préciser',C.dates&&[...TYPES,...TYPES_SPORT].find(t=>t[0]===x.type)?.[1].toLowerCase(),nom==='actus.actus'&&(PROJETS.find(p=>p[0]===x.projet)?.[1]||(x.activite?'sur une activité':'le CAE')),!C.dates&&x.masque&&'masqué'].filter(Boolean).join(', ');
    r.append(!C.tri&&h('button',{type:'button',className:'poignee',title:'Glisser pour changer l’ordre',onpointerdown:e=>glisse(e,r,()=>[...zone.children],()=>{const o=[...zone.children].map(c=>c.x);l.splice(0,l.length,...o);maj('Ordre changé : '+C.nom);}),onkeydown:e=>{const p={ArrowUp:-1,ArrowDown:1}[e.key];if(!p||!l[i+p])return;e.preventDefault();[l[i],l[i+p]]=[l[i+p],l[i]];maj('Ordre changé : '+C.nom);}},'⋮⋮')||'',
      h('button',{type:'button',className:'ouvre',onclick:()=>ouvreFiche(nom,i)},im&&h('img',{src:new URL(im,D.BASE).href,alt:'',loading:'lazy',style:x.fond?'background:'+x.fond:''}),h('span',{},h('b',{},x[C.titre]||'Sans titre'),note&&h('small',{},note),C.dates&&manque(x).length>0&&h('small',{className:'manque'},motManque(manque(x))))),
      C.dates?badge(etape(x,P)):[bouton(x.masque?'Afficher':'Masquer',()=>{x.masque?delete x.masque:x.masque=true;maj((x.masque?'Masqué : ':'Affiché : ')+x[C.titre],x);},'petit'),
      bouton('Supprimer',essaie(()=>supprime(nom,i)),'petit')]);return r;};
  // activités : brouillons, à venir, puis passées, qui descendent toutes seules
  const dessine=()=>{const T=l.map((x,i)=>[x,i]).filter(([x])=>maFiche(nom,x));if(!C.dates){zone.replaceChildren(...(T.length?T.map(t=>ligne(...t)):[h('p',{},'La liste est vide.')]));return;}
    const q=([x])=>x.debut||'9',B=T.filter(([x])=>x.masque),A=T.filter(([x])=>!x.masque&&!estPasse(x)).sort((a,b)=>q(a).localeCompare(q(b))),F=T.filter(([x])=>!x.masque&&estPasse(x)).sort((a,b)=>q(b).localeCompare(q(a)));
    zone.replaceChildren(...(B.length?[h('h3',{},'Brouillons'),...B.map(t=>ligne(...t))]:[]),h('h3',{},'À venir'),...(A.length?A.map(t=>ligne(...t)):[h('p',{},'Rien d’annoncé.')]),h('h3',{},'Passées'),...(F.length?F.map(t=>ligne(...t)):[h('p',{},'Les dates passées arriveront ici toutes seules.')]));};dessine();
  ouvreVolet(C.nom,[nom==='activites.activites'&&h('p',{},'Le type décide de la page. Une fois la date passée, l’activité rejoint toute seule les actus et la galerie.'),nom==='actus.actus'&&h('p',{},'Les activités passées s’ajoutent toutes seules aux actus du site. Ici, le reste : la vie du CAE et les avancées des projets.'),zone,C.dates&&h('section',{className:'part'},h('div',{className:'entrees'},versListe('sport.activites')))],[bouton('Ajouter '+C.un,nom==='actus.actus'?neuveActu:()=>ouvreFiche(nom,null),'b fort')],retour);
  if(C.dates)D.inscrits('places').then(p=>{P=p;dessine();}).catch(()=>{});});
// une activité qui a des inscrits s'annule, elle ne se supprime pas : ils doivent être prévenus
async function supprime(nom,i){const k=chemin(nom+'.0'),{C}=k,d=await ouvreFichier(k.fichier),l=k.lire(d),x=l[i];
  if(C.dates&&x.inscription==='formulaire'&&!estPasse(x)){const [a,b]=compteDe(await D.inscrits('places').catch(()=>({})),x);if(a+b)throw new Error(`${compteMot(a,b)}. Choisissez plutôt « Annulée » dans « Situation » : ils seront prévenus.`);}
  l.splice(i,1);await ecrisFichier(k.fichier,d,'Supprimé : '+court(x[C.titre]||''),x);change=true;await ouvreListe(nom);dis(`« ${court(x[C.titre]||'')} » supprimé.`,{action:'Annuler',fait:async()=>{await D.annule();change=true;etat();ouvreListe(nom);}});}

// ---------- Fiche ----------
// ce qui a changé pour les inscrits depuis la version en ligne, et le message proposé
const CHANGE=[['debut','Nouvelle date',x=>x.debut?dateLisible(x.debut):'à préciser'],['heure','Horaires',x=>(x.heure||'à préciser').replace('-',' à ').replace(/:/g,' h ').replace(/ h 00/g,' h')],['lieu','Lieu',x=>x.lieu||'à préciser']];
async function proposeAvis(x){if(!x.id||x.inscription!=='formulaire')return;const avant=(await enLigne('activites')).activites.find(y=>y.id===x.id);if(!avant||avant.masque||estPasse(avant))return;
  const annule=x.etat==='annule'&&avant.etat!=='annule'||(x.masque&&!avant.masque),C=CHANGE.filter(([k])=>(x[k]||'')!==(avant[k]||'')),reporte=x.etat==='reporte'&&avant.etat!=='reporte';if(!annule&&!C.length&&!reporte||x.etat==='annule'&&!annule){D.prepareAvis(x.id);return;}
  const [a,b]=compteDe(await D.inscrits('places').catch(()=>({})),avant),n=a+b;if(!n)return;
  const t=h('textarea',{style:'min-height:130px',maxLength:1500,value:annule?(x.motif||''):[x.motif,...C.map(([,m,f])=>`${m} : ${f(x)}.`)].filter(Boolean).join('\n')});
  const ok=await demande(`${n} inscrit${n>1?'s':''}. Les prévenir ?`,[h('p',{},annule?'Chacun recevra un e-mail annonçant l’annulation, et son inscription sera retirée.':'Chacun recevra un e-mail avec les nouvelles informations et garde sa place.'),h('label',{className:'champ'},h('span',{},'Votre message'),t,h('small',{},'L’e-mail part quand vous publiez.'))],[['Les prévenir',()=>({texte:t.value.trim()}),'b fort'],['Ne pas les prévenir',null]]);
  if(ok===undefined)throw new Error('Rien n’est enregistré. Choisissez s’il faut prévenir les inscrits.');
  D.prepareAvis(x.id,ok&&{quoi:annule?'annule':'change',texte:ok.texte,titre:x.titre,n,fiche:x,efface:annule});}
const enLigne=async f=>(await fetch(new URL(`data/${f}.json?direct=${Date.now()}`,D.BASE),{cache:'no-store'})).json();

const ouvreFiche=essaie(async(nom,i,depart={},version)=>{
  const k=chemin(nom+'.0'),{C}=k,d=await ouvreFichier(k.fichier),l=k.lire(d),neuve=i==null,x=neuve?{...structuredClone(C.neuf||{}),...structuredClone(depart)}:structuredClone(version||l[i]),cle0=D.cleFiche(x),f=h('form',{noValidate:true}),champs=C.champs.filter(c=>c.c),date=!!C.dates,agenda=date||nom==='sport.activites';if(!x)throw new Error('Cette fiche a changé. Rechargez la page.');
  if(!maFiche(nom,x))throw new Error('Cette actu est suivie par une autre équipe.');
  const lisTout=()=>{for(const c of champs)c.lit&&c.lit();
    if(x.fin&&x.fin<x.debut)throw new Error('La date de fin tombe avant la date de début.');if(x.fin===x.debut)delete x.fin;
    const [a,b]=agenda?(x.heure||'').split('-'):[];if(b&&!x.fin&&b<=a)throw new Error('L’heure de fin doit être après l’heure de début.');
    if(x.limite&&x.ouverture&&x.limite.slice(0,x.ouverture.length)<x.ouverture.slice(0,x.limite.length))throw new Error('Les inscriptions ferment avant d’ouvrir. Vérifiez les deux dates.');};
  const sauve=async()=>{const m=f.querySelector(':invalid');if(m){const g=m.closest('details');if(g)g.open=true;m.reportValidity();return;}
    lisTout();for(const c of champs)if(c.requis&&!x[c.c]){dis(`Il manque : ${c.nom.toLowerCase()}.`,{mal:1});return;}
    if(!x.id&&champs.some(c=>c.c==='debut'||c.c==='page'||c.c==='court'))x.id=(x[C.titre].normalize('NFD').replace(/\p{M}/gu,'').replace(/[^\w]+/g,'-').replace(/^-|-$/g,'').toLowerCase().slice(0,30)||'fiche')+'-'+Date.now().toString(36).slice(-4);
    if(C.tri&&!Array.isArray(x.texte))x.texte=[];if(date&&!neuve)await proposeAvis(x);
    if(neuve)l.push(x);else l[i]=x;if(C.tri)l.sort(C.tri);
    await ecrisFichier(k.fichier,d,(neuve?'Ajouté : ':'Modifié : ')+court(x[C.titre]),x);return l.indexOf(x);};
  const fini=async(la,dit)=>{ferme();change=false;const q=nom==='actus.actus'&&document.querySelector('.journal')?page:C.pageDe?C.pageDe(x):C.page,p=C.partout||C.aussi?.includes(page)?page:q,vise=`[data-fiche="${nom}.${la}"]`;if(p===page){if(dit)sessionStorage.setItem('cae-dit',dit);recharge(vise);}else dis(dit||'Enregistré dans le brouillon.',{action:'Voir la page '+PAGES[p],fait:()=>{sessionStorage.setItem('cae-retour',JSON.stringify({y:0,cible:vise}));location.href=p;}});};
  // « Voir le formulaire » : la vraie carte d'embarquement, avec la fiche telle qu'elle est à l'écran
  const apercu=window.embarquer&&essaie(async()=>{lisTout();window.embarquer({...x,titre:x.titre||'Sans titre',mot:C.fichier==='sport'||auSport(x)?'Activité':'',jours:null,inscription:'formulaire',apercu:true});});
  let zone=f;const passee=date&&estPasse(x),groupes=[];
  for(const c of C.champs){if(c.groupe){const g=h('details',{className:'groupe',open:!((c.inscrits||c.groupe==='Situation')&&passee)&&!(c.apres&&!passee)},h('summary',{},c.groupe),zone=h('div',{className:'grille'}));g.apres=c.apres;groupes.push(g);continue;}
    const e=champ(c,x,apercu);if(c.form)e.dataset.form=c.form;if(c.ici)e.dataset.ici='';if(c.motif)e.dataset.motif='';if(c.evt)e.dataset.evt='';if(c.demi)e.classList.add('demi');zone.append(e);}
  // à la création : les informations d'abord. Après la date : les photos d'abord
  f.append(...(passee?groupes.sort((a,b)=>!!b.apres-!!a.apres):neuve&&date?[...groupes.slice(1),groupes[0]]:groupes));f.onsubmit=e=>{e.preventDefault();};
  const reglages=()=>{const v=f.querySelector('.modes input:checked')?.value;f.classList.toggle('ailleurs',!!v&&v!=='formulaire');f.classList.toggle('sans',v==='');f.classList.toggle('par-date',!!champs.some(c=>c.ici)&&!!f.querySelector('[name=type]')?.value);f.classList.toggle('prevue',!['reporte','annule'].includes(f.querySelector('[name=situation]')?.value));f.classList.toggle('page-sport',date&&TYPES_SPORT.some(([t])=>t===f.querySelector('.puces :checked')?.value));};f.addEventListener('change',reglages);reglages();
  const un=date?({vol:'une journée vol',stage:'un stage',formation:'une formation'}[x.type]||C.un):C.un,M=date&&!neuve&&!version?manque(x):[];
  const seule=essaie(async e=>{const b=e.currentTarget;b.disabled=true;try{const n=await sauve();if(n==null)return;b.textContent='Publication…';const env=await publie({f:`data/${k.fichier}.json`,k:D.cleFiche(x),k0:neuve?'':cle0});if(env===undefined)return;await fini(n,publieDit(env));}finally{b.disabled=false;b.textContent='Publier cette fiche';}});
  ouvreVolet(neuve?'Ajouter '+un:x[C.titre],[version&&h('p',{className:'signal'},'Ancienne version. Enregistrez-la pour la remettre, ou revenez en arrière.'),M.length>0&&h('p',{className:'signal att'},motManque(M)),f],[bouton('Publier cette fiche',seule,'b fort'),bouton('Enregistrer',essaie(async()=>{const n=await sauve();if(n!=null)await fini(n);}),'b',{title:'Dans le brouillon, sans publier'}),
    !neuve&&/^(activites|sport)\.activites$/.test(nom)&&bouton('Inscrits',()=>ouvreInscriptions(x.id,x.titre)),
    !neuve&&h('details',{className:'plus'},h('summary',{className:'b'},'Plus'),h('div',{},
      date&&x.masque&&bouton('Copier le lien de relecture',essaie(async()=>{if(!(await enLigne('activites')).activites.some(y=>y.id===x.id))throw new Error('Publiez d’abord cette fiche. Elle restera invisible sur le site, sauf avec le lien.');await navigator.clipboard.writeText(new URL(`${C.pageDe(x)}?relire=${x.id}#${x.id}`,D.BASE).href);dis('Lien copié. Envoyez-le au bureau : lui seul montre ce brouillon.');})),
      date&&bouton('Dupliquer',()=>{const {id,debut,fin,ouverture,limite,photos,masque,etat,motif,...y}=structuredClone(x);if(!('inscription' in y))Object.assign(y,{inscription:'formulaire',attente:true});ouvreFiche(nom,null,y);dis('Copie prête : choisissez la nouvelle date, puis enregistrez.');}),
      (x.id||x[C.titre])&&bouton('Versions précédentes',()=>ouvreVersions(nom,i,x)),
      bouton('Supprimer',essaie(()=>supprime(nom,i)),'b danger')))],()=>nom==='activites.activites'||nom==='actus.actus'||chef?ouvreListe(nom):ouvreMenu());volet.classList.add('fiche');});
// les dernières versions publiées d'une fiche : on en rouvre une, puis on l'enregistre
const ouvreVersions=essaie(async(nom,i,x)=>{const k=chemin(nom+'.0'),{C}=k,cle=D.cleFiche(x);dis('Recherche des versions…');const V=await D.versionsDe(`data/${k.fichier}.json`,cle),Q=Object.fromEntries(C.champs.filter(c=>c.c).map(c=>[c.c,c.nom.toLowerCase()]));R.querySelector('.mot')?.remove();
  const diff=(a,b)=>b?[...new Set([...Object.keys(a),...Object.keys(b)])].filter(c=>JSON.stringify(a[c])!==JSON.stringify(b[c])).map(c=>Q[c]||{masque:'situation'}[c]||c).join(', '):'première version connue';
  ouvreVolet('Versions : '+court(x[C.titre],30),[V.length<2&&h('p',{},'Cette fiche n’a pas d’autre version publiée.'),...V.map((v,n)=>h('div',{className:'rang'},h('span',{style:'flex:1'},h('b',{},quandLong(v.quand)+(n?'':', en ligne')),h('small',{},[v.par,diff(v.fiche,V[n+1]?.fiche)].filter(Boolean).join(' : '))),n>0&&bouton('Ouvrir',()=>ouvreFiche(nom,i,{},v.fiche),'petit')))],null,()=>ouvreFiche(nom,i));});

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
  if(c.t==='puces'){const n='p'+Math.random(),z=h('div',{className:'puces'},...c.choix().map(([k,t])=>h('label',{},h('input',{type:'radio',name:n,value:k,checked:v===k}),t)));c.lit=()=>mets(z.querySelector(':checked')?.value||'');return cadre(z,1);}
  // brouillon, annoncée, reportée, annulée : un seul réglage pour « masque » et « etat »
  if(c.t==='situation'){const s=h('select',{name:'situation'},...[['','Annoncée'],['brouillon','Brouillon, visible avec le lien de relecture'],['reporte','Reportée'],['annule','Annulée']].map(([k,t])=>h('option',{value:k,selected:(x.masque?'brouillon':x.etat||'')===k},t)));
    c.lit=()=>{delete x.masque;delete x.etat;if(s.value==='brouillon')x.masque=true;else if(s.value)x.etat=s.value;if(!x.etat)delete x.motif;};return cadre(s);}
  // une actu parle du CAE, d'un projet ou d'une activité
  if(c.t==='sujet'){const s=h('select',{disabled:MOI.role==='projet'},h('option',{value:''},'Le CAE'),h('optgroup',{label:'Un projet'},...PROJETS.map(([k,t])=>h('option',{value:'projet '+k,selected:x.projet===k},t))));
    ouvreFichier('activites').then(({activites:A})=>s.append(h('optgroup',{label:'Une activité'},...A.filter(a=>a.id&&!a.masque).map(a=>h('option',{value:'activite '+a.id,selected:x.activite===a.id},`${a.titre}${a.debut?', '+dateLisible(a.debut):''}`))))).catch(()=>{});
    c.lit=()=>{if(x.activite&&s.length<=PROJETS.length+1)return;const [k,id]=s.value.split(' ');delete x.projet;delete x.activite;if(k)x[k]=id;};return cadre(s);}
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
  const [L,e,s]=await Promise.all([D.inscrits('liste'),enLigne('activites'),enLigne('sport')]),fiches=[...e.activites||[],...s.activites||[]],places=x=>fiches.find(f=>f.id===x)?.places,auj=maintenant().slice(0,10);
  const groupes=new Map();for(const x of L){const c=x.ev+'|'+x.creneau;if(!groupes.has(c))groupes.set(c,{ev:x.ev,creneau:x.creneau,titre:fiches.find(f=>f.id===x.ev)?.titre||x.titre,l:[]});groupes.get(c).l.push(x);}
  const tous=[...groupes.values()].sort((a,b)=>(a.creneau||'9').localeCompare(b.creneau||'9')),oui=g=>g.l.filter(x=>x.etat==='confirme'&&!x.attend),file=g=>g.l.filter(x=>x.etat!=='confirme'&&!x.attend),doute=g=>g.l.filter(x=>x.attend),mot=g=>compteMot(oui(g).length,file(g).length,places(g.ev))+(doute(g).length?`, ${doute(g).length} à confirmer`:'');
  const g=creneau!=null&&groupes.get(id+'|'+creneau);
  if(!g){const vus=id?tous.filter(x=>x.ev===id):tous;if(id&&vus.length===1&&creneau==null)return ouvreInscriptions(id,nomFiche,vus[0].creneau);
    const passe=g=>g.creneau&&g.creneau.slice(0,10)<auj,A=vus.filter(g=>!passe(g)),B=vus.filter(passe).reverse(),r=g=>h('div',{className:'rang'},h('button',{type:'button',className:'ouvre',onclick:()=>ouvreInscriptions(g.ev,g.titre,g.creneau)},h('span',{},h('b',{},g.titre),h('small',{},g.creneau?jourLong(g.creneau):'Date à préciser'),h('small',{},mot(g)))));
    return ouvreVolet(id?'Inscrits : '+nomFiche:'Inscrits',[!vus.length&&h('p',{},id&&!fiches.some(f=>f.id===id)?'Publiez d’abord cette fiche : les inscriptions s’ouvriront ensuite.':'Aucune inscription pour l’instant. Elles apparaîtront ici dès la première.'),...A.map(r),B.length>0&&h('h3',{},'Passées'),...B.map(r),h('p',{style:'margin-top:18px'},'Les noms sont gardés dans le tableau Google du CAE, jamais sur le site, et effacés trois mois après la date. Le bilan de l’année, lui, ne garde que des nombres.')],null,id?()=>ouvreInscriptions():ouvreMenu);}
  const encore=()=>ouvreInscriptions(id,g.titre,creneau),suite=(r,t)=>dis(r.promus?.length?`${t} ${r.promus.map(p=>p.nom).join(', ')} : place obtenue depuis la liste d’attente. Un e-mail part tout seul.`:t);
  // un document ne passe que par ici : il n'a aucune adresse publique
  const telecharge=async(x,n)=>{const d=await D.inscrits('document',{id:x.id,n}),a=h('a',{href:URL.createObjectURL(new Blob([Uint8Array.from(atob(d.contenu),c=>c.charCodeAt(0))],{type:d.type})),download:`${x.nom}-${x.prenom}-${d.nom}`.normalize('NFD').replace(/\p{M}/gu,'').replace(/[^\w-]+/g,'-')+'.'+d.ext});a.click();setTimeout(()=>URL.revokeObjectURL(a.href),9000);};
  // le jour même et après : on coche les présents, au téléphone à l'entrée
  const appel=!!g.creneau&&g.creneau.slice(0,10)<=auj,total=h('p',{className:'total',role:'status'}),compte=()=>{const n=oui(g).filter(x=>x.present==='oui').length;total.textContent=`${n} présent${n>1?'s':''} sur ${oui(g).length}`;};
  const present=x=>{const b=bouton('',essaie(async()=>{const v=x.present!=='oui';x.present=v?'oui':'';vue();try{await D.inscrits('present',{id:x.id,present:v});}catch(e){x.present=v?'':'oui';vue();throw e;}}),'b presence'),vue=()=>{const v=x.present==='oui';b.textContent=v?'Présent':'Noter présent';b.setAttribute('aria-pressed',v);compte();};vue();return b;};
  const ligne=x=>h('div',{className:'rang'},h('span',{style:'flex:1;min-width:0;overflow-wrap:anywhere'},h('b',{},x.prenom+' '+x.nom),h('small',{},x.mail),h('small',{},[x.numero&&'N° '+x.numero,x.adherent==='Oui'&&(x.verifie===false?'se dit adhérent, pas trouvé dans la liste HelloAsso':x.verifie?'adhérent':'se dit adhérent'),x.attend&&`à confirmer avant le ${x.attend.slice(8,10)}/${x.attend.slice(5,7)}, ${x.attend.slice(11).replace(':',' h ')}`,x.reponses===null&&'n’a pas encore répondu aux questions'].filter(Boolean).join(', ')),...Object.entries(x.reponses||{}).map(([q,r])=>h('small',{},`${q}${/[?:]$/.test(q)?'':' :'} ${r}`)),...(x.docs||[]).map((d,n)=>bouton('Ouvrir : '+d.nom,essaie(()=>telecharge(x,n)),'petit'))),appel&&x.etat==='confirme'&&!x.attend&&present(x),enDeux('Retirer','Confirmer',essaie(async()=>{const r=await D.inscrits('retirer',{id:x.id});await encore();suite(r,`${x.prenom} ${x.nom} : inscription retirée.`);}),'petit'));
  const partie=(t,l)=>l.length?[h('h3',{},`${t} (${l.length})`),...l.map(ligne)]:[],n=oui(g).length+file(g).length;
  ouvreVolet(g.titre,[h('p',{},(g.creneau?jourLong(g.creneau):'Date à préciser')+'. '+mot(g)+'.'),appel&&total,...partie('Inscrits',oui(g)),...partie('À confirmer',doute(g)),...partie('Liste d’attente',file(g))],
    [n>0&&g.creneau.slice(0,10)>=auj&&bouton('Écrire aux inscrits',essaie(async()=>{const t=h('textarea',{style:'min-height:130px',maxLength:1500}),a=h('input',{type:'checkbox'});
       const o=await demande(`Écrire à ${n} personne${n>1?'s':''}`,[h('label',{className:'champ'},h('span',{},'Votre message'),t,h('small',{},'Il part tout de suite, avec le rappel de la date et du lieu.')),h('label',{className:'choix'},a,'Cette date est annulée : retirer les inscriptions')],[['Envoyer',()=>({texte:t.value.trim(),annule:a.checked}),'b fort'],['Fermer',undefined]]);if(!o)return;if(!o.texte&&!o.annule)throw new Error('Le message est vide. Rien n’est parti.');
       const r=await D.inscrits('prevenir',{ev:id,creneau,quoi:o.annule?'annule':'change',texte:o.texte,efface:o.annule});await(o.annule?ouvreInscriptions():encore());dis(`${r.prevenus} personne${r.prevenus>1?'s':''} prévenue${r.prevenus>1?'s':''}.${o.annule?' Pensez à retirer cette date de la fiche.':''}`);}),'b fort'),
     bouton('Copier les e-mails',essaie(async()=>{await navigator.clipboard.writeText(oui(g).map(x=>x.mail).join(', '));dis('E-mails des inscrits copiés. Collez-les en « Cci » pour ne pas les montrer à tout le monde.');})),
     bouton('Télécharger la liste',()=>{const tout=[...oui(g),...doute(g),...file(g)],Q=[...new Set(tout.flatMap(x=>Object.keys(x.reponses||{})))];csv(`inscrits-${id}${creneau?'-'+creneau.replace(/[ :]+/g,'-'):''}`,[['Nom','Prénom','Numéro étudiant','E-mail','Adhérent',...Q,'Documents','État','Présent','Inscription le'],...tout.map(x=>[x.nom,x.prenom,x.numero||'',x.mail,x.adherent,...Q.map(q=>x.reponses?.[q]||''),(x.docs||[]).map(d=>d.nom).join(', '),x.attend?'À confirmer':x.etat==='confirme'?'Inscrit':'En attente',x.present||'',x.quand.replace('T',' ')])]);}),
     enDeux('Effacer cette liste','Cliquer encore pour tout effacer',essaie(async()=>{await D.inscrits('effacer',{ev:id,creneau});await ouvreInscriptions();dis('Liste effacée.');}),'b danger')].filter(Boolean),()=>ouvreInscriptions());});
// tableau pour Excel ; une case qui commence comme une formule est neutralisée
function csv(nom,L){const t=v=>{v=String(v??'');return '"'+(/^[=+\-@]/.test(v)?"'"+v:v).replace(/"/g,'""')+'"';},a=h('a',{href:URL.createObjectURL(new Blob(['\ufeff'+L.map(r=>r.map(t).join(';')).join('\r\n')],{type:'text/csv'})),download:nom+'.csv'});a.click();setTimeout(()=>URL.revokeObjectURL(a.href),9000);}

// ---------- Équipe : l'état du site, les accès, et ce qui revient chaque année ----------
const ROLES={responsable:['Responsable','Tout : pages, équipe, réglages, inscrits'],pole:['Pôle','Les activités, les actus et les inscrits'],projet:['Projet','La page et les actus de son projet']};
const jourDe=d=>new Date(d.slice(0,10)+'T12:00').toLocaleDateString('fr-FR',{day:'numeric',month:'long',year:'numeric'});
// [à régler ?, phrase]
function sante(e){return[[!(e.version>=D.SCRIPT),e.version>=D.SCRIPT?'Le script Google est à jour.':'Le script Google est plus ancien que le site : recopiez-le, dans Connexion Google.'],
  [e.bloques>0,e.bloques?`${e.bloques} e-mail${e.bloques>1?'s attendent':' attend'} depuis plus d’une heure. L’automatisation « Mails du site CAE » de Power Automate est sans doute arrêtée.`:'Les e-mails partent.'],
  e.cle?[e.cleJours<=30,`La clé qui permet de publier est valable jusqu’au ${jourDe(e.cle)}${e.cleJours<=30?'. Créez-en une nouvelle sur GitHub, puis rangez-la dans les propriétés du script.':'.'}`]:null,
  [false,e.controle?`Dernier contrôle automatique : ${jourDe(e.controle)}, à ${e.controle.slice(11).replace(':',' h ')}. Une panne est signalée par e-mail.`:'Le contrôle automatique passera demain matin.']].filter(Boolean);}
const ouvreEquipe=essaie(async()=>{const S=h('ul',{className:'sante'},h('li',{},'Vérification…')),A=h('div',{},h('p',{},'Chargement…'));
  ouvreVolet('Équipe',[h('h3',{},'État du site'),S,h('section',{className:'part'},h('h3',{},'Qui peut modifier le site'),A),h('section',{className:'part'},h('h3',{},'Gérer'),h('div',{className:'entrees'},ligneMenu('annee','Nouvelle année','Adhésion, passation',ouvreAnnee),ligneMenu('carte','Adhérents','Comparer avec HelloAsso',ouvreAdherents),ligneMenu('bilan','Bilan','Participation, sans aucun nom',ouvreBilan),ligneMenu('historique','Historique','Annuler une publication',ouvreHistorique),ligneMenu('google','Connexion Google','Script, e-mail d’essai',()=>ouvreGoogle()),ligneMenu('cle','Mot de passe de secours',null,ouvreMotDePasse)))],null,ouvreMenu);
  D.inscrits('etat').then(e=>S.replaceChildren(...sante(e).map(([mal,t])=>h('li',{className:mal?'mal':''},t)))).catch(e=>S.replaceChildren(h('li',{className:'mal'},e.message)));
  D.envoie('equipe').then(({liste})=>A.replaceChildren(...(liste.length?liste.map((m,i)=>rang(m.nom,[ROLES[m.role][0]+(m.projet?' '+(PROJETS.find(p=>p[0]===m.projet)?.[1]||m.projet):''),m.mail].join(', '),()=>ouvrePersonne(liste,i))):[h('p',{},'Personne pour l’instant. Ajoutez-vous en premier, comme responsable.')]),h('div',{style:'margin-top:12px'},bouton('Ajouter une personne',()=>ouvrePersonne(liste,-1))))).catch(e=>A.replaceChildren(h('p',{},e.message)));});
function ouvrePersonne(liste,i){const m=liste[i]||{role:'pole'},nom=h('input',{value:m.nom||'',maxLength:40}),mail=h('input',{type:'email',value:m.mail||'',placeholder:'prenom.nom@estaca.eu'}),proj=h('select',{},...PROJETS.map(([k,t])=>h('option',{value:k,selected:m.projet===k},t))),cp=champSimple('Son projet',proj),g=h('fieldset',{className:'champ'},h('legend',{},'Son rôle'),...Object.entries(ROLES).map(([k,[t,d]])=>h('label',{className:'choix modele'},h('input',{type:'radio',name:'role',value:k,checked:m.role===k,onchange:()=>{cp.hidden=k!=='projet';}}),h('span',{},h('b',{},t),h('small',{},d)))));cp.hidden=m.role!=='projet';
  const garde=async(L,t)=>{const {prevenus}=await D.envoie('equipe',{liste:L});await ouvreEquipe();dis(t+(prevenus?' Un e-mail lui explique comment faire.':''));};
  ouvreVolet(i<0?'Ajouter une personne':m.nom,[champSimple('Prénom ou fonction',nom,'Inscrit à côté de ses publications. L’historique du site est public : évitez le nom de famille.'),champSimple('Adresse e-mail',mail,(i<0?'Un e-mail lui explique comment entrer, puis un code arrive':'Un code arrive')+' à cette adresse. Préférez une adresse de l’ESTACA.'),g,cp],
    [bouton('Enregistrer',essaie(async()=>{const role=g.querySelector(':checked').value,x={nom:nom.value.trim(),mail:mail.value.trim().toLowerCase(),role,...(role==='projet'?{projet:proj.value}:{})};await garde(i<0?[...liste,x]:liste.map((y,n)=>n===i?x:y),`${x.nom} peut entrer avec ${x.mail}.`);}),'b fort'),i>=0&&enDeux('Retirer l’accès','Cliquer encore pour confirmer',essaie(()=>garde(liste.filter((y,n)=>n!==i),`${m.nom} n’a plus accès.`)),'b danger')].filter(Boolean),ouvreEquipe);}
const ouvreAnnee=essaie(async()=>{const r=await ouvreFichier('reglages'),a=r.adhesion||{},y=new Date().getFullYear()-(new Date().getMonth()<6?1:0),an=h('input',{value:a.annee||'',placeholder:`${y}-${y+1}`}),li=h('input',{value:a.lien||'',spellcheck:false,placeholder:'https://www.helloasso.com/…'}),etape=(t,x,...b)=>h('li',{},h('b',{},t),h('p',{},x),...b);
  ouvreVolet('Nouvelle année',[h('p',{},'À faire à la rentrée, dans l’ordre. Chaque étape est indépendante : vous pouvez en laisser une pour plus tard.'),h('ol',{className:'etapes'},
    etape('L’adhésion','Créez la campagne sur HelloAsso, puis mettez l’année et le lien ici. Le billet de l’accueil se met à jour.',champSimple('Année',an),champSimple('Lien HelloAsso',li),bouton('Enregistrer',essaie(async()=>{const l=lien(li.value);if(!/^\d{4}-\d{4}$/.test(an.value.trim()))throw new Error('Écrivez l’année comme 2027-2028.');if(!/^https:/.test(l))throw new Error('Collez le lien de la campagne HelloAsso.');r.adhesion={annee:an.value.trim(),lien:l};await D.ecrire('data/reglages.json',texteJson(r),'Adhésion '+an.value.trim());etat();change=true;dis('Enregistré dans le brouillon. Publiez pour l’afficher.');}))),
    etape('L’équipe','Ajoutez les nouveaux, retirez ceux qui partent.',bouton('Ouvrir l’équipe',ouvreEquipe)),
    etape('Les adhérents','Videz l’ancienne liste, puis importez celle de la nouvelle campagne.',bouton('Ouvrir les adhérents',ouvreAdherents)),
    etape('Le mot de passe de secours','Changez-le, et rangez-le avec les documents du bureau.',bouton('Le changer',ouvreMotDePasse)),
    etape('Les contacts et les partenaires','Relisez les adresses de la page Contact et la liste des partenaires.',bouton('Contacts',()=>ouvreListe('contacts.sujets')),' ',bouton('Partenaires',()=>ouvreListe('partenaires.partenaires'))))],null,ouvreEquipe);});
// la liste HelloAsso : seules des empreintes partent chez Google, jamais les noms ni les adresses en clair dans le tableau
const ouvreAdherents=essaie(async()=>{const {nombre}=await D.inscrits('adherents');
  const prend=essaie(async([f])=>{if(!f)return;let t=new TextDecoder('utf-8').decode(await f.arrayBuffer());if(t.includes('\ufffd'))t=new TextDecoder('windows-1252').decode(await f.arrayBuffer());if(!/[;,\t]/.test(t.split('\n')[0]))throw new Error('Ce fichier n’est pas un export CSV.');
    const L=lisCsv(t),T=L[0].map(x=>x.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().trim()),col=q=>T.map((x,i)=>q.test(x)?i:-1).filter(i=>i>=0),M=col(/mail/),P=col(/^prenom/),N=col(/^nom(?!bre)/);if(!M.length&&!(P.length&&N.length))throw new Error('Les colonnes « Nom », « Prénom » ou « Email » sont introuvables dans ce fichier.');
    const net=x=>x.normalize('NFD').replace(/[^a-zA-Z]/g,'').toLowerCase(),C=new Set();for(const l of L.slice(1)){for(const i of M)if(/@/.test(l[i]||''))C.add(l[i].trim().toLowerCase());P.forEach((p,j)=>{const a=net(l[p]||''),b=net(l[N[j]??N[0]]||'');if(a&&b)C.add(a+b);});}
    if(!C.size)throw new Error('Aucun adhérent dans ce fichier.');await D.inscrits('adherents',{cles:[...C]});await ouvreAdherents();dis(`Liste importée : ${L.length-1} ligne${L.length>2?'s':''}.`);});
  ouvreVolet('Adhérents',[h('p',{className:'signal'+(nombre?'':' att')},nombre?'Une liste est en place. Les inscrits qui se disent adhérents sont comparés avec elle.':'Aucune liste. Les inscrits qui se disent adhérents ne sont pas vérifiés.'),h('p',{},'Dans HelloAsso, ouvrez la campagne d’adhésion, puis exportez les adhérents au format CSV. Une personne introuvable est seulement signalée dans la liste des inscrits : elle n’est jamais bloquée.'),h('p',{},'Seule une empreinte de chaque nom et de chaque adresse est gardée : aucun nom n’apparaît dans le tableau Google.')],
    [bouton('Importer le fichier CSV',async()=>prend(await choisisFichier(0,'.csv,text/csv')),'b fort'),nombre>0&&enDeux('Vider la liste','Cliquer encore pour vider',essaie(async()=>{await D.inscrits('adherents',{cles:[]});await ouvreAdherents();}),'b danger')].filter(Boolean),ouvreEquipe);});
function lisCsv(t){t=t.replace(/^\ufeff/,'');const l1=t.split('\n')[0],s=[';',',','\t'].sort((a,b)=>l1.split(b).length-l1.split(a).length)[0],L=[[]];let c='',q=false;for(let i=0;i<t.length;i++){const x=t[i];if(q){if(x==='"'){if(t[i+1]==='"'){c+='"';i++;}else q=false;}else c+=x;}else if(x==='"')q=true;else if(x===s){L.at(-1).push(c);c='';}else if(x==='\n'){L.at(-1).push(c.replace(/\r$/,''));c='';L.push([]);}else c+=x;}L.at(-1).push(c);return L.filter(l=>l.some(x=>x.trim()));}
const ouvreBilan=essaie(async()=>{const {lignes}=await D.inscrits('bilan'),ans=[...new Set(lignes.map(x=>x.annee))].sort().reverse(),som=(l,k)=>l.reduce((t,x)=>t+(+x[k]||0),0);
  ouvreVolet('Bilan',[h('p',{},'Des nombres seulement : ils restent après l’effacement des inscriptions. « Présents » se remplit en cochant les noms le jour même, dans Inscrits.'),!lignes.length&&h('p',{},'Le bilan commencera après la première activité avec des inscrits.'),...ans.map((a,i)=>{const l=lignes.filter(x=>x.annee===a);return h('details',{className:'groupe',open:!i},h('summary',{},`${a} : ${l.length} date${l.length>1?'s':''}, ${som(l,'inscrits')} inscrits`),h('table',{className:'bilan'},h('thead',{},h('tr',{},...['Activité','Inscrits','Présents','En attente'].map(t=>h('th',{scope:'col'},t)))),h('tbody',{},...l.map(x=>h('tr',{},h('td',{},x.titre,h('small',{},jourLong(x.date))),h('td',{},x.inscrits+(x.places?` sur ${x.places}`:'')),h('td',{},x.presents),h('td',{},x.attente))))));})],
    lignes.length?[bouton('Télécharger pour Excel',()=>csv('bilan-cae',[['Année','Type','Activité','Date','Places','Inscrits','Présents','En attente'],...lignes.map(x=>[x.annee,x.type,x.titre,x.date,x.places,x.inscrits,x.presents,x.attente])]),'b fort')]:null,ouvreEquipe);});

// ---------- Connexion Google : le tableau et le script qui reçoivent les inscriptions et publient le site ----------
const versSite=(t,u)=>h('a',{href:u,target:'_blank',rel:'noopener'},t),etapeG=(t,...x)=>h('li',{},h('b',{},t),...x.map(y=>typeof y==='string'?h('p',{},y):y));
const copieScript=cible=>essaie(async()=>{await navigator.clipboard.writeText(await D.scriptGoogle(cible));dis('Script copié. Collez-le dans Apps Script, à la place de l’ancien.');});
const ouvreGoogle=essaie(async()=>{let e=null,err='';try{e=await D.inscrits('etat');}catch(x){err=x.message;}const directs=(await D.envoie('equipe').catch(()=>({}))).directs,c=h('input',{type:'checkbox',checked:!!directs,onchange:essaie(async()=>{await D.envoie('equipe',{directs:c.checked});dis(c.checked?'Le code et la bienvenue partiront directement du compte Google.':'Le code et la bienvenue passeront par Power Automate.');})});
  ouvreVolet('Connexion Google',[h('p',{className:'signal'+(e?'':' mal')},e?'Branché. Le tableau Google répond.':'Google ne répond pas comme prévu : '+err),
    e&&h('dl',{className:'infos'},h('dt',{},'Tableau'),h('dd',{},/^https:/.test(e.tableau)?versSite('Ouvrir dans Google',e.tableau):'Introuvable'),h('dt',{},'Site relié'),h('dd',{},e.site),h('dt',{},'E-mails encore possibles aujourd’hui'),h('dd',{},String(e.restants))),
    h('label',{className:'choix'},c,'Envoyer le code de connexion et la bienvenue directement depuis Google'),h('p',{},'Ils arrivent alors en moins d’une minute, au lieu de dix au plus, mais montrent l’adresse du compte Google. Les e-mails d’inscription partent toujours de cercleaero@estaca.eu.'),
    h('details',{className:'groupe'},h('summary',{},'Mettre le script à jour'),h('ol',{className:'etapes'},etapeG('Copier le nouveau script','Il reconnaît déjà l’équipe et le mot de passe de secours.',bouton('Copier le script',copieScript())),etapeG('Le coller','Dans le tableau Google : Extensions > Apps Script. Effacez tout, collez, enregistrez.'),etapeG('Le mettre en service','Déployer > Gérer les déploiements > le crayon > Version : Nouvelle version > Déployer. L’adresse reste la même.'))),
    h('details',{className:'groupe'},h('summary',{},'Passer sur un autre compte Google'),...passage())],
    [e&&bouton('Envoyer un e-mail d’essai',essaie(async()=>{await D.inscrits('essai');dis('E-mail d’essai demandé. Il arrive à cercleaero@estaca.eu en quelques minutes.');}),'b fort')].filter(Boolean),ouvreEquipe);});
// changement de compte : un nouveau tableau, le même script, puis la nouvelle adresse dans les réglages
function passage(){const u=h('input',{type:'url',placeholder:'https://script.google.com/macros/s/…/exec',ariaLabel:'Adresse de l’application Web'});
  return[h('p',{},'Par exemple pour passer sur le compte de l’association. Entrez d’abord avec le mot de passe de secours : il marche avec les deux comptes, contrairement aux codes.'),h('ol',{className:'etapes'},
    etapeG('Créer le tableau','Connecté au nouveau compte. Nommez-le « Inscriptions CAE » et ne le partagez qu’avec le bureau.',versSite('Créer un tableau Google','https://sheets.new')),
    etapeG('Coller le script','Dans le tableau : Extensions > Apps Script. Effacez ce qui s’y trouve, collez, enregistrez.',bouton('Copier pour ce site',copieScript()),' ',bouton('Copier pour cercleaero.estaca.eu',copieScript('site'))),
    etapeG('L’autoriser','Choisissez la fonction « installer », puis Exécuter. Google prévient qu’il n’a pas validé l’application : c’est normal, c’est la vôtre.'),
    etapeG('Ranger la clé GitHub','Paramètres du projet > Propriétés du script > Ajouter : CLE_GITHUB, avec une clé qui peut écrire dans le dépôt du site.'),
    etapeG('Le mettre en service','Déployer > Nouveau déploiement > Application Web. Exécuter en tant que : Moi. Qui a accès : Tout le monde. Copiez l’adresse qui finit par /exec.'),
    etapeG('Relier Power Automate','Dans « Mails du site CAE », choisissez le nouveau tableau, onglet Envois.'),
    etapeG('Relier le site','Collez l’adresse ici, puis publiez. Les inscriptions déjà prises restent dans l’ancien tableau : copiez l’onglet « Inscriptions » dans le nouveau.',h('div',{className:'champ',style:'margin-top:8px'},u),bouton('Vérifier et brancher',essaie(async()=>{const a=u.value.trim();if(!/^https:\/\/script\.google\.com\/(a\/)?macros\/[\w./-]+\/exec$/.test(a))throw new Error('Cette adresse n’est pas la bonne : elle commence par https://script.google.com/ et finit par /exec.');await D.verifieAdresse(a);const r=await ouvreFichier('reglages');r.inscriptions=a;await D.ecrire('data/reglages.json',texteJson(r),'Connexion Google : nouveau compte');etat();change=true;dis('Google répond. Publiez pour passer sur ce compte.');}))))];}

// après un retour en arrière, la page affichée peut ne plus exister
async function rentre(){change=false;await D.existe(page)?recharge():location.href='index.html';}

// ---------- Mot de passe ----------
function ouvreMotDePasse(){const c=(nom,ac,min)=>h('input',{type:'password',autocomplete:ac,required:true,name:nom,minLength:min}),a=c('actuel','current-password',0),n=c('nouveau','new-password',12),n2=c('nouveau2','new-password',12),err=h('p',{className:'erreur',role:'alert'}),ok=h('button',{className:'b fort',style:'margin-top:6px'},'Changer le mot de passe');
  ouvreVolet('Mot de passe de secours',[h('p',{},'Il donne un accès complet quand les codes par e-mail n’arrivent plus. Gardez-le entre responsables et changez-le à chaque passation.'),
    h('form',{onsubmit:async e=>{e.preventDefault();err.textContent='';if(n.value!==n2.value){err.textContent='Les deux nouveaux mots de passe sont différents.';n2.select();return;}if(n.value.length<12){err.textContent=COURT;n.select();return;}if(n.value===a.value){err.textContent='Le nouveau mot de passe est le même que l’ancien.';n.select();return;}
      ok.disabled=true;try{await D.changeMdp(a.value,n.value);fermeVolet();dis('Mot de passe changé. Rangez le nouveau dans un endroit sûr du bureau.');}catch(x){err.textContent=x.message;}finally{ok.disabled=false;}}},
      h('label',{className:'champ'},h('span',{},'Mot de passe actuel'),a),h('label',{className:'champ'},h('span',{},'Nouveau mot de passe'),n,h('small',{},'Au moins 12 caractères : quatre mots sans rapport font très bien l’affaire.')),h('label',{className:'champ'},h('span',{},'Encore une fois'),n2),err,ok),
    h('p',{style:'margin-top:22px'},'Le changement est immédiat, sans « Publier ». Les personnes déjà connectées le restent jusqu’à la fermeture de leur onglet.')],null,ouvreEquipe);a.focus();}

// ---------- Publier, historique ----------
const quandLong=t=>new Date(t).toLocaleString('fr-FR',{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'}),publieDit=n=>'Publié. Les visiteurs le verront dans une minute environ.'+(n?` ${n} inscrit${n>1?'s':''} prévenu${n>1?'s':''}.`:'');
// rend le nombre d'inscrits prévenus, ou undefined si la personne renonce. Une même case changée par deux personnes : on demande laquelle garder
async function publie(seule){let garder;for(;;)try{return await D.publie({seule,garder});}catch(x){if(x.publie){dis(x.message,{mal:1});return 0;}if(!x.conflits)throw x;
  garder=await demande('Quelqu’un d’autre a aussi modifié',[h('ul',{className:'changements'},...x.conflits.map(c=>h('li',{},c))),h('p',{},'Ses autres changements sont gardés dans tous les cas. Pour ce que vous avez modifié tous les deux, quelle version garder ?')],[['La mienne','mien','b fort'],['Celle en ligne','leur'],['Ne pas publier',undefined]]);if(!garder){dis('Rien n’est publié. Vos changements restent dans le brouillon.');return;}}}
function ouvrePublier(){terminer();const j=D.journal(),A=D.avisPrets();
  ouvreVolet('Publier',[h('p',{},`${j.length} changement${j.length>1?'s':''} à mettre en ligne. Les visiteurs les verront dès la publication.`),h('ul',{className:'changements'},...j.map(x=>h('li',{},x))),
    ...A.map(a=>h('p',{className:'signal att'},`${a.titre} : ${a.n} inscrit${a.n>1?'s':''} recevr${a.n>1?'ont':'a'} un e-mail${a.quoi==='annule'?' d’annulation':''}. `,bouton('Ne pas les prévenir',()=>{D.prepareAvis(a.ev);ouvrePublier();},'petit'))),
    ...D.aCompleter().map(([c,n])=>h('p',{},`${PAGES[c]||c} : ${n} texte${n>1?'s':''} « À compléter ». Dans vos blocs et vos pages, les visiteurs ne les voient pas tant qu’ils ne sont pas remplis.`))],
    [bouton('Publier maintenant',async e=>{const b=e.currentTarget;b.disabled=true;b.textContent='Publication…';try{const n=await publie();if(n!==undefined){sessionStorage.setItem('cae-dit',publieDit(n));change=false;recharge();return;}}catch(x){dis(x.message,{mal:1});}b.disabled=false;b.textContent='Publier maintenant';},'b fort'),
     enDeux('Tout abandonner','Cliquer encore pour tout effacer',async()=>{await D.vide();await rentre();},'b danger')]);}
const ouvreHistorique=essaie(async()=>{terminer();await D.attend();const l=await D.envoie('historique');
  const defait=v=>bouton('Annuler cette publication',essaie(async e=>{e.currentTarget.disabled=true;const {n,anciens}=await D.defait(v);etat();if(!n)throw new Error(anciens.length?'Cette publication ne peut plus être annulée seule : la page a encore changé depuis.':'Il n’y a plus rien à annuler : ces changements ont déjà été remplacés.');sessionStorage.setItem('cae-dit',`Annulation prête dans le brouillon. Vérifiez, puis publiez.${anciens.length?' La page elle-même a changé depuis : elle n’a pas été touchée.':''}`);await rentre();}),'petit');
  ouvreVolet('Historique',[h('p',{},'Annuler une publication ne défait que ses changements. Ce qui a été publié depuis, par vous ou par d’autres, reste en place.'),!l.length&&h('p',{},'Aucune publication depuis le mode admin.'),...l.map(v=>{const m=v.message.split('\n');return h('div',{className:'version'},h('h3',{},quandLong(v.quand)+(v.par?', '+v.par:'')),h('ul',{className:'changements'},...m.slice(0,6).map(t=>h('li',{},t)),m.length>6&&h('li',{},`et ${m.length-6} autre${m.length>7?'s':''}`)),defait(v));})],null,ouvreEquipe);});

const mot=sessionStorage.getItem('cae-dit');if(mot){sessionStorage.removeItem('cae-dit');stylePret.then(()=>dis(mot));}
