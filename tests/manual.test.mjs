// Registos manuais (aba Discos) vs. dados do cartão. Correr com:  node --test tests/
// Regra (Reg. (UE) 165/2014, art. 32.º e 34.º): um registo escrito à mão NÃO apaga o que o cartão registou.
// Onde o cartão tem dados (cartão inserido), o cartão prevalece; o registo manual só preenche horas sem dados
// do cartão (cartão retirado / atividade desconhecida / sem registos). A parte ignorada fica avisada (LEVE).
// Só dados SINTÉTICOS (condutor "TESTE").
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {execSync} from 'node:child_process';
import {lerIndex,extrai} from './extrai.mjs';
import {preparaMotor} from './motor.mjs';

const SRC=lerIndex();
const ANTIGO=execSync('git show 0a103a9:index.html',{cwd:new URL('..',import.meta.url),encoding:'utf8',maxBuffer:64<<20});
const H=(d,h,m=0)=>Date.UTC(2026,10,d,h,m)/60000;   // minutos UTC em novembro de 2026

// corre rebuild() com registos manuais (o motor.mjs usa parseHM falso; aqui vai o verdadeiro)
function correMan(src,raw,man){
  const codigo=preparaMotor(src).replace('const parseHM=()=>0;',extrai(src,'function parseHM('))+`
globalThis.__man=(raw,man)=>{RAW=raw;S.man=man;rebuild();
  return {SEGS,ROWS:ROWS.map(r=>({...r,segs:undefined})),infracoes:infracoes(),alertas:buildAlerts(),UNK,
    MANSOB:typeof MANSOB==='undefined'?null:MANSOB,
    txt:typeof manSobTexto==='function'?manSobTexto('2026-11-02'):null}};`;
  const ctx=vm.createContext({console});
  vm.runInContext(codigo,ctx);
  return JSON.parse(JSON.stringify(ctx.__man(raw,man)));
}
const raw=ch=>[{days:[{ts:H(2,0)*60,dist:0,ch}],vehicles:[],controls:[],events:[],faults:[],places:[]}];

// Cartão de segunda 02/11/2026: condução 06:00–10:00 e pausa 10:00–10:45 com o cartão inserido;
// às 10:45 o cartão sai e fica fora (atividade desconhecida) até terça 06:00; terça 06:00–08:00 condução, depois descanso.
const CARTAO=raw([
  {t:H(2,6),a:3,ins:true,kn:true},{t:H(2,10),a:0,ins:true,kn:true},
  {t:H(2,10,45),a:0,ins:false,kn:false},
  {t:H(3,6),a:3,ins:true,kn:true},{t:H(3,8),a:0,ins:true,kn:true},{t:H(3,18),a:0,ins:true,kn:true}]);
// Disco escrito à mão para segunda: condução 09:00–13:00, outros trabalhos 13:00–14:00.
// 09:00–10:45 choca com o cartão; 10:45–14:00 é tempo sem dados do cartão.
const DISCO={'2026-11-02':{src:'Disco',ini:'09:00',fim:'14:00',modo:'blk',blocos:[{a:3,ini:'09:00',fim:'13:00'},{a:2,ini:'13:00',fim:'14:00'}]}};

test('Discos: onde o cartão tem dados, o cartão prevalece (o disco só preenche o resto)', ()=>{
  const r=correMan(SRC,CARTAO,DISCO);
  const d=r.ROWS.find(x=>x.iso==='2026-11-02');
  // cartão 06:00–10:00 (4h) + disco 10:45–13:00 (2h15) = 6h15 de condução; antes o disco apagava 09:00–10:45 do cartão
  assert.equal(d.cond,6*60+15,'condução do dia');
  assert.equal(d.ot,60,'outros trabalhos do disco (13:00–14:00)');
  assert.equal(d.st,H(2,6));assert.equal(d.en,H(2,14));
  // a pausa de 45 min do cartão (10:00–10:45) continua lá
  assert.ok(r.SEGS.some(s=>s.t0===H(2,10)&&s.t1===H(2,10,45)&&s.a===0&&s.ins&&!s.man),'pausa do cartão mantida');
});

test('Discos: as horas que vêm do disco ficam marcadas (man) e as do cartão não', ()=>{
  const r=correMan(SRC,CARTAO,DISCO);
  const doDia=r.SEGS.filter(s=>s.t0>=H(2,6)&&s.t1<=H(2,14));
  for(const s of doDia){
    if(s.t1<=H(2,10,45))assert.ok(!s.man,'cartão: '+JSON.stringify(s));
    else assert.equal(s.man,true,'disco: '+JSON.stringify(s));
  }
  assert.ok(doDia.some(s=>s.man&&s.t0===H(2,10,45)&&s.a===3),'condução do disco começa às 10:45');
});

test('Discos: a sobreposição dá um aviso LEVE nos alertas e nas infrações, com a hora', ()=>{
  const r=correMan(SRC,CARTAO,DISCO);
  assert.deepEqual(r.MANSOB,[{dia:'2026-11-02',t0:H(2,9),t1:H(2,10,45)}]);
  const txt='Este registo manual sobrepõe-se ao cartão em 09:00–10:45; foi ignorado nessa parte.';
  assert.equal(r.txt,txt,'texto da aba Discos');
  const inf=r.infracoes.filter(x=>x.k==='sobrep');
  assert.equal(inf.length,1);assert.equal(inf[0].g,'LEVE');assert.equal(inf[0].det,txt);
  assert.match(inf[0].lb,/165\/2014/);
  assert.ok(r.alertas.some(a=>a.g==='LEVE'&&a.iso==='2026-11-02'&&a.txt.includes(txt)),'aparece nos alertas');
});

test('Discos: disco só em horas sem dados do cartão — sem aviso e igual ao código antigo', ()=>{
  // disco de segunda 11:00–14:00, tudo com o cartão fora: nada a ignorar
  const D2={'2026-11-02':{src:'Disco',ini:'11:00',fim:'14:00',modo:'tot',cond:'2:00',ot:'0:30',disp:'0:00'}};
  const nv=correMan(SRC,CARTAO,D2),an=correMan(ANTIGO,CARTAO,D2);
  assert.deepEqual(nv.MANSOB,[]);
  assert.ok(!nv.infracoes.some(x=>x.k==='sobrep'));
  assert.deepEqual(nv.ROWS,an.ROWS);
  assert.deepEqual(nv.UNK,an.UNK);
});

test('Discos: dias só manuais (sem cartão nenhum) ficam como estavam', ()=>{
  const SO={'2026-11-02':{src:'Disco',ini:'07:00',fim:'17:00',modo:'tot',cond:'7:00',ot:'1:00',disp:'0:30'},
    '2026-11-03':{src:'Outro veículo',ini:'06:00',fim:'15:00',modo:'blk',blocos:[{a:3,ini:'06:00',fim:'10:30'},{a:0,ini:'10:30',fim:'11:15'},{a:3,ini:'11:15',fim:'15:00'}]}};
  const nv=correMan(SRC,[],SO),an=correMan(ANTIGO,[],SO);
  assert.deepEqual(nv.MANSOB,[]);
  assert.deepEqual(nv.SEGS,an.SEGS);
  assert.deepEqual(nv.ROWS,an.ROWS);
  assert.deepEqual(nv.infracoes,an.infracoes);
});
