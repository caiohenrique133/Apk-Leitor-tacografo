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
