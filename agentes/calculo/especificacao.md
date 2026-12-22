# Especificação de cálculo — tempos de condução, trabalho e descanso

Agente de Cálculo · 21/12/2026 · ramo `calculo-2026-12-21`

Este documento diz **como a app tem de fazer as contas**, regra a regra. Cada regra tem a fonte que li e o estado da
confirmação. Não é um parecer jurídico.

## Fontes que abri (e as que não abriram)

| # | Fonte | Estado |
|---|---|---|
| F1 | Reg. (CE) 561/2006 consolidado, cópia da ANTRAM (inclui Reg. 165/2014, 1073/2009 e 2020/1054; cabeçalho de 17/09/2020): https://antram.pt/attachments/upload/Legisla%C3%A7%C3%A3o%20-%20base/REGULAMENTO%20561%20com%20altera%C3%A7%C3%B5es.pdf | Abriu. **Não é a fonte oficial.** A ferramenta de leitura só devolve resumos e citações curtas (≤ 125 caracteres), por isso os artigos abaixo estão em paráfrase. |
| F2 | Comissão Europeia, Q&A do Pacote Mobilidade I (tempos de condução e descanso): https://transport.ec.europa.eu/transport-modes/road/mobility-package-i/driving-rest-times_en | Abriu (cópia guardada de 26/10/2026). Não vincula; só o Tribunal de Justiça interpreta. |
| F3 | Comissão Europeia, lista das notas de orientação: https://transport.ec.europa.eu/transport-modes/road/social-provisions/driving-time-and-rest-periods/guidance-notes-implementation-community-rules-driving-times-and-rest-periods-professional-drivers_en | Abriu (cópia de 11/10/2026). Só a lista; as notas não falam da bissemanal nem da compensação. |
| F4 | Diretiva 2002/15/CE, JO L 80 de 23/03/2002, versão **espanhola** alojada no BOE: https://www.boe.es/doue/2002/080/L00035-00039.pdf | Abriu. É o Jornal Oficial, mas noutra língua e não no EUR-Lex. |
| F5 | Cuatrecasas sobre o DL 84/2026: https://www.cuatrecasas.com/pt/portugal/laboral-1/art/novo-regime-materia-social-transporte-rodoviario | Abriu. Resumo, **não é o texto oficial**. Sem números de artigos. |
| F6 | Fieldfisher sobre o DL 84/2026: https://www.fieldfisher.com/pt-pt/locations/portugal/insights/organizacao-do-tempo-de-trabalho-dos-trabalhadores | Abriu. Resumo, **não é o texto oficial**. Sem números de artigos. |
| F7 | informador.pt (cabeçalho do DL 84/2026, DR n.º 71/2026, série I, 13/04/2026): https://informador.pt/legislacao/diploma/regime-do-tempo-de-trabalho-dos-trabalhadores-moveis-em-atividades-de-transporte-rodoviario/ | Abriu, mas só tem o sumário e o link do PDF oficial. |
| — | EUR-Lex, Reg. 561/2006 consolidado (CELEX 02006R0561-20240522) e página ELI | **Não abriu**: limite de pedidos do serviço de leitura (3 tentativas); pelo terminal, o proxy recusa o domínio (HTTP 403). |
| — | Diretiva 2002/15/CE no EUR-Lex | Não tentei depois das falhas acima; usei F4. |
| — | DL 84/2026, PDF oficial (files.diariodarepublica.pt/1s/2026/04/07100/0000200037.pdf) | **Não abriu**: o pedido de permissão para o endereço ficou sem resposta. |
| — | DL 84/2026, página diariodarepublica.pt/dr/detalhe/decreto-lei/84-2026-1084345987 | Abriu, mas sem texto (a página precisa de JavaScript). |
| — | Nota de orientação n.º 7 da Comissão («each period of 24 hours») | **Não abriu**: pedido de permissão sem resposta. |

**Consequência:** nenhuma regra ficou confirmada no texto oficial em português no EUR-Lex ou no Diário da República.
As regras do Reg. 561/2006 estão confirmadas numa cópia consolidada não oficial (F1) e algumas na Q&A da Comissão (F2).
As da Diretiva 2002/15/CE estão no Jornal Oficial em espanhol (F4). As do DL 84/2026 estão **só em resumos** (F5, F6).

## Convenções gerais (decisões do dono)

- Horas: **UTC do cartão** (`L()` devolve UTC). Exceção: trabalho noturno, em hora legal de Portugal continental.
- Semana: **segunda 00:00 a domingo 24:00** (F1 art. 4.º i); F4 art. 3.º g) diz o mesmo para a Diretiva).
- Atividades: 0 descanso/pausa, 1 disponibilidade, 2 outros trabalhos, 3 condução.
- Turno = atividade entre dois descansos de ≥ 7 h seguidas (`REST_TH`). É uma escolha da app para separar dias,
  não uma regra legal.

## Regras

### 1. Bissemanal legal (90 h)
- **Regra:** em duas semanas seguidas, a condução não pode passar de 90 h.
- **Fórmula:** para cada semana S com a semana anterior S−1 (fixas, seg–dom): `cond2(S) = cond(S−1) + cond(S)`.
  Só entra **condução** (decisão 3). Infração se `cond2 > 90 h`. Cada semana entra em dois pares (com a anterior e
  com a seguinte). A condução de um turno que passa a meia-noite de domingo é repartida pelas duas semanas, minuto a minuto.
- **A margem mostrada ao motorista** («Margem até 90h») é `90 h − cond2(semana atual)`. O período «entre descansos
  ≥ 45 h» **não** é o limite legal (só informativo).
- **Fonte:** F1 art. 6.º/3 (paráfrase: «o total acumulado em duas semanas consecutivas não deve exceder 90 horas»).
  F2: a derrogação do art. 12.º não permite passar as 90 h. Confirmado em F1 (não oficial) e F2.

### 2. Bissemanal atual (número informativo)
- **Regra (decisão 2):** condução + outros trabalhos + disponibilidade das duas semanas fixas (anterior + atual).
- **Fórmula:** `tot2 = cond2 + ot2 + disp2`. Não tem limite legal próprio.
- **Fonte:** decisão do dono (não é regra da lei).

### 3. Condução diária e semanal
- **Regra:** diária ≤ 9 h, até 10 h no máximo 2 vezes por semana; semanal ≤ 56 h.
- **Fórmula:** diária = condução entre dois descansos diários (por turno). Semanal = soma por semana fixa,
  repartindo os turnos que passam a meia-noite de domingo. Extensões = turnos com condução > 9 h na semana.
- **Fonte:** F1 art. 4.º k) e l), 6.º/1 e 6.º/2. Confirmado em F1 (não oficial).

### 4. Tempo de trabalho semanal (60 h)
- **Regra:** no máximo 60 h numa semana (incluindo trabalho suplementar).
- **Fórmula:** `trab(S) = cond(S) + ot(S)` na semana fixa; a **disponibilidade não conta** (decisão 4).
  Turnos que passam a meia-noite de domingo são repartidos.
- **Fonte:** F4 art. 4.º («hasta sesenta horas»); F5 («não pode exceder 60 horas»); F5/F6: a disponibilidade não é
  tempo de trabalho. Confirmado na Diretiva (F4, espanhol); DL 84/2026 só em resumo.

### 5. Média de 48 h e período de referência
- **Regra:** a média semanal de trabalho não pode passar de 48 h num período de referência de 4 meses
  (até 6 meses por instrumento de regulamentação coletiva).
- **Fórmula da app:** janela móvel das **17 semanas de calendário** que acabam na semana S:
  `m4(S) = Σ trab ÷ Σ ((7 − dias de ausência registados) ÷ 7)`, só com as semanas que têm atividade e começam
  menos de 17 semanas antes de S. Semanas com mais de 4 meses **nunca** entram.
- **Dúvidas (perguntas ao dono):** (a) as semanas sem nenhum registo e sem ausência registada ficam hoje de fora
  (como se fossem férias); se forem descanso, deviam contar como 0 h. (b) Janela móvel de 17 semanas ou períodos
  fixos de 4 meses? Não consegui ler o texto do DL 84/2026.
- **Fonte:** F4 art. 4.º a) («en un período de cuatro meses»); F5/F6 (4 meses, alargável a 6). Diretiva confirmada
  (espanhol); pormenores do DL 84/2026 não confirmados.

### 6. Intervalos no tempo de trabalho
- **Regra:** não trabalhar mais de 6 h seguidas sem intervalo; 30 min se o trabalho do dia for de 6 a 9 h,
  45 min se passar de 9 h; o intervalo pode dividir-se em partes de pelo menos 15 min. As pausas do art. 7.º do
  Reg. 561/2006 continuam a aplicar-se à condução.
- **Fórmula:** trabalho = condução + outros trabalhos; contam como intervalo só os períodos de descanso de ≥ 15 min.
- **Fonte:** F4 art. 5.º; F5 e F6. **O ramo principal não tem esta regra** (a beta tem, infração `interv`).

### 7. Trabalho noturno
- **Regra:** se houver trabalho entre as 0h e as 5h (hora de Portugal), o trabalho não pode passar de 10 h em
  cada período de 24 h, contado a partir do fim do descanso diário ou semanal.
- **Fórmula:** janela de 24 h a partir do fim do descanso; trabalho = condução + outros trabalhos (+ interrupções
  < 15 min); disponibilidade não conta; período noturno em hora legal de Portugal (decisão 1).
- **Fonte:** F4 art. 7.º (10 h por cada 24 h; período noturno definido pela lei nacional, art. 3.º h)); F5/F6 (0h–5h,
  10 h em 24 h, «contadas após um descanso diário ou semanal» — F6). DL 84/2026 só em resumo. A app (ramo principal)
  ainda cita o DL 237/2007; a beta já cita o DL 84/2026.

### 8. Descanso diário (regular, reduzido, fracionado)
- **Regra:** em cada 24 h a contar do fim do descanso anterior, um descanso diário novo. Regular ≥ 11 h; reduzido
  ≥ 9 h e < 11 h; fracionado = 3 h + 9 h (por esta ordem). Máximo 3 reduzidos entre dois semanais.
- **Fórmula:** janela = início do turno + 24 h; `dentro` = parte do descanso que cabe na janela. ≥ 11 h → regular;
  pausa ≥ 3 h no turno e `dentro` ≥ 9 h → regular fracionado; ≥ 9 h → reduzido (conta para os 3); < 9 h → infração
  (não conta como reduzido).
- **Fonte:** F1 art. 4.º g) e 8.º/2, 8.º/4. Confirmado em F1 (não oficial). A nota n.º 7 da Comissão não abriu.

### 9. Tripulação múltipla
- **Regra:** 9 h de descanso dentro de 30 h a contar do fim do descanso anterior; a pausa de 45 min pode ser gozada
  no veículo em movimento conduzido pelo colega (o resto do tempo ao lado é disponibilidade).
- **Fonte:** F1 art. 4.º o), 7.º e 8.º/5; F2. **Só a beta** tem esta regra.

### 10. Descanso semanal (regular, reduzido) e compensação
- **Regra:** regular ≥ 45 h; reduzido ≥ 24 h. A falta de um reduzido (45 h − duração) é compensada **de uma só vez**,
  ligada a outro descanso de pelo menos 9 h, até ao **fim da 3.ª semana** a seguir à semana em questão.
- **Fórmula:** sobra de um descanso para compensar = acima de 45 h num semanal regular; **acima de 11 h** num
  descanso diário (decisão 5); 0 num semanal reduzido. A falta tem de caber inteira na sobra de **um** descanso.
  Prazo: domingo 24:00 da 3.ª semana seguinte à semana em que o reduzido **acaba** (decisão 6, aplicada também aqui).
- **Fonte:** F1 art. 8.º/6 e 8.º/7 (a cópia que li põe a frase da compensação num «6-B»; a app cita «8.º/6» —
  numeração por confirmar no EUR-Lex). F2: compensação «en bloc», ligada ao descanso semanal ou a outro descanso de
  pelo menos 9 h.

### 11. Dois descansos semanais em duas semanas seguidas
- **Regra:** em cada duas semanas seguidas: 2 regulares, ou 1 regular + 1 reduzido. Exceção (transporte internacional
  de mercadorias, fora do Estado-Membro): 2 reduzidos seguidos, se em 4 semanas houver 4 semanais, 2 deles regulares.
- **Fórmula:** para cada par de semanas fixas já terminadas, contam os semanais que **acabam** nesse par (decisão 6).
- **Fonte:** F1 art. 8.º/6 e 8.º/9 («pode ser contado em qualquer uma delas, mas não em ambas» — paráfrase); F2.
  **Pergunta ao dono** (ver relatório): a lei deixa escolher a semana; a app escolhe sempre a do fim.

### 12. 6 períodos de 24 h (144 h)
- **Regra:** o semanal começa o mais tardar no fim de 6 períodos de 24 h depois do fim do semanal anterior.
- **Fórmula:** `início do semanal novo − fim do semanal anterior > 144 h` → infração (144 h certas não é infração).
- **Fonte:** F1 art. 8.º/6; F2 (a derrogação do art. 12.º não se aplica a este prazo).

### 13. Ferry/comboio
- **Regra:** o descanso diário regular ou o semanal reduzido pode ser interrompido no máximo 2 vezes, no total até
  1 h, com acesso a cabine/beliche; o regular semanal só se a travessia durar ≥ 8 h.
- **Fonte:** F1 art. 9.º/1. **Só a beta** tem esta regra.

### 14. Pausa de 45 min (condução)
- **Regra:** depois de 4h30 de condução, pausa de 45 min, ou 15 min + 30 min por esta ordem.
- **Fórmula:** soma a condução; descanso ≥ 45 min (ou ≥ 15 e depois ≥ 30) põe a zero; a disponibilidade não é pausa.
- **Fonte:** F1 art. 7.º (citação curta: «Após um período de condução de quatro horas e meia, o condutor gozará uma
  pausa ininterrupta de pelo menos 45 minutos»).
