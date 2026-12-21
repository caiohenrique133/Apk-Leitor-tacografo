// Testes das regras de tempos de condução e descanso (Reg. (CE) 561/2006). Correr com:  node --test tests/
// Só dados SINTÉTICOS (condutor "TESTE"), nunca dados de condutores reais.
import test from 'node:test';
import assert from 'node:assert/strict';
import {lerIndex} from './extrai.mjs';
import {corre} from './motor.mjs';

const SRC=lerIndex();
const T0=Date.UTC(2026,10,2,6)/60000;        // segunda, 02/11/2026 06:00 UTC (em minutos)
// turno sintético de n minutos: 4h condução, 45 min pausa, 3h condução, o resto outros trabalhos
const turno=n=>[[240,3],[45,0],[180,3],[n-465,2]];
const R=n=>[[n,0]];                          // descanso de n minutos
const plano=(...p)=>p.flat();

/* ---------- 1. compensação do repouso semanal reduzido: de uma só vez (art. 8.º/6 e 8.º/7) ---------- */
// semana 1: 5 turnos de 9h; semanal reduzido de 30h (faltam 15h); depois dois descansos diários de 19h
// (8h a mais cada um, 16h no total) e um semanal regular de 45h certas (nada a mais)
function cenarioComp(semanalFinal){
  return plano(turno(540),R(900),turno(540),R(900),turno(540),R(900),turno(540),R(900),turno(540),
    R(1800),                                 // semanal reduzido: 30h
    turno(540),R(1140),turno(540),R(1140),turno(540),R(900),turno(540),R(900),turno(540),
    R(semanalFinal),                         // semanal regular
    turno(540),R(900),turno(540));
}
test('Compensação: dois bocados de 8h não compensam 15h em falta (tem de ser de uma só vez)', ()=>{
  const r=corre(SRC,cenarioComp(2700),T0);
  const red=r.RESTS.find(x=>x.status==='SEMANAL REDUZIDO');
  assert.ok(red,'há um semanal reduzido');
  assert.equal(red.falta,15*60);
  assert.equal(red.compOk,false,'não pode ficar COMPENSADO só com bocados');
  assert.match(red.comp,/^COMPENSAR 15:00 ATÉ 29\/11\/2026$/);
  assert.ok(r.infracoes.some(x=>x.k==='comp'),'aparece na lista de infrações');
  assert.ok(r.alertas.some(a=>/Semanal reduzido — COMPENSAR/.test(a.txt)),'aparece nos alertas');
});
test('Compensação: um semanal de 60h (15h a mais) compensa de uma só vez', ()=>{
  const r=corre(SRC,cenarioComp(3600),T0);
  const red=r.RESTS.find(x=>x.status==='SEMANAL REDUZIDO');
  assert.equal(red.compOk,true);
  assert.equal(red.comp,'COMPENSADO');
  assert.ok(!r.infracoes.some(x=>x.k==='comp'));
});
test('Compensação: o mesmo descanso longo pode compensar dois semanais reduzidos se chegar para os dois', ()=>{
  const p=plano(turno(540),R(900),turno(540),R(1800),turno(540),R(900),turno(540),R(1800), // dois reduzidos de 30h
    turno(540),R(900),turno(540),R(2700+1800),turno(540));                              // semanal de 75h: 30h a mais
  const r=corre(SRC,p,T0);
  const reds=r.RESTS.filter(x=>x.status==='SEMANAL REDUZIDO');
  assert.equal(reds.length,2);
  assert.deepEqual(reds.map(x=>x.compOk),[true,true]);
});

/* ---------- 2. contagem dos repousos diários reduzidos (art. 4.º g) e 8.º/4) ---------- */
// turnos de 13h; descansos de 10h (reduzido), 10h (reduzido), 8h (insuficiente: não é reduzido) e 10h (reduzido)
test('Reduzidos: um descanso de menos de 9h não conta como «reduzido» (máx. 3 entre semanais)', ()=>{
  const p=plano(turno(780),R(600),turno(780),R(600),turno(780),R(480),turno(780),R(600),turno(780));
  const r=corre(SRC,p,T0);
  assert.deepEqual(r.RESTS.map(x=>x.status),['DIÁRIO REDUZIDO','DIÁRIO REDUZIDO','INSUFICIENTE','DIÁRIO REDUZIDO']);
  assert.deepEqual(r.RESTS.map(x=>x.red),[1,2,2,3]);
  assert.ok(r.RESTS.every(x=>x.max3==='OK'),'só houve 3 reduzidos');
  assert.ok(!r.infracoes.some(x=>x.k==='red'),'sem infração «mais de 3 reduzidos»');
  assert.ok(r.infracoes.some(x=>x.k==='rep'),'o descanso de 8h continua a ser infração (repouso insuficiente)');
});
test('Reduzidos: o 4.º reduzido a sério continua a dar infração', ()=>{
  const p=plano(turno(780),R(600),turno(780),R(600),turno(780),R(600),turno(780),R(600),turno(780));
  const r=corre(SRC,p,T0);
  assert.deepEqual(r.RESTS.map(x=>x.red),[1,2,3,4]);
  assert.equal(r.RESTS[3].max3,'EXCEDIDO');
  assert.ok(r.infracoes.some(x=>x.k==='red'));
  assert.ok(r.alertas.some(a=>/4\.º descanso reduzido/.test(a.txt)));
});
test('Reduzidos: o semanal volta a pôr a contagem a zero', ()=>{
  const p=plano(turno(780),R(600),turno(780),R(600),turno(780),R(600),turno(780),R(2700),turno(780),R(600),turno(780));
  const r=corre(SRC,p,T0);
  assert.deepEqual(r.RESTS.map(x=>x.red),[1,2,3,0,1]);
});

/* ---------- 3. semanal entre duas semanas conta só na semana em que acaba (art. 8.º/9, decisão do dono) ---------- */
// Começa segunda 26/10/2026 06:00 UTC. Semanais: 30/10→02/11 (acaba na sem. de 02/11), 04/11→06/11 (dentro da sem. de 02/11),
// 14/11→16/11 (começa na sem. de 09/11, acaba na de 16/11) e 20/11→23/11 (acaba na sem. de 23/11).
const T0b=Date.UTC(2026,9,26,6)/60000;
function cenarioEntreSemanas(){
  const t=[]; const d=(n,x)=>{for(let i=0;i<n;i++)t.push(...turno(540),...R(900));t.pop();t.push(...R(x))};
  d(5,3780);            // seg 26/10 a sex 30/10; semanal 63h até seg 02/11 06:00
  d(3,2880);            // seg 02/11 a qua 04/11; semanal 48h até sex 06/11 15:00
  d(8,3240);            // sex 06/11 a sex 13/11 (turnos às 15:00); semanal 54h de sáb 14/11 00:00 a seg 16/11 06:00
  d(5,3780);            // seg 16/11 a sex 20/11; semanal 63h até seg 23/11 06:00
  t.push(...turno(540));
  return t;
}
test('Semanal entre duas semanas: conta só na semana em que acaba', ()=>{
  const r=corre(SRC,cenarioEntreSemanas(),T0b);
  const sem=r.RESTS.filter(x=>x.weekly).map(x=>x.dur);
  assert.deepEqual(sem,[3780,2880,3240,3780],'há 4 semanais');
  const pares=r.infracoes.filter(x=>x.k==='2sem');
  // semanas 02/11–15/11: o de 30/10 (acaba a 02/11) e o de 04/11 contam; o de 14/11 já não (acaba a 16/11) → 2, sem infração
  // semanas 09/11–22/11: só o de 14/11 conta (o de 20/11 acaba a 23/11) → 1 → infração
  assert.equal(pares.length,1,JSON.stringify(pares.map(x=>x.det||x.tit)));
  assert.equal(pares[0].ini,Date.UTC(2026,10,9)/60000);
});
