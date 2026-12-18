# 04 — Agente técnico e legislativo · Controle de Tacógrafo v5.1 → v5.2

Data: 18/12/2026 · Clone: `/home/claude/agentes/tecnico`, ramo `agente-tecnico` (commits só locais, sem push nem publicação).

## 1. Legislação em vigor (dezembro de 2026)

Coluna «Confirmado»: o que li numa fonte nesta sessão. O EUR-Lex e o Diário da República **não estavam acessíveis a partir deste ambiente** (o proxy recusou a ligação ou o limite de pedidos foi atingido). Usei cópias oficiais ou institucionais: legislation.gov.uk (versão UE de 20/08/2020), gibraltarlaws.gov.gi, o documento da UNECE que reproduz o Anexo IC, a Comissão Europeia, o IMT e escritórios de advogados.

| Diploma | O que regula | Estado / alterações recentes | Confirmado em (consultado a 18/12/2026) |
|---|---|---|---|
| Reg. (CE) 561/2006, alterado pelo Reg. (UE) 2020/1054 (Pacote Mobilidade I) | Condução, pausas e repousos | Em vigor (regras de 20/08/2020). 2 reduzidos seguidos no transporte internacional (art. 8.º/6 e 6-B), regresso a casa (8.º/8a), pausa no veículo em movimento em tripulação (7.º), ferry/comboio com semanal regular se a viagem durar ≥ 8h (9.º/1), +1h/+2h para chegar a casa (12.º), derrogação dos 12 dias para autocarros (8.º/6a). Desde 01/07/2026 aplica-se também a ligeiros > 2,5 t em transporte internacional | [legislation.gov.uk — versão de 20/08/2020](https://legislation.gov.uk/eur/2006/561/2020-08-20/data.pdf) · [Comissão Europeia, tempos de condução](https://transport.ec.europa.eu/transport-modes/road/mobility-package-i/driving-rest-times_en) (refere o acórdão do TJUE de 04/10/2024, C-541/20 a C-555/20) |
| Reg. (UE) 165/2014 | Tacógrafos (uso do cartão, entradas manuais, símbolo do país, passagem de fronteira) | Em vigor. Registo manual da passagem de fronteira desde 02/02/2022 nos tacógrafos digitais | [Comissão Europeia](https://transport.ec.europa.eu/transport-modes/road/mobility-package-i/driving-rest-times_en) · [IMT](https://www.imt-ip.pt/rodoviario/infraestruturas-rodoviarias/regulamentacao-em-materia-social/) |
| Reg. Execução (UE) 2016/799, Anexo IC (alterado pelo Reg. 2021/1228, tacógrafo inteligente v2) | Especificação técnica: cartões G1/G2, AID, EF, formato da descarga | AID G1 `FF 54 41 43 48 4F` e G2 `FF 53 4D 52 44 54` (TCS_37). EF G2: 0501–0530, com 0525 (identificação V2), 0528 (fronteiras), 0529 (cargas e descargas), 0530 (tipo de carga). No ficheiro de descarga, apêndice 00/01 = G1 e 02/03 = G2 (DDP_041) | [Anexo IC, Apêndice 2 (gibraltarlaws)](https://gibraltarlaws.gov.gi/legislations/commission-implementing-regulation-eu-2016799-annex-ic-appendix-2-8497) · [UNECE ECE/TRANS/SC.1/GE.21/2018/1/Rev.1](https://indico.un.org/event/1000534/attachments/6257/16819/English.pdf) (estrutura dos EF, tamanhos e formato de descarga). **O texto do 2021/1228 no EUR-Lex não foi lido** |
| Prazos do tacógrafo inteligente v2 | Substituição em veículos no transporte internacional | Analógicos e digitais até 31/12/2024; inteligente v1 até 18/08/2025; ligeiros > 2,5 t desde 01/07/2026 | [Comissão Europeia, 19/08/2025](https://transport.ec.europa.eu/news-events/news/stronger-and-more-unified-enforcement-eu-rules-international-road-transport-smart-tachograph-2025-08-19_en) |
| Reg. (UE) 581/2010 | Prazos de descarga | Cartão de condutor: 28 dias; unidade do veículo: 90 dias (art. 1.º) | [IHK Stuttgart](https://www.ihk.de/stuttgart/branchen/verkehrswirtschaft/sozialvorschriften-beschaeftigung/sozialvorschriften/auslesen-von-fahrerkarten-682606) |
| Reg. (UE) 2016/403 (alterado pelo 2022/694) | Classificação europeia das infrações (MSI/VSI/SI) | Inclui as linhas novas: tripulação (9h/30h), «sem compensação de 2 reduzidos seguidos» (VSI), semanal regular no veículo, regresso a casa | [legislation.gov.uk, Reg. 2016/403](https://www.legislation.gov.uk/eur/2016/403/data.html) (versão britânica; **não confirmei a versão consolidada da UE**) |
| Diretiva 2002/15/CE | Tempo de trabalho dos trabalhadores móveis | 60h por semana, média de 48h, intervalos (art. 5.º), trabalho noturno (art. 7.º) | [IMT](https://www.imt-ip.pt/rodoviario/infraestruturas-rodoviarias/regulamentacao-em-materia-social/) |
| **DL 84/2026, de 13/04 (DR n.º 71/2026, Série I)** | Regime único português: tempo de trabalho, tacógrafo, destacamento e contraordenações | Em vigor desde **12/07/2026**. Revoga o DL 44 422/1962, o **DL 237/2007**, o DL 169/2009, a **Lei 27/2010**, o DL 117/2012, o DL 43/2023, a Portaria 44/2012 e o Despacho 6304/2011. Mantém a Portaria 222/2008 (isenções) e a Portaria 7/2022. 60h por semana, média de 48h em 4 meses (até 6 com IRCT). Trabalho entre as 0h e as 5h → máx. 10h em 24h. Intervalos: 30 min com 6–9h de trabalho e 45 min com mais de 9h, nunca mais de 6h seguidas, frações de ≥ 15 min. Contraordenações leves, graves, muito graves e de **máxima gravidade** (nova). Agravamento de 20% a partir de 13h30 (ou 15h) de condução diária, 70h semanais ou 112h30 bissemanais | [IMT (lista de revogações)](https://www.imt-ip.pt/rodoviario/infraestruturas-rodoviarias/regulamentacao-em-materia-social/) · [Cuatrecasas](https://www.cuatrecasas.com/pt/portugal/laboral-1/art/novo-regime-materia-social-transporte-rodoviario) · [Fieldfisher](https://www.fieldfisher.com/pt-pt/locations/portugal/insights/organizacao-do-tempo-de-trabalho-dos-trabalhadores) · [APCMC](https://apcmc.pt/legislacao/novo-regime-de-organizacao-do-tempo-de-trabalho-dos-motoristas-e-trabalhadores-moveis/) |

**Por confirmar:**
- No DL 84/2026 não consegui ler os **números dos artigos** nem os **valores das coimas**. A app cita «art. 21.º» (60h/48h) e «art. 39.º, n.º 2» (agravamento). Não alterei essas citações porque não as consegui confirmar nem desmentir.
- A gravidade portuguesa de cada infração na app (MÁXIMA, MUITO GRAVE, GRAVE, LEVE) **não foi verificada** contra o DL 84/2026. É preciso o texto do DR.
- A classificação europeia (2016/403) é outra escala. Serve de referência, não substitui a portuguesa.

## 2. O que mudou e o que a app não cobria

| Tema | Antes (v5.1) | Agora (v5.2) |
|---|---|---|
| Cartões G2 (AID `FF 53 4D 52 44 54`, EF 0524/0528/0529) | Só lia a aplicação G1. O `.ddd` ignorava os blocos com apêndice 02 | Lê as duas aplicações, ao carregar ficheiros e no leitor USB. Fronteiras e cargas/descargas aparecem na aba Destinos |
| Fronteiras automáticas (G2v2) | — | Lidas e mostradas. Ainda não são usadas para validar o símbolo do país |
| Condução fora de âmbito (OUT, EF 0522) | Contava como condução → falsas infrações | Passa a «outros trabalhos»: conta no tempo de trabalho, não nos limites de condução |
| Ferry/comboio (art. 9.º) | As manobras de embarque/desembarque partiam o descanso | Até 2 interrupções e 60 min no total, num descanso de ≥ 11h, ficam dentro do descanso |
| Tripulação múltipla (8.º/5 e 7.º) | Aplicava a regra das 24h → falsas infrações MUITO GRAVES | 9h dentro de 30h. A disponibilidade ≥ 45 min na ranhura do ajudante, em tripulação, conta como pausa |
| 2 semanais reduzidos seguidos (8.º/6 e 6-B) | Não detetava (falso negativo) e não conhecia a exceção internacional | Deteta. Aplica a exceção: fora do país, 4 semanais em 4 semanas (2 regulares) e compensação antes do semanal seguinte |
| Intervalos de 6h (Diretiva 2002/15, art. 5.º / DL 84/2026) | Não existia | Nova regra «Intervalos (6 h)», gravidade LEVE (a confirmar) |
| Trabalho noturno | Citava o DL 237/2007 (revogado) | Cita o DL 84/2026 e a Diretiva 2002/15/CE, art. 7.º |
| Regresso a casa (8.º/8a), +1h/+2h para chegar a casa (12.º), 12 dias dos autocarros (8.º/6a), semanal regular no veículo (8.º/8) | Não cobertos | **Continuam por cobrir** (ver §5) |

## 3. Erros encontrados e corrigidos

Todos os casos são `.ddd` sintéticos gerados por `tools/testes/gerador.js` e lidos com `parseDDD` → `RAW` → `rebuild()` no Chromium headless. «Antes» é a saída real dos mesmos testes contra o commit `f029fd4` (v5.1). «Depois» é a saída contra `HEAD`.

### Falsos positivos (infrações que não o são)

1. **Tripulação múltipla tratada como condutor único.**
   - Entrada: turno 04:00–24:00 com o bit de tripulação, 9h de condução (4h30 + 4h30, com 4h30 de disponibilidade como ajudante pelo meio); descanso 00:00–09:00.
   - Antes: `"rep" MUITO_GRAVE "Período de descanso iniciado muito tarde 4:00/9:00"` + `"cont" GRAVE "Condução 9:00 (4:30)"` + descanso `INSUFICIENTE`, contado como reduzido.
   - Depois: sem infrações. Descanso `DIÁRIO REGULAR` com a marca TRIPULAÇÃO · 9h EM 30h, `red=0`.
   - Controlo: o mesmo turno sem o bit de tripulação continua a dar `rep` e `cont`.
2. **Condução OUT contada como condução.**
   - Entrada: OUT 06:00–18:30 com 12h de condução.
   - Antes: `"cond" MUITO_GRAVE "Condução 12:00 (10:00)"` e 2× `"cont"`.
   - Depois: sem infrações. A linha fica com `cond 0:00`, `ot 12:00`.
   - Controlo: com OUT só 06:00–08:00 → 6:15 de condução e 2:00 de outros trabalhos.
3. **Ferry/comboio partia o descanso.**
   - Entrada: fim do turno às 15:00, 20 min de embarque às 18:00, 20 min de desembarque às 04:00, início às 07:00, marca de ferry.
   - Antes: turno `06:00–18:20`, seguido de outro a começar às `04:00`.
   - Depois: turnos `06:00–15:00` e `07:00–10:00`. Descanso `DIÁRIO REGULAR`.
   - Com uma só interrupção de 50 min: antes `9:10`, depois `12:10`. Com 70 min continua a não juntar.
4. **Média de 4 meses usava as últimas 17 linhas da tabela, não 17 semanas de calendário.** As semanas sem atividade não existem em `WEEKS`, por isso semanas de há meses entravam na média.
   - Entrada: 10 semanas de 60h, 20 semanas sem nada, 5 semanas de 42h30.
   - Antes: média `54:10`, com 5 infrações «Média > 48h» nas semanas recentes.
   - Depois: `42:30`, sem infrações recentes.
5. **Compensação com o prazo ainda a decorrer aparecia como infração.**
   - Entrada: semanal reduzido a 07/11, com dados só até 11/11.
   - Antes: `"comp" GRAVE "COMPENSAR 7:00 ATÉ 29/11/2026"`.
   - Depois: sem infração; fica um aviso LEVE «(prazo a decorrer)» nos alertas.

### Falsos negativos (infrações que não eram detetadas)

6. **Semanal iniciado depois das 144h sem semanal seguinte nos dados.**
   - Entrada: 7 dias seguidos de trabalho (02–08/11) depois do semanal de 30/10–02/11.
   - Antes: `[]`.
   - Depois: 1 × `"144"` MUITO GRAVE.
   - Controlo: dados a acabar a meio da semana não dão infração.
7. **Dois semanais reduzidos seguidos.** O par de semanas contava o semanal regular que acabava na segunda-feira às 07:00.
   - Entrada: semanais de 38h em 17/10 e 24/10, gozados em Portugal.
   - Antes: `[]`.
   - Depois: 1 × `"2red"` GRAVE.
   - Com os mesmos descansos em Espanha (exceção internacional cumprida): sem infração.
   - Controlo: semanais alternados reduzido/regular não dão infração.
8. **Compensação repartida por vários descansos.** A lei exige «de uma só vez», junta a outro descanso.
   - Entrada: semanal de 38h e, a seguir, só descansos diários de 13h e semanais de 45h certos.
   - Antes: `COMPENSADO`.
   - Depois: `COMPENSAR 7:00 ATÉ …` e 1 × `"comp"`.
9. **Intervalos de 6h (DL 84/2026 / Diretiva art. 5.º).**
   - Entrada: 7h seguidas de outros trabalhos.
   - Antes: `[]`.
   - Depois: 1 × `"interv"`.
   - Controlo: 8h de trabalho com 2 intervalos de 15 min não dão infração.

### Outros

10. **A aba Descansos rebentava** com um só turno no período. Isto também acontece com o filtro de semana: antes, `descansos: Cannot read properties of undefined (reading 'dur')`. Agora mostra uma mensagem.
11. **Referências legais desatualizadas:**
    - Trabalho noturno: `DL 237/2007, art. 6.º/5` passa a `DL 84/2026 (trabalho noturno) · Diretiva 2002/15/CE, art. 7.º`.
    - Descarga de 28 dias: passa a citar o `Reg. (UE) 581/2010, art. 1.º`.
12. **Deteção da geração:** a app lia o 1.º byte do EF 0501, que é o **tipo** de cartão. Agora a geração vem da presença de blocos G2. O campo não era usado no cálculo; o impacto era nulo até agora.

### Resultado final (`python3 tools/testes/correr.py`, colado)

```
PASSA semana normal sem infrações
PASSA pausa 15+30 (ordem certa) é válida
PASSA pausa 30+15 (ordem errada) não é válida
PASSA descanso diário de 8h é infração
PASSA descanso fracionado 3h+9h conta como regular
PASSA 3 extensões a 10h na mesma semana
PASSA turno de domingo para segunda repartido pelas semanas
PASSA 7 dias seguidos: semanal iniciado depois de 144h
PASSA trabalho noturno > 10h: referência legal em vigor
PASSA tripulação múltipla: 9h de descanso dentro de 30h é legal
PASSA condução fora de âmbito (OUT) não conta como condução
PASSA 2 semanais reduzidos seguidos fora do país (transporte internacional) — art. 8.º/6
PASSA 2 semanais reduzidos seguidos em Portugal continuam a ser infração
PASSA mais de 6h de trabalho sem intervalo (DL 84/2026 / Diretiva 2002/15/CE art. 5.º)
PASSA intervalo de 30 min em 2×15 com 8h de trabalho é válido
PASSA travessia de ferry: descanso interrompido 2 vezes (≤ 1h) não parte o descanso — art. 9.º
PASSA cartão G2: locais, fronteiras e cargas lidos do bloco 2.ª geração
PASSA cartão G1: geração 1 (o 1.º byte de 0x0501 é o tipo de cartão, não a geração)
PASSA sem tripulação: o mesmo turno de 20h com 9h de descanso é infração
PASSA semanais alternados reduzido/regular não dão infração
PASSA ferry com interrupção de mais de 1h: o descanso não se junta
PASSA ferry com uma interrupção de 50 min: legal (art. 9.º)
PASSA OUT só afeta a condução dentro do período OUT
PASSA semanal começa a tempo (≤ 144h) com dados a acabar a meio da semana
PASSA média de 4 meses só com as semanas dos últimos 4 meses (17 semanas de calendário)
PASSA compensação de semanal reduzido tem de ser gozada de uma só vez
PASSA compensação com o prazo ainda a decorrer não é infração
PASSA leitor: cartão G2 simulado — lê a aplicação G1 e a G2 (AID FF 53 4D 52 44 54)
PASSA leitor: cartão G1 simulado continua a funcionar (sem aplicação G2)
Abas percorridas: 14, erros: nenhum
```

29/29 cenários passam com `index.html` e também com a versão compilada (`RAIZ=dist`, depois de `node tools/build.mjs`). Contra a v5.1 corri os 27 cenários do motor e falharam 13. Os 2 cenários do leitor foram escritos depois e não foram corridos contra a v5.1.

## 4. Suporte G2

**Ficheiros `.ddd`.** `parseDDD` separa os blocos por apêndice (00 = G1, 02 = G2) e lê:
- locais G2 (21 bytes, com posição GNSS);
- veículos G2 (48 bytes, com VIN);
- condições específicas G1 (56×5 bytes) e G2 (ponteiro + 5 bytes);
- posições GNSS (0524, 18 bytes);
- fronteiras (0528, 17 bytes);
- cargas e descargas (0529, 20 bytes).

As coordenadas estão em ±GGMM.M×10 (7FFFFF = desconhecida). As atividades, os eventos e a identificação vêm da G1 e, se faltarem, da G2.

**Leitor USB.** Depois da G1, faz `SELECT` do AID G2 e lê os EF G2 pela ordem do DDP_035. Grava-os com os apêndices 02/03. A assinatura G2 é pedida com Le=00 (ECDSA). Num cartão G1 o `SELECT` falha e a leitura continua como antes.

**Testado** com um cartão simulado (APDU falsos), **não com um cartão real**.

Riscos a verificar num cartão G2 real:
- tamanho da resposta da assinatura ECDSA;
- `READ BINARY` no fim do ficheiro: o código aceita 6282, 6B00 e 6Cxx.

A ordem dos últimos 3 contadores do EF 0501 G2 não ficou confirmada. Por isso o 0522, o 0523, o 0524 e os EF V2 são lidos «até ao fim», sem tamanho calculado.

## 5. O que ficou por fazer

- **Texto oficial do DL 84/2026** (DR n.º 71/2026): confirmar os números dos artigos (21.º, 39.º), a gravidade de cada infração e as coimas, incluindo a nova «máxima gravidade». Depois, alinhar `GRAU` e os rótulos `lb`.
- **Regresso a casa (art. 8.º/8a):** precisa de saber onde fica a casa ou a sede. Proposta: um campo na aba Conta e a verificação com os locais e as fronteiras G2.
- **Art. 12.º (+1h/+2h para chegar a casa):** depende de uma anotação manual do condutor. Proposta: uma marca por dia que suspende a infração de condução diária ou semanal até 1h ou 2h e exige compensação.
- **Art. 8.º/6a (12 dias, autocarros)** e **semanal regular no veículo (8.º/8):** não detetáveis só com os dados do cartão.
- **Ferry com semanal regular:** só é permitido se a viagem durar ≥ 8h e houver cabina. A app não verifica a duração da viagem.
- **Ferry G2:** a marca de fim (tipo 4) é lida mas não é usada. O bloco é detetado a partir da marca de início.
- **Validar o símbolo do país** com as fronteiras automáticas G2 e verificar a entrada manual da fronteira (165/2014, art. 34.º/7) nos tacógrafos sem G2v2.
- **País de estabelecimento:** usa `S.paisSede`, ou o país emissor do cartão, ou Portugal. Ainda não há campo na Conta para o mudar.
- **Interpretações a validar com um jurista:**
  - O descanso de 9h em tripulação não conta como reduzido. Lê o 8.º/5 como derrogação do 8.º/2.
  - Um descanso de 24–45h que não seja necessário como semanal é tratado como diário longo na regra dos 2 reduzidos seguidos.
  - A disponibilidade não interrompe nem soma nas 6h de trabalho seguido.
- **Contas de semanas com ausências na média de 4 meses:** confirmar o tratamento de férias e baixas no DL 84/2026.

## 6. Como manter a app atualizada com a lei

**Fontes a vigiar** (alerta por RSS ou e-mail, ou uma visita mensal):
1. Diário da República (1.ª série): pesquisar «transporte rodoviário», «tacógrafo» e «trabalhadores móveis». Alterações ao DL 84/2026 e a nova portaria que substitua a 222/2008 e a 7/2022.
2. EUR-Lex: versões consolidadas do 561/2006, do 165/2014, do 2016/799 e do 2016/403 (o separador «Todas as versões» mostra a data da última consolidação). Pesquisar também «implementing regulation tachograph».
3. Comissão Europeia, DG MOVE: Q&A e notas de aplicação do Pacote Mobilidade e notícias do tacógrafo inteligente. Já houve prazos em 2024, 2025 e 2026.
4. IMT (página «Regulamentação em matéria social») e ACT (FAQ dos tempos de trabalho).
5. TJUE: acórdãos sobre o 561/2006, como o de 04/10/2024.
6. JRC (dtc.jrc.ec.europa.eu): códigos de país e estado dos cartões.

**Lista mensal (1.ª segunda-feira do mês):**
- [ ] Ver as fontes 1–5 e anotar as alterações em `tools/testes/LEGISLACAO.md` (a criar): diploma, data, artigo e impacto.
- [ ] Para cada alteração: escrever primeiro um cenário em `tools/testes/cenarios.js` com o resultado que a lei exige (tem de falhar) e só depois mudar `index.html`.
- [ ] Correr `python3 tools/testes/correr.py`: tudo PASSA e as 14 abas sem erros.
- [ ] Correr `npm ci --prefix tools && node tools/build.mjs` e testar `dist/` com `RAIZ=$PWD/dist python3 tools/testes/correr.py`.
- [ ] Rever as referências `lb:` (`grep -n "lb:'" index.html`): nenhum diploma revogado.
- [ ] Subir a versão (barra lateral, `CACHE` no `sw.js`, README) e registar no changelog.
- [ ] De 6 em 6 meses: testar com um `.ddd` real de cartão G1 e G2 (anonimizado) e comparar com um programa de análise de referência.

## 7. Commits (ramo `agente-tecnico`)

```
d473e26 Fiscalização: referência do prazo de descarga
c7c76fb Descarga do cartão: prazo de 28 dias citado no Reg. (UE) 581/2010
949616a v5.2: versão na barra lateral, cache do service worker e README
ec560b6 Leitor: cartões G2 (aplicação FF 53 4D 52 44 54, EF 0501–0530 com apêndices 02/03), …
68fa76c Correções: média de 4 meses limitada a 17 semanas de calendário; compensação «de uma só vez»; prazo a decorrer …
7988e77 Motor de cálculo: tripulação, OUT, ferry/comboio, 144h sem semanal, 2 semanais reduzidos seguidos, intervalos de 6h, …
```

Ficheiros:
- `index.html`
- `sw.js`
- `README.md`
- `tools/testes/gerador.js` (gerador de `.ddd` G1/G2)
- `tools/testes/cenarios.js` (29 cenários)
- `tools/testes/correr.py` (servidor, Chromium e abas)

`node tools/build.mjs` corre sem erros: `dist/ pronto · index.html 273 KB → 431 KB`.
