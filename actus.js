// Page Actus : toutes les nouvelles, par année scolaire, avec un filtre par sujet. Même contenu et mêmes cartes que l'accueil.
lisNouvelles().then(L=>{
  const zone=$('#nouvelles'),barre=$('.filtres'),annee=$('#annee'),an=x=>{const j=jour((x.e.debut+'-01').slice(0,10));return j.getFullYear()-(j.getMonth()<8?1:0);};let theme='',combien=24;
  L.sort((a,b)=>b.e.debut.localeCompare(a.e.debut));
  const dessine=()=>{const V=L.filter(x=>(!theme||x.theme===theme)&&(!annee.value||an(x)===+annee.value)),par=new Map();for(const x of V.slice(0,combien)){if(!par.has(an(x)))par.set(an(x),[]);par.get(an(x)).push(x);}
    zone.replaceChildren(...[...par].map(([c,l])=>{const s=el('section','an'),u=el('ul','nouvelles');s.append(el('h2','',`Année ${c}-${c+1}`),u);u.append(...l.map(x=>carteActu(x)));return s;}));
    if(!V.length)zone.append(el('p','','Aucune actu pour ce choix.'));
    if(V.length>combien){const b=el('button','encore',`Voir les ${V.length-combien} plus anciennes`);b.type='button';b.onclick=()=>{const n=combien;combien=1e4;dessine();zone.querySelectorAll('.nouvelles a')[n]?.focus({preventScroll:true});};zone.append(b);}};
  for(const [k,n] of [['','Tout'],['cae','Le CAE'],['evenements','Événements'],['sport','Sport'],['projets','Projets']]){if(k&&!L.some(x=>x.theme===k))continue;const b=el('button','',n);b.type='button';b.setAttribute('aria-pressed',k===theme);b.onclick=()=>{theme=k;for(const x of barre.children)x.setAttribute('aria-pressed',x===b);dessine();};barre.append(b);}
  for(const c of [...new Set(L.map(an))].sort((a,b)=>b-a)){const o=el('option','',`${c}-${c+1}`);o.value=c;annee.append(o);}
  annee.onchange=dessine;dessine();
}).catch(e=>{console.error(e);$('#nouvelles').replaceChildren(el('p','','Les actus ne se sont pas chargées. Rechargez la page.'));});
