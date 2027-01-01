// Brouillon (dans ce navigateur) et publication. « envoie » parle au serveur local sur la maquette ;
// en ligne (« publication » dans data/reglages.json), au script Google, qui seul détient la clé GitHub.
export const BASE=new URL('..',import.meta.url);
const NOM='cae-brouillon',url=c=>new URL(c,BASE).href,boite=()=>caches.open(NOM);
const hex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');
const sha=async b=>hex(await crypto.subtle.digest('SHA-256',b)),octets=t=>new TextEncoder().encode(t);
const b64=b=>{let s='';const u=new Uint8Array(b);for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(s);},de64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const MIME={webp:'image/webp',svg:'image/svg+xml',pdf:'application/pdf'};
const pile=(n,v)=>{if(v===undefined)return JSON.parse(localStorage.getItem(n)||'[]');localStorage.setItem(n,JSON.stringify(v));};
export const journal=()=>pile('cae-journal');

// ---------- Mot de passe : il déchiffre la clé de publication, qui n'est écrite nulle part en clair ----------
async function serrure(mdp,sel,tours){const k=await crypto.subtle.importKey('raw',octets(mdp.normalize('NFC')),'PBKDF2',false,['deriveBits']),b=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:sel,iterations:tours},k,256);
  // preuve : montre au script Google qu'on a le bon mot de passe, sans le lui donner
  return Object.assign(await crypto.subtle.importKey('raw',b,'AES-GCM',false,['encrypt','decrypt']),{preuve:await sha(octets('cae-preuve:'+hex(b)))});}
export const enLigne=async()=>(await reglages()).publication==='google';
export const acces=async()=>{if(await enLigne())return{enLigne:true};const r=await fetch(url('admin/acces.json'),{cache:'no-store'});return r.ok?r.json():null;};
const dechiffre=async(mdp,a)=>{try{const s=await serrure(mdp,de64(a.sel),a.tours),c=new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:de64(a.iv)},s,de64(a.chiffre)));sessionStorage.setItem('cae-preuve',await sha(octets(s.preuve)));return c;}catch{return null;}};
// en ligne, la clé chiffrée n'est donnée qu'à qui prouve déjà avoir le mot de passe : personne ne peut l'emporter pour chercher le mot de passe chez soi
async function ouvreEnLigne(mdp){const {sel,tours}=await envoie('sel'),s=await serrure(mdp,de64(sel),tours);let a;
  try{a=await envoie('entrer',{preuve:s.preuve});}catch(e){if(e.code===401)return null;throw e;}
  return{preuve:s.preuve,cle:new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:de64(a.iv)},s,de64(a.chiffre)))};}
const chiffre=async(mdp,cle)=>{const al=n=>crypto.getRandomValues(new Uint8Array(n)),sel=al(16),iv=al(12),tours=600000,s=await serrure(mdp,sel,tours);return{acces:{sel:b64(sel),iv:b64(iv),chiffre:b64(await crypto.subtle.encrypt({name:'AES-GCM',iv},s,octets(cle))),tours},preuve:await sha(octets(s.preuve))};};
export async function ouvre(mdp,a){if(a.enLigne){const o=await ouvreEnLigne(mdp);if(!o)return false;sessionStorage.setItem('cae-cle',o.cle);return true;}
  const c=await dechiffre(mdp,a);if(!c)return false;sessionStorage.setItem('cae-cle',c);return true;}
// nouveau mot de passe, même clé : le script Google, qui reconnaît la clé, continue de marcher sans rien recoller
export async function changeMdp(ancien,nouveau){const a=await acces(),o=a?.enLigne?await ouvreEnLigne(ancien):{cle:a&&await dechiffre(ancien,a)},cle=o?.cle;if(!cle)throw new Error('Le mot de passe actuel n’est pas le bon.');
  const n=await chiffre(nouveau,cle);await envoie('motdepasse',a.enLigne?{acces:{...n.acces,preuve:n.preuve},preuve:o.preuve}:{acces:n.acces});sessionStorage.setItem('cae-cle',cle);if(!a.enLigne)sessionStorage.setItem('cae-preuve',n.preuve);}
export async function installe(mdp){const cle=hex(crypto.getRandomValues(new Uint8Array(32)).buffer);
  const n=await chiffre(mdp,cle);await envoie('installer',{acces:n.acces,empreinte:await sha(octets(cle))});sessionStorage.setItem('cae-cle',cle);sessionStorage.setItem('cae-preuve',n.preuve);}
export async function envoie(quoi,corps={}){let r;const g=await reglages();
  if(g.publication==='google'){let d;try{d=await (await fetch(g.inscriptions,{method:'POST',body:JSON.stringify({...corps,action:'admin-'+quoi,cle:sessionStorage.getItem('cae-cle')||''})})).json();}catch{throw new Error('Google ne répond pas. Vos changements restent dans le brouillon.');}
    if(d.erreur)throw Object.assign(new Error(d.erreur==='Demande inconnue.'?'Le script Google n’est pas à jour : il ne sait pas encore publier.':d.erreur),{code:d.code});return d;}
  try{r=await fetch(url('_admin/'+quoi),{method:'POST',headers:{'Content-Type':'application/json','X-Cle':sessionStorage.getItem('cae-cle')||''},body:JSON.stringify(corps)});}catch{throw new Error('Le serveur ne répond pas. Vos changements restent dans le brouillon.');}
  const d=await r.json().catch(()=>({}));if(!r.ok)throw Object.assign(new Error(d.erreur||'La publication a échoué. Vos changements restent dans le brouillon.'),{code:r.status});return d;}

// ---------- Inscriptions : les vraies sont chez Google (« google » dans data/reglages.json), celles de la maquette sur cet ordinateur ----------
const reglages=async()=>(await fetch(url('data/reglages.json'),{cache:'no-cache'})).json();
export const source={essais:false};                      // vrai : montrer les essais de la maquette alors que Google est branché
export const adresseGoogle=async()=>{const r=await reglages();return r.google||(r.publication==='google'?r.inscriptions:'');};
export async function inscrits(action,corps={},vers){const r=await reglages(),ou=vers||(!source.essais&&r.google)||r.inscriptions;let d;
  if(!ou)throw new Error('Les inscriptions arrivent par e-mail, à cercleaero@estaca.eu. Le formulaire n’est pas encore branché.');
  try{d=await (await fetch(new URL(ou,BASE),{method:'POST',body:JSON.stringify({...corps,action,cle:sessionStorage.getItem('cae-cle')})})).json();}catch{throw new Error('Le service d’inscription ne répond pas. Réessayez.');}
  if(d.erreur)throw new Error(d.erreur);return d;}
// vrai si le script collé chez Google est plus ancien que le site
const SCRIPT=2;
export const scriptAncien=async()=>{const u=await adresseGoogle();if(!u)return false;const e=await inscrits('etat',{},u).catch(()=>null);return!!e&&!(e.version>=SCRIPT);};
// le script à coller chez Google reconnaît la clé de l'équipe à son empreinte ; la clé elle-même ne sort pas d'ici
export async function scriptGoogle(){const t=await (await fetch(url('admin/inscriptions-google.gs'),{cache:'no-cache'})).text(),e=await sha(octets(sessionStorage.getItem('cae-cle')||''));
  if(!t.includes("const EMPREINTE='';")||!t.includes('const COFFRE=null;'))throw new Error('Le script ne s’ouvre pas. Réessayez.');
  const p=sessionStorage.getItem('cae-preuve');if(!p)throw new Error('Cliquez sur « Quitter », entrez de nouveau le mot de passe, puis copiez le script.');
  const {sel,iv,chiffre,tours}=await acces();return t.replace("const EMPREINTE='';",`const EMPREINTE='${e}';`).replace('const COFFRE=null;',`const COFFRE=${JSON.stringify({sel,iv,chiffre,tours,preuve:p})};`);}

// ---------- Brouillon : textes dans localStorage, photos dans le cache du navigateur ----------
const TEXTE=/\.(html|json)$/,lisB=c=>JSON.parse(localStorage.getItem('cae-b:'+c)||'null');
// ok : déjà publié, gardé à l'écran le temps que GitHub mette le site à jour (une minute environ)
const metB=(c,t,base,ok)=>{try{localStorage.setItem('cae-b:'+c,JSON.stringify({t,base,ok}));}catch{throw new Error('Le brouillon est plein. Publiez, puis continuez.');}};
const brouillons=()=>Object.keys(localStorage).filter(k=>k.startsWith('cae-b:')).map(k=>k.slice(6));
export async function lire(c){const b=lisB(c);if(b?.t!=null)return b.t;if(b)throw new Error(`« ${c} » vient d’être supprimé.`);const r=await fetch(url(c),{cache:'no-cache'});if(!r.ok)throw new Error(`« ${c} » ne s’ouvre pas.`);return r.text();}
let file=Promise.resolve();
const alaSuite=f=>file=file.catch(()=>{}).then(f);
// contenu null : le fichier sera supprimé à la publication. avec : même geste que l'écriture précédente (« Annuler » défait les deux)
const empreinte=async c=>{const r=await fetch(url(c)+'?direct='+Date.now(),{cache:'no-store'});return r.ok?await sha(await r.arrayBuffer()):'';};   // version en ligne : évite d'écraser le travail d'un autre
export const ecrire=(c,contenu,libelle,avec)=>alaSuite(async()=>{
  if(!TEXTE.test(c)){await (await boite()).put(url(c),new Response(contenu,{headers:{'Content-Type':MIME[c.split('.').pop()]}}));return;}
  const deja=lisB(c),base=deja?deja.base:await empreinte(c);
  if(contenu===null&&!base)localStorage.removeItem('cae-b:'+c);else metB(c,contenu,base);
  const a=pile('cae-annuler');a.push({c,avant:deja?deja.t:null,base,ok:deja?.ok,sup:!!deja&&deja.t===null,...(avec?{avec:1}:{libelle})});while(a.length>30||JSON.stringify(a).length>1.2e6||a[0]?.avec)a.shift();pile('cae-annuler',a);if(!avec)pile('cae-journal',[...journal(),libelle]);});
export const annulable=()=>pile('cae-annuler').length;
export const annule=()=>alaSuite(async()=>{const a=pile('cae-annuler');let d;
  do{d=a.pop();if(!d)return;if(d.avant===null&&!(d.sup&&d.ok))localStorage.removeItem('cae-b:'+d.c);else metB(d.c,d.avant,d.base??lisB(d.c)?.base??'',d.ok);}while(d.avec);
  pile('cae-annuler',a);pile('cae-journal',journal().slice(0,-1));return d.libelle;});
export const existe=async c=>{const b=lisB(c);return b?b.t!=null:(await fetch(url(c)+'?direct='+Date.now(),{method:'HEAD',cache:'no-store'})).ok;};
export const attend=()=>file.catch(()=>{});
export async function vide(){await attend();for(const c of brouillons())if(!lisB(c).ok)localStorage.removeItem('cae-b:'+c);if(!brouillons().length)await caches.delete(NOM);pile('cae-annuler',[]);pile('cae-journal',[]);}
// ce qui est publié et visible en ligne quitte le brouillon ; au bout d'un quart d'heure, on fait confiance au site
export const menage=()=>alaSuite(async()=>{for(const c of brouillons()){const x=lisB(c);if(!x.ok||(Date.now()-x.ok<9e5&&await empreinte(c)!==x.base))continue;if(lisB(c)?.ok)localStorage.removeItem('cae-b:'+c);}
  if(!brouillons().length&&!journal().length)await caches.delete(NOM);});
export async function publie(){await attend();const b=await boite(),f=brouillons().filter(c=>!lisB(c).ok).map(c=>{const x=lisB(c);return{chemin:c,base:x.base,contenu:x.t==null?null:b64(octets(x.t).buffer),t:x.t||''};}),tout=f.map(x=>x.t).join('\n');
  if(!f.length)throw new Error('Rien à publier.');
  // les photos importées puis abandonnées ne partent pas
  for(const q of await b.keys()){const c=q.url.slice(BASE.href.length);if(tout.includes(c.replace(/(-p)?\.\w+$/,'')))f.push({chemin:c,base:'',contenu:b64(await (await b.match(q)).arrayBuffer())});}
  await envoie('publier',{message:[...new Set(journal())].join('\n'),fichiers:f.map(({t,...x})=>x)});
  if(!await enLigne())return vide();
  for(const x of f)if(TEXTE.test(x.chemin))metB(x.chemin,x.contenu===null?null:x.t,x.contenu===null?'':await sha(octets(x.t)),Date.now());pile('cae-annuler',[]);pile('cae-journal',[]);}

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

export const sors=async()=>{await attend();sessionStorage.removeItem('cae-cle');sessionStorage.removeItem('cae-preuve');};
// textes laissés « À compléter » dans les pages du brouillon : [page, nombre]
export const aCompleter=()=>brouillons().filter(c=>c.endsWith('.html')&&lisB(c).t!=null&&!lisB(c).ok).map(c=>[c,(lisB(c).t?.match(/<p [^>]*class="vide"/g)||[]).length]).filter(x=>x[1]);
