// Commun aux trois pages projet : onglets
const onglets=[...document.querySelectorAll('[role=tab]')];
onglets.forEach(o=>o.addEventListener('click',()=>onglets.forEach(x=>{
  x.setAttribute('aria-selected',x===o);const p=document.getElementById(x.getAttribute('aria-controls'));p.hidden=x!==o;
  // téléphone : les onglets suivent le défilement ; on reprend alors la partie choisie à son début
  if(x===o)requestAnimationFrame(()=>{if(p.getBoundingClientRect().top<0)p.scrollIntoView({block:'start',behavior:'instant'});});})));
// téléphone : au bout de l'histoire, un bouton mène aux avancées
{const [,suite]=onglets,p=document.getElementById('histoire');if(suite&&p){const b=document.createElement('button');b.type='button';b.className='vers-suite';b.textContent='Voir les avancées';
  b.onclick=()=>{suite.click();suite.focus({preventScroll:true});};p.append(b);}}

// Page projet créée en mode admin : le grand titre s'adapte à sa longueur
{const t=document.querySelector('.titre-projet');if(t){const f=()=>t.style.setProperty('--n',Math.max(4,...t.textContent.trim().split(/\s+/).map(m=>m.length),t.textContent.trim().length/2));f();t.addEventListener('cae:texte',f);}}
