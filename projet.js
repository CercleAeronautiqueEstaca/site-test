// Commun aux trois pages projet : onglets
const onglets=[...document.querySelectorAll('[role=tab]')];
onglets.forEach(o=>o.addEventListener('click',()=>onglets.forEach(x=>{
  x.setAttribute('aria-selected',x===o);document.getElementById(x.getAttribute('aria-controls')).hidden=x!==o;})));

// Page projet créée en mode admin : le grand titre s'adapte à sa longueur
{const t=document.querySelector('.titre-projet');if(t){const f=()=>t.style.setProperty('--n',Math.max(4,...t.textContent.trim().split(/\s+/).map(m=>m.length),t.textContent.trim().length/2));f();t.addEventListener('cae:texte',f);}}
