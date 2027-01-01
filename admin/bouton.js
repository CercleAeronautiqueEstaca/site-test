// Bouton « Administration » en bas de page. L'éditeur n'est chargé que si on s'en sert : les visiteurs ne téléchargent rien de plus.
{const adresse=new URL('admin.js',document.currentScript.src),charge=()=>import(adresse);
 document.getElementById('acces-admin').onclick=()=>charge().then(m=>m.entrer());
 if(sessionStorage.getItem('cae-cle'))charge().then(m=>m.demarrer());}
