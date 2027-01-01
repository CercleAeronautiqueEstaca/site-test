// Mode admin seulement (chargé par la première ligne de chaque page si une session est ouverte) :
// montre les changements pas encore publiés, gardés dans ce navigateur. Les visiteurs ne chargent jamais ce fichier.
{const base=new URL('..',document.currentScript.src).href,cherche=c=>{const b=localStorage.getItem('cae-b:'+c);return b?JSON.parse(b).t:null;};
 // contenus en liste
 const vrai=window.fetch;window.fetch=(q,o)=>{if(typeof q==='string'||q instanceof URL){const u=new URL(q,location.href);if(u.href.startsWith(base)&&!u.searchParams.has('direct')){const t=cherche((u.origin+u.pathname).slice(base.length));if(t!=null)return Promise.resolve(new Response(t));}}return vrai(q,o);};
 // photos ajoutées : elles n'existent pas encore sur le site, on les prend dans le brouillon
 window.caePhoto=async e=>{const i=e.target;if(i.tagName!=='IMG'||!i.src.includes('/img/ajouts/'))return;const r=await (await caches.open('cae-brouillon')).match(i.src.split('?')[0]);if(r)i.src=URL.createObjectURL(await r.blob());};
 document.addEventListener('error',window.caePhoto,true);
 // page : la version du brouillon est écrite à la place, le reste du fichier d'origine tombe dans une zone cachée
 const t=cherche(location.pathname.split('/').pop()||'index.html');if(t){const d=t.indexOf('</script>')+9;document.write(t.slice(d)+'<plaintext hidden id="cae-reste">');}}
