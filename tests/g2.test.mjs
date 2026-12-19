// Testes do suporte a cartões de 2.ª geração (G2). Correr com:  node --test tests/
// Só dados SINTÉTICOS (nomes "TESTE"), nunca dados de condutores reais.
import test from 'node:test';
import assert from 'node:assert/strict';
import {execSync} from 'node:child_process';
import {lerIndex,extrai,carrega} from './extrai.mjs';

const SRC=lerIndex();
const {parseDDD}=carrega(extrai(SRC,'function parseDDD('),{},['parseDDD']);

/* ---------- construtores de dados sintéticos ---------- */
const DIA=86400;
const T0=Date.UTC(2026,10,2)/1000;              // 02/11/2026 00:00 UTC
const ab=u=>u.buffer.slice(u.byteOffset,u.byteOffset+u.byteLength);
function tlv(fid,app,dados){
  const b=new Uint8Array(5+dados.length);
  b[0]=fid>>8;b[1]=fid&255;b[2]=app;b[3]=dados.length>>8;b[4]=dados.length&255;b.set(dados,5);return b;
}
function junta(...p){const n=p.reduce((s,x)=>s+x.length,0),o=new Uint8Array(n);let k=0;for(const x of p){o.set(x,k);k+=x.length}return o}
function texto(u,off,len,s){u[off]=1;for(let k=0;k<len-1;k++)u[off+1+k]=k<s.length?s.charCodeAt(k):0x20}
// EF Identification (0520): CardIdentification (65) + DriverCardHolderIdentification (78) = 143 bytes
function ident(num,apelido,nome){
  const u=new Uint8Array(143);
  u[0]=0x1A;                                         // país (sintético)
  for(let k=0;k<16;k++)u[1+k]=k<num.length?num.charCodeAt(k):0x20;
  texto(u,17,36,'ENTIDADE TESTE');
  texto(u,65,36,apelido);texto(u,101,36,nome);
  return u;
}
// mudança de atividade: bit15 ranhura, bit14 tripulação, bit13 cartão (0 = inserido), bits12-11 atividade, bits10-0 minuto
const mud=(min,act)=>((act&3)<<11)|(min&0x7FF);
// EF Driver_Activity_Data (0504): ponteiro mais antigo (2) + mais recente (2) + buffer circular
function ativ(N,dias){ // dias: [{ts,ch:[[min,act],...]}]
  const buf=new Uint8Array(N),dv=new DataView(buf.buffer);let off=0,prev=0,ultimo=0;
  for(const d of dias){
    const len=12+2*d.ch.length;
    dv.setUint16(off,prev);dv.setUint16(off+2,len);dv.setUint32(off+4,d.ts);dv.setUint16(off+8,0x0001);dv.setUint16(off+10,123);
    d.ch.forEach(([m,a],k)=>dv.setUint16(off+12+2*k,mud(m,a)));
    ultimo=off;prev=len;off+=len;
  }
  const h=new Uint8Array(4);new DataView(h.buffer).setUint16(0,0);new DataView(h.buffer).setUint16(2,ultimo);
  return junta(h,buf);
}
const DIA1={ts:T0,ch:[[0,0],[360,3],[600,2],[660,3],[1020,0]]};
const DIA2={ts:T0+DIA,ch:[[0,0],[420,1],[480,3],[900,0]]};
const DIA3={ts:T0+2*DIA,ch:[[0,0],[300,3],[540,0]]};
const DIA2mais={ts:T0+DIA,ch:[[0,0],[420,1],[480,3],[700,2],[730,3],[900,0]]};
const ASS=new Uint8Array(128).fill(0xAA);            // "assinatura" sintética
const ICC=new Uint8Array(25),IC=new Uint8Array(8);
const APP1=Uint8Array.from([0x01,0x00,0x00,4,0x00,0x00,0x00,0x00,0x00,0x00]);

function dddG1(){
  return junta(tlv(0x0002,0,ICC),tlv(0x0005,0,IC),
    tlv(0x0501,0,APP1),tlv(0x0501,1,ASS),
    tlv(0x0520,0,ident('T000000000000001','TESTE','CONDUTOR')),tlv(0x0520,1,ASS),
    tlv(0x0504,0,ativ(200,[DIA1,DIA2])),tlv(0x0504,1,ASS));
}
// blocos da DF Tachograph_G2: appendix 02 (dados) e 03 (assinatura) — Anexo IC, Apêndice 7, DDP_041–046
function blocosG2({ident:id=true,dias=[DIA1,DIA2mais,DIA3]}={}){
  const p=[tlv(0x0501,2,new Uint8Array(17)),tlv(0x0501,3,ASS)];
  if(id)p.push(tlv(0x0520,2,ident('T000000000000001','TESTE','CONDUTOR')),tlv(0x0520,3,ASS));
  p.push(tlv(0x0504,2,ativ(400,dias)),tlv(0x0504,3,ASS));
  // blocos que a app ainda não interpreta: devem ser ignorados sem estragar nada
  p.push(tlv(0x0505,2,new Uint8Array(2+3*48).fill(0x37)),tlv(0x0505,3,ASS));
  p.push(tlv(0x0523,2,new Uint8Array(50).fill(0xFF)),tlv(0x0524,2,new Uint8Array(30).fill(0x01)));
  return junta(...p);
}

/* ---------- parseDDD ---------- */
test('G1: lê identificação e atividades como antes', ()=>{
  const p=parseDDD(ab(dddG1()));
  assert.equal(p.gen,1);
  assert.equal(p.g2,null);
  assert.deepEqual({...p.ident},{card:'T000000000000001',ap:'TESTE',nome:'CONDUTOR'});
  assert.equal(p.days.length,2);
  assert.deepEqual([...p.days.map(d=>d.ts)],[T0,T0+DIA]);
  assert.equal(p.days[0].ch.length,5);
  assert.equal(p.days[0].ch[1].a,3);                  // condução
  assert.equal(p.days[0].ch[1].t,T0/60+360);
});

test('G1: resultado igual ao parseDDD antigo (commit c62345c)', t=>{
  let antigo;
  try{antigo=execSync('git show c62345c:index.html',{cwd:new URL('..',import.meta.url),stdio:['ignore','pipe','ignore']}).toString()}
  catch(e){t.skip('sem histórico git');return}
  const velho=carrega(extrai(antigo,'function parseDDD('),{},['parseDDD']).parseDDD;
  const a=velho(ab(dddG1())),b=parseDDD(ab(dddG1()));
  const limpa=o=>JSON.parse(JSON.stringify(o));
  assert.deepEqual(limpa(b.days),limpa(a.days));
  assert.deepEqual(limpa(b.ident),limpa(a.ident));
  assert.deepEqual(limpa(b.vehicles),limpa(a.vehicles));
});

test('G2 só com blocos de 2.ª geração: lê identificação e atividades, ignora o resto', ()=>{
  const f=junta(tlv(0x0002,0,ICC),tlv(0x0005,0,IC),blocosG2());
  const p=parseDDD(ab(f));
  assert.equal(p.gen,2);
  assert.deepEqual({...p.ident},{card:'T000000000000001',ap:'TESTE',nome:'CONDUTOR'});
  assert.deepEqual([...p.days.map(d=>d.ts)],[T0,T0+DIA,T0+2*DIA]);
  assert.deepEqual([...p.g2.lidos],[0x0520,0x0504]);
  assert.deepEqual([...p.g2.ignorados],[0x0501,0x0505,0x0523,0x0524]);
  assert.equal(p.vehicles.length,0);                  // veículos G2 (registos de 48 bytes) ainda não interpretados
});

test('G1 + G2 no mesmo ficheiro: junta os dias, sem duplicar, e prefere o dia mais completo', ()=>{
  const p=parseDDD(ab(junta(dddG1(),blocosG2())));
  assert.equal(p.gen,2);
  assert.deepEqual([...p.days.map(d=>d.ts)],[T0,T0+DIA,T0+2*DIA]);
  assert.equal(p.days[1].ch.length,6);               // DIA2 da G2 tem mais mudanças do que o da G1
  assert.equal(p.days[0].ch.length,5);
  assert.equal(p.g2.diasNovos,2);
  assert.deepEqual([...p.g2.lidos],[0x0504]);         // identificação veio da G1
});

test('Blocos G2 estragados ou curtos não partem a leitura da G1', ()=>{
  const g1=dddG1();
  const lixo=junta(tlv(0x0520,2,new Uint8Array(10)),tlv(0x0504,2,new Uint8Array(3)),tlv(0x0504,3,new Uint8Array(0)));
  const p=parseDDD(ab(junta(g1,lixo)));
  assert.equal(p.days.length,2);
  assert.equal(p.ident.nome,'CONDUTOR');
  // aleatório (determinístico) dentro de blocos G2
  let s=12345;const rnd=()=>(s=(s*1103515245+12345)>>>0)/2**32;
  for(let r=0;r<300;r++){
    const n=Math.floor(rnd()*600),d=new Uint8Array(n).map(()=>rnd()*256|0);
    const fid=[0x0504,0x0520,0x0505,0x0523][r%4];
    const q=parseDDD(ab(junta(g1,tlv(fid,2,d))));
    assert.equal(q.ident.nome,'CONDUTOR');
    assert.ok(q.days.length>=2);
  }
  // ficheiro cortado a meio de um bloco G2: para no último bloco inteiro
  const f=junta(g1,blocosG2());
  const q=parseDDD(ab(f.slice(0,f.length-7)));
  assert.equal(q.ident.nome,'CONDUTOR');
});

/* ---------- leitor (rdLerCartao) com cartão simulado ---------- */
function cartaoSimulado({g2}){
  const atividades=ativ(13776,[DIA1,DIA2]);          // 4 + 13776 = tamanho indicado em APP1 abaixo
  const app=Uint8Array.from([0x01,0x00,0x00,4,4,0x35,0xD0,0x00,0x05,0x05]); // 0x35D0 = 13776
  const files={0x0002:ICC,0x0005:IC,0x0501:app,0x0520:ident('T000000000000002','TESTE','LEITOR'),
    0x050E:new Uint8Array(4),0x0504:atividades};
  let df=null,ef=null;const cmds=[];
  async function apdu(c){
    c=Uint8Array.from(c);cmds.push([...c]);
    const r=(d,sw)=>({dados:Uint8Array.from(d),sw});
    if(c[1]===0xA4&&c[2]===0x04){
      const aid=String.fromCharCode(...c.slice(5,11));
      if(aid==='\xFFTACHO'){df='G1';return r([],0x9000)}
      if(aid==='\xFFSMRDT'&&g2){df='G2';return r([],0x9000)}
      return r([],0x6A82);
    }
    if(c[1]===0xA4&&c[2]===0x02){const f=c[5]<<8|c[6];if(files[f]){ef=f;return r([],0x9000)}return r([],0x6A82)}
    if(c[1]===0xB0){
      const off=(c[2]<<8)|c[3],n=c[4]||256,d=files[ef];
      if(off>=d.length)return r([],0x6B00);
      return r(d.slice(off,off+n),0x9000);
    }
    if(c[0]===0x80&&c[1]===0x2A)return r([],0x9000);
    if(c[1]===0x2A&&c[2]===0x9E)return r(ASS,0x9000);
    return r([],0x6D00);
  }
  return {apdu,cmds};
}
function correLeitor(card){
  const log=[];
  const g={
    RD:{busy:false,log:[],nativo:false,ddd:null,nome:'',prog:null},RAW:[],apdu:card.apdu,
    render(){},rprog(){},rebuild(){},rlog:(t,c)=>log.push([c||'',t]),
    ccidLigaCartao:async()=>Uint8Array.from([0x3B,0x02,0x14,0x50]),atrProto:()=>1,ccidParametros:async()=>{},
    espera:async()=>{},AND:{},andAbrir:async()=>{},IDB:{set:async()=>{}},
    dPT:iso=>iso.split('-').reverse().join('/'),
    dISO:d=>d.toISOString().slice(0,10)
  };
  const nomes=['const hx=','function cat(','const AID=','const AID_G2=','async function selApp(','async function temAppG2(',
    'async function selEF(','async function lerEF(','async function assinaturaSo(','async function assinatura(',
    'const EFS=[','function tlv(','function parseDDD(','async function rdLerCartao('];
  const codigo=nomes.map(n=>extrai(SRC,n)).join('\n');
  const m=carrega(codigo,g,['rdLerCartao']);
  return m.rdLerCartao().then(()=>({log,RD:m.ctx.RD,RAW:m.ctx.RAW}));
}

test('Leitor: cartão G1 (sem DF G2) lê como antes e diz que é 1.ª geração', async()=>{
  const card=cartaoSimulado({g2:false});
  const {log,RD,RAW}=await correLeitor(card);
  assert.ok(!log.some(([c])=>c==='bad'),JSON.stringify(log));
  assert.equal(RD.g2,false);
  assert.ok(log.some(([,t])=>/1\.ª geração \(sem aplicação de 2\.ª geração\)/.test(t)));
  assert.equal(RAW.length,1);
  assert.equal(RAW[0].days.length,2);
  assert.equal(RAW[0].ident.nome,'LEITOR');
  // o SELECT da aplicação G2 só acontece depois de todas as leituras da G1
  const iG2=card.cmds.findIndex(c=>c[1]===0xA4&&c[2]===0x04&&c[6]===0x53);
  const ultLeitura=card.cmds.map(c=>c[1]).lastIndexOf(0xB0);
  assert.ok(iG2>ultLeitura);
  // o ficheiro .ddd só tem blocos da 1.ª geração (appendix 0 e 1)
  const d=RD.ddd;let i=0;const apps=new Set();
  while(i+5<=d.length){apps.add(d[i+2]);i+=5+(d[i+3]<<8|d[i+4])}
  assert.deepEqual([...apps].sort(),[0,1]);
});

test('Leitor: cartão com DF G2 é detetado e a leitura G1 fica igual', async()=>{
  const a=await correLeitor(cartaoSimulado({g2:false}));
  const card=cartaoSimulado({g2:true});
  const b=await correLeitor(card);
  assert.equal(b.RD.g2,true);
  assert.ok(b.log.some(([c,t])=>c==='warn'&&/2\.ª geração/.test(t)));
  assert.deepEqual([...b.RD.ddd],[...a.RD.ddd]);      // mesmos bytes que num cartão G1
  assert.equal(b.RAW[0].days.length,2);
});
