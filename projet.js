// Commun aux trois pages projet : onglets et bandeau sponsors
const onglets=[...document.querySelectorAll('[role=tab]')];
onglets.forEach(o=>o.addEventListener('click',()=>onglets.forEach(x=>{
  x.setAttribute('aria-selected',x===o);document.getElementById(x.getAttribute('aria-controls')).hidden=x!==o;})));

// Partenaires : la même liste que l'accueil, data/partenaires.json
const bande=document.getElementById('sponsors');
if(bande)Site.lis('partenaires').then(({partenaires})=>{
  const liste=bande.querySelector('ul');
  for(const [i,{nom,logo,lien,fond,masque}] of partenaires.entries()){
    if(masque)continue;
    let e=document.createElement('img');e.src=logo;e.alt=nom;e.loading='lazy';if(fond){e.style.background=fond;e.className='sombre';}
    if(lien){const a=document.createElement('a');a.href=lien;a.target='_blank';a.rel='noopener';a.append(e);e=a;}
    const li=document.createElement('li');li.dataset.fiche='partenaires.partenaires.'+i;li.append(e);liste.append(li);
  }
  bande.hidden=!liste.children.length;
}).catch(e=>console.warn('Partenaires non chargés',e));

// Page projet créée en mode admin : le grand titre s'adapte à sa longueur
{const t=document.querySelector('.titre-projet');if(t){const f=()=>t.style.setProperty('--n',Math.max(4,...t.textContent.trim().split(/\s+/).map(m=>m.length),t.textContent.trim().length/2));f();t.addEventListener('cae:texte',f);}}
