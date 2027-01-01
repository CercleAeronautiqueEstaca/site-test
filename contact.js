// Page Contact : les destinataires viennent de data/contacts.json (mode admin). L'adresse ?sujet=acs ou ?sujet=question&ev=<id> prépare la lettre.
// Google branché : le message part du site. Sinon, il s'ouvre tout prêt dans la messagerie du visiteur.
{const lettre=$('#lettre'),zone=$('.sujets div',lettre),retour=$('.retour',lettre),envoi=$('.valider',lettre),CAE='cercleaero@estaca.eu',veut=new URLSearchParams(location.search);let sujets=[],choisi=null,occupe=false;
 // téléphone : la liste est repliée dans un bouton qui montre le destinataire choisi
 const plie=$('.destinataire',lettre),ouvre=o=>{plie.setAttribute('aria-expanded',o);zone.classList.toggle('ouverte',o);},vignette=s=>{const i=el('img');i.src=s.ecusson||'img/accueil/logo-4.webp';i.alt='';i.loading='lazy';return i;};
 // rien n'est choisi d'office : un message part toujours au pôle que le visiteur a désigné
 const invite=(t='Choisir un destinataire')=>{plie.hidden=false;plie.classList.add('invite');plie.replaceChildren(el('b','',t),el('span','','Événement, sport, projet, partenariat…'));};
 plie.onclick=()=>ouvre(!zone.classList.contains('ouverte'));zone.addEventListener('click',e=>{if(e.target.matches('input')&&e.detail&&zone.classList.contains('ouverte'))setTimeout(()=>{ouvre(false);plie.focus({preventScroll:true});},140);});
 const dit=(t,mal)=>{retour.textContent=t;retour.classList.toggle('mal',!!mal);};
 const lis=f=>fetch(`data/${f}.json`).then(r=>{if(!r.ok)throw r.status;return r.json();});
 function choisir(s){choisi=s;plie.hidden=false;plie.classList.remove('invite','manque');plie.replaceChildren(vignette(s),el('b','',s.nom),el('span','',s.court||''));$('.adresse b',lettre).textContent=s.nom;const i=$('.timbre img',lettre);i.src=s.ecusson||'img/accueil/logo-4.webp';
   for(const b of lettre.querySelectorAll('[data-demande]')){const oui=b.dataset.demande===s.demande;b.hidden=!oui;const c=$('input,select',b);c.disabled=!oui;c.required=oui&&c.matches('select');}
   lettre.classList.remove('postee');dit('');}
 lis('contacts').then(d=>{const v=visibles(d.sujets);sujets=v.map(([s])=>s);
   zone.replaceChildren(...v.map(([s,n])=>{const l=el('label'),r=el('input');r.type='radio';r.name='sujet';r.value=s.id;r.required=true;r.onchange=()=>choisir(s);l.dataset.fiche='contacts.sujets.'+n;l.append(r,vignette(s),el('b','',s.nom),el('span','',s.court||''));return l;}));
   const s=sujets.find(x=>x.id===veut.get('sujet'));if(!s)invite();else{lettre.sujet.value=s.id;choisir(s);if(veut.has('sujet')&&!petitEcran)$('.lettre',lettre).scrollIntoView({block:'nearest'});}
 }).catch(e=>{console.error(e);zone.replaceChildren(el('p','',`La liste ne s’est pas chargée. Écrivez à ${CAE}.`));});
 // événements proposés : ceux à venir, puis les cinq derniers passés
 Promise.all([lis('evenements'),lis('sport')]).then(([e,s])=>{const nom=x=>x.titre+(x.debut?', '+long(x.debut):''),tous=[...visibles(e.aVenir),...visibles(s.aVenir)].map(([x])=>x).filter(x=>!x.exemple),finis=[...visibles(e.passes),...visibles(s.passes),...visibles(s.activites).flatMap(([a])=>visibles(a.editions))].map(([x])=>x);
   const avant=tous.filter(x=>!estPasse(x)).sort((a,b)=>(a.debut||'9').localeCompare(b.debut||'9')),apres=[...tous.filter(estPasse),...finis].sort((a,b)=>b.debut.localeCompare(a.debut)).slice(0,5),groupe=(t,l)=>{const g=el('optgroup');g.label=t;g.append(...l.map(x=>{const o=new Option(nom(x),nom(x));o.dataset.id=x.id;return o;}));return g;};
   const c=lettre.evenement;c.replaceChildren(new Option('Choisir un événement',''),...(avant.length?[groupe('À venir',avant)]:[]),...(apres.length?[groupe('Récents',apres)]:[]),new Option('Un autre événement','Un autre événement'));
   const vise=veut.get('ev')&&[...c.options].find(o=>o.dataset.id===veut.get('ev'));if(vise)vise.selected=true;}).catch(e=>console.error(e));
 // téléphone : la liste est repliée, le navigateur ne peut pas y montrer l'oubli. On l'ouvre, avant de signaler les autres champs
 lettre.addEventListener('invalid',e=>{if(choisi||!petitEcran||!sujets.length)return;e.preventDefault();if(plie.classList.contains('manque')&&zone.classList.contains('ouverte'))return;invite('Choisissez d’abord un destinataire');plie.classList.add('manque');ouvre(true);plie.focus({preventScroll:true});plie.scrollIntoView({block:'start'});},true);
 lettre.addEventListener('input',()=>{if(!occupe&&retour.textContent)dit('');});
 lettre.addEventListener('submit',async ev=>{ev.preventDefault();if(occupe||!choisi)return;occupe=true;envoi.disabled=true;
   const f=lettre,v=n=>f[n].disabled?'':f[n].value.trim(),d={sujet:choisi.id,nom:v('nom'),mail:v('mail'),entreprise:v('entreprise'),evenement:v('evenement'),message:v('message'),site:f.site.value},{inscriptions}=await reglages.catch(()=>({}));
   try{
     if(/^https:/.test(inscriptions||'')){dit('Envoi en cours…');await appel({action:'contact',...d});dit(`Message envoyé. La réponse arrivera à ${d.mail}.`);f.message.value='';}
     else{const a=choisi.mail||CAE,objet=[choisi.nom,d.evenement||d.entreprise].filter(Boolean).join(' : ');
       const l=el('a');l.href=`mailto:${a}?subject=${encodeURIComponent(objet)}&body=${encodeURIComponent(`${d.message}\n\n${d.nom}${d.entreprise?'\n'+d.entreprise:''}\n${d.mail}`)}`;l.click();
       dit(`Votre messagerie s’ouvre avec le message tout prêt : il reste à l’envoyer. Rien ne s’ouvre ? Écrivez à ${a}.`);}
     $('.cachet',lettre).replaceChildren('CAE',el('br'),new Date().toLocaleDateString('fr-FR',{day:'2-digit',month:'2-digit',year:'numeric'}));lettre.classList.add('postee');
   }catch(e){dit(e.clair?e.message:`Le message n’est pas parti. Vérifiez votre connexion, ou écrivez à ${CAE}.`,true);}
   finally{occupe=false;envoi.disabled=false;}});}
