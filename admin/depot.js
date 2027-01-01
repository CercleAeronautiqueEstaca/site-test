// Brouillon (dans ce navigateur) et publication. « envoie » parle au script Google, qui seul détient la clé GitHub et connaît l'équipe.
import {fusionne,uneFiche,cle as cleFiche} from './fusion.js';
export {cleFiche};
export const BASE=new URL('..',import.meta.url);
const NOM='cae-brouillon',url=c=>new URL(c,BASE).href,boite=()=>caches.open(NOM);
const hex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');
const sha=async b=>hex(await crypto.subtle.digest('SHA-256',b)),octets=t=>new TextEncoder().encode(t);
const b64=b=>{let s='';const u=new Uint8Array(b);for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(s);},de64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const MIME={webp:'image/webp',svg:'image/svg+xml',pdf:'application/pdf'};
const pile=(n,v)=>{if(v===undefined)return JSON.parse(localStorage.getItem(n)||'[]');localStorage.setItem(n,JSON.stringify(v));};
// une ligne par changement : {t: texte, f: fichier, k: fiche}
export const journal=()=>pile('cae-journal').map(x=>x.t??x);

// ---------- Entrer : un code reçu par e-mail, ou le mot de passe de secours ----------
// le mot de passe déchiffre la clé d'un responsable, qui n'est écrite nulle part en clair ; le code donne une session propre à la personne, valable 30 jours
const SESSION='cae-session',cle=()=>sessionStorage.getItem('cae-cle')||'';
async function serrure(mdp,sel,tours){const k=await crypto.subtle.importKey('raw',octets(mdp.normalize('NFC')),'PBKDF2',false,['deriveBits']),b=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:sel,iterations:tours},k,256);
  // preuve : montre au script Google qu'on a le bon mot de passe, sans le lui donner
  return Object.assign(await crypto.subtle.importKey('raw',b,'AES-GCM',false,['encrypt','decrypt']),{preuve:await sha(octets('cae-preuve:'+hex(b)))});}
// la clé chiffrée n'est donnée qu'à qui prouve déjà avoir le mot de passe : personne ne peut l'emporter pour chercher le mot de passe chez soi
async function dechiffre(mdp){const {sel,tours}=await envoie('sel'),s=await serrure(mdp,de64(sel),tours);let a;
  try{a=await envoie('entrer',{preuve:s.preuve});}catch(e){if(e.code===401)return null;throw e;}
  return{preuve:s.preuve,cle:new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:de64(a.iv)},s,de64(a.chiffre)))};}
const chiffre=async(mdp,cle)=>{const al=n=>crypto.getRandomValues(new Uint8Array(n)),sel=al(16),iv=al(12),tours=600000,s=await serrure(mdp,sel,tours);return{acces:{sel:b64(sel),iv:b64(iv),chiffre:b64(await crypto.subtle.encrypt({name:'AES-GCM',iv},s,octets(cle))),tours},preuve:await sha(octets(s.preuve))};};
const entre=async c=>{sessionStorage.setItem('cae-cle',c);await identite();};
// qui est connecté : {nom, role, projet, secours}. Un script Google pas encore à jour ne connaît que le mot de passe
export const moi=()=>JSON.parse(sessionStorage.getItem('cae-moi')||'{"nom":"Responsable","role":"responsable","secours":true}');
async function identite(){let m;try{m=await envoie('moi');}catch(e){if(!/pas à jour/.test(e.message))throw e;m={nom:'Responsable',role:'responsable',secours:true,version:0};}sessionStorage.setItem('cae-moi',JSON.stringify(m));}
export async function ouvre(mdp){const o=await dechiffre(mdp);if(!o)return false;await entre(o.cle);return true;}
export const demandeCode=mail=>envoie('code',{mail});
export async function entreCode(mail,code,reste){const r=await envoie('ouvrir',{mail,code});if(reste)localStorage.setItem(SESSION,r.cle);await entre(r.cle);}
// appareil déjà connu : on entre sans code
export async function reprend(){const c=localStorage.getItem(SESSION);if(!c)return false;try{await entre(c);return true;}catch(e){sessionStorage.removeItem('cae-cle');if(e.code!==401)throw e;localStorage.removeItem(SESSION);return false;}}
// nouveau mot de passe, même clé : le script Google continue de la reconnaître sans rien recoller
export async function changeMdp(ancien,nouveau){const o=await dechiffre(ancien);if(!o)throw new Error('Le mot de passe actuel n’est pas le bon.');
  const n=await chiffre(nouveau,o.cle);await envoie('motdepasse',{acces:{...n.acces,preuve:n.preuve},preuve:o.preuve});}
export async function envoie(quoi,corps={}){const g=await reglages();let d;
  try{d=await (await fetch(g.inscriptions,{method:'POST',body:JSON.stringify({...corps,action:'admin-'+quoi,cle:cle()})})).json();}catch{throw new Error('Google ne répond pas. Vos changements restent dans le brouillon.');}
  if(d.erreur)throw Object.assign(new Error(d.erreur==='Demande inconnue.'?'Le script Google n’est pas à jour : recopiez-le (Équipe, Connexion Google).':d.erreur),{code:d.code});return d;}

// ---------- Inscriptions : la liste est chez Google ----------
const reglages=async()=>(await fetch(url('data/reglages.json'),{cache:'no-cache'})).json();
export const adresseGoogle=async()=>(await reglages()).inscriptions;
export async function inscrits(action,corps={}){const ou=await adresseGoogle();let d;if(!ou)throw new Error('Le service d’inscription n’est pas branché.');
  try{d=await (await fetch(new URL(ou,BASE),{method:'POST',body:JSON.stringify({...corps,action,cle:cle()})})).json();}catch{throw new Error('Le service d’inscription ne répond pas. Réessayez.');}
  if(d.erreur)throw new Error(d.erreur);return d;}
// un autre script Google répond-il, et vient-il bien d'ici ? (changement de compte)
export async function verifieAdresse(u){let d;try{d=await (await fetch(u,{method:'POST',body:JSON.stringify({action:'admin-sel'})})).json();}catch{throw new Error('Google ne répond pas à cette adresse. Dans le déploiement, « Qui a accès » doit être sur « Tout le monde ».');}if(!d.sel)throw new Error('Ce script ne vient pas d’ici. Recopiez-le avec « Copier le script », puis déployez une nouvelle version.');}
// vrai si le script collé chez Google est plus ancien que le site
export const SCRIPT=4;
export const scriptAncien=async()=>!((await inscrits('etat').catch(()=>({version:SCRIPT}))).version>=SCRIPT);
// le script à coller chez Google, avec ce qui lui permet de reconnaître l'équipe. Donné aux responsables seulement
export async function scriptGoogle(cible){const [t,e]=await Promise.all([fetch(url('admin/inscriptions-google.gs'),{cache:'no-cache'}).then(r=>r.text()),envoie('etiquettes')]);
  if(!t.includes("const EMPREINTE='';")||!t.includes('const COFFRE=null;')||!t.includes("const CIBLE='test'"))throw new Error('Le script ne s’ouvre pas. Réessayez.');
  return t.replace("const EMPREINTE='';",`const EMPREINTE='${e.empreinte}';`).replace('const COFFRE=null;',`const COFFRE=${JSON.stringify(e.coffre)};`).replace("const CIBLE='test'",`const CIBLE='${cible||e.cible}'`);}

// ---------- Brouillon : textes dans localStorage, photos dans le cache du navigateur ----------
const TEXTE=/\.(html|json)$/,lisB=c=>JSON.parse(localStorage.getItem('cae-b:'+c)||'null');
// t : texte du brouillon (null : page supprimée). b : texte en ligne au moment où on a commencé. ok : déjà publié, gardé à l'écran le temps que GitHub mette le site à jour (une minute environ)
const metB=(c,t,b,ok)=>{try{localStorage.setItem('cae-b:'+c,JSON.stringify({t,b,ok}));}catch{throw new Error('Le brouillon est plein. Publiez, puis continuez.');}};
const brouillons=()=>Object.keys(localStorage).filter(k=>k.startsWith('cae-b:')).map(k=>k.slice(6));
export async function lire(c){const b=lisB(c);if(b?.t!=null)return b.t;if(b)throw new Error(`« ${c} » vient d’être supprimé.`);const r=await fetch(url(c),{cache:'no-cache'});if(!r.ok)throw new Error(`« ${c} » ne s’ouvre pas.`);return r.text();}
let file=Promise.resolve();
const alaSuite=f=>file=file.catch(()=>{}).then(f);
const enPlace=async c=>{const r=await fetch(url(c)+'?direct='+Date.now(),{cache:'no-store'});return r.ok?r.text():null;};   // version en ligne
// contenu null : le fichier sera supprimé à la publication. avec : même geste que l'écriture précédente (« Annuler » défait les deux). fiche : celle qui change, pour pouvoir la publier seule
export const ecrire=(c,contenu,libelle,avec,fiche)=>alaSuite(async()=>{
  if(!TEXTE.test(c)){await (await boite()).put(url(c),new Response(contenu,{headers:{'Content-Type':MIME[c.split('.').pop()]}}));return;}
  const deja=lisB(c),b=deja?(deja.ok?deja.t:deja.b):await enPlace(c);
  if(contenu===null&&b===null)localStorage.removeItem('cae-b:'+c);else metB(c,contenu,b);
  const a=pile('cae-annuler');a.push({c,avant:deja?deja.t:undefined,ok:deja?.ok,...(avec?{avec:1}:{libelle})});while(a.length>30||JSON.stringify(a).length>1.2e6||a[0]?.avec)a.shift();pile('cae-annuler',a);if(!avec)pile('cae-journal',[...pile('cae-journal'),{t:libelle,f:c,k:fiche}]);});
export const annulable=()=>pile('cae-annuler').length;
export const annule=()=>alaSuite(async()=>{const a=pile('cae-annuler');let d;
  do{d=a.pop();if(!d)return;if(!('avant' in d))localStorage.removeItem('cae-b:'+d.c);else metB(d.c,d.avant,d.ok?d.avant:lisB(d.c)?.b??null,d.ok);}while(d.avec);
  pile('cae-annuler',a);pile('cae-journal',pile('cae-journal').slice(0,-1));return d.libelle;});
export const existe=async c=>{const b=lisB(c);return b?b.t!=null:(await fetch(url(c)+'?direct='+Date.now(),{method:'HEAD',cache:'no-store'})).ok;};
export const attend=()=>file.catch(()=>{});
export async function vide(){await attend();for(const c of brouillons())if(!lisB(c).ok)localStorage.removeItem('cae-b:'+c);if(!brouillons().length)await caches.delete(NOM);pile('cae-annuler',[]);pile('cae-journal',[]);localStorage.removeItem('cae-avis');}
// ce qui est publié et visible en ligne quitte le brouillon ; au bout d'un quart d'heure, on fait confiance au site
export const menage=()=>alaSuite(async()=>{for(const c of brouillons()){const x=lisB(c);if(!x.ok||(Date.now()-x.ok<9e5&&await enPlace(c)!==x.t))continue;if(lisB(c)?.ok)localStorage.removeItem('cae-b:'+c);}
  if(!brouillons().length&&!journal().length)await caches.delete(NOM);});
// Publie tout le brouillon, ou une seule fiche ({f: 'data/activites.json', k: identifiant}). On repart toujours de la version en ligne : le travail des autres est gardé.
// garder : « mien » ou « leur », la réponse de la personne quand la même case a été changée des deux côtés
export async function publie({seule,garder,reste=3}={}){await attend();const B=brouillons().filter(c=>!lisB(c).ok&&(!seule||c===seule.f));if(!B.length)throw new Error('Rien à publier.');
  const {fichiers:la}=await envoie('lire',{chemins:B}),f=[],conflits=[];
  for(const c of B){const x=lisB(c),h=la[c]??null;let t=x.t;
    if(c.endsWith('.json')&&t!=null){const mien=JSON.parse(t),base=x.b?JSON.parse(x.b):{};const m=seule?[seule.k,...(seule.k0?[seule.k0]:[])].reduce((b,k)=>uneFiche(b,mien,k),base):mien;
      if(h!==null&&(h!==x.b||seule)){const r=fusionne(base,JSON.parse(h),m,garder);conflits.push(...r.conflits);t=JSON.stringify(r.resultat,null,1)+'\n';}}
    else if(h!==x.b&&h!==t){conflits.push('la page '+c);if(garder==='leur')t=h;}
    f.push({c,t,h});}
  if(conflits.length&&!garder)throw Object.assign(new Error('La même chose a été modifiée par quelqu’un d’autre.'),{conflits});
  const tout=f.map(x=>x.t||'').join('\n'),fichiers=[];for(const x of f)if(x.t!==x.h)fichiers.push({chemin:x.c,base:x.h===null?'':await sha(octets(x.h)),contenu:x.t===null?null:b64(octets(x.t).buffer)});
  // les photos importées puis abandonnées ne partent pas
  const b=await boite();for(const q of await b.keys()){const c=q.url.slice(BASE.href.length);if(tout.includes(c.replace(/(-p)?\.\w+$/,'')))fichiers.push({chemin:c,base:'',contenu:b64(await (await b.match(q)).arrayBuffer())});}
  const J=pile('cae-journal'),a=x=>!seule||(x.f===seule.f&&x.k===seule.k);
  if(fichiers.some(x=>TEXTE.test(x.chemin)))try{await envoie('publier',{message:[...new Set(J.filter(a).map(x=>x.t??x))].join('\n')||'Mise à jour',fichiers});}
    catch(e){if(e.code===409&&reste)return publie({seule,garder,reste:reste-1});throw e;}        // quelqu'un vient de publier : on reprend sa version et on recommence
  for(const {c,t} of f){const x=lisB(c);if(seule){const r=JSON.stringify(fusionne(JSON.parse(x.b||'{}'),JSON.parse(t),JSON.parse(x.t),'mien').resultat,null,1)+'\n';if(r!==t){metB(c,r,t);continue;}}metB(c,t,t,Date.now());}
  pile('cae-annuler',[]);pile('cae-journal',J.filter(x=>!a(x)));
  try{return await avise(seule);}catch(e){throw Object.assign(new Error('Publié, mais les inscrits ne sont pas encore prévenus. '+e.message+' Le menu permet de réessayer.'),{publie:1});}}

// ---------- Messages aux inscrits : préparés avec la fiche, envoyés une fois le changement publié ----------
const avis=()=>JSON.parse(localStorage.getItem('cae-avis')||'{}'),gardeAvis=a=>localStorage.setItem('cae-avis',JSON.stringify(a));
export const avisPrets=()=>Object.values(avis());
export const prepareAvis=(ev,x)=>{const a=avis();if(x)a[ev]={ev,...x};else delete a[ev];gardeAvis(a);};
export async function avise(seule){const a=avis();let n=0;for(const x of Object.values(a)){if(seule&&x.ev!==seule.k)continue;const {titre,...d}=x;n+=(await inscrits('prevenir',d)).prevenus;delete a[x.ev];gardeAvis(a);}return n;}

// ---------- Historique : annuler une publication, ou reprendre une ancienne version d'une fiche, dans le brouillon ----------
// on n'annule que ce que cette publication a changé ; ce qui a été fait depuis, par qui que ce soit, reste
export async function defait(v){const {fichiers}=await envoie('version',{id:v.id}),anciens=[];let n=0;for(const x of fichiers){let la;try{la=await lire(x.chemin);}catch{la=null;}
    if(x.chemin.endsWith('.json')){if(la===null||x.avant===null||x.apres===null){anciens.push(x.chemin);continue;}const t=JSON.stringify(fusionne(JSON.parse(x.apres),JSON.parse(la),JSON.parse(x.avant),'mien').resultat,null,1)+'\n';if(t===la)continue;await ecrire(x.chemin,t,'Annulé : '+v.message.split('\n')[0],n);n++;}
    else if(la!==x.avant){if(x.apres!==la){anciens.push(x.chemin);continue;}await ecrire(x.chemin,x.avant,'Annulé : '+v.message.split('\n')[0],n);n++;}}
  return{n,anciens};}
export async function versionsDe(f,k){const V=await envoie('versions',{chemin:f}),R=[];for(const v of V){if(!v.texte)continue;const d=JSON.parse(v.texte),x=d[Object.keys(d).find(z=>Array.isArray(d[z]))].find(y=>cleFiche(y)===k);R.push({...v,fiche:x||null});}
  return R.filter((v,i)=>v.fiche&&JSON.stringify(v.fiche)!==JSON.stringify(R[i+1]?.fiche));}

// ---------- Photos : réduites et converties avant d'entrer dans le brouillon (la position GPS des téléphones disparaît au passage) ----------
const nomAjout=f=>'img/ajouts/'+(f.name.replace(/\.\w+$/,'').normalize('NFD').replace(/\p{M}/gu,'').replace(/[^\w]+/g,'-').replace(/^-|-$/g,'').toLowerCase().slice(0,24)||'photo')+'-'+Date.now().toString(36)+Math.random().toString(36).slice(2,5);
// pièce jointe d'un événement : un PDF tel quel, ou une image réduite. Rend son adresse
export async function importePiece(f){if(!/pdf$/i.test(f.type||f.name))return(await importe(f,{max:2000})).chemin;
  if(f.size>1e7)throw new Error(`« ${f.name} » dépasse 10 Mo. Réduisez le PDF, puis réessayez.`);const b=await f.arrayBuffer();if(new TextDecoder('latin1').decode(b.slice(0,5))!=='%PDF-')throw new Error(`« ${f.name} » n’est pas un vrai PDF.`);
  const c=nomAjout(f)+'.pdf';await ecrire(c,b);return c;}
export async function importe(f,{max=2000,vignette=false}={}){const nom=nomAjout(f);
  if(f.type==='image/svg+xml'&&!vignette){await ecrire(nom+'.svg',await f.arrayBuffer());return{nom,chemin:nom+'.svg'};}
  let i;try{i=await createImageBitmap(f);}catch{throw new Error(/hei[cf]$/i.test(f.name)?'Photo iPhone (HEIC) : exportez-la en JPEG, puis réessayez.':'Ce fichier n’est pas une image lisible.');}
  const fait=async(m,c)=>{const k=Math.min(1,m/Math.max(i.width,i.height)),t=document.createElement('canvas');t.width=Math.round(i.width*k);t.height=Math.round(i.height*k);const x=t.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(i,0,0,t.width,t.height);
    const b=await new Promise(o=>t.toBlob(o,'image/webp',.84));if(b?.type!=='image/webp')throw new Error('Ce navigateur ne sait pas convertir les photos. Utilisez Chrome, Edge ou Firefox.');await ecrire(c,b);return t;};
  const t=await fait(max,nom+'.webp');if(vignette)await fait(420,nom+'-p.webp');return{nom,chemin:nom+'.webp',l:t.width,h:t.height};}

export const sors=async()=>{await attend();if(localStorage.getItem(SESSION))await envoie('sortir').catch(()=>{});localStorage.removeItem(SESSION);for(const k of ['cae-cle','cae-moi'])sessionStorage.removeItem(k);};
// textes laissés « À compléter » dans les pages du brouillon : [page, nombre]
export const aCompleter=()=>brouillons().filter(c=>c.endsWith('.html')&&lisB(c).t!=null&&!lisB(c).ok).map(c=>[c,(lisB(c).t?.match(/<p [^>]*class="vide"/g)||[]).length]).filter(x=>x[1]);
