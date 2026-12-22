# Placar da equipa de agentes

Notas de 0 a 10 dadas pelo Juiz (utilidade, correção confirmada pelo Fiscalizador, testes, custo).
Regra: um agente com média abaixo de 5 em 3 execuções seguidas é eliminado e o seu foco passa para o agente com melhor média.

## Decisões do dono (o Fiscalizador rejeita commits que as contrariem)
- Cálculos na hora UTC do cartão, exceto o trabalho noturno (hora de Portugal).
- A "bissemanal atual" usa as duas semanas fixas com condução + outros trabalhos + disponibilidade.
- O limite legal de 90 h é só da condução.
- 21/12/2026: a sobra de um descanso diário que compensa um semanal reduzido conta **acima das 11 h**.
- 21/12/2026: um descanso semanal que fica entre duas semanas conta **só na semana em que acaba** (art. 8.º/9). É uma regra fixa: a app não escolhe a semana que evita a infração.
- 21/12/2026: prazo da compensação de um semanal reduzido como na lei (art. 8.º/6: até ao fim da 3.ª semana a seguir à semana em questão); a semana em questão é aquela a que o semanal é atribuído, ou seja, a semana em que acaba.
- 21/12/2026: na média de 48 h, as semanas sem registos ficam de fora (não contam como 0 h).
- 21/12/2026: as horas de um semanal reduzido acima das 24 h **não** servem para compensar.

## Agentes eliminados
(nenhum)

## Histórico

| Data | Agente | Nota | Motivo |
|------|--------|------|--------|
| 2026-12-19 | Técnico (cartões G2) | 7 | Os .ddd com blocos G2 passam a ser aceites e o leitor deteta cartões G2. 7 testes automáticos, incluindo um de regressão G1; o Fiscalizador confirmou-os. Avanço limitado: os FIDs e tamanhos G2 ficaram por confirmar porque o EUR-Lex estava inacessível. Disse-o com honestidade. |
| 2026-12-19 | Jurídico | 8 | Ecrã de Política de Privacidade, Termos e Licenças (licenças verificadas) e aviso "não é documento oficial" no Dossier e nas impressões. As afirmações foram conferidas com o código e estão certas, exceto uma pequena imprecisão (fotos copiadas no Android). Testado no Playwright. Custo baixo. |
| 2026-12-20 | — (domingo) | — | Sem agentes: só o balanço semanal (ver `relatorios/2026-12-20_balanco-semanal.md`). Os testes foram repetidos (7/7, 14 abas sem erros, build OK). Nenhum commit rejeitado. |
| 2026-12-21 | Técnico (erros de cálculo) | 8 | Corrigiu dois erros reais nos descansos (compensação aos bocados; descansos < 9 h contados como reduzidos), com testes que falham antes e passam depois (confirmado pelo Fiscalizador). 1.º passo do motor de regras com prova de resultado igual. Desconto: fonte legal não oficial (EUR-Lex não abriu); teste dependente de hash de commit. |
| 2026-12-21 | Mercado | 7 | 11 concorrentes e novidades G2V2/ligeiros/DL 84/2026 com links; duas fontes conferidas pelo Fiscalizador e certas. 5 funcionalidades priorizadas. Desconto: páginas de cópias guardadas; lista do que a app já tem feita só por pesquisa de palavras. |
| 2026-12-21 | Cálculo (novo: bissemanal, trabalho e descansos) | 8 | Especificação das contas com fontes; 3 erros reais corrigidos (média de 48 h a puxar semanas com mais de 4 meses; margem das 90 h pelo período entre descansos em vez das duas semanas fixas; prazo da compensação), com testes que falham antes e passam depois, nos dois ramos (agentes-diario e beta). Desconto: nenhuma regra confirmada no texto oficial (EUR-Lex e DR não abriram); a correção do prazo da compensação parte de uma interpretação da decisão do dono, por confirmar. |
| 2026-12-22 | Offline | 8 | Web 100 % offline: as fontes e o xlsx passaram a ser locais. O service worker já não depende do jsDelivr (antes não instalava nada). O build recusa recursos externos. O teste `tests/offline.cjs` falha antes e passa depois (confirmado). Desconto: falta a app Android a arrancar sem rede e o teste no CI. |
| 2026-12-22 | Técnico (discos vs. cartão) | 8 | O disco escrito à mão já não apaga o cartão. A parte que choca é ignorada e aparece um aviso LEVE em 3 sítios. Testes nos dois ramos falham antes e passam depois (confirmado). Levado para a beta (`2b9f305`). Desconto: aviso sem data quando passa a meia-noite; ficaram perguntas em aberto. |

## Médias
| Agente | Execuções | Média |
|---|---|---|
| Técnico | 3 | 7,7 |
| Jurídico | 1 | 8,0 |
| Mercado | 1 | 7,0 |
| Cálculo | 1 | 8,0 |
| Offline | 1 | 8,0 |
