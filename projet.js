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

// Galerie : un clic agrandit la photo, avec sa légende (texte alt)
const vignettes=document.querySelectorAll('.galerie button');
if(vignettes.length){
  const d=document.createElement('dialog');d.className='agrandi';d.innerHTML='<img alt=""><p></p><button type="button">Fermer</button>';document.body.append(d);
  vignettes.forEach(v=>v.addEventListener('click',()=>{const i=v.querySelector('img');d.querySelector('img').src=i.src;d.querySelector('p').textContent=d.querySelector('img').alt=i.alt;d.showModal();}));
  d.addEventListener('click',e=>{if(e.target.tagName!=='IMG')d.close();});
}
