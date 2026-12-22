// Teste offline no Chromium (Playwright): a app tem de abrir e funcionar SEM rede depois da primeira visita.
// Uso: python3 -m http.server 8123 & NODE_PATH=$(npm root -g) node tests/offline.cjs ; depois parar o servidor.
// Outra porta ou pasta: PORT=8200 node tests/offline.cjs (ex.: servidor a servir dist/). Padrão: 8123.
// Os pedidos a outros domínios NÃO são simulados: se a app precisar deles, o teste falha (como num telemóvel sem rede).
const {chromium}=require('playwright');
const PORT=process.env.PORT||8123;
const BASE='http://localhost:'+PORT+'/';
(async()=>{
  const b=await chromium.launch();
  const ctx=await b.newContext({serviceWorkers:'allow'});
  const pg=await ctx.newPage();
  const falhas=[],erros=[],externos=[],externosOff=[];let offline=false;
  pg.on('console',m=>{if(m.type()==='error')erros.push((offline?'[offline] ':'')+'console: '+m.text())});
  pg.on('pageerror',e=>erros.push((offline?'[offline] ':'')+'pageerror: '+e.message));
  ctx.on('request',q=>{const u=q.url();if(!u.startsWith(BASE)&&!/^(data|blob|chrome-extension):/.test(u)){externos.push(u);if(offline)externosOff.push(u)}});
  await pg.addInitScript(()=>{if(!localStorage.getItem('tacho_perfis'))localStorage.setItem('tacho_perfis',JSON.stringify({lista:[{id:'p0',nome:'T'}],ativo:'p0'}))});

  // 1) primeira visita com rede: o service worker instala e guarda a app
  await pg.goto(BASE+'index.html',{waitUntil:'load'});
  const sw=await pg.evaluate(()=>Promise.race([
    navigator.serviceWorker.ready.then(r=>!!r.active),
    new Promise(ok=>setTimeout(()=>ok(false),15000))]));
  await pg.reload({waitUntil:'load'}); // a página passa a ser controlada pelo SW
  const controla=await pg.evaluate(()=>!!navigator.serviceWorker.controller);
  const caches_=await pg.evaluate(async()=>{const o={};for(const k of await caches.keys())o[k]=(await (await caches.open(k)).keys()).length;return o});
  console.log('sw_pronto:',sw,'· sw_controla:',controla,'· caches:',JSON.stringify(caches_));
  if(!sw)falhas.push('o service worker não ficou pronto (instalação falhou?)');

  // 2) sem rede: recarrega
  offline=true;await ctx.setOffline(true);
  let abre=false;
  try{const r=await pg.reload({waitUntil:'load',timeout:15000});abre=!!r&&r.ok()}catch(e){console.log('recarregar sem rede:',e.message.split('\n')[0])}
  console.log('abre_offline:',abre);
  if(!abre){falhas.push('a página não abre sem rede')}
  else{
    // fontes: as 10 combinações de família/peso usadas pela app têm de estar carregadas
    const fontes=await pg.evaluate(async()=>{
      const pedidas=[['Barlow Condensed',[500,600,700]],['IBM Plex Sans',[400,500,600,700]],['IBM Plex Mono',[400,500,600]]];
      const r=[];for(const[f,ps]of pedidas)for(const p of ps){try{await document.fonts.load(p+' 16px "'+f+'"','Áç')}catch(e){}r.push([f,p,document.fonts.check(p+' 16px "'+f+'"','Áç')&&[...document.fonts].some(x=>x.family.replace(/"/g,'')===f&&String(x.weight)===String(p)&&x.status==='loaded')])}
      return r});
    const ok=fontes.filter(x=>x[2]).map(x=>x[0]+' '+x[1]),nok=fontes.filter(x=>!x[2]).map(x=>x[0]+' '+x[1]);
    console.log('fontes_carregadas:',ok.length?ok.join(', '):'nenhuma');
    if(nok.length)falhas.push('fontes por carregar sem rede: '+nok.join(', '));
    // biblioteca Excel
    const xl=await pg.evaluate(async()=>{try{await carregaXLSX();const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet([['a',1]]),'T');return 'ok, '+XLSX.write(wb,{bookType:'xlsx',type:'array'}).byteLength+' B'}catch(e){return 'ERRO '+(e&&e.message||e&&e.type||e)}});
    console.log('carregaXLSX:',xl);
    if(!xl.startsWith('ok'))falhas.push('carregaXLSX falhou sem rede');
    // todas as abas
    const n=await pg.evaluate(()=>{TABS.forEach(t=>{TAB=t[0];nav();render()});return TABS.length});
    await pg.waitForTimeout(500);
    console.log('abas_percorridas:',n);
  }
  if(externosOff.length)falhas.push('pedidos externos sem rede: '+[...new Set(externosOff)].join(', '));
  if(erros.length)falhas.push('erros na consola: '+erros.join(' | '));
  console.log('pedidos_externos (todo o teste):',externos.length?[...new Set(externos)].join(', '):'nenhum');
  console.log(falhas.length?'RESULTADO: FALHA\n- '+falhas.join('\n- '):'RESULTADO: OK');
  await b.close();process.exit(falhas.length?1:0);
})();
