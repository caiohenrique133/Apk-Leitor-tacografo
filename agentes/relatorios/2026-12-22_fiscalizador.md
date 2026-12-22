# Fiscalizador e Juiz — 22/12/2026 (terça: Agente Offline + Agente Técnico)

## Agente Offline (ramo `offline-2026-12-22`, juntado a `agentes-diario`)
Li o diff:
- `fonts/` e `vendor/` vêm da beta e são iguais aos da beta.
- `index.html` passou a usar `fonts/fonts.css` e `vendor/xlsx.bundle.js`.
- `sw.js` foi adaptado da beta, sem o aviso "Nova versão". A página vem da rede (no máximo 4 s) e, sem rede, vem da cache.
- O build recusa recursos externos e valida a lista `ASSETS`.

Não mexe em cálculos nem nas decisões do dono. Repeti o teste novo `tests/offline.cjs` no código antigo (`0a103a9`): **falha** ("a página não abre sem rede"). No código novo **passa**: abre sem rede, as 10 fontes carregam, `carregaXLSX` funciona, percorre as 14 abas e não faz pedidos externos.
**Aceite.** Fica por fazer a app Android a arrancar sem rede (`SiteLocal`), porque obriga a mexer nos workflows. A beta já tem tudo isto, por isso não foi nada para a beta.

## Agente Técnico (ramo `tecnico-2026-12-22`, juntado a `agentes-diario`)
Li o diff. Nas horas em que o cartão esteve inserido (`s.ins`), os dados do cartão prevalecem. O disco escrito à mão só preenche as outras horas. A parte do disco que choca com o cartão fica em `MANSOB` e dá um aviso LEVE (tipo `sobrep`) nos Alertas, nas Infrações e na aba Discos. Os dias só com disco ficam como estavam. Não contraria nenhuma decisão do dono: as horas do aviso estão em UTC do cartão.

O teste `tests/manual.test.mjs` falha antes e passa depois, segundo a saída que o agente colou. A queda de 104 para 103 infrações no teste do navegador não vem desta mudança: confirmei que o código de base `0a103a9` já dá 103.
**Aceite.**

Beta (`2b9f305`): verifiquei que assenta no `origin/beta` atual. O cenário novo **falha** com o `index.html` da beta de antes e **passa** com o novo. Resultado: 36 cenários, todos a passar, e o build corre. **Enviado para a beta.**

## Testes repetidos por mim (ramo `agentes-diario` depois de juntar)
```
node --test tests/*.test.mjs → # tests 30 · # pass 30 · # fail 0
tests/navegador.cjs          → separadores percorridos: 14 · disco: cond 10:30, aviso na aba e nos alertas · erros: nenhum (saída 0)
tests/offline.cjs            → abre_offline: true · 10 fontes · carregaXLSX: ok, 16060 B · abas_percorridas: 14 · pedidos_externos: nenhum · RESULTADO: OK
build                        → dist/ pronto · index.html 271 KB → 426 KB · cache tacografo-v5.1-offline-f744cca6a9 · 30 ficheiros em cache
beta (2b9f305): correr.py    → 36 cenários, 0 FALHA · Abas percorridas: 14, erros: nenhum
                build        → dist/ pronto · index.html 298 KB → 457 KB · cache tacografo-v5.3-978bef45c6
```
**Nenhum commit rejeitado.**

## Juiz
| Agente | Nota | Motivo |
|---|---|---|
| Offline | 8 | Resolveu a falha grave: sem o jsDelivr, o service worker não instalava nada. A web passou a funcionar 100 % offline. Reaproveitou a beta, com ficheiros conferidos por sha256. O teste automático falha antes e passa depois (o Fiscalizador confirmou), e o build ficou com proteções. Desconto: a app Android a arrancar sem rede ficou por fazer, e o teste offline não corre no CI. |
| Técnico | 8 | Fechou uma prioridade antiga de risco legal: os discos deixaram de apagar o cartão, e fica um aviso nos 3 sítios. Testes nos dois ramos, que falham antes e passam depois (confirmado). Correção levada para a beta. Desconto: o aviso não mostra a data quando passa a meia-noite, e o caso das entradas manuais feitas no próprio tacógrafo fica como pergunta. |

## Perguntas para o dono
1. **Entradas feitas no próprio tacógrafo:** às vezes o condutor indica no tacógrafo o que fez com o cartão fora. Nessas horas, o disco escrito à mão ainda pode tapar o que foi indicado, e não aparece aviso. Deve contar o que foi indicado no tacógrafo?
2. O aviso "disco sobre o cartão" deve contar no semáforo da Fiscalização, ou fica só como informação?
3. Quer uma nota no Excel, no CSV e no PDF quando parte de um dia escrito à mão foi ignorada?
4. **App Android sem rede no 1.º arranque** (`SiteLocal`, como na beta): para levar isto para `agentes-diario` é preciso mexer no workflow `android.yml`. Autoriza?
