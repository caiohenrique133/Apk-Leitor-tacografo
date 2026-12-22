# Fiscalizador e Juiz — segunda-feira, 21/12/2026

Agentes do dia: **Agente Técnico** (erros de cálculo) e **Agente de Mercado** (concorrentes e novidades).
O ramo `agentes-diario` já estava em dia com `main` (f029fd4): não houve nada para juntar de `main`.

## Fiscalizador

### Agente Técnico (`tecnico-2026-12-21`, 5 commits)
Li os diffs dos dois commits de correção:
- `a6ec0af`: a compensação de um semanal reduzido passa a ter de vir **de uma só vez**, de um único descanso com excedente suficiente. Antes somava bocados de vários descansos (8 h + 8 h davam "COMPENSADO"). Está de acordo com o art. 8.º/6 do Reg. (CE) 561/2006 ("de uma só vez") e com o art. 8.º/7 (colada a outro descanso de pelo menos 9 h).
- `b9c0b1a`: um descanso de menos de 9 h deixa de contar como "reduzido" para o máximo de 3 (art. 8.º/4). Está de acordo com o art. 4.º g): reduzido é de 9 h a menos de 11 h. O descanso de menos de 9 h continua a dar a sua infração própria.
- `4eabd2f` (motor de regras): `motorRegras()` decide 13 regras, com limites em `LIM` e citações em `REGRA_LB`. Confirmei que **não mexe nas decisões do dono**: o limite de 90 h continua a usar só `w.cond2` (condução); a bissemanal atual e a hora UTC não foram tocadas. O `LIMB` retirado de `buildAlerts()` não era usado nessa função (continua usado em `rebuild()` e no ecrã da bissemanal).
- `e22dd1f`: `tests/navegador.cjs` aceita `PORT` e corre também com 3 semanas de dados sintéticos.

**Controlo (repetido por mim):** os testes novos de `tests/regras.test.mjs`, corridos contra o `index.html` de antes (414b328):
```
not ok 1 - Compensação: dois bocados de 8h não compensam 15h em falta (tem de ser de uma só vez)
ok 2 - Compensação: um semanal de 60h (15h a mais) compensa de uma só vez
ok 3 - Compensação: o mesmo descanso longo pode compensar dois semanais reduzidos se chegar para os dois
not ok 4 - Reduzidos: um descanso de menos de 9h não conta como «reduzido» (máx. 3 entre semanais)
ok 5 - Reduzidos: o 4.º reduzido a sério continua a dar infração
ok 6 - Reduzidos: o semanal volta a pôr a contagem a zero
# pass 4
# fail 2
```
Os dois testes que provam os erros falham antes e passam depois. Certo.

Reparo: a fonte legal não foi o EUR-Lex (não abriu), mas uma cópia consolidada da ANTRAM, que não é oficial. O texto que o agente cita está certo; mesmo assim, deve ser confirmado no EUR-Lex quando abrir.
Reparo: `tests/motor.test.mjs` usa `git show b9c0b1a:index.html`. Se o pull request for juntado com "squash", este commit continua no ramo e o teste funciona; se o histórico for reescrito, o teste parte.

### Agente de Mercado (`mercado-2026-12-21`, 1 commit)
Só relatório, sem código (como pedido). Abri duas das fontes citadas:
- Tachogram (https://tachogram.com/en/app): os preços (3,99 / 3,29 / 2,99 € por mês), os 14 dias grátis e o "tempo de condução restante" **batem certo**.
- Cuatrecasas sobre o DL 84/2026 (https://www.cuatrecasas.com/pt/portugal/laboral-1/art/novo-regime-materia-social-transporte-rodoviario): a entrada em vigor a 12/07/2026, as 60 h por semana, a média de 48 h e o limite de 10 h no trabalho noturno **batem certo**. A página diz só que "foram revogados os regimes avulsos", sem os listar, tal como o agente escreveu.

### Testes repetidos no ramo `agentes-diario` depois de juntar os dois ramos
```
node --test tests/*.test.mjs   → # tests 15 · # pass 15 · # fail 0
tests/navegador.cjs (porta 8123):
  separadores percorridos: 14 | parseDDD G2 no navegador: {"gen":2,"ign":[1315],"AID_G2":"ff 53 4d 52 44 54"}
  com dados sintéticos: {"turnos":20,"infracoes":104,"tipos":"144,2sem,bis,comp,cond,cont,ext,m4,noite,red,rep,sem,trab","alertas":116}
  erros: nenhum   (saída 0)
npm ci --prefix tools && node tools/build.mjs → dist/ pronto · index.html 267 KB → 423 KB (saída 0)
```
A app voltou a tentar abrir `cdn.jsdelivr.net` (bloqueado neste ambiente). Não dá erro, mas continua a depender de um CDN: é trabalho para o Agente Offline (terça).

**Nenhum commit rejeitado.**

## Juiz
| Agente | Nota | Motivo |
|---|---|---|
| Técnico | 8 | Dois erros reais corrigidos (compensação aos bocados; descansos < 9 h contados como reduzidos), com testes que falham antes e passam depois. 1.º passo do motor de regras com prova de que o resultado é igual. Desconto: fonte legal não oficial (EUR-Lex não abriu) e teste dependente de um hash de commit. |
| Mercado | 7 | Tabela útil de 11 concorrentes e novidades G2V2/ligeiros/DL 84/2026 com links; as duas fontes conferidas estão certas. 5 funcionalidades priorizadas. Desconto: várias páginas vieram de cópias guardadas e a lista do que a app já tem foi feita só por pesquisa de palavras. |

## Perguntas para o dono
1. A sobra de um descanso diário que pode compensar um semanal reduzido conta acima de 11 h (como hoje) ou acima de 9 h?
2. Um descanso semanal que fica entre duas semanas conta hoje nos dois pares de semanas; o art. 8.º/9 diz "mas não em ambas". Qual das semanas deve ficar com ele?
3. Das funcionalidades sugeridas pelo Mercado, qual quer primeiro? A sugestão n.º 1 é o "tempo de condução restante" (hoje, semana, duas semanas).

## Respostas do dono (21/12/2026)
1. A sobra conta acima das 11 h: é o que a app já faz, não houve nada a mudar.
2. O semanal entre duas semanas conta só na semana em que acaba. Aplicado em `paresSemanais()`, com o teste 16 de `tests/regras.test.mjs`. O teste falha com o código de antes e passa com o novo. Depois da mudança: 16 de 16 testes passam, 14 abas sem erros e o build corre.
3. A funcionalidade a fazer primeiro ficou por decidir.

## Pendente
- Confirmar no EUR-Lex o texto do art. 8.º/6 e 8.º/7.
- Trazer para o motor de regras os avisos LEVE, as regras de `infNovas()` e o checklist de `fisc()`.
- Citações ao DL 237/2007 no trabalho noturno (`infNovas()` e comentário de `NOITE_LEGAL`): para o Agente de Legislação (quinta).

## Agente de Cálculo (novo, pedido pelo dono a 21/12/2026)
Ramos `calculo-2026-12-21` (juntado a `agentes-diario`) e `calculo-beta-2026-12-21` (levado para `beta`). Li os diffs:
- `595e93c`: média de 48 h só com as semanas de calendário dos últimos 4 meses (Diretiva 2002/15/CE, art. 4.º a). Certo.
- `1ed2305` / `9ae4d44` (beta): a «Margem até 90h», a barra das 90 h e as colunas do Excel passam a usar a condução nas duas semanas fixas (art. 6.º/3) em vez do período entre descansos de 45 h. O período entre descansos fica no ecrã, marcado como informativo. Está de acordo com as decisões 2 e 3 do dono; a «bissemanal atual» (Cond+OT+Disp) não mudou.
- `08cad01` / `defa8cd` (beta): o prazo da compensação conta a partir da semana em que o semanal reduzido acaba. É uma extensão da decisão 6 do dono: aceite, mas fica como pergunta.
- Na beta, um cenário antigo de compensação só ganhou mais uma semana de dados (o prazo mudou); continua a provar a mesma regra.

Testes repetidos por mim depois de juntar:
```
agentes-diario: node --test → # tests 25 · # pass 25 · # fail 0
                navegador   → separadores percorridos: 14 · erros: nenhum (saída 0)
                build       → dist/ pronto · index.html 269 KB → 423 KB (saída 0)
beta:           correr.py   → 33 PASSA, 0 FALHA · Abas percorridas: 14, erros: nenhum
                build       → dist/ pronto · index.html 284 KB → 439 KB (saída 0)
```
Nenhum commit rejeitado. Nota do Juiz: **8** (ver placar).

Perguntas do Agente de Cálculo para o dono: (1) manter a regra fixa da decisão 6 ou deixar a app escolher a semana que evita a infração «2 semanais em 2 semanas»; (2) a decisão 6 vale também para o prazo da compensação?; (3) na média de 48 h, uma semana sem registos conta 0 h ou fica de fora, e a janela é móvel (17 semanas) ou por períodos fixos de 4 meses?; (4) a parte de um semanal reduzido acima de 24 h pode servir para compensar?
