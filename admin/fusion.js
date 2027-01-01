// Réunir le travail de deux personnes : base (ce qu'on a ouvert), leur (ce qui est en ligne), mien (ce qu'on publie).
// Une fiche changée d'un seul côté est reprise telle quelle. Il n'y a conflit que si les deux ont changé la même case de la même fiche.
const egal=(a,b)=>JSON.stringify(a)===JSON.stringify(b),objet=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
export const cle=x=>x.id||x.fichier||x.image||x.nom||x.titre;
export const nomDe=x=>x?.titre||x?.nom||'';
const liste=a=>Array.isArray(a)&&a.every(x=>objet(x)&&cle(x))&&new Set(a.map(cle)).size===a.length;
// garder : « mien » ou « leur », pour trancher les conflits
export function fusionne(base,leur,mien,garder){const conflits=new Set();
  const choisit=(l,m,ou)=>{conflits.add(ou||'Réglages');return garder==='mien'?m:l;};
  const f=(b,l,m,ou)=>{if(egal(l,m)||egal(b,m))return l;if(egal(b,l))return m;
    if(liste(l)&&liste(m)&&(l.length||m.length)){const B=new Map(liste(b)?b.map(x=>[cle(x),x]):[]),L=new Map(l.map(x=>[cle(x),x])),M=new Map(m.map(x=>[cle(x),x])),R=new Map();
      for(const k of new Set([...L.keys(),...M.keys()])){const x=B.get(k),y=L.get(k),z=M.get(k),nom=nomDe(y||z)||ou;
        if(y&&z)R.set(k,f(x,y,z,nom));else if(!x)R.set(k,y||z);
        else{const reste=y||z;if(egal(reste,x))continue;const r=choisit(y,z,nom);if(r)R.set(k,r);}}            // supprimée d'un côté : elle part, sauf si l'autre vient de la modifier
      // l'ordre : le mien si je l'ai changé, sinon celui en ligne
      const o=x=>x.map(cle).filter(k=>R.has(k)),change=B.size&&!egal(o(b),o(m).filter(k=>B.has(k))),premier=change?o(m):o(l),second=change?o(l):o(m),T=[...premier];second.forEach((k,i)=>{if(!T.includes(k)){const avant=second.slice(0,i).findLast(z=>T.includes(z));T.splice(avant?T.indexOf(avant)+1:0,0,k);}});
      return T.map(k=>R.get(k));}
    if(objet(l)&&objet(m)){const r={};for(const k of new Set([...Object.keys(l),...Object.keys(m)])){const v=f(objet(b)?b[k]:undefined,l[k],m[k],nomDe(m)||nomDe(l)||ou);if(v!==undefined)r[k]=v;}return r;}
    return choisit(l,m,ou);};
  return{resultat:f(base,leur,mien,''),conflits:[...conflits]};}
// le fichier tel qu'il était, avec une seule fiche reprise du brouillon
export function uneFiche(base,mien,k){const r=structuredClone(base),c=Object.keys(r).find(x=>Array.isArray(r[x])),m=mien[c].find(x=>cle(x)===k),i=r[c].findIndex(x=>cle(x)===k);
  if(m){if(i<0)r[c].splice(mien[c].indexOf(m),0,m);else r[c][i]=m;}else if(i>=0)r[c].splice(i,1);return r;}
