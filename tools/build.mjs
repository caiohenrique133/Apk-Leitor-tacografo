/* Gera dist/: a versão que vai para o Vercel e para a app Android.
   O código fonte legível fica na raiz do repositório; em dist/ o JavaScript é ofuscado
   e o HTML/CSS minificado, para que não seja fácil copiar ou alterar a app.
   Offline: copia fonts/ e vendor/, confirma que o sw.js guarda em cache todos os ficheiros da app,
   acrescenta ao nome da cache um resumo (hash) do conteúdo e escreve dist/versao.json
   (lista de ficheiros + sha256, usada pela app Android para se atualizar sozinha).
   node tools/build.mjs --android  → copia também dist/ para android/app/src/main/assets/www/
   (a app Android arranca com estes ficheiros, sem rede). */
import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import JavaScriptObfuscator from 'javascript-obfuscator';
import {minify as terser} from 'terser';
import CleanCSS from 'clean-css';
import {minify as htmlMin} from 'html-minifier-terser';

const RAIZ=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const DIST=path.join(RAIZ,'dist');
const ANO=new Date().getFullYear();
const AVISO=`/* Controle de Tacógrafo © ${ANO}. Todos os direitos reservados. Proibida a cópia, modificação ou redistribuição sem autorização. */`;

const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
/* pastas de ficheiros estáticos que vão tal e qual para dist/ (e para a cache offline) */
const PASTAS=['icons','fonts','vendor'];
const lista=d=>fs.readdirSync(path.join(RAIZ,d)).filter(f=>!f.startsWith('.')).sort();
/* resumo do código fonte: muda sempre que algum ficheiro da app muda */
const fonte=['index.html','sw.js','manifest.json',...PASTAS.flatMap(d=>lista(d).map(f=>d+'/'+f))];
const RESUMO=sha(Buffer.concat(fonte.map(f=>Buffer.concat([Buffer.from(f+'\0'),fs.readFileSync(path.join(RAIZ,f))])))).slice(0,10);

fs.rmSync(DIST,{recursive:true,force:true});
for(const d of PASTAS)fs.mkdirSync(path.join(DIST,d),{recursive:true});

const ofusca=code=>JavaScriptObfuscator.obfuscate(code,{
  target:'browser',compact:true,
  renameGlobals:false,               // funções globais são chamadas pelo HTML e pela app Android
  identifierNamesGenerator:'hexadecimal',
  stringArray:true,stringArrayEncoding:['base64'],stringArrayThreshold:0.8,
  stringArrayRotate:true,stringArrayShuffle:true,splitStrings:false,
  controlFlowFlattening:false,deadCodeInjection:false,  // mantém a app rápida no telemóvel
  seed:parseInt(RESUMO.slice(0,8),16),  // mesma fonte → mesmo resultado (não força atualizações sem mudanças)
  selfDefending:false,debugProtection:false,unicodeEscapeSequence:false,
  transformObjectKeys:false,numbersToExpressions:false,simplify:true
}).getObfuscatedCode();

/* index.html */
let html=fs.readFileSync(path.join(RAIZ,'index.html'),'utf8');
/* versão no rodapé: tem de ser a mesma da barra lateral; a compilação (resumo do código) junta-se aqui */
const verRod=(html.match(/<span id="appVersao">([^<]+)<\/span>/)||[])[1];
const verLat=(html.match(/>v([^<·]+?) · dados neste aparelho</)||[])[1];
if(!verRod)throw new Error('index.html: falta <span id="appVersao"> no rodapé');
if(verRod!==verLat)throw new Error(`index.html: versão do rodapé (${verRod}) diferente da barra lateral (${verLat})`);
html=html.replace('<span id="appCompilacao"></span>',`<span id="appCompilacao"> · compilação ${RESUMO}</span>`);
const css=new CleanCSS({level:1});
html=html.replace(/<style>([\s\S]*?)<\/style>/g,(_,c)=>'<style>'+css.minify(c).styles+'</style>');
const blocos=[];
html=html.replace(/<script>([\s\S]*?)<\/script>/g,(_,c)=>{blocos.push(c);return `<script>@@JS${blocos.length-1}@@</script>`});
for(let i=0;i<blocos.length;i++){
  const c=blocos[i];
  const out=c.length>5000?AVISO+ofusca(c):(await terser(c,{compress:true,mangle:true})).code;
  if(out.includes('</script'))throw new Error('bloco '+i+' contém </script');
  blocos[i]=out;
}
html=await htmlMin(html,{collapseWhitespace:true,conservativeCollapse:true,removeComments:true,minifyCSS:false,minifyJS:false});
html=html.replace(/@@JS(\d+)@@/g,(_,i)=>blocos[+i]);
fs.writeFileSync(path.join(DIST,'index.html'),html);

/* nada de servidores externos no HTML (a app tem de abrir sem rede) */
const externos=[...fs.readFileSync(path.join(RAIZ,'index.html'),'utf8').matchAll(/<(?:link|script)[^>]+(?:href|src)=["']https?:\/\/[^"']+/g)].map(m=>m[0]);
if(externos.length)throw new Error('index.html carrega ficheiros externos (não funcionam offline):\n'+externos.join('\n'));

/* service worker: confirma a lista de ficheiros guardados em cache e põe o resumo no nome da cache */
let sw=fs.readFileSync(path.join(RAIZ,'sw.js'),'utf8');
const mCache=sw.match(/const CACHE = '([^']+)';/);
if(!mCache)throw new Error("sw.js: não encontrei const CACHE = '...';");
const CACHE=mCache[1]+'-'+RESUMO;
sw=sw.replace(mCache[0],`const CACHE = '${CACHE}';`);
const precache=new Set([...sw.match(/const ASSETS = \[([\s\S]*?)\];/)[1].matchAll(/'\.\/([^']*)'/g)].map(m=>m[1]));
const precisa=['index.html','manifest.json',...PASTAS.flatMap(d=>lista(d).filter(f=>!/\.(txt|md)$/i.test(f)).map(f=>d+'/'+f))];
const faltam=precisa.filter(f=>!precache.has(f)),aMais=[...precache].filter(f=>f&&!fs.existsSync(path.join(RAIZ,f)));
if(faltam.length)throw new Error('sw.js: faltam na lista ASSETS (não ficariam disponíveis offline): '+faltam.join(', '));
if(aMais.length)throw new Error('sw.js: ASSETS tem ficheiros que não existem (a instalação falharia): '+aMais.join(', '));
fs.writeFileSync(path.join(DIST,'sw.js'),(await terser(sw,{compress:true,mangle:true})).code);

/* ficheiros estáticos */
fs.copyFileSync(path.join(RAIZ,'manifest.json'),path.join(DIST,'manifest.json'));
for(const d of PASTAS)for(const f of lista(d))fs.copyFileSync(path.join(RAIZ,d,f),path.join(DIST,d,f));

/* versao.json: o que a app Android compara para saber se há ficheiros novos */
const ver=verRod; // ex.: «5.3 beta» (antes a expressão não apanhava o « beta» e ficava vazia)
const ficheiros={};
for(const f of ['index.html','sw.js','manifest.json',...PASTAS.flatMap(d=>lista(d).map(f=>d+'/'+f))])ficheiros[f]=sha(fs.readFileSync(path.join(DIST,f)));
fs.writeFileSync(path.join(DIST,'versao.json'),JSON.stringify({versao:ver,cache:CACHE,gerado:new Date().toISOString(),ficheiros},null,1));

/* app Android (colocada em apk/ pelo GitHub Actions a cada compilação) */
if(fs.existsSync(path.join(RAIZ,'apk','Tacografo.apk')))fs.copyFileSync(path.join(RAIZ,'apk','Tacografo.apk'),path.join(DIST,'Tacografo.apk'));

/* app Android: os mesmos ficheiros dentro do APK (assets/www), para arrancar sem rede */
if(process.argv.includes('--android')){
  const WWW=path.join(RAIZ,'android','app','src','main','assets','www');
  fs.rmSync(WWW,{recursive:true,force:true});
  for(const f of Object.keys(ficheiros)){fs.mkdirSync(path.dirname(path.join(WWW,f)),{recursive:true});fs.copyFileSync(path.join(DIST,f),path.join(WWW,f))}
  fs.copyFileSync(path.join(DIST,'versao.json'),path.join(WWW,'versao.json'));
  console.log('android/app/src/main/assets/www pronto ·',Object.keys(ficheiros).length,'ficheiros');
}

const kb=f=>(fs.statSync(f).size/1024).toFixed(0)+' KB';
console.log('dist/ pronto · index.html',kb(path.join(RAIZ,'index.html')),'→',kb(path.join(DIST,'index.html')),'· cache',CACHE);
