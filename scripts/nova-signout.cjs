const fs = require('node:fs');
const {execFileSync} = require('node:child_process');
const p = 'app/api/nova-studio/command-center.ts';
const read = () => fs.readFileSync(p,'utf8');
const src = read();
const remote = execFileSync('git',['show','893820fc:'+p],{encoding:'utf8'});
let next = src;
for (const [start,end,tag] of [
  ['/* NOVA OUT */','/* END NOVA OUT */','</style>'],
  ['// NOVA OUT','// END NOVA OUT','</script>']
]) {
  const a = remote.indexOf(start), b = remote.indexOf(end,a);
  if(a<0 || b<0) throw Error('Falta bloque remoto');
  const block = remote.slice(a,b+end.length);
  if(next.includes(block)) continue;
  const i = next.indexOf(start), j = next.indexOf(end);
  if(i>=0 && j>i) next = next.slice(0,i)+block+next.slice(j+end.length);
  else {
    if(i>=0 || j>=0 || !next.includes(tag)) throw Error('Estructura incompatible');
    const add = tag==='</style>' ? block : '</script>\n<script>\n(function(){\nconst screen=document.getElementById("screen-command");\n'+block+'\n})();';
    next = next.replace(tag,()=>add+'\n'+tag);
  }
}
if(next!==src){
  const backup = execFileSync('git',['rev-parse','--git-path','nova-'+Date.now()+'.bak'],{encoding:'utf8'}).trim();
  fs.copyFileSync(p,backup,fs.constants.COPYFILE_EXCL);
  console.log('Backup:',backup);
  if(read()!==src) throw Error('Archivo modificado durante la copia');
  fs.writeFileSync(p,next);
}
console.log('NOVA OK - Cerrar sesion debajo de Ajustes');
