// Service du site du CAE : inscriptions, e-mails, accès de l'équipe et publication. Un tableau Google privé + ce script. Les règles d'inscription ne sont écrites qu'ici.
// Mise en place : mode admin du site, Équipe, « Connexion Google ». C'est là qu'il faut copier ce script : l'empreinte de la clé y est ajoutée.
// Le nombre de places, la date limite et la liste d'attente se règlent dans le mode admin du site.
const EMPREINTE='';                                    // remplie par le bouton « Copier le script »
const COFFRE=null;                                     // idem : clé de l'équipe, chiffrée par le mot de passe
// Publication depuis le mode admin en ligne. La clé GitHub se range dans Paramètres du projet > Propriétés du script, sous le nom CLE_GITHUB : jamais ici, jamais sur le site.
// CIBLE : « test » ou « site ». Chaque site a son propre script et son propre tableau : les essais ne se mélangent jamais aux vraies inscriptions.
const CIBLE='test',DEPOT='CercleAeronautiqueEstaca/'+(CIBLE==='site'?'CercleAeronautiqueEstaca.github.io':'site-test'),BRANCHE='main',SITE='https://cercleaero.estaca.eu/'+(CIBLE==='site'?'':'site-test/');
const CONTACT='cercleaero@estaca.eu',GARDE=90,GARDE_DOCS=30,FUSEAU='Europe/Paris';
// augmenter ici et dans depot.js (SCRIPT) quand le site a besoin du nouveau script : le mode admin prévient s'il n'a pas été recollé
const VERSION=4;
// attend : heure limite pour confirmer la place, vide une fois confirmée. rappel : e-mail envoyé deux jours avant. present : coché par l'équipe le jour même.
const COL=['id','quand','ev','titre','creneau','prenom','nom','mail','numero','adherent','reponses','docs','etat','attend','rappel','present'],JSONS=['reponses','docs'];

// ---------- À lancer une seule fois, à la main ----------
function installer(){
  const c=SpreadsheetApp.getActive(),f=c.getSheetByName('Inscriptions')||c.insertSheet('Inscriptions');
  if(!f.getLastRow()){f.getRange(1,1,f.getMaxRows(),COL.length).setNumberFormat('@');f.getRange(1,1,1,COL.length).setValues([COL]).setFontWeight('bold');f.setFrozenRows(1);}
  // dossier privé des documents joints
  if(ENVOI)boite();
  const p=PropertiesService.getScriptProperties();if(!p.getProperty('DOSSIER'))p.setProperty('DOSSIER',DriveApp.createFolder('Inscriptions CAE, documents (privé)').getId());
  for(const t of ScriptApp.getProjectTriggers())ScriptApp.deleteTrigger(t);
  ScriptApp.newTrigger('entretien').timeBased().everyHours(1).create();
  Logger.log(EMPREINTE?'C’est prêt. Il reste à déployer le script (Déployer > Nouveau déploiement).':'Ce script n’a pas été copié depuis le mode admin : recommencez avec le bouton « Copier le script ».');
}

// ---------- Tableau ----------
const feuille=()=>{const f=SpreadsheetApp.getActive().getSheetByName('Inscriptions');if(f.getLastColumn()<COL.length){f.getRange(1,1,f.getMaxRows(),COL.length).setNumberFormat('@');f.getRange(1,1,1,COL.length).setValues([COL]).setFontWeight('bold');}return f;};
// petits tableaux à côté : alertes d'ouverture, adhérents, bilan
const TABLES={Alertes:['ev','mail','quand'],Adherents:['empreinte'],Bilan:['cle','annee','type','titre','date','places','inscrits','presents','attente']};
function table(nom){const c=SpreadsheetApp.getActive(),K=TABLES[nom];let f=c.getSheetByName(nom);if(!f){f=c.insertSheet(nom);f.getRange(1,1,f.getMaxRows(),K.length).setNumberFormat('@');f.getRange(1,1,1,K.length).setValues([K]).setFontWeight('bold');f.setFrozenRows(1);}return f;}
function lisTable(nom){const f=table(nom),K=TABLES[nom],n=f.getLastRow()-1;return n>0?f.getRange(2,1,n,K.length).getDisplayValues().map(l=>Object.fromEntries(K.map((k,i)=>[k,l[i]]))):[];}
function ecritTable(nom,L){const f=table(nom),K=TABLES[nom],n=f.getLastRow()-1;if(L.length)f.getRange(2,1,L.length,K.length).setNumberFormat('@').setValues(L.map(x=>K.map(k=>sur(String(x[k]??'')))));if(n>L.length)f.getRange(L.length+2,1,n-L.length,K.length).clearContent();}
function lit(){const f=feuille(),n=f.getLastRow()-1;return n>0?f.getRange(2,1,n,COL.length).getDisplayValues().map(l=>Object.fromEntries(COL.map((c,i)=>[c,JSONS.includes(c)?JSON.parse(l[i]||(c==='docs'?'[]':'{}')):l[i]]))):[];}
// une apostrophe devant = + - @ empêche un nom piégé de devenir une formule
const sur=t=>/^[=+\-@']/.test(t)?"'"+t:t;
function ecrit(L){const f=feuille(),n=f.getLastRow()-1;if(L.length)f.getRange(2,1,L.length,COL.length).setNumberFormat('@').setValues(L.map(x=>COL.map(c=>sur(JSONS.includes(c)?JSON.stringify(x[c]):String(x[c])))));if(n>L.length)f.getRange(L.length+2,1,n-L.length,COL.length).clearContent();SpreadsheetApp.flush();}
const sha=t=>Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,t,Utilities.Charset.UTF_8).map(b=>((b+256)%256).toString(16).padStart(2,'0')).join('');
const aujourdhui=()=>Utilities.formatDate(new Date(),FUSEAU,'yyyy-MM-dd');
const ecart=(a,b)=>Math.round((Date.parse(a+'T12:00Z')-Date.parse(b+'T12:00Z'))/864e5);

// ---------- Réglages, lus sur le site publié ----------
const memoire=(k,s,f)=>{const c=CacheService.getScriptCache();let t=c.get(k);if(!t){t=f();c.put(k,t,s);}return t;};
const lisSite=f=>JSON.parse(UrlFetchApp.fetch(SITE+'data/'+f+'.json?'+Date.now()).getContentText());
const GARDEES=['id','titre','type','debut','fin','limite','places','attente','adherents','inscription','jourSemaine','sansSeance','lieu','heure','ouverture','questions','message','prevenir','etat','motif','sport'],SPORT=['vol','stage','formation'];
const garde=f=>Object.fromEntries(GARDEES.filter(k=>k in f).map(k=>[k,f[k]]));
// activités (data/activites.json) et rubriques du pôle Sport (data/sport.json), sans les brouillons. sansPhoto : pour rappeler d'en ajouter après la date
const trie=(act,sp)=>JSON.stringify([...act.map(f=>SPORT.includes(f.type)?{...f,sport:1}:f),...sp.map(f=>({...f,sport:1}))].filter(f=>f.id&&!f.masque).map(f=>({...garde(f),...((f.photos||[]).length?{}:{sansPhoto:1})})));
const fiches=()=>Object.fromEntries(JSON.parse(memoire('fiches',120,()=>trie(lisSite('activites').activites||[],lisSite('sport').activites||[]))).map(f=>[f.id,f]));
const trieReglages=r=>JSON.stringify({domaines:r.domaines,textes:r.textes,confirmer:r.confirmer});
const reglages=()=>JSON.parse(memoire('reglages',120,()=>trieReglages(lisSite('reglages')))),domaines=()=>reglages().domaines||['estaca.eu'];
// texte d'un billet ou d'un e-mail : celui écrit en mode admin (Billets et e-mails), sinon celui d'origine
const dit=(cle,origine)=>(reglages().textes||{})[cle]||origine;

// ---------- Documents joints : dans un dossier privé du Drive, jamais partagés ----------
const GENRES=[[[37,80,68,70,45],'pdf','application/pdf'],[[255,216,255],'jpg','image/jpeg'],[[137,80,78,71,13,10,26,10],'png','image/png']],genre=b=>GENRES.find(([d])=>d.every((v,i)=>((b[i]+256)%256)===v));
const dossier=()=>DriveApp.getFolderById(PropertiesService.getScriptProperties().getProperty('DOSSIER'));
function depose(x,pieces){x.docs=pieces.map((p,i)=>({nom:p.nom,fichier:dossier().createFile(Utilities.newBlob(p.octets,p.genre[2],x.id+'-'+i+'.'+p.genre[1])).getId()}));}
// une inscription retirée ou trop ancienne emporte ses documents
function jette(avant,L){const garde=new Set(L.flatMap(x=>x.docs.map(d=>d.fichier)));for(const x of avant)for(const d of x.docs)if(!garde.has(d.fichier))try{DriveApp.getFileById(d.fichier).setTrashed(true);}catch(e){console.error(e);}}

// ---------- Règles ----------
const entier=v=>{const n=parseInt(v,10);return isNaN(n)?null:Math.max(0,n);},cleDe=x=>x.ev+'|'+x.creneau;   // creneau : « 2027-01-28 », ou « 2027-01-28 14:00-14:30 » si l'activité a des créneaux horaires
function compte(L){const r={};for(const x of L)(r[cleDe(x)]=r[cleDe(x)]||[0,0])[x.etat==='confirme'?0:1]++;return r;}
function promeut(L,F){const P=[],auj=aujourdhui();for(const x of L)if(x.etat==='attente'&&!x.attend&&F[x.ev]&&F[x.ev].etat!=='annule'&&!(x.creneau&&x.creneau<auj)){const n=entier(F[x.ev].places);if(n===null||compte(L)[cleDe(x)][0]<n){x.etat='confirme';P.push(x);}}return P;}
// événement reporté avant d'avoir eu lieu : les inscrits suivent. Date passée puis nouvelle date : nouvelle liste.
function suit(L,F){const auj=aujourdhui();for(const x of L){const f=F[x.ev];if(f&&!('jourSemaine' in f)&&(!x.creneau||x.creneau>=auj))x.creneau=f.debut||'';}return L;}
// place non confirmée à temps : elle est rendue, mais jamais si l'e-mail n'est pas parti
const expire=L=>{const m=maintenant(),E=L.filter(x=>x.attend&&x.attend<=m);if(!E.length)return L.slice();const e=suiviMail();return L.filter(x=>!E.includes(x)||e(x)!=='parti');};
// où en est l'e-mail « Confirmez votre place » : 'parti', 'file' (posé, pas encore envoyé) ou '' (jamais posé)
function suiviMail(){if(!ENVOI)return()=>'parti';const f=boite(),Q=colonne(f,'quand'),A=colonne(f,'a'),E=colonne(f,'etat'),k=ENVOIS.indexOf('corps')+1;
  return x=>{let r='';for(let i=0;i<Q.length;i++)if(A[i]===x.mail&&Q[i]>=x.quand&&f.getRange(i+2,k).getDisplayValue().includes('valider='+x.id)){if(E[i]==='envoye')return'parti';r='file';}return r;};}
// 24 heures pour confirmer ; moins si l'activité est toute proche (deux heures avant qu'elle commence), jamais moins de deux heures
const delaiDe=x=>{const c=x.creneau||'',d=Date.parse(c.slice(0,10)+'T'+(c.slice(11,16)||'00:00')+'Z')-Date.parse(maintenant()+'Z');return dans(Math.max(120,Math.min(DELAI,isNaN(d)?DELAI:d/6e4-120)));};
const bilan=(L,x,f)=>{const [n,a]=compte(L)[cleDe(x)]||[0,0],p=entier(f.places);return`${n} inscrit${n>1?'s':''}${p===null?'':' pour '+p+' place'+(p>1?'s':'')}${a?`, ${a} en attente`:''}`;};
const age=x=>ecart(aujourdhui(),(x.creneau||x.quand).slice(0,10)),purge=L=>L.filter(x=>age(x)<=GARDE).map(x=>age(x)>GARDE_DOCS?{...x,docs:[]}:x);
class Refus extends Error{}
// Une date sans heure (« 2027-01-12 ») compte jusqu'au soir, une date avec heure (« 2027-01-12T18:00 ») jusqu'à la minute dite
const DELAI=1440,dans=mn=>Utilities.formatDate(new Date(Date.now()+mn*6e4),FUSEAU,"yyyy-MM-dd'T'HH:mm");   // une place se confirme dans les 24 heures
const maintenant=()=>Utilities.formatDate(new Date(),FUSEAU,"yyyy-MM-dd'T'HH:mm"),fini=(d,m)=>!!d&&(d.length>10?m>=d:m.slice(0,10)>d);
const heuresDe=f=>/^\d\d:\d\d(-\d\d:\d\d)?$/.test(f.heure||'')?f.heure.split('-'):[],debutDe=f=>f.debut?f.debut+(heuresDe(f)[0]?'T'+heuresDe(f)[0]:''):'';
// questions de la fiche : [{texte: réponse}, documents]. Une question cachée par sa condition est ignorée
function reponses(f,d){const R=d.reponses||{},vues={},rep={},pieces=[];
  for(const q of f.questions||[]){if(q.si&&!(vues[q.si.q]||[]).some(v=>q.si.r.includes(v)))continue;
    if(q.t==='fichier'){const y=(d.docs||[]).find(z=>z.q===q.id);if(!y){if(q.facultatif)continue;throw new Refus(`Il manque un document : ${q.q}.`);}
      const o=Utilities.base64Decode(String(y.contenu)),g=genre(o);if(!g||o.length>5e6)throw new Refus(`« ${q.q} » : envoyez un PDF ou une photo de 5 Mo au maximum.`);pieces.push({nom:q.q,octets:o,genre:g});continue;}
    let V=[].concat(R[q.id]??[]).map(v=>q.t==='long'?String(v).trim().slice(0,1000):String(v).replace(/\s+/g,' ').trim().slice(0,200)).filter(Boolean);if(q.t!=='cases')V=V.slice(0,1);
    if(!V.length){if(q.facultatif)continue;throw new Refus(`Il manque une réponse : ${q.q}`);}
    const choix=q.t==='ouinon'?['Oui','Non']:['choix','cases'].includes(q.t)?q.choix||[]:null;
    if((choix&&V.some(v=>!choix.includes(v)))||(q.t==='nombre'&&!/^-?\d{1,9}([.,]\d{1,3})?$/.test(V[0]))||(q.t==='date'&&!/^\d{4}-\d\d-\d\d$/.test(V[0])))throw new Refus(`Vérifiez votre réponse : ${q.q}`);
    vues[q.id]=V;rep[q.q]=q.t==='date'?V[0].split('-').reverse().join('/'):V.join(', ');}
  return[rep,pieces];}
// deux étapes : la place se prend avec les mêmes cases pour tout le monde, les questions viennent après (reponses : null tant qu'on n'a pas répondu).
// La page reçoit une clé pour répondre ; elle ne permet pas de confirmer à la place du propriétaire de l'adresse.
const manque=(x,f)=>x.reponses===null&&!!(f.questions||[]).length,cleRep=x=>sha('reponses:'+x.id).slice(0,32),aConfirmer=()=>reglages().confirmer!==false;
function agit(d,L,F,admin){                            // rend [réponse, nouvelle liste, e-mails à envoyer]
  const a=d.action,auj=aujourdhui();L=expire(L);suit(L,F);const rangDe=x=>1+L.slice(0,L.indexOf(x)).filter(y=>cleDe(y)===cleDe(x)&&y.etat===x.etat).length;
  const dit_=(x,o)=>{const f=F[x.ev]||{};return{etat:x.etat,rang:rangDe(x),places:entier(f.places),...(x.attend?{valider:x.attend,...(manque(x,f)?{suite:cleRep(x)}:{})}:{}),...o};};
  // les réponses arrivent, depuis la page ou depuis le lien de l'e-mail ; puis la place devient définitive
  const repond=(x,f)=>{const [rep,pieces]=reponses(f,d);x.reponses=rep;if(pieces.length)depose(x,pieces);};
  const confirmee=(x,f,o)=>{x.attend=x.rappel='';const P=promeut(L,F);return[dit_(x,o),L,[...P.filter(y=>y!==x).map(y=>[y,'promu']),[x,x.etat,rangDe(x)],[x,'avis',bilan(L,x,f)]]];};
  if(a==='repondre'){const x=L.find(x=>cleRep(x)===d.cle);if(!x)throw new Refus('Cette place n’est plus gardée. Inscrivez-vous de nouveau.');const f=F[x.ev]||{};
    if(f.etat==='annule')throw new Refus('Cette activité est annulée.');if(!x.attend||!manque(x,f))return[dit_(x),L,[]];repond(x,f);return aConfirmer()?[dit_(x),L,[]]:confirmee(x,f);}
  if(a==='inscrire'){
    if(d.site)return[{etat:'confirme'},L,[]];          // champ piège rempli : un robot
    const t=(k,n)=>String(d[k]||'').replace(/\s+/g,' ').trim().slice(0,n),f=F[String(d.ev)],p=t('prenom',60),n=t('nom',60),m=t('mail',120).toLowerCase(),ad=t('adherent',3),num=t('numero',15).toUpperCase(),ecole=domaines();let c=t('creneau',22);
    if(f&&f.etat==='annule')throw new Refus('Cette activité est annulée.');if(!f||f.inscription!=='formulaire'||(f.etat==='reporte'&&!f.debut))throw new Refus('Les inscriptions ne sont pas ouvertes.');
    if(!p||!n||!/^[^\s@,;<>"]+@[^\s@,;<>"]+\.[A-Za-z]{2,}$/.test(m)||!['Oui',''].includes(ad))throw new Refus('Vérifiez votre nom et votre adresse e-mail.');
    if(!ecole.some(x=>m.endsWith('@'+x)))throw new Refus('Utilisez votre adresse de l’école, en @'+ecole.join(' ou @')+'.');
    if(!/^[A-Z0-9-]{3,15}$/.test(num))throw new Refus('Vérifiez votre numéro étudiant.');
    if(f.adherents&&ad!=='Oui')throw new Refus('Cette activité est réservée aux adhérents du CAE.');
    const m0=maintenant();if(fini(f.limite,m0)||fini(debutDe(f),m0))throw new Refus('Les inscriptions sont closes.');
    if(f.ouverture&&m0<(f.ouverture.length>10?f.ouverture:f.ouverture+'T00:00'))throw new Refus('Les inscriptions ne sont pas encore ouvertes.');
    // jourSemaine : les jours ouverts et leurs créneaux, 0 pour dimanche : {"4":["14:00-14:30"]}. Liste vide : une séance sans heure
    if('jourSemaine' in f){const [jr,h='']=c.split(' ');if(!/^\d{4}-\d\d-\d\d$/.test(jr)||isNaN(Date.parse(jr+'T12:00Z')))throw new Refus('Choisissez un jour.');const e=ecart(jr,auj);
      const H=f.jourSemaine[new Date(jr+'T12:00Z').getUTCDay()];if(!H||(f.sansSeance||[]).includes(jr)||!(e>0&&e<=70))throw new Refus('Il n’y a pas de séance ce jour-là.');
      if(H.length?!H.includes(h):h)throw new Refus('Choisissez un créneau.');if((f.sansSeance||[]).includes(c))throw new Refus('Ce créneau est annulé. Choisissez-en un autre.');
      if(h&&L.some(x=>x.ev===f.id&&x.mail===m&&x.creneau!==c&&x.creneau.startsWith(jr+' ')))throw new Refus('Vous avez déjà un créneau ce jour-là. Pour en changer, libérez-le d’abord avec le lien de votre e-mail.');}else c=f.debut||'';
    const P=promeut(L,F),k=f.id+'|'+c,ici=L.filter(x=>cleDe(x)===k),deja=ici.find(x=>x.mail===m),pl=entier(f.places);
    const rend=dit_;
    if(deja&&!deja.attend)return[rend(deja,{deja:true}),L,P.map(x=>[x,'promu'])];
    // pas encore confirmée : la demande est mise à jour et l'e-mail repart, mais la place, le rang et le lien ne changent pas
    const plein=!deja&&pl!==null&&ici.filter(x=>x.etat==='confirme').length>=pl;if(plein&&!f.attente)throw new Refus('C’est complet.');
    const tard=!!d.etapes&&(f.questions||[]).length>0,[rep,pieces]=tard?[null,[]]:reponses(f,d),confirmer=aConfirmer()||tard;if(confirmer){const c=CacheService.getScriptCache(),q='v:'+sha(m),n=+(c.get(q)||0);if(n>=5&&deja)return[rend(deja),L,P.map(x=>[x,'promu'])];if(n>=5)throw new Refus('Trop de demandes pour cette adresse. Réessayez dans quelques heures.');c.put(q,String(n+1),21600);}
    if(deja){Object.assign(deja,{prenom:p,nom:n,numero:num,adherent:ad,...(tard?{}:{reponses:rep,docs:[]}),attend:confirmer?delaiDe(deja):''});if(pieces.length)depose(deja,pieces);return[rend(deja),L,[...P.map(y=>[y,'promu']),[deja,confirmer?'valider':deja.etat,rangDe(deja)]]];}
    const x={id:Utilities.getUuid().replace(/-/g,''),quand:Utilities.formatDate(new Date(),FUSEAU,"yyyy-MM-dd'T'HH:mm:ss"),ev:f.id,titre:f.titre,creneau:c,prenom:p,nom:n,mail:m,numero:num,adherent:ad,reponses:rep,docs:[],etat:plein?'attente':'confirme',attend:'',rappel:'',present:''};if(confirmer)x.attend=delaiDe(x);if(pieces.length)depose(x,pieces);L.push(x);
    return[rend(x),L,[...P.map(y=>[y,'promu']),...(confirmer?[[x,'valider']]:[[x,x.etat,rangDe(x)],[x,'avis',bilan(L,x,f)]])]];}
  // « Confirmer ma place », depuis l'e-mail : la personne montre que l'adresse est la sienne
  if(a==='valider'){const x=L.find(x=>x.id===d.id);if(!x)return[{etat:''},L,[]];const f=F[x.ev]||{},rend=o=>({etat:x.etat,titre:x.titre,creneau:x.creneau,rang:rangDe(x),lieu:f.lieu||'',...o});
    if(!x.attend)return[rend({deja:true}),L,[]];const q=manque(x,f);if(!d.oui||(q&&!d.reponses))return[rend({attend:x.attend,...(q?{questions:f.questions,heure:f.heure||'',prenom:x.prenom,nom:x.nom,sport:f.sport,message:f.message||''}:{})}),L,[]];
    if(q)repond(x,f);const r=confirmee(x,f);r[0]=rend({fait:true});return r;}
  // « Libérer ma place », sur le site : d'abord montrer l'inscription, puis la retirer si la personne confirme (certaines messageries ouvrent les liens toutes seules)
  if(a==='annuler'){const x=L.find(x=>x.id===d.id);if(!x)return[{etat:''},L,[]];if(!d.oui)return[{etat:x.etat,titre:x.titre,creneau:x.creneau},L,[]];
    const R=L.filter(y=>y!==x),P=promeut(R,F);return[{fait:true},R,[...P.map(y=>[y,'promu']),...(x.etat==='confirme'&&!x.attend?[[x,'libere',bilan(R,x,F[x.ev]||{})]]:[])]];}
  if(['liste','retirer','effacer','document','etat','essai','present','prevenir','adherents','bilan'].includes(a)){if(!admin)throw new Refus('Session refusée. Reconnectez-vous.');if(admin.role==='projet')throw new Refus('Les inscriptions sont réservées aux pôles et aux responsables.');
    if(a==='etat')return[{version:VERSION,tableau:SpreadsheetApp.getActive().getUrl(),site:SITE,restants:reste(),...sante()},L,[]];
    if(a==='essai')return[{},L,[[{id:'0'.repeat(32),ev:'',titre:'E-mail d’essai',creneau:auj,prenom:'Camille',nom:'Exemple',mail:CONTACT,etat:'confirme'},'confirme']]];
    if(a==='present'){const x=L.find(x=>x.id===d.id);if(x)x.present=d.present?'oui':'';return[{},L,[]];}
    if(a==='bilan'){releve(L,F);return[{lignes:lisTable('Bilan')},L,[]];}
    // liste des adhérents, exportée de HelloAsso : on n'en garde que des empreintes, jamais les noms
    if(a==='adherents'){if(admin.role!=='responsable')throw new Refus('Réservé aux responsables.');if(d.cles)ecritTable('Adherents',[...new Set(d.cles.map(String))].slice(0,4000).map(k=>({empreinte:sha(k)})));return[{nombre:lisTable('Adherents').length},L,[]];}
    // report, changement ou annulation : un e-mail à chaque inscrit, avec le message de l'équipe
    if(a==='prevenir'){const quoi=d.quoi==='annule'?'annule':'change',mot=String(d.texte||'').trim().slice(0,1500);if(d.fiche&&!F[d.ev])F[d.ev]=garde(d.fiche);
      const V=L.filter(x=>x.ev===d.ev&&!x.attend&&(!x.creneau||x.creneau.slice(0,10)>=auj)&&(!d.creneau||x.creneau===d.creneau));if(V.length>reste())throw new Refus('Limite d’e-mails du jour atteinte. Réessayez demain.');
      for(const x of V)x.rappel='';return[{prevenus:V.length},d.efface?L.filter(x=>!(x.ev===d.ev&&(!d.creneau||x.creneau===d.creneau))):L,V.map(x=>[x,quoi,rangDe(x),mot])];}
    if(a==='document'){const y=L.find(x=>x.id===d.id)?.docs[d.n];if(!y)throw new Refus('Ce document n’existe plus.');const o=DriveApp.getFileById(y.fichier).getBlob().getBytes(),g=genre(o);return[{nom:y.nom,ext:g[1],type:g[2],contenu:Utilities.base64Encode(o)},L,[]];}
    if(a==='retirer')L=L.filter(x=>x.id!==d.id);if(a==='effacer')L=L.filter(x=>!(x.ev===d.ev&&x.creneau===d.creneau));
    const P=promeut(L,F);return[a==='liste'?verifies(L):{promus:P.map(x=>({nom:x.prenom+' '+x.nom,mail:x.mail}))},L,P.map(x=>[x,'promu'])];}
  throw new Refus('Demande inconnue.');}

// « adhérent » est déclaré par la personne : on le compare à la liste HelloAsso, par adresse ou par nom. Un doute s'affiche, il ne bloque jamais
const cleNom=(p,n)=>(p+n).normalize('NFD').replace(/[^a-zA-Z]/g,'').toLowerCase();
function verifies(L){const A=new Set(lisTable('Adherents').map(x=>x.empreinte));return A.size?L.map(x=>({...x,verifie:A.has(sha(x.mail))||A.has(sha(cleNom(x.prenom,x.nom)))||A.has(sha(cleNom(x.nom,x.prenom)))})):L;}
// Bilan : des nombres, sans aucun nom, gardés après l'effacement des inscriptions
function releve(L,F){const auj=aujourdhui(),T=new Map(lisTable('Bilan').map(x=>[x.cle,x])),G=new Map();for(const x of L)if(!x.attend&&x.creneau&&x.creneau.slice(0,10)<auj&&(F[x.ev]||{}).etat!=='annule'){const k=cleDe(x);G.set(k,[...(G.get(k)||[]),x]);}
  for(const [cle,g] of G){const x=g[0],f=F[x.ev]||{},y=+x.creneau.slice(0,4)-(+x.creneau.slice(5,7)<9?1:0),o=g.filter(z=>z.etat==='confirme');T.set(cle,{cle,annee:y+'-'+(y+1),type:f.type||(f.sport?'sport':''),titre:x.titre,date:x.creneau,places:f.places??'',inscrits:o.length,presents:o.filter(z=>z.present==='oui').length,attente:g.length-o.length});}
  if(G.size)ecritTable('Bilan',[...T.values()].sort((a,b)=>a.date<b.date?1:-1));}

// ---------- E-mails : photo de l'activité et billet, aux couleurs de la page (jaune pour Événements, orange pour Sport, bleu pour Contact) ----------
const TEINTES={sport:{vif:'#ff5a2b',encre:'#0f2233',fond:'#e6eff6',doux:'#40566a',titre:"font-family:'Arial Black',Arial,sans-serif;font-weight:900;font-style:italic;letter-spacing:-1px;",fort:'#d93f12'},evenement:{vif:'#ffcb05',encre:'#141414',fond:'#ecebe6',doux:'#4c4c4c',titre:'font-family:Arial,sans-serif;font-weight:bold;letter-spacing:-1px;',fort:'#141414'},contact:{vif:'#12305c',encre:'#12305c',fond:'#e8eef6',doux:'#4a5d79',titre:'font-family:Arial,sans-serif;font-weight:bold;letter-spacing:-.5px;',fort:'#12305c'}},teinte=f=>TEINTES[f&&f.sport?'sport':'evenement'];
const PHOTOS=['simulateur','stages'],photo=f=>SITE+'img/mail/'+(PHOTOS.includes(f.id)?f.id:f.sport?'sport':'evenements')+'.jpg';   // activités qui ont leur photo dans img/mail/ ; les autres prennent celle de la page
const html=t=>String(t).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const LIBERE='Un empêchement ? Libérez votre place, quelqu’un d’autre en profitera.';
const MOTS={confirme:{objet:'Inscription confirmée : ',titre:'Votre place est réservée',texte:'Votre inscription est confirmée. Voici votre carte d’embarquement.',lien:'Libérer ma place',avant:LIBERE},
  attente:{objet:'Liste d’attente : ',titre:'Vous êtes sur la liste d’attente',texte:'C’est complet pour l’instant. Si une place se libère, elle est pour vous et vous recevez un e-mail.',lien:'Quitter la liste d’attente',avant:'Plus disponible ce jour-là ? Quittez la liste, la place ira à quelqu’un d’autre.'},
  valider:{objet:'À confirmer : ',titre:'Confirmez votre place',texte:'Une place vous attend. Confirmez-la d’un clic pour recevoir votre billet.',lien:'Confirmer ma place',avant:'Vous n’avez rien demandé ? Ignorez cet e-mail, la place sera rendue toute seule.'},
  change:{objet:'Changement : ',titre:'Un changement pour votre activité',texte:'Votre inscription est gardée. Voici les informations à jour.',lien:'Libérer ma place',avant:'Cela ne vous convient plus ? Libérez votre place, quelqu’un d’autre en profitera.'},
  annule:{objet:'Annulé : ',titre:'L’activité est annulée',texte:'Elle n’aura pas lieu. Vous n’avez rien à faire, votre inscription est retirée.',lien:'Voir les autres dates',avant:'Nous sommes désolés pour ce contretemps.'},
  rappel:{objet:'C’est dans deux jours : ',titre:'C’est dans deux jours',texte:'Voici un rappel de votre carte d’embarquement.',lien:'Libérer ma place',avant:LIBERE},
  ouvre:{objet:'Les inscriptions ouvrent : ',titre:'Les inscriptions ouvrent bientôt',texte:'Vous avez demandé à être prévenu. Les places partent dans l’ordre d’arrivée.',lien:'Voir l’activité',avant:'Cet e-mail est le seul que vous recevrez pour cette alerte.'},
  promu:{objet:'Une place s’est libérée : ',titre:'Une place s’est libérée',texte:'Elle est pour vous : votre inscription est maintenant confirmée. Voici votre carte d’embarquement.',lien:'Libérer ma place',avant:LIBERE}};
const motHeure=h=>h.split('-').map(t=>t.replace(/^0/,'').replace(':00',' h').replace(':',' h ')).join(' à ');   // « 14:00-14:30 » : 14 h à 14 h 30
const avecHeure=(f,x)=>{const c=x.creneau||'',b=heuresDe(f);return c[10]?{...f,heure:motHeure(c.slice(11)),bornes:c.slice(11).split('-')}:b.length?{...f,heure:motHeure(f.heure),...(b[1]?{bornes:b}:{})}:f;};
const jourDe=(d,o)=>new Date(d.slice(0,10)+'T12:00Z').toLocaleDateString('fr-FR',{timeZone:'UTC',...o}),enLettres={weekday:'long',day:'numeric',month:'long',year:'numeric'};
// tout est en tableaux et en styles sur place : Outlook et Gmail n'acceptent que ça
const POLICE='font-family:Poppins,Arial,sans-serif;',TABLE='role="presentation" cellpadding="0" cellspacing="0" border="0"';
const bouton=(lien,texte,c,plein)=>`<table ${TABLE} style="display:inline-table;margin:0 8px 10px 0"><tr><td ${plein?`bgcolor="${c.encre}" `:''}style="${plein?'background:'+c.encre+';':''}border:2px solid ${c.encre};border-radius:8px"><a href="${html(lien)}" style="display:inline-block;padding:12px 20px;${POLICE}font-size:15px;line-height:20px;font-weight:bold;color:${plein?'#ffffff':c.encre};text-decoration:none">${html(texte)}</a></td></tr></table>`;
const titreDe=(t,c)=>`<h1 style="margin:0 0 16px;font-size:32px;line-height:1.1;${c.titre}color:${c.fort}">${html(t)}</h1>`;
const case_=(k,v,t)=>`<p style="margin:0 0 14px;${POLICE}font-size:13px;line-height:18px">${html(k)}<br><strong style="font-size:${t||17}px;line-height:1.3">${html(v)}</strong></p>`;
// la page commune : aperçu (la ligne grise de la boîte de réception), bandeau, photo, contenu, pied
function page(c,apercu,image,alt,contenu,pied){return `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light"></head><body style="margin:0;padding:0;background:${c.fond}">
<div style="display:none;max-height:0;overflow:hidden;font-size:1px;line-height:1px;color:${c.fond}">${html(apercu)}${'&#8199;&#847; '.repeat(40)}</div>
<table ${TABLE} width="100%" bgcolor="${c.fond}"><tr><td align="center" style="padding:28px 12px"><table ${TABLE} width="600" style="width:100%;max-width:600px;text-align:left">
<tr><td bgcolor="${c.encre}" style="background:${c.encre};padding:16px 28px;border-radius:16px 16px 0 0"><img src="${SITE}img/logo-blanc.png" width="92" alt="CAE" style="display:block;border:0;color:#ffffff;${POLICE}font-size:20px;font-weight:bold"></td></tr>
${image?`<tr><td bgcolor="${c.encre}" style="background:${c.encre};font-size:0;line-height:0"><img src="${image}" width="600" alt="${html(alt)}" style="display:block;width:100%;height:auto;border:0;color:#ffffff;${POLICE}font-size:16px;line-height:24px"></td></tr><tr><td bgcolor="${c.vif}" height="6" style="background:${c.vif};height:6px;font-size:0;line-height:0">&nbsp;</td></tr>`:''}
<tr><td bgcolor="#ffffff" style="background:#ffffff;padding:32px 28px 24px;border-radius:0 0 16px 16px;color:${c.encre};${POLICE}font-size:16px;line-height:25px">${contenu}</td></tr>
<tr><td align="center" style="padding:22px 28px 0;color:${c.doux};${POLICE}font-size:13px;line-height:20px">${pied}</td></tr></table></td></tr></table></body></html>`;}
// le billet : grande date (ou rang sur la liste) à gauche, vol à droite, puis la souche à détacher. Le code-barres est un dessin, tiré du numéro d'inscription.
function billet(x,f,quoi,rang,c){const d=x.creneau||f.debut,file=quoi==='attente',fond=file?'#ffffff':c.vif,bord=file?`border:2px solid ${c.encre};`:'',
    [haut,gros,bas]=file&&rang?['Votre rang',rang+(rang>1?'e':'er'),'sur la liste']:d?[jourDe(d,{weekday:'long'}),jourDe(d,{day:'numeric'}),jourDe(d,{month:'long',year:'numeric'})]:['Date','?','à préciser'],
    barres=[...sha(x.id)+x.id].slice(0,79).map((h,i)=>`<td width="${(1+parseInt(h,16)%4)/2}%" style="height:46px;font-size:0;line-height:0;${i%2?'':'background:'+c.encre}"${i%2?'':` bgcolor="${c.encre}"`}>&nbsp;</td>`).join(''),
    trou=c2=>`<td width="12" bgcolor="#ffffff" style="width:12px;height:24px;background:#ffffff;border-radius:${c2};font-size:0;line-height:0">&nbsp;</td>`;
  return `<table ${TABLE} width="100%" bgcolor="${fond}" style="width:100%;background:${fond};${bord}border-radius:14px;color:${c.encre};border-collapse:separate"><tr>
<td width="148" valign="top" align="center" style="width:148px;padding:24px 6px 14px 14px;${POLICE}font-size:14px;line-height:19px">${html(haut)}<br><span style="display:block;font-family:'Arial Black',Arial,sans-serif;font-weight:900;font-size:68px;line-height:72px;letter-spacing:-4px">${html(gros)}</span>${html(bas)}</td>
<td valign="top" style="padding:24px 18px 8px 14px">${case_(f.sport?dit('billetActivite','Activité'):dit('billetEvenement','Événement'),x.titre,20)}${file&&rang&&d?case_('Date',jourDe(d,enLettres)):''}${f.heure?case_('Heure',f.heure):''}${case_(dit('billetLieu','Lieu'),f.lieu||'À préciser')}</td></tr>
${file?'':`<tr><td colspan="2"><table ${TABLE} width="100%"><tr>${trou('0 12px 12px 0')}<td style="padding:0 6px"><table ${TABLE} width="100%"><tr><td height="1" style="height:1px;border-top:2px dashed ${c.encre};font-size:0;line-height:0">&nbsp;</td></tr></table></td>${trou('12px 0 0 12px')}</tr></table></td></tr>
<tr><td colspan="2" style="padding:12px 24px 24px">${case_(dit('billetNom','Passager'),x.prenom+' '+x.nom,20)}<table ${TABLE} width="100%" style="width:100%;table-layout:fixed"><tr>${barres}</tr></table></td></tr>`}</table>`;}
// ouvre l'agenda Outlook avec l'activité déjà remplie, sur la journée ou sur le créneau ; aucune donnée de la personne dans l'adresse
const agenda=(x,f,d,z=d[10]?d.slice(0,10):f.fin||d)=>'https://outlook.office.com/calendar/deeplink/compose?path=/calendar/action/compose&rru=addevent'+(f.bornes?'&startdt='+encodeURIComponent(d.slice(0,10)+'T'+f.bornes[0]+':00')+'&enddt='+encodeURIComponent(z+'T'+f.bornes[1]+':00'):'&allday=true&startdt='+d+'&enddt='+new Date(Date.parse(z+'T12:00Z')+864e5).toISOString().slice(0,10))+'&subject='+encodeURIComponent('CAE : '+x.titre+(f.heure&&!f.bornes?' ('+f.heure+')':''))+'&location='+encodeURIComponent(f.lieu||'');
// mot : message écrit par l'équipe (report, annulation). Un billet n'accompagne que les places confirmées ou en attente
function lettre(x,f,quoi,rang,mot){f=avecHeure(f,x);const d=x.creneau||f.debut,m=Object.fromEntries(Object.entries(MOTS[quoi]).map(([k,v])=>[k,dit(quoi+'.'+k,v)])),file=x.etat==='attente',seul=['valider','annule','ouvre'].includes(quoi),c=teinte(f),pageDe=SITE+(f.sport?'sport':'evenements')+'.html',
    lien=pageDe+(quoi==='valider'?'?valider='+x.id:quoi==='ouvre'?'#'+x.ev:quoi==='annule'?'':'?annuler='+x.id),quand=d?jourDe(d,enLettres):'À préciser',ag=d&&!file&&!seul?agenda(x,f,d):'',suite=!seul&&!file&&f.message||'',
    texte=m.texte+(quoi==='valider'?` Elle est gardée jusqu’au ${jourDe(x.attend,{weekday:'long',day:'numeric',month:'long'})}, ${motHeure(x.attend.slice(11))}.${manque(x,f)?' Si vous n’avez pas encore répondu aux questions, elles vous attendent sur la page.':''}`:quoi==='ouvre'?` Ouverture : ${jourDe(f.ouverture,enLettres)}${f.ouverture[10]?' à '+motHeure(f.ouverture.slice(11)):''}.`:''),
    infos=[...(quoi==='ouvre'?[]:[[dit('billetNom','Passager'),`${x.prenom} ${x.nom}`]]),[f.sport?dit('billetActivite','Activité'):dit('billetEvenement','Événement'),x.titre],['Date',quand],...(f.heure?[['Heure',f.heure]]:[]),[dit('billetLieu','Lieu'),f.lieu||'À préciser'],...(file&&rang&&!seul?[['Rang sur la liste',rang]]:[])],para=t=>html(t).replace(/&#10;|\n/g,'<br>'),attente=quoi==='change'&&file?' Vous restez sur la liste d’attente.':'';
  return{to:x.mail,replyTo:CONTACT,name:'Cercle Aéronautique de l’ESTACA',subject:(quoi==='valider'&&x.rappel?'Rappel, ':'')+m.objet.trim()+' '+x.titre,
    htmlBody:page(c,`${x.titre}, ${quand}${f.heure?', '+f.heure:''}${f.lieu?', '+f.lieu:''}`,quoi==='annule'?'':photo(f),x.titre,`${titreDe(m.titre,c)}<p style="margin:0 0 8px">Bonjour${x.prenom?' '+html(x.prenom):''},</p><p style="margin:0 0 24px;color:${c.doux}">${html(texte+attente)}</p>${mot?`<table ${TABLE} width="100%" style="width:100%;margin-bottom:24px"><tr><td width="4" bgcolor="${c.encre}" style="width:4px;background:${c.encre};font-size:0">&nbsp;</td><td style="padding:4px 0 4px 18px;${POLICE}font-size:16px;line-height:25px">${para(mot)}</td></tr></table>`:''}${seul?lignes_(infos,c):billet(x,f,file?'attente':quoi,rang,c)}${suite?`<p style="margin:24px 0 0;font-size:16px;line-height:25px">${para(suite)}</p>`:''}
<div style="padding:24px 0 0">${ag?bouton(ag,'Ajouter à mon agenda',c,true):''}${bouton(lien,m.lien,c,seul)}</div><p style="margin:4px 0 0;font-size:14px;line-height:21px;color:${c.doux}">${html(m.avant)}</p>`,
      `${html(dit('mailPied','Une question ? Répondez à cet e-mail.'))}<br><a href="${SITE}" style="color:${c.encre};font-weight:bold">Cercle Aéronautique de l’ESTACA</a>`),
    body:`Bonjour ${x.prenom},\n\n${texte+attente}\n\n${mot?mot+'\n\n':''}${infos.map(([k,v])=>k+' : '+v).join('\n')}\n${suite?'\n'+suite+'\n':''}${ag?'\nAjouter à mon agenda : '+ag+'\n':''}\n${m.avant}\n${m.lien} : ${lien}\n\n${dit('mailPied','Une question ? Répondez à cet e-mail.')}\nCercle Aéronautique de l’ESTACA`};}
// Avis à l'équipe : à chaque inscription, et quand quelqu'un libère sa place. Adresses choisies dans la fiche (« Prévenir par e-mail ») ; rien d'écrit : la boîte du CAE ; « non » : personne
const adresses=f=>String(f&&f.prevenir||CONTACT).split(/[\s,;]+/).filter(m=>/^[^\s@,;<>"]+@[^\s@,;<>"]+\.[A-Za-z]{2,}$/.test(m)).slice(0,5);
const lignes_=(L,c)=>`<table ${TABLE} width="100%" style="width:100%;${POLICE}font-size:15px;line-height:21px">${L.map(([k,v])=>`<tr><td valign="top" width="38%" style="padding:10px 14px 10px 0;border-top:1px solid ${c.fond};color:${c.doux}">${html(k)}</td><td valign="top" style="padding:10px 0;border-top:1px solid ${c.fond};font-weight:bold;word-break:break-word">${html(v)}</td></tr>`).join('')}</table>`;
function avis(x,f,quoi,places){f=avecHeure(f,x);const c=teinte(f),d=x.creneau||f.debut,jour=d?jourDe(d,{weekday:'long',day:'numeric',month:'long'})+(f.bornes?', '+f.heure:''):'',qui=`${x.prenom} ${x.nom}`,
    titre=quoi==='libere'?'Une place se libère':x.etat==='attente'?'Nouvelle inscription en liste d’attente':'Nouvelle inscription',tableau=SpreadsheetApp.getActive().getUrl(),
    details=[['E-mail',x.mail],['Numéro étudiant',x.numero],...Object.entries(x.reponses||{}),...(x.docs&&x.docs.length?[['Documents',x.docs.length+' à lire dans le mode admin']]:[])],infos=[['Qui',qui],['Pour',x.titre],...(jour?[['Date',jour]]:[]),...details,['Places',places]],
    n=/^(\d+) inscrits? pour (\d+)/.exec(places),plein=n&&+n[2]?Math.min(100,Math.round(n[1]/n[2]*100)):null,   // jauge des places, seulement s'il y a une limite
    jauge=plein===null?'':`<table ${TABLE} width="100%" bgcolor="#ffffff" style="width:100%;margin-top:8px;background:#ffffff;border-radius:5px"><tr>${plein?`<td width="${plein}%" height="10" bgcolor="${c.encre}" style="height:10px;background:${c.encre};border-radius:5px;font-size:0;line-height:0">&nbsp;</td>`:''}${plein<100?`<td height="10" style="height:10px;font-size:0;line-height:0">&nbsp;</td>`:''}</tr></table>`;
  return{to:adresses(f).join(','),replyTo:x.mail,name:'Site du CAE',subject:`${titre} : ${x.titre}${jour?', '+jour:''} (${qui})`,body:`${titre}\n\n${infos.map(([k,v])=>k+' : '+v).join('\n')}\n\nToutes les inscriptions : ${tableau}\nRépondez à cet e-mail pour écrire à ${x.prenom}.`,
    htmlBody:page(c,`${qui}, ${places}`,'','',`${titreDe(titre,c)}<table ${TABLE} width="100%" bgcolor="${c.vif}" style="width:100%;background:${c.vif};border-radius:14px;color:${c.encre}"><tr><td style="padding:20px 22px 22px;${POLICE}"><strong style="font-size:23px;line-height:30px">${html(qui)}</strong><br><span style="font-size:15px;line-height:22px">${html(x.titre)}${jour?', '+jour:''}</span><p style="margin:16px 0 0;font-size:15px;line-height:20px;font-weight:bold">${html(places)}</p>${jauge}</td></tr></table>
<div style="padding:12px 0 22px">${lignes_(details,c)}</div>${bouton(tableau,'Voir les inscriptions',c,true)}${bouton('mailto:'+x.mail,'Écrire à '+x.prenom,c)}`,'Envoyé par le site du CAE à chaque inscription.<br>L’adresse qui reçoit ces avis se change dans le mode admin.')};}
// Google n'écrit à personne : chaque e-mail est posé dans l'onglet « Envois », et l'automatisation « Mails du site CAE » (Power Automate) l'envoie depuis cercleaero@estaca.eu, puis note « envoye ».
// ENVOI vide : Google envoie lui-même, depuis le compte qui a installé le script.
const ENVOI='tableau',ENVOIS=['__PowerAppsId__','quand','a','repondre','objet','corps','etat'],PAR_JOUR=300;   // __PowerAppsId__ : le nom qu'attend Power Automate pour retrouver une ligne
function boite(){const c=SpreadsheetApp.getActive();let f=c.getSheetByName('Envois');if(!f){f=c.insertSheet('Envois');f.getRange(1,1,f.getMaxRows(),ENVOIS.length).setNumberFormat('@');f.getRange(1,1,1,ENVOIS.length).setValues([ENVOIS]).setFontWeight('bold');f.setFrozenRows(1);}return f;}
const colonne=(f,n)=>{const l=f.getLastRow()-1;return l>0?f.getRange(2,ENVOIS.indexOf(n)+1,l,1).getDisplayValues().map(x=>x[0]):[];};
const reste=()=>ENVOI?PAR_JOUR-colonne(boite(),'quand').filter(q=>q.startsWith(aujourdhui())).length:MailApp.getRemainingDailyQuota();
function poste(m){if(!ENVOI)return MailApp.sendEmail(m);
  const v={__PowerAppsId__:Utilities.getUuid(),quand:Utilities.formatDate(new Date(),FUSEAU,"yyyy-MM-dd'T'HH:mm:ss"),a:m.to.replace(/,/g,';'),repondre:m.replyTo||CONTACT,objet:String(m.subject).replace(/\s+/g,' ').trim(),corps:m.htmlBody||`<div style="font:15px/1.5 Arial,sans-serif">${html(m.body).replace(/&#10;|\n/g,'<br>')}</div>`,etat:'attente'};
  boite().appendRow(ENVOIS.map(k=>"'"+v[k]));}   // l'apostrophe garde tout en texte : jamais de formule
// une semaine après l'envoi, la ligne s'efface (les plus anciennes sont en haut)
function videEnvois(){if(!ENVOI)return;const f=boite(),q=colonne(f,'quand'),e=colonne(f,'etat');let n=0;while(n<q.length&&e[n]==='envoye'&&ecart(aujourdhui(),q[n].slice(0,10))>7)n++;if(n)f.deleteRows(2,n);}
// les inscrits d'abord ; les avis à l'équipe s'arrêtent quand il reste 50 e-mails pour la journée. Rend le nombre d'e-mails partis aux inscrits.
function previens(M,F){let envoyes=0;const equipe=['avis','libere'];
  for(const [x,quoi,rang,mot] of M.filter(m=>!equipe.includes(m[1]))){if(reste()<1)break;poste(lettre(x,F[x.ev]||{},quoi,rang,mot));envoyes++;}
  for(const [x,quoi,places] of M.filter(m=>equipe.includes(m[1]))){const f=F[x.ev]||{},n=adresses(f).length;if(n&&reste()>50+n)try{poste(avis(x,f,quoi,places));}catch(e){console.error(e);}}
  return envoyes;}

// ---------- Page Contact : le message part au pôle choisi (data/contacts.json), rien n'est gardé ----------
// 40 messages par jour au plus, et 20 e-mails toujours gardés pour les inscriptions
function contacte(d){if(d.site)return{};const t=(k,n)=>String(d[k]||'').replace(/\s+/g,' ').trim().slice(0,n),nom=t('nom',100),mail=t('mail',120),plus=t('evenement',200)||t('entreprise',120),texte=String(d.message||'').trim().slice(0,3000);
  const s=JSON.parse(memoire('sujets',120,()=>JSON.stringify((lisSite('contacts').sujets||[]).filter(x=>!x.masque).map(({id,nom,mail})=>({id,nom,mail}))))).find(x=>x.id===d.sujet);
  if(!s)throw new Refus('Choisissez à qui vous écrivez.');if(!nom||!texte||!/^[^\s@,;<>"]+@[^\s@,;<>"]+\.[A-Za-z]{2,}$/.test(mail))throw new Refus('Vérifiez votre nom, votre adresse et votre message.');
  avecVerrou(()=>{const p=PropertiesService.getScriptProperties(),[j,n]=(p.getProperty('CONTACTS')||'').split('|'),deja=j===aujourdhui()?+n:0;
    if(deja>=40||reste()<=20)throw new Refus(`Trop de messages aujourd’hui. Écrivez directement à ${s.mail||CONTACT}.`);p.setProperty('CONTACTS',aujourdhui()+'|'+(deja+1));});
  poste({to:s.mail||CONTACT,replyTo:mail,name:'Site du CAE',subject:s.nom+(plus?' : '+plus:''),body:`${texte}\n\n${nom}${d.entreprise?'\n'+t('entreprise',120):''}\n${mail}\n\nMessage envoyé depuis la page Contact du site. Répondez à cet e-mail pour répondre à cette personne.`,
    htmlBody:page(TEINTES.contact,texte.slice(0,120),'','',`${titreDe('Message pour '+s.nom,TEINTES.contact)}<table ${TABLE} width="100%" style="width:100%;margin-bottom:20px"><tr><td width="4" bgcolor="#12305c" style="width:4px;background:#12305c;font-size:0">&nbsp;</td><td style="padding:4px 0 4px 18px;font-size:17px;line-height:27px;${POLICE}">${html(texte).replace(/&#10;|\n/g,'<br>')}</td></tr></table>${lignes_([['De',nom],['E-mail',mail],...(d.entreprise?[['Entreprise',t('entreprise',120)]]:[]),...(d.evenement?[['Événement',t('evenement',200)]]:[])],TEINTES.contact)}<div style="padding-top:20px">${bouton('mailto:'+mail,'Répondre à '+nom,TEINTES.contact,true)}</div>`,'Envoyé depuis la page Contact du site du CAE.')});return{};}

// ---------- Mode admin en ligne : mot de passe, publication, historique ----------
const refus=(code,t)=>{const e=new Refus(t);e.code=code;return e;},props=()=>PropertiesService.getScriptProperties();
// mot de passe changé en ligne : gardé dans les propriétés, jusqu'à ce qu'un nouveau mot de passe arrive avec le script
function coffre(){if(!COFFRE)throw refus(503,'Le script Google n’a pas été copié depuis le mode admin.');const p=JSON.parse(props().getProperty('ACCES')||'null');return p&&p.de===COFFRE.preuve?p:COFFRE;}
const ESSAIS=10,PAUSE=900;                              // dix erreurs, puis un quart d'heure d'attente pour tout le monde
function verifie(preuve){return avecVerrou(()=>{const c=CacheService.getScriptCache(),n=+(c.get('essais')||0),a=coffre();if(n>=ESSAIS)throw refus(429,'Trop d’essais. Réessayez dans un quart d’heure.');
  if(sha(String(preuve||''))!==a.preuve){c.put('essais',String(n+1),PAUSE);throw refus(401,'Mot de passe incorrect.');}c.remove('essais');return a;});}
// ---------- L'équipe : une adresse et un rôle par personne, un code reçu par e-mail pour entrer ----------
// responsable : tout. pole : activités, actus, inscrits. projet : les actus et la page de son projet. Le mot de passe de secours donne un accès responsable.
const ROLES=['responsable','pole','projet'],DUREE=30;   // un appareil reste connecté 30 jours
const equipe=()=>JSON.parse(props().getProperty('EQUIPE')||'[]'),sessions=()=>JSON.parse(props().getProperty('SESSIONS')||'[]').filter(x=>x.fin>Date.now());
function qui(cle){if(!cle)return null;const e=sha(String(cle));if(EMPREINTE&&e===EMPREINTE)return{nom:'Responsable',role:'responsable',secours:true};const s=sessions().find(x=>x.e===e);return s&&equipe().find(x=>x.mail===s.mail)||null;}
// le code et la bienvenue : envoyés par Google si le réglage est coché, sinon, ou si Google refuse, par la file de Power Automate
function presse(m){if(props().getProperty('CODES_DIRECTS'))try{return MailApp.sendEmail(m);}catch(e){console.error(e);}poste(m);}
// la réponse est la même que l'adresse soit connue ou non : on ne peut pas s'en servir pour deviner qui est dans l'équipe
function envoieCode(d){const mail=String(d.mail||'').trim().toLowerCase().slice(0,120),c=CacheService.getScriptCache(),m=equipe().find(x=>x.mail===mail),q='n:'+sha(mail),n=+(c.get(q)||0);if(!m||n>=5)return{};
  c.put(q,String(n+1),3600);const code=String(parseInt(sha(Utilities.getUuid()+Utilities.getUuid()).slice(0,12),16)%1e6).padStart(6,'0');c.put('c:'+sha(mail),JSON.stringify({e:sha(mail+code),n:0}),1800);
  const t={to:mail,replyTo:CONTACT,name:'Site du CAE',subject:'Votre code : '+code,body:`Votre code pour modifier le site du CAE : ${code}\n\nIl est valable 30 minutes. Vous n’avez rien demandé ? Ignorez cet e-mail.`,htmlBody:page(TEINTES.contact,'Valable 30 minutes','','',`${titreDe('Votre code',TEINTES.contact)}<p style="margin:0 0 20px;font-size:40px;line-height:48px;font-weight:bold;letter-spacing:8px">${code}</p><p style="margin:0">Il est valable 30 minutes, pour modifier le site du CAE. Vous n’avez rien demandé ? Ignorez cet e-mail.</p>`,'Envoyé par le site du CAE.')};
  presse(t);return{};}
function ouvre(d){return avecVerrou(()=>{const mail=String(d.mail||'').trim().toLowerCase(),c=CacheService.getScriptCache(),k='c:'+sha(mail),x=JSON.parse(c.get(k)||'null'),non=()=>refus(401,'Code incorrect ou trop ancien.');if(!x)throw non();
  if(x.e!==sha(mail+String(d.code||'').replace(/\D/g,''))){x.n++;if(x.n>=5)c.remove(k);else c.put(k,JSON.stringify(x),1800);throw non();}
  c.remove(k);const cle=(Utilities.getUuid()+Utilities.getUuid()).replace(/-/g,''),S=sessions();S.push({e:sha(cle),mail,fin:Date.now()+DUREE*864e5});props().setProperty('SESSIONS',JSON.stringify(S.slice(-40)));return{cle,...moi(qui(cle))};});}
const moi=m=>({nom:m.nom,role:m.role,projet:m.projet||'',secours:!!m.secours});
function regleEquipe(L){const P=L.map(x=>({mail:String(x.mail||'').trim().toLowerCase(),nom:String(x.nom||'').replace(/\s+/g,' ').trim().slice(0,40),role:ROLES.includes(x.role)?x.role:'pole',...(x.role==='projet'?{projet:String(x.projet||'').slice(0,40)}:{})}));
  if(P.length>40||new Set(P.map(x=>x.mail)).size<P.length||P.some(x=>!x.nom||!/^[^\s@,;<>"]+@[^\s@,;<>"]+\.[A-Za-z]{2,}$/.test(x.mail)||(x.role==='projet'&&!x.projet)))throw refus(400,'Vérifiez la liste : un nom et une adresse différente par personne, et un projet pour chaque rôle « projet ».');
  props().setProperty('EQUIPE',JSON.stringify(P));props().setProperty('SESSIONS',JSON.stringify(sessions().filter(s=>P.some(x=>x.mail===s.mail))));return P;}
// une seule fois, quand une adresse entre dans l'équipe : ce qu'elle peut faire et comment entrer. L'accès est déjà ouvert : un e-mail raté ne l'annule pas.
const DROITS={responsable:['Responsable','Tout : les pages, l’équipe, les réglages et les inscrits.'],pole:['Pôle','Les activités, les actus et les inscrits.'],projet:['Projet','La page et les actus de votre projet.']};
function accueille(x){const c=TEINTES.contact,[role,droit]=DROITS[x.role],lien=SITE+'#administration';let projet='';
  if(x.projet)try{projet=(lisSite('projets').projets.find(p=>p.id===x.projet)||{}).nom||'';}catch(e){console.error(e);}
  const infos=[['Votre rôle',role+(projet?', '+projet:'')],['Vous pouvez modifier',droit],['Votre adresse pour entrer',x.mail]],E=['Cliquez sur le bouton ci-dessous, ou sur « Administration » tout en bas du site.','Écrivez l’adresse '+x.mail+'.','Recopiez le code à six chiffres reçu par e-mail. Il est valable 30 minutes.'],fin='Rien n’est visible sur le site tant que vous n’avez pas cliqué sur « Publier ». Une question, ou un message reçu par erreur ? Répondez à cet e-mail.';
  return{to:x.mail,replyTo:CONTACT,name:'Site du CAE',subject:'Votre accès au site du CAE',body:`Bonjour ${x.nom},\n\nVous pouvez maintenant modifier le site du Cercle Aéronautique de l’ESTACA.\n\n${infos.map(([k,v])=>k+' : '+v).join('\n')}\n\nPour entrer :\n${E.map((t,i)=>(i+1)+'. '+t).join('\n').replace('Cliquez sur le bouton ci-dessous','Ouvrez le lien ci-dessous')}\n${lien}\n\n${fin}`,
    htmlBody:page(c,'Comment entrer, et ce que vous pouvez modifier','','',`${titreDe('Bienvenue dans l’équipe du site',c)}<p style="margin:0 0 8px">Bonjour ${html(x.nom)},</p><p style="margin:0 0 24px;color:${c.doux}">Vous pouvez maintenant modifier le site du Cercle Aéronautique de l’ESTACA.</p>${lignes_(infos,c)}<p style="margin:28px 0 8px;font-weight:bold">Pour entrer</p><table ${TABLE} width="100%" style="width:100%;${POLICE}font-size:16px;line-height:25px">${E.map((t,i)=>`<tr><td valign="top" width="28" style="width:28px;padding:0 0 8px;font-weight:bold">${i+1}.</td><td valign="top" style="padding:0 0 8px">${html(t)}</td></tr>`).join('')}</table><div style="padding:16px 0 10px">${bouton(lien,'Ouvrir l’administration',c,true)}</div><p style="margin:0;font-size:15px;line-height:23px;color:${c.doux}">${fin}</p>`,'Envoyé parce que votre adresse a été ajoutée à l’équipe du site du CAE.')};}
const octetsDe=t=>Utilities.base64Decode(String(t).replace(/\s/g,'')),sha8=b=>Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,b).map(x=>((x+256)%256).toString(16).padStart(2,'0')).join('');
function gh(chemin,corps,methode){const cle=props().getProperty('CLE_GITHUB');if(!cle)throw refus(503,'La clé GitHub n’est pas encore rangée dans le script Google.');
  const r=UrlFetchApp.fetch('https://api.github.com/repos/'+DEPOT+'/'+chemin,{method:methode||(corps?'post':'get'),headers:{Authorization:'Bearer '+cle.trim(),Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28'},contentType:'application/json',...(corps?{payload:JSON.stringify(corps)}:{}),muteHttpExceptions:true}),n=r.getResponseCode();
  const fin=(r.getAllHeaders?r.getAllHeaders():{})['github-authentication-token-expiration'];if(fin&&props().getProperty('CLE_FIN')!==String(fin).slice(0,10))props().setProperty('CLE_FIN',String(fin).slice(0,10));
  if(n<300){if(!fin&&props().getProperty('CLE_FIN'))props().deleteProperty('CLE_FIN');return JSON.parse(r.getContentText());}   // clé sans date de fin : plus de rappel
  console.error(n,chemin,r.getContentText().slice(0,300));
  if([401,403,404].includes(n))throw refus(502,'GitHub refuse la clé. Elle a peut-être expiré : il faut en créer une autre. Vos changements restent dans le brouillon.');
  if(n===409||n===422)throw refus(409,'Quelqu’un a publié entre-temps.');throw refus(502,'GitHub ne répond pas. Vos changements restent dans le brouillon.');}
const arbre=s=>{const t=gh('git/trees/'+s+'?recursive=1');if(t.truncated)throw refus(502,'Le site est trop gros pour être lu d’un coup.');return Object.fromEntries(t.tree.filter(x=>x.type==='blob').map(x=>[x.path,x.sha]));};
const tete=()=>{const s=gh('git/ref/heads/'+BRANCHE).object.sha;return{sha:s,tree:gh('git/commits/'+s).tree.sha};};
const ADMISES=/^(?:[\w-]+\.html|data\/[\w-]+\.json|img\/ajouts\/[\w-]+\.(?:webp|svg|pdf))$/,FIXES=['index.html','evenements.html','sport.html','actus.html','ACS.html','Heritage.html','evtol.html','galerie.html','contact.html'],FERMEES=['404.html','event.html','Contacts.html','Savannah.html'],MARQUE='Mode admin';
function depose_(t,change,message,nom){const tree=Object.entries(change).map(([path,sha])=>({path,mode:'100644',type:'blob',sha}));
  const c=gh('git/commits',{message:MARQUE+'\n\n'+message+(nom?'\n\nPar : '+nom:''),tree:gh('git/trees',{base_tree:t.tree,tree}).sha,parents:[t.sha]});gh('git/refs/heads/'+BRANCHE,{sha:c.sha,force:false},'patch');return{id:c.sha};}
const texteDe=sha=>Utilities.newBlob(octetsDe(gh('git/blobs/'+sha).content)).getDataAsString('UTF-8'),TEXTES=/^(?:[\w-]+\.html|data\/[\w-]+\.json)$/;
const versionDe=x=>{const [m,nom]=x.commit.message.slice(MARQUE.length+2).split('\n\nPar : ');return{id:x.sha,quand:Date.parse(x.commit.committer.date),message:m,...(nom?{par:nom}:{})};};
// ce que chaque rôle peut publier, fiche par fiche
const cleFiche=x=>x.id||x.nom||x.titre;
function changees(avant,apres){const l=t=>{const d=t?JSON.parse(t):{},k=Object.keys(d).find(k=>Array.isArray(d[k]));return new Map((d[k]||[]).map(x=>[cleFiche(x),x]));},A=l(avant),B=l(apres);return[...new Set([...A.keys(),...B.keys()])].map(k=>[A.get(k),B.get(k)]).filter(([x,y])=>JSON.stringify(x)!==JSON.stringify(y));}
function autorise(m,c,avant,apres,la){if(m.role==='responsable'||/^img\//.test(c))return;
  if(m.role==='pole'&&['data/activites.json','data/actus.json','data/sport.json'].includes(c))return;
  if(m.role==='projet'){if(c==='data/actus.json'&&changees(avant,apres).every(p=>p.every(x=>!x||x.projet===m.projet)))return;
    const p=JSON.parse(texteDe(la['data/projets.json'])).projets.find(x=>x.id===m.projet);if(p&&p.page===c)return;}
  throw refus(403,m.role==='projet'?'Votre accès permet de modifier la page et les actus de votre projet seulement. Demandez à un responsable pour le reste.':'Votre accès permet de modifier les activités et les actus. Demandez à un responsable pour le reste.');}
// Photos : une image qui n'est plus citée nulle part est supprimée du site ; une image de nouveau citée (retour en arrière) est reprise dans l'historique
const IMAGES=/img\/(?:ajouts|ev|sp)\/[\w-]+/g,cites=t=>new Set(String(t||'').match(IMAGES)||[]);
function trieImages(la,change,textes){const partis=new Set(),revenus=new Set();
  for(const [avant,apres] of Object.values(textes)){const A=cites(avant),B=cites(apres);for(const i of A)if(!B.has(i))partis.add(i);for(const i of B)if(!A.has(i))revenus.add(i);}
  const existe=new Set([...Object.keys(la),...Object.keys(change).filter(c=>change[c])].map(c=>c.replace(/(-p)?\.\w+$/,'')));let n=0;
  for(const i of revenus){if(existe.has(i)||++n>20)continue;for(const c of [i+'.webp',i+'-p.webp',i+'.svg',i+'.pdf']){const h=gh('commits?sha='+BRANCHE+'&path='+c+'&per_page=1')[0];if(!h)continue;const v=arbre(gh('git/commits/'+gh('git/commits/'+h.sha).parents[0].sha).tree.sha)[c];if(v)change[c]=v;}}
  if(!partis.size)return;
  const ailleurs=Object.keys(la).filter(c=>/^(?:data\/)?[\w-]+\.(?:html|json|js|css)$/.test(c)&&!textes[c]&&change[c]!==null).map(c=>texteDe(la[c])).concat(Object.values(textes).map(t=>t[1])).join('\n');
  for(const i of partis)if(!ailleurs.includes(i))for(const c of Object.keys(la))if(/^img\/(ajouts|ev|sp)\//.test(c)&&c.replace(/(-p)?\.\w+$/,'')===i)change[c]=null;}
function administre(d){const a=d.action.slice(6);
  if(a==='sel'){const {sel,tours}=coffre();return{sel,tours};}
  if(a==='entrer'){const {iv,chiffre}=verifie(d.preuve);return{iv,chiffre};}
  if(a==='code')return envoieCode(d);if(a==='ouvrir')return ouvre(d);
  const m=qui(d.cle);if(!m)throw refus(401,'Session terminée. Entrez de nouveau.');const chef=()=>{if(m.role!=='responsable')throw refus(403,'Réservé aux responsables.');};
  if(a==='moi')return{...moi(m),version:VERSION};
  if(a==='sortir'){const e=sha(String(d.cle));props().setProperty('SESSIONS',JSON.stringify(sessions().filter(s=>s.e!==e)));return{};}
  if(a==='equipe'){chef();let prevenus=0;if(d.liste){const avant=equipe().map(x=>x.mail);for(const x of regleEquipe(d.liste))if(!avant.includes(x.mail))try{presse(accueille(x));prevenus++;}catch(e){console.error(e);}}if('directs' in d)d.directs?props().setProperty('CODES_DIRECTS','1'):props().deleteProperty('CODES_DIRECTS');return{liste:equipe(),prevenus,directs:!!props().getProperty('CODES_DIRECTS')};}
  // pour recopier le script depuis n'importe quel ordinateur : ce que le mode admin doit y remettre
  if(a==='etiquettes'){chef();return{empreinte:EMPREINTE,coffre:coffre(),cible:CIBLE};}
  if(a==='motdepasse'){chef();verifie(d.preuve);const x=d.acces||{},t=Math.floor(x.tours);
    if([[x.sel,16],[x.iv,12],[x.chiffre,80]].some(([v,n])=>{try{return octetsDe(v).length!==n;}catch(e){return true;}})||!/^[0-9a-f]{64}$/.test(x.preuve)||!(t>=100000&&t<=5000000))throw refus(400,'Mot de passe non enregistré : contenu illisible.');
    props().setProperty('ACCES',JSON.stringify({sel:x.sel,iv:x.iv,chiffre:x.chiffre,tours:t,preuve:x.preuve,de:COFFRE.preuve}));return{};}
  // toutes les publications de l'équipe, même si le code du site a été mis à jour entre-temps
  if(a==='historique')return gh('commits?sha='+BRANCHE+'&per_page=80').filter(x=>x.commit.message.startsWith(MARQUE+'\n')).slice(0,40).map(versionDe);
  if(a==='lire'){const la=arbre(tete().tree),r={};for(const c of [].concat(d.chemins||[]).slice(0,40))if(TEXTES.test(c))r[c]=la[c]?texteDe(la[c]):null;return{fichiers:r};}
  // les dernières versions d'un fichier, pour l'historique d'une fiche
  if(a==='versions'){const c=String(d.chemin);if(!TEXTES.test(c))throw refus(400,'Fichier non autorisé.');return gh('commits?sha='+BRANCHE+'&path='+c+'&per_page=12').map(x=>{const s=arbre(x.commit.tree.sha)[c];return{...versionDe(x),message:x.commit.message.startsWith(MARQUE)?versionDe(x).message:'Mise à jour du site',texte:s?texteDe(s):null};});}
  // une publication, avant et après : le mode admin s'en sert pour n'annuler que celle-là
  if(a==='version'){const c=gh('git/commits/'+String(d.id).replace(/\W/g,'')),B=arbre(c.tree.sha),A=arbre(gh('git/commits/'+c.parents[0].sha).tree.sha);
    return{fichiers:[...new Set([...Object.keys(A),...Object.keys(B)])].filter(c=>TEXTES.test(c)&&A[c]!==B[c]&&!FERMEES.includes(c)).map(c=>({chemin:c,avant:A[c]?texteDe(A[c]):null,apres:B[c]?texteDe(B[c]):null}))};}
  if(a==='publier'){const t=tete(),la=arbre(t.tree),change={},textes={};if(!Array.isArray(d.fichiers)||!d.fichiers.length)throw refus(400,'Rien à publier.');
    // tout est vérifié avant le premier envoi
    const L=d.fichiers.map(x=>{const c=String(x.chemin),s=la[c];if(!ADMISES.test(c)||FERMEES.includes(c)||(c.endsWith('.html')&&!s&&!/^[a-z0-9][a-z0-9-]*\.html$/.test(c)))throw refus(400,'Fichier non autorisé : '+c);
      if(x.contenu===null&&(FIXES.includes(c)||!c.endsWith('.html')))throw refus(400,'Cette page ne peut pas être supprimée : '+c);
      const b=x.contenu===null?null:octetsDe(x.contenu),clair=b&&TEXTES.test(c)?Utilities.newBlob(b).getDataAsString('UTF-8'):null;if(b&&c.endsWith('.json'))try{JSON.parse(clair);}catch(e){throw refus(400,'Contenu illisible : '+c);}
      if(b&&c.endsWith('.pdf')&&(genre(b)||[])[1]!=='pdf')throw refus(400,'Ce fichier n’est pas un PDF : '+c);
      const o=s?octetsDe(gh('git/blobs/'+s).content):null,avant=o?sha8(o):'';if(b?sha8(b)===avant:!s)return null;   // déjà en ligne
      if(avant!==x.base)throw refus(409,'Quelqu’un a publié entre-temps.');
      if(TEXTES.test(c)){textes[c]=[o?Utilities.newBlob(o).getDataAsString('UTF-8'):'',clair||''];autorise(m,c,...textes[c],la);}return[c,b&&x.contenu];}).filter(Boolean);
    if(!L.length)return{id:''};
    for(const [c,b] of L)change[c]=b===null?null:gh('git/blobs',{content:b,encoding:'base64'}).sha;
    trieImages(la,change,textes);const r=depose_(t,change,String(d.message||'').slice(0,2000),m.nom),k=CacheService.getScriptCache(),nouveau=c=>textes[c]?textes[c][1]:la[c]?texteDe(la[c]):'{}';
    // le site met une minute à se mettre à jour : le service d'inscription connaît tout de suite les nouvelles fiches
    if(textes['data/activites.json']||textes['data/sport.json'])k.put('fiches',trie(JSON.parse(nouveau('data/activites.json')).activites||[],JSON.parse(nouveau('data/sport.json')).activites||[]),300);
    if(textes['data/reglages.json'])k.put('reglages',trieReglages(JSON.parse(nouveau('data/reglages.json'))),300);k.remove('sujets');return r;}
  throw new Refus('Demande inconnue.');}

// ---------- « Me prévenir à l'ouverture » : un seul e-mail, la veille de l'ouverture, puis l'adresse est effacée ----------
function alerte(d){if(d.site)return{};const f=fiches()[String(d.ev)],m=String(d.mail||'').trim().toLowerCase().slice(0,120);if(!f||!f.ouverture||maintenant()>=(f.ouverture+'T00:00').slice(0,16))throw new Refus('Les inscriptions sont déjà ouvertes : rechargez la page.');
  if(!/^[^\s@,;<>"]+@[^\s@,;<>"]+\.[A-Za-z]{2,}$/.test(m)||!domaines().some(x=>m.endsWith('@'+x)))throw new Refus('Utilisez votre adresse de l’école, en @'+domaines().join(' ou @')+'.');
  return avecVerrou(()=>{const L=lisTable('Alertes');if(L.length>=500)throw new Refus('Trop de demandes pour le moment.');if(!L.some(x=>x.ev===f.id&&x.mail===m)){L.push({ev:f.id,mail:m,quand:maintenant()});ecritTable('Alertes',L);}return{};});}

// ---------- Entretien : toutes les heures ----------
// état de santé, montré dans le mode admin et vérifié chaque jour
function sante(){const f=ENVOI?boite():null,q=f?colonne(f,'quand'):[],e=f?colonne(f,'etat'):[],limite=dans(-60),fin=props().getProperty('CLE_FIN')||'';
  return{bloques:q.filter((x,i)=>e[i]==='attente'&&x.slice(0,16)<limite).length,cle:fin,cleJours:fin?ecart(fin,aujourdhui()):null,controle:props().getProperty('CONTROLE')||'',adherents:lisTable('Adherents').length};}
// envoyé directement par Google, sans passer par Power Automate : c'est peut-être lui qui est en panne
function previensEquipe(objet,texte){try{MailApp.sendEmail({to:[CONTACT,...equipe().filter(x=>x.role==='responsable').map(x=>x.mail)].filter((x,i,l)=>l.indexOf(x)===i).join(','),name:'Site du CAE',subject:'Site du CAE : '+objet,body:texte+'\n\nMessage automatique du site. Le détail est dans le mode admin, à « Équipe ».'});}catch(e){console.error(e);}}
function unefois(quoi,f){const p=props(),k='FAIT_'+quoi,j=aujourdhui();if(p.getProperty(k)===j)return;p.setProperty(k,j);f();}
function controle(F){const s=sante(),h=+maintenant().slice(11,13);
  if(s.bloques)unefois('BLOQUES',()=>previensEquipe('des e-mails ne partent plus',`${s.bloques} e-mail(s) attendent depuis plus d’une heure. L’automatisation « Mails du site CAE » de Power Automate est sans doute arrêtée : ouvrez-la et réactivez-la. Les e-mails en attente partiront ensuite tout seuls.`));
  if(h<7)return;unefois('MATIN',()=>{const P=[];
    try{gh('git/ref/heads/'+BRANCHE);}catch(e){P.push('La publication ne marche plus : '+e.message);}
    if(s.cleJours!==null&&s.cleJours<=30)P.push(`La clé GitHub expire le ${s.cle}. Après cette date, plus personne ne pourra publier. Créez-en une autre et rangez-la dans les propriétés du script, sous CLE_GITHUB.`);
    if(P.length)previensEquipe('une vérification est nécessaire',P.join('\n\n'));props().setProperty('CONTROLE',maintenant());
    // une semaine après, un rappel s'il n'y a toujours pas de photo
    for(const f of Object.values(F))if(f.sansPhoto&&f.debut&&f.debut.length===10&&f.etat!=='annule'&&ecart(aujourdhui(),f.fin||f.debut)===7&&adresses(f).length&&reste()>50)poste({to:adresses(f).join(','),replyTo:CONTACT,name:'Site du CAE',subject:'Des photos pour « '+f.titre+' » ?',body:`« ${f.titre} » a eu lieu il y a une semaine, et sa fiche n’a pas encore de photo.\n\nTrois phrases et quelques photos suffisent : mode admin, Activités, puis « Après l’activité ». Elles s’afficheront sur la page, sur l’accueil et dans la galerie.`});});}
function alertes(F){const L=lisTable('Alertes');if(!L.length)return;const demain=dans(1440),G=[];for(const x of L){const f=F[x.ev];if(!f||f.etat==='annule'||!f.ouverture||fini(debutDe(f),maintenant())){if(ecart(aujourdhui(),x.quand.slice(0,10))<GARDE)G.push(x);continue;}
    if((f.ouverture+'T00:00').slice(0,16)>demain||reste()<20){G.push(x);continue;}poste(lettre({id:'',ev:f.id,titre:f.titre,creneau:f.debut||'',prenom:'',nom:'',mail:x.mail,etat:''},f,'ouvre'));}
  if(G.length<L.length)ecritTable('Alertes',G);}

// ---------- Portes d'entrée ----------
const json=o=>ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
function avecVerrou(f){const v=LockService.getScriptLock();v.waitLock(60000);try{return f();}finally{v.releaseLock();}}   // deux personnes ne peuvent pas prendre la même dernière place
function doPost(e){try{const d=JSON.parse(e.postData.contents);if(/^admin-/.test(d.action))return json(administre(d));if(d.action==='contact')return json(contacte(d));if(d.action==='alerter')return json(alerte(d));if(d.action==='places')return json(compte(suit(expire(lit()),fiches())));
    const F=fiches(),admin=qui(d.cle);
    const [r,M]=avecVerrou(()=>{const L0=lit(),avant=JSON.stringify(L0),[r,L,M]=agit(d,L0,F,admin);if(JSON.stringify(L)!==avant){ecrit(L);jette(JSON.parse(avant),L);}return[r,M];});
    try{if(previens(M,F)&&!Array.isArray(r))r.mail=true;}catch(x){console.error(x);}return json(r);
  }catch(x){if(!(x instanceof Refus))console.error(x);return json({erreur:x instanceof Refus?x.message:'L’envoi n’a pas abouti. Réessayez.',...(x.code?{code:x.code}:{})});}}
function doGet(){return HtmlService.createHtmlOutput('Service d’inscription du CAE.');}
// effacement trois mois après, places rendues ou relevées, rappels deux jours avant, alertes et contrôles
function entretien(){avecVerrou(videEnvois);const F=fiches(),M=avecVerrou(()=>{const L=lit(),avant=JSON.stringify(L),auj=aujourdhui();releve(L,F);const R=suit(purge(expire(L)),F),M=promeut(R,F).map(x=>[x,'promu']);
    // places à confirmer : tant que l'e-mail n'est pas parti, le délai recommence ; s'il manque, il est reposé ; un seul rappel, douze heures avant la fin
    const H=R.filter(x=>x.attend),ou=H.length?suiviMail():null,recent=m=>x=>x.quand.slice(0,16)>dans(-m);for(const x of H){const e=ou(x);if(e!=='parti'){x.attend=delaiDe(x);if(!e&&!recent(10)(x))M.push([x,'valider']);}else if(!x.rappel&&!recent(60)(x)&&x.attend<dans(DELAI/2)){x.rappel='relance';M.push([x,'valider']);}}
    if(maintenant().slice(11)>='09')for(const x of R){const f=F[x.ev],e=x.creneau?ecart(x.creneau.slice(0,10),auj):9;if(x.etat!=='confirme'||x.attend||x.rappel||!f||f.etat==='annule'||e>2)continue;x.rappel=e===2&&x.quand.slice(0,10)<auj?'oui':'non';if(x.rappel==='oui')M.push([x,'rappel']);}
    if(JSON.stringify(R)!==avant){ecrit(R);jette(L,R);}return M;});previens(M,F);for(const f of [alertes,controle])try{f(F);}catch(e){console.error(e);}}
