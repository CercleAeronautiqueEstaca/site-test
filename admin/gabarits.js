// Modèles des pages et des blocs créés en mode admin. « § » devient une marque data-m, pour que chaque texte et chaque photo soit modifiable.
const marque=()=>'n'+Math.random().toString(36).slice(2,9),pose=t=>t.replace(/§/g,()=>`data-m="${marque()}"`);
export const sur=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

// ---------- Couleurs : tout part d'une seule couleur, assombrie si besoin pour que les textes restent lisibles ----------
const rvb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),hex=c=>'#'+c.map(x=>Math.round(Math.max(0,Math.min(255,x))).toString(16).padStart(2,'0')).join(''),mele=(a,b,k)=>a.map((x,i)=>x*(1-k)+b[i]*k);
const clarte=c=>{const [r,v,b]=c.map(x=>(x/=255)<=.03928?x/12.92:((x+.055)/1.055)**2.4);return .2126*r+.7152*v+.0722*b;},contraste=(a,b)=>{const [x,y]=[clarte(a),clarte(b)].sort((m,n)=>n-m);return(x+.05)/(y+.05);};
export function couleurs(h,projet){const B=[255,255,255],N=[5,7,12];let c=rvb(/^#[0-9a-f]{6}$/i.test(h)?h:'#12305c');for(let i=0;i<40&&contraste(c,B)<8;i++)c=mele(c,N,.07);
  const nuit=mele(c,N,.55),clair=mele(c,B,.86);
  const v=projet?{'--nuit':hex(nuit),'--texte':'#ffffff','--doux':hex(mele(c,B,.78)),'--trait':'rgba(255,255,255,.2)','--accent':hex(mele(c,B,.62)),'--actif':'#ffffff','--sur-actif':hex(c),'--clair':hex(clair),'--decor':`radial-gradient(ellipse at 50% 45%,${hex(mele(c,B,.26))},transparent 62%),linear-gradient(${hex(c)} 0%,${hex(c)} 45%,${hex(nuit)} 100%)`}
    :{'--texte':hex(c),'--doux':hex(mele(c,B,.24)),'--trait':hex(mele(c,B,.8)),'--accent':hex(c),'--actif':hex(c),'--sur-actif':'#ffffff','--clair':hex(clair)};
  return{style:Object.entries({...v,'--pied':hex(c),'--choix':h}).map(([k,x])=>k+':'+x).join(';'),fond:hex(projet?nuit:clair)};}

// ---------- Blocs ----------
const VIDE='class="vide"',PHOTO='<div § class="vide photo">Photo</div>';
export const BLOCS=[
 ['texte','Texte','Un titre et un paragraphe.',()=>`<section § class="bloc"><h2 §>Nouveau titre</h2><p § ${VIDE}>À compléter : votre texte.</p></section>`],
 ['cote','Texte et photo','Le texte d’un côté, la photo de l’autre.',()=>`<section § class="bloc cote"><div><h2 §>Nouveau titre</h2><p § ${VIDE}>À compléter : votre texte.</p></div>${PHOTO}</section>`],
 ['publication','Publication Instagram ou LinkedIn','Une photo et un bouton : la publication ou la vidéo se lit sur le site.',()=>`<section § class="bloc cote publi"><div><h2 §>Sur nos réseaux</h2><p § ${VIDE}>À compléter : une phrase sur la publication.</p><a § class="lien-bloc" href="https://www.instagram.com/caestaca">Voir la publication</a></div>${PHOTO}</section>`],
 ['galerie','Galerie de photos','Un clic agrandit la photo.',ph=>`<section § class="bloc"><h2 §>En photos</h2><div data-liste="Ajouter une photo" class="galerie">${ph.map(p=>`<button § type="button"><img § src="${sur(p.chemin)}" alt="" loading="lazy"></button>`).join('\n')}</div></section>`],
 ['cartes','Cartes','Trois cartes avec photo, titre et texte.',()=>`<section § class="bloc"><h2 §>Nouveau titre</h2><div data-liste="Ajouter une carte" class="trio">${`<article §>${PHOTO}<h3 §>Titre</h3><p § ${VIDE}>À compléter : une phrase.</p></article>`.repeat(3)}</div></section>`],
 ['etapes','Étapes ou dates','Une frise avec date, texte et photo.',()=>`<section § class="bloc"><h2 §>Nouveau titre</h2><ol data-liste="Ajouter une étape">${etape('Date','Première étape')}${etape('Date','Deuxième étape')}</ol></section>`],
 ['bouton','Bouton','Une phrase et un bouton vers une page ou un site.',()=>`<section § class="bloc"><h2 §>Nouveau titre</h2><p § ${VIDE}>À compléter : une phrase.</p><a § class="lien-bloc" href="contact.html">Nous écrire</a></section>`]];
const etape=(q,t)=>`\n<li §><span § class="quand">${q}</span><div><h3 §>${t}</h3><p § ${VIDE}>À compléter : une phrase sur cette étape.</p></div>${PHOTO}</li>`;
export const bloc=(type,photos)=>pose(BLOCS.find(b=>b[0]===type)[3](photos));

// ---------- Pages ----------
const menu=projet=>`<ul>${[['index.html','Accueil'],['evenements.html','Événements'],['sport.html','Sport'],['index.html#projets','Projets'],['galerie.html','Galerie'],['contact.html','Contact']].map(([l,n])=>`<li><a href="${l}"${projet&&n==='Projets'?' aria-current="page"':''}>${n}</a></li>`).join('')}<li><a class="adherer" href="index.html#embarquer">Adhérer</a></li></ul>`;
export function pageNeuve({type,nom,intro,couleur,sujet}){const p=type==='projet',{style,fond}=couleurs(couleur,p),n=sur(nom),i=sur(intro);
 return pose(`<!DOCTYPE html>
<html lang="fr"><head>
<script>if(sessionStorage.getItem('cae-cle'))document.write('<script src="admin/apercu.js"><\\/script>')</script>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="${fond}"><meta name="format-detection" content="telephone=no,date=no,address=no">
<script>document.documentElement.classList.add('js')</script>
<link rel="icon" href="img/icone.png" type="image/png">
<link rel="apple-touch-icon" href="img/icone.png">
<title>${n}</title>
<meta name="description" content="${i}">
<meta property="og:type" content="website"><meta property="og:site_name" content="Cercle Aéronautique de l’ESTACA"><meta property="og:image" content="https://cercleaero.estaca.eu/img/partage.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700&amp;display=swap" rel="stylesheet">
<link rel="stylesheet" href="projet.css">
</head>
<body class="${p?'projet-libre':'simple'}" style="${style}">

${p?`<section class="scene">
  <div class="fond"><h1 § class="titre-projet">${n}</h1><p § class="accroche">${i}</p></div>
  <div class="vedette"><img § src="img/accueil/plan-dessus-marine.webp" alt=""></div>
  <a § class="descendre" href="#contenu">Découvrir le projet</a>
  <nav aria-label="Navigation principale"><a href="index.html"><img src="img/logo-blanc.png" alt="CAE, retour à l’accueil"></a>
    ${menu(1)}</nav>
</section>

<main>
  <div id="contenu" class="choix" role="tablist" aria-label="Contenu du projet">
    <button role="tab" id="t-histoire" aria-controls="histoire" aria-selected="true">Histoire</button>
    <button role="tab" id="t-avancees" aria-controls="avancees" aria-selected="false">Avancées</button>
  </div>

  <section id="histoire" role="tabpanel" aria-labelledby="t-histoire">
    <h2 §>L’objet du projet</h2>
    <p § class="chapo">${i}</p>
    <ol data-liste="Ajouter une étape">${etape('Pourquoi','L’idée de départ')}${etape('Objectif','Ce que nous visons')}</ol>
  </section>

  <section id="avancees" role="tabpanel" aria-labelledby="t-avancees" hidden>
    <h2 §>Ce que nous avons fait</h2>
    <p § class="chapo">Les étapes du projet, de la première idée à aujourd’hui.</p>
    <ol data-liste="Ajouter une étape">${etape('Date','Première étape')}${etape('À venir','Prochaine étape')}</ol>
  </section>
</main>
<div class="blocs" data-liste="" data-blocs></div>
<nav class="autres" aria-label="Autres projets"><span §>Nos autres projets</span></nav>
<section class="sponsors" id="sponsors" hidden>
  <h2 §>Nos partenaires</h2>
  <div class="defile" data-collection="partenaires.partenaires"><ul></ul></div>
</section>`:`<header class="entete">
  <nav aria-label="Navigation principale"><a href="index.html"><img src="img/logo-marine.png" alt="CAE, retour à l’accueil"></a>
    ${menu()}</nav>
  <div><h1 §>${n}</h1><p §>${i}</p></div>
</header>

<main data-liste="" data-blocs>
  ${BLOCS[0][3]()}
</main>`}
<footer id="contact">
  <div class="appel"><div><h2 §>Une question ?</h2><p §>${p?`${n} est un projet du Cercle Aéronautique de l’ESTACA.`:'Le bureau, les pôles et les équipes projet vous répondent.'}</p><a § class="bouton" href="contact.html${sujet?'?sujet='+sujet:''}">${p?'Écrire à l’équipe':'Écrire au CAE'}</a></div><img § src="img/accueil/plan-dessus-marine.webp" width="1744" height="1348" alt="" loading="lazy"></div>
  <div class="cartouche" data-collection="pied.cases"><noscript><p>ESTACA Campus, 12 avenue Paul Delouvrier, 78180 Montigny-le-Bretonneux. <a href="mailto:cercleaero@estaca.eu">cercleaero@estaca.eu</a></p></noscript></div>
</footer>
<div class="acces"><button type="button" id="acces-admin">Administration</button></div>

<script src="mobile.js"></script>
<script src="projet.js"></script>
<script src="admin/bouton.js"></script>
</body></html>
`);}
