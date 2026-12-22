// O motor de regras (motorRegras) tem de dar exatamente as mesmas infrações e alertas que o código antigo,
// em que cada lista fazia as suas contas. Compara com o index.html do commit b9c0b1a (antes do motor).
// Só dados SINTÉTICOS (condutor "TESTE").
import test from 'node:test';
import assert from 'node:assert/strict';
import {execSync} from 'node:child_process';
import {lerIndex} from './extrai.mjs';
import {corre} from './motor.mjs';

const SRC=lerIndex();
const ANTIGO=execSync('git show b9c0b1a:index.html',{cwd:new URL('..',import.meta.url),encoding:'utf8',maxBuffer:64<<20});
const T0=Date.UTC(2026,10,2,6)/60000;        // segunda, 02/11/2026 06:00 UTC

const R=n=>[[n,0]];
const longo=[[300,3],[45,0],[360,3],[135,2]];          // 14h: 11h de condução, 2 vezes mais de 4h30 seguidas
const normal=[[240,3],[45,0],[180,3],[75,2]];          // 9h
const p=[...normal,...R(2700)];                        // começa com um semanal regular
// semana 1: 7 turnos longos seguidos (> 144h sem semanal), descansos de 10h (reduzidos) e um de 8h
for(let i=0;i<7;i++){p.push(...longo,...R(i===2?480:600))}
p.pop();p.push(...R(1800));                            // semanal reduzido de 30h
// semana 2 e 3: turnos normais, um semanal regular de 45h, depois mais trabalho
for(let i=0;i<5;i++){p.push(...normal,...R(900))}
p.pop();p.push(...R(2700));
for(let i=0;i<6;i++){p.push(...longo,...R(600))}
// mais duas semanas e meia de turnos normais sem descanso semanal (falham as regras das duas semanas)
for(let i=0;i<18;i++)p.push(...normal,...R(900));
p.push(...normal);

const ordena=l=>l.map(x=>JSON.stringify(x)).sort();

test('Motor de regras: mesmas infrações e alertas que antes (cenário com muitas infrações)', ()=>{
  const DL=Math.floor(Date.now()/1000)-40*86400;      // última descarga há 40 dias (> 28)
  const novo=corre(SRC,p,T0,DL),velho=corre(ANTIGO,p,T0,DL);
  const tipos=new Set(novo.infracoes.map(x=>x.k));
  for(const k of ['cond','ext','sem','trab','m4','bis','cont','rep','red','comp','2sem','144','dl'])assert.ok(tipos.has(k),'o cenário tem de ter infração do tipo '+k);
  assert.deepEqual(novo.infracoes,velho.infracoes,'lista de infrações (mesma ordem)');
  assert.deepEqual(ordena(novo.alertas),ordena(velho.alertas),'alertas (podem mudar de ordem dentro do mesmo dia)');
});
test('Motor de regras: mesmas infrações e alertas que antes (semana tranquila)', ()=>{
  const q=[];for(let i=0;i<5;i++)q.push(...normal,...R(900));q.pop();
  const novo=corre(SRC,q,T0),velho=corre(ANTIGO,q,T0);
  assert.deepEqual(novo.infracoes,velho.infracoes);
  assert.deepEqual(ordena(novo.alertas),ordena(velho.alertas));
});
