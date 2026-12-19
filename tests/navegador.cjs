// Teste de fumo no Chromium (Playwright). Uso: python3 -m http.server 8123 & NODE_PATH=$(npm root -g) node tests/navegador.cjs ; depois parar o servidor.
const {chromium}=require('playwright');
(async()=>{
  const b=await chromium.launch();const pg=await b.newPage();const erros=[];
  pg.on('console',m=>{if(m.type()==='error')erros.push('console: '+m.text())});
  pg.on('requestfailed',q=>console.log('pedido falhado (rede do ambiente):',q.url().slice(0,60)));pg.on('pageerror',e=>erros.push('pageerror: '+e.message));
  // recursos externos (Google Fonts, CDN) não estão acessíveis neste ambiente: responde vazio para não sujar a consola
  await pg.route(u=>!/^http:\/\/localhost/.test(u.href),r=>r.fulfill({status:200,contentType:'text/css',body:''}));
  await pg.addInitScript(()=>localStorage.setItem('tacho_perfis',JSON.stringify({lista:[{id:'p0',nome:'T'}],ativo:'p0'})));
  await pg.goto('http://localhost:8123/index.html',{waitUntil:'load'});
  await pg.reload({waitUntil:'load'});await pg.waitForTimeout(1500);
  const n=await pg.evaluate(()=>{TABS.forEach(t=>{TAB=t[0];nav();render()});return TABS.length});
  // parseDDD no navegador com um bloco G2 sintético mínimo (só appendix 02/03 desconhecidos)
  const r=await pg.evaluate(()=>{const u=new Uint8Array([0x05,0x23,0x02,0x00,0x02,0xFF,0xFF,0x05,0x23,0x03,0x00,0x00]);const p=parseDDD(u.buffer);return {gen:p.gen,ign:p.g2.ignorados,AID_G2:AID_G2.map(x=>x.toString(16)).join(' ')}});
  await pg.waitForTimeout(500);
  console.log('separadores percorridos:',n,'| parseDDD G2 no navegador:',JSON.stringify(r));
  console.log('erros:',erros.length?erros.join('\n'):'nenhum');
  await b.close();process.exit(erros.length?1:0);
})();
