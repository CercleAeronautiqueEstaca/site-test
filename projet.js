// Commun aux trois pages projet : onglets et bandeau sponsors
const onglets=[...document.querySelectorAll('[role=tab]')];
onglets.forEach(o=>o.addEventListener('click',()=>onglets.forEach(x=>{
  x.setAttribute('aria-selected',x===o);document.getElementById(x.getAttribute('aria-controls')).hidden=x!==o;})));

// Partenaires : la même liste que l'accueil, data/partenaires.json
fetch('data/partenaires.json').then(r=>r.json()).then(({partenaires})=>{
  const bande=document.getElementById('sponsors'),liste=bande.querySelector('ul');
  for(const [i,{nom,logo,lien,fond,masque}] of partenaires.entries()){
    if(masque)continue;
    let e=document.createElement('img');e.src=logo;e.alt=nom;e.loading='lazy';if(fond){e.style.background=fond;e.className='sombre';}
    if(lien){const a=document.createElement('a');a.href=lien;a.target='_blank';a.rel='noopener';a.append(e);e=a;}
    const li=document.createElement('li');li.dataset.fiche='partenaires.partenaires.'+i;li.append(e);liste.append(li);
  }
  bande.hidden=!liste.children.length;
}).catch(e=>console.warn('Partenaires non chargés',e));

// Galerie : un clic agrandit la photo, avec sa légende (texte alt) ; on passe à la suivante au bouton, au clavier ou en balayant
const vignettes=[...document.querySelectorAll('.galerie button')];
if(vignettes.length){
  const d=document.createElement('dialog');let rang=0;d.className='agrandi';d.setAttribute('aria-label','Photo agrandie');
  d.innerHTML='<img alt=""><p></p><div><button type="button" data-pas="-1">Précédente</button><button type="button" data-pas="0">Fermer</button><button type="button" data-pas="1">Suivante</button></div>';document.body.append(d);
  const montre=()=>{const i=vignettes[rang].querySelector('img');d.querySelector('img').src=i.src;d.querySelector('p').textContent=d.querySelector('img').alt=i.alt;};
  const pas=n=>{do rang=(rang+n+vignettes.length)%vignettes.length;while(vignettes[rang].closest('[data-masque]'));montre();};
  vignettes.forEach((v,i)=>v.addEventListener('click',()=>{rang=i;montre();d.showModal();}));
  d.addEventListener('click',e=>{const p=e.target.dataset?.pas;if(p==='1'||p==='-1')pas(+p);else if(e.target.tagName!=='IMG')d.close();});
  d.addEventListener('keydown',e=>{if(e.key==='ArrowRight')pas(1);if(e.key==='ArrowLeft')pas(-1);});balayage(d,pas);
}
