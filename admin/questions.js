// Constructeur de questions d'une fiche. Une question peut en ouvrir d'autres selon la réponse : elles se rangent dessous.
// Enregistré à plat, dans l'ordre : {id,q,t,facultatif,choix,si:{q,r}}. « si » : posée seulement si la question q a reçu une des réponses r.
// Lu par commun.js (formulaire), archives/inscriptions.py et inscriptions-google.gs (vérification).
const GENRES=[['court','Réponse courte'],['long','Réponse longue'],['ouinon','Oui ou non'],['choix','Choix : une seule réponse'],['cases','Choix : plusieurs réponses'],['nombre','Nombre'],['date','Date'],['fichier','Document à joindre']],nomGenre=Object.fromEntries(GENRES);
const neuf=()=>Math.random().toString(36).slice(2,8),choisir=t=>['ouinon','choix','cases'].includes(t),reponses=n=>n.t==='ouinon'?['Oui','Non']:n.choix||[];
const MODELES=[['Voiture et plaque',[{q:'Venez-vous en voiture ?',t:'ouinon',enfants:[{q:'Plaque d’immatriculation',t:'court',r:['Oui']}]}]],['Pièce d’identité',[{q:'Pièce d’identité ou passeport',t:'fichier'}]],['Téléphone',[{q:'Numéro de téléphone',t:'court'}]],['Allergies',[{q:'Avez-vous une allergie ou un régime alimentaire ?',t:'ouinon',enfants:[{q:'Lesquels ?',t:'court',r:['Oui']}]}]],['Mineurs',[{q:'Êtes-vous mineur le jour de l’activité ?',t:'ouinon',enfants:[{q:'Autorisation parentale signée',t:'fichier',r:['Oui']}]}]]];
const MAX=30;

export function questions(h,bouton,valeur,apercu){
  // à plat -> en arbre
  const noeud=x=>({enfants:[],r:[],...x}),parId=new Map(),arbre=[];
  for(const {si,...x} of valeur||[]){const n=noeud({...x,choix:[...x.choix||[]],r:si?[...si.r]:[]});parId.set(x.id,n);(si&&parId.get(si.q)?.enfants||arbre).push(n);}
  const zone=h('div',{className:'questions'}),pose=x=>noeud({...structuredClone(x),id:neuf(),enfants:(x.enfants||[]).map(pose)}),total=(L=arbre)=>L.reduce((t,n)=>t+1+total(n.enfants),0);let ouvert=null;
  const ajoute=(L,x)=>{if(total()>=MAX)return;const n=pose(x);L.push(n);ouvert=n;vue(1);};
  const vue=cible=>{zone.replaceChildren(...suite(arbre,null));if(cible){const e=zone.querySelector('.q.ouverte');e?.scrollIntoView({block:'nearest',behavior:'smooth'});const i=e?.querySelector('textarea');i?.focus({preventScroll:true});i?.select();}};
  const suite=(L,mere)=>L.map((n,i)=>carte(n,i,L,mere));
  function carte(n,i,L,mere){
    const la=ouvert===n,e=h('div',{className:'q'+(la?' ouverte':'')});n.e=e;
    const bouge=p=>{[L[i],L[i+p]]=[L[i+p],L[i]];vue();zone.querySelector(`[data-id="${n.id}"]`)?.focus();},
      titre=h('button',{type:'button',className:'q-titre',ariaExpanded:String(la),onclick:()=>{ouvert=la?null:n;vue(!la);}},h('b',{},n.q||'Question sans texte'),h('small',{},nomGenre[n.t]+(n.facultatif?', facultative':''))),
      outil=(nom,signe,f,non,p={})=>h('button',{type:'button',className:'q-outil',title:nom,ariaLabel:`${nom} : ${n.q||'question'}`,disabled:!!non,onclick:f,...p},signe);titre.dataset.id=n.id;
    // « Supprimer » emporte les questions liées : deux clics s'il y en a
    const oter=ev=>{const b=ev.currentTarget;if(n.enfants.length&&!b.dataset.sur){b.dataset.sur=1;b.textContent=`Supprimer les ${total([n])} ?`;return;}L.splice(i,1);if(la)ouvert=null;vue();};
    if(mere){const R=reponses(mere);e.append(h('div',{className:'q-si'},h('span',{},'Si la réponse est'),...R.map(v=>h('button',{type:'button',ariaPressed:String(n.r.includes(v)),onclick:()=>{n.r=n.r.includes(v)?n.r.filter(x=>x!==v):[...n.r,v];vue();}},v||'…'))));}
    e.append(h('div',{className:'q-tete'},titre,outil('Monter','↑',()=>bouge(-1),!i),outil('Descendre','↓',()=>bouge(1),i===L.length-1),outil('Supprimer','×',oter)));
    if(la){const t=h('textarea',{value:n.q||'',rows:2,maxLength:200,placeholder:'Par exemple : Avez-vous déjà volé en avion léger ?',oninput:()=>{n.q=t.value.replace(/\s*\n\s*/g,' ');titre.firstChild.textContent=n.q||'Question sans texte';}}),
        s=h('select',{onchange:()=>{n.t=s.value;if(['choix','cases'].includes(n.t)&&!n.choix?.length)n.choix=['',''];vue();}},...GENRES.map(([k,m])=>h('option',{value:k,selected:n.t===k,disabled:!!n.enfants.length&&!choisir(k)},m))),
        corps=h('div',{className:'q-corps'},h('label',{className:'champ'},h('span',{},'Question'),t),h('label',{className:'champ'},h('span',{},'Type de réponse'),s));
      if(n.t==='choix'||n.t==='cases'){const z=h('div',{}),ligne=(v,k)=>{const c=h('input',{value:v,placeholder:`Réponse ${k+1}`,ariaLabel:`Réponse ${k+1}`,maxLength:120,oninput:()=>{const avant=n.choix[k];n.choix[k]=c.value;for(const x of n.enfants)x.r=x.r.map(y=>y===avant?c.value:y);},onchange:()=>vue(),onkeydown:ev=>{if(ev.key==='Enter'){ev.preventDefault();n.choix.push('');vue();zone.querySelector('.ouverte .q-choix>div').lastChild.querySelector('input').focus();}}});
          return h('div',{className:'ligne'},c,bouton('Retirer',()=>{n.choix.splice(k,1);for(const x of n.enfants)x.r=x.r.filter(y=>y!==v);vue();},'petit'));};
        z.append(...n.choix.map(ligne));corps.append(h('fieldset',{className:'champ q-choix'},h('legend',{},'Réponses proposées'),z,bouton('Ajouter une réponse',()=>{n.choix.push('');vue();zone.querySelector('.ouverte .q-choix>div').lastChild.querySelector('input').focus();})));}
      if(n.t==='fichier')corps.append(h('p',{className:'q-note'},'PDF ou photo, 5 Mo au maximum. Seule l’équipe peut l’ouvrir, et il est effacé un mois après la date. Ne demandez une pièce d’identité que si le lieu l’exige.'));
      corps.append(h('label',{className:'choix'},h('input',{type:'checkbox',checked:!n.facultatif,onchange:ev=>{n.facultatif=!ev.target.checked;titre.lastChild.textContent=nomGenre[n.t]+(n.facultatif?', facultative':'');}}),'Réponse obligatoire'));e.append(corps);}
    if(n.enfants.length)e.append(h('div',{className:'q-suite'},...suite(n.enfants,n)));
    // la logique : une question de plus, seulement pour certaines réponses
    if(choisir(n.t)&&(la||n.enfants.length)){const R=reponses(n).filter(Boolean);if(R.length)e.append(h('div',{className:'q-plus'},...(n.t==='ouinon'?R:['']).map(v=>bouton(v?`Si ${v.toLowerCase()}, demander…`:'Selon la réponse, demander…',()=>ajoute(n.enfants,{q:'',t:'court',r:[v||R[0]]}),'petit'))));}
    return e;}
  vue();
  const e=h('div',{},h('p',{className:'q-note'},'Prénom, nom, numéro étudiant et e-mail ESTACA sont toujours demandés.'),zone,h('div',{className:'q-ajout'},bouton('Ajouter une question',()=>ajoute(arbre,{q:'',t:'court'}),'b'),apercu&&bouton('Voir le formulaire',apercu,'b')),
    h('div',{className:'q-modeles'},h('span',{},'Questions courantes'),...MODELES.map(([nom,L])=>bouton(nom,()=>{for(const x of L)ajoute(arbre,x);ouvert=null;vue();},'petit'))));
  function lit(){const r=[],vus=new Set(),refuse=(n,t)=>{ouvert=n;vue(1);throw new Error(t);};
    (function suis(L,mere){for(const n of L){const q=(n.q||'').trim(),choix=(n.choix||[]).map(x=>x.trim()).filter(Boolean);
      if(!q)refuse(n,'Questions : il manque le texte d’une question.');if(vus.has(q.toLowerCase()))refuse(n,`Questions : « ${q} » est posée deux fois. Changez l’une des deux.`);vus.add(q.toLowerCase());
      if(['choix','cases'].includes(n.t)&&(choix.length<2||new Set(choix).size<choix.length))refuse(n,`Questions : « ${q} » a besoin d’au moins deux réponses différentes.`);
      const si=mere&&n.r.map(x=>x.trim()).filter(v=>reponses(mere).map(x=>x.trim()).includes(v)&&v);if(mere&&!si.length)refuse(n,`Questions : choisissez la réponse qui fait apparaître « ${q} ».`);
      r.push({id:n.id,q,t:n.t,...(['choix','cases'].includes(n.t)?{choix}:{}),...(n.facultatif?{facultatif:true}:{}),...(mere?{si:{q:mere.id,r:si}}:{})});suis(n.enfants,n);}})(arbre,null);
    return r;}
  return{e,lit};}
