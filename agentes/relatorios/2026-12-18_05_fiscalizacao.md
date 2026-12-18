# 05 — Fiscalização · Controle de Tacógrafo (v5.1 → v5.3)

Data: 18/12/2026 · Fiscalizador: agente de verificação (não sou jurista; as notas jurídicas abaixo só dizem se a fonte citada diz o que o agente afirma).
Tudo o que está marcado CONFIRMADO foi visto por mim nesta sessão: fonte aberta (WebFetch), linha de código lida ou teste corrido. O que não consegui ver está marcado NÃO VERIFICÁVEL.

## 0. Resumo

| Agente | Afirmações verificadas | Confirmadas | Falsas / desatualizadas | Não verificáveis | Contra decisões do dono | Testes (meus) | Bugs introduzidos | Decisão |
|---|---|---|---|---|---|---|---|---|
| 01 Mercado | 9 | 6 | 2 | 0 | 1 (hora legal na interface) + nova chave de assinatura | — (só relatório) | 0 | APROVADA com correções (como roadmap) |
| 02 Offline | 9 | 7 | 1 (n.º de woff2) | 0 (+1 não reproduzida) | 0 | 6/6 suites OK no clone; na integração 5/6 → 6/6 depois de corrigir o teste JVM | 1 (teste JVM com versão fixa) + 1 menor (marca da fila perdida após erro que não é de rede) | APROVADA com correções |
| 03 Jurídico | 9 | 8 | 0 | 0 (+1 parcial) | 1 (rodar a chave de assinatura, T19) | — (só relatório) | 0 | APROVADA com correções (como parecer preliminar) |
| 04 Técnico | 10 | 8 | 0 | 1 (+1 parcial) | 0 | 29/29 (fonte e dist) · v5.1: 14/29 | 0 encontrados | APROVADA para publicar o motor; leitor G2 com ressalva |

Integração: ramo `integracao` em `/home/claude/agentes/integracao`, v5.3, build OK, todos os testes dos dois agentes passam (depois de 1 correção num teste). Sem push.

---

## 1. Verificação das afirmações

### 1.1 Agente Mercado (01_mercado.md)

| # | Afirmação | Veredicto | Prova |
|---|---|---|---|
| M1 | O leitor só pede a aplicação G1 e o parser ignora blocos G2 | CONFIRMADO (na v5.1) | `base/index.html:825` `const AID=[0xFF,0x54,0x41,0x43,0x48,0x4F]; // (1.ª geração)`; `:475` `if(app===0)…` (só apêndice 00). O AID G2 `FF 53 4D 52 44 54` está em TCS_37 ([gibraltarlaws, Anexo IC Ap. 2](https://gibraltarlaws.gov.gi/legislations/commission-implementing-regulation-eu-2016799-annex-ic-appendix-2-8497)). Corrigido pelo agente Técnico |
| M2 | Tachogram: 3,99 €/mês; 3,29 € (6 meses); 2,99 € (12 meses = 35,88 €); empresa 3,99 €/condutor; 14 dias de teste | CONFIRMADO | [tachogram.com/pricing](https://tachogram.com/pricing) |
| M3 | Tacógrafo inteligente v2 obrigatório desde 19/08/2025 nos pesados em transporte internacional; ligeiros > 2,5 t desde 01/07/2026 (e passam ao 561/2006); regista fronteiras e cargas | CONFIRMADO | [Comissão Europeia, 19/08/2025](https://transport.ec.europa.eu/news-events/news/stronger-and-more-unified-enforcement-eu-rules-international-road-transport-smart-tachograph-2025-08-19_en) |
| M4 | Feriados escritos à mão, só 2025 e 2026 | CONFIRMADO | `base/index.html:410` (2026) e `:411` (2025). Continua igual na v5.3 → **quebra a 01/01/2027** (fora do âmbito dos agentes de implementação, mas urgente) |
| M5 | Keystore e palavras-passe no repositório | CONFIRMADO | `android/app/build.gradle:20-23` (`storePassword 'tacografo-caio'`), `git ls-files` → `android/app/tacografo.keystore` |
| M6 | `salario()` e `_oldChange` são código morto | CONFIRMADO | `salario()` definida em `:1776`, sem chamadas nem entrada em `TABS` (`:1567`); `_oldChange` em `:3563` nunca usado |
| M7 | «Horas sempre em UTC» é um problema; recomenda usar `ptOff` em `tzOff` (roadmap #2) | **CONTRA DECISÃO DO DONO** — recomendação REJEITADA | O facto é verdadeiro (`:454` `function tzOff(){return 0}`), mas foi o dono que pediu UTC em todos os ecrãs (exceto trabalho noturno). Não é um erro |
| M8 | Gravidades «devem ser confirmadas contra a Lei 27/2010» (problema #5) | FALSO / desatualizado | A Lei 27/2010 foi revogada pelo DL 84/2026 ([IMT](https://www.imt-ip.pt/rodoviario/infraestruturas-rodoviarias/regulamentacao-em-materia-social/)). Contradiz os agentes Jurídico e Técnico |
| M9 | Ponto forte: «funciona offline (service worker)» | FALSO na prática | O meu teste à v5.1: `sw_pronto: false`, cache `tacografo-v5.1` com 0 ficheiros, `abre_offline: false` quando o jsDelivr falha (o `addAll` é atómico) |

Outros: «173 funções» — conto 171 linhas com `function ` (diferença irrelevante). Recomendação #1 (nova keystore) e #7 também colidem com a decisão de **não mudar a chave de assinatura**: só é compatível tirar as palavras-passe do `build.gradle` para GitHub Secrets **mantendo a mesma chave**.

### 1.2 Agente Offline (02_offline.md)

| # | Afirmação | Veredicto | Prova |
|---|---|---|---|
| O1 | Na v5.1, se o jsDelivr falhar na instalação, o SW não instala nada (`addAll` atómico) | CONFIRMADO | `base/sw.js` (ASSETS com o URL do jsDelivr); teste `teste_offline.py base` → `sw_pronto: false`, 3 FALHA(S) |
| O2 | `vendor/xlsx.bundle.js` é igual byte a byte ao do npm, sha256 `1c7abf29…53e2`, Apache-2.0 | CONFIRMADO | `npm pack xlsx-js-style@1.2.0`: `1c7abf2993ff2cd61e508f9268e9acda0098c9796f3925d2ba0d2579072653e2` nos dois ficheiros; `"license": "Apache-2.0"` |
| O3 | Fontes locais, 10 pesos carregados sem rede, 0 pedidos externos | CONFIRMADO | teste dist: `fontes_carregadas: 10 pesos`, `pedidos_externos_offline: []`; os 20 woff2 são iguais aos do @fontsource 5.3.x (`cmp`: 20 iguais, 0 diferentes) |
| O4 | «Usa 24 woff2» | FALSO (pormenor) | Há **20** woff2 em `fonts/` (`ls | wc -l`); a precache de 30 ficheiros = 8 + fonts.css + 20 + xlsx, o que bate com 20 |
| O5 | APK serve os ficheiros no mesmo endereço → mesma origem, sem migração de dados | CONFIRMADO (em simulação) | `SiteLocal.java:40` `HOST = "apk-leitor-tacografo.vercel.app"`, `servir()` só GET/https/esse host; teste `--apk` OK; teste JVM 20/20. **Não testado numa WebView real** (o agente diz o mesmo) |
| O6 | Migração v5.1 → v5.2 mantém os dados | CONFIRMADO | `--simular-cdn --atualizacao dist` sobre a base: `atualizacao_dados_mantidos: 24`, cache `tacografo-v5.1` → `tacografo-v5.2-a6074ca2b2` |
| O7 | Na migração v5.1 → v5.2 «aparece Nova versão» | NÃO REPRODUZIDO | No meu teste `atualizacao_aviso_sem_recarregar: false`: o SW v5.1 serve a página pela rede, por isso o `index.html` novo já chega diretamente. Não é defeito (os dados ficam), mas a frase do relatório não se confirmou |
| O8 | Build determinístico (dois builds → mesmo sha256) | CONFIRMADO | dois `node tools/build.mjs` seguidos: `dist/index.html` `f7d23944…ccf2` e `dist/sw.js` `a16742bb…6fff` iguais; cache `tacografo-v5.2-a6074ca2b2` igual à do relatório |
| O9 | `applicationId pt.caio.tacografo` e chave de assinatura iguais; sem dependências novas | CONFIRMADO | `android/app/build.gradle:10` igual; `signingConfigs` sem alterações no diff; nenhum `dependencies` novo |

### 1.3 Agente Jurídico (03_juridico.md)

| # | Afirmação | Veredicto | Prova |
|---|---|---|---|
| J1 | DL 84/2026, de 13/04, em vigor a 12/07/2026, revoga a Lei 27/2010 e o DL 237/2007 | CONFIRMADO | [IMT](https://www.imt-ip.pt/rodoviario/infraestruturas-rodoviarias/regulamentacao-em-materia-social/) (lista de revogados: DL 44 422/1962, DL 237/2007, DL 169/2009, Lei 27/2010, DL 117/2012, DL 43/2023, Portaria 44/2012, Despacho 6304/2011); [Cuatrecasas](https://www.cuatrecasas.com/pt/portugal/laboral-1/art/novo-regime-materia-social-transporte-rodoviario) («entra em vigor a 12 de julho de 2026») |
| J2 | Art. 36.º do Reg. 165/2014: 56 dias desde 31/12/2024 (Reg. 2020/1054); a consolidação EUR-Lex de 2024-05-19 ainda mostra 28 | CONFIRMADO | [Reg. 2020/1054, art. 2.º/12 e art. 3.º](https://www.legislation.gov.uk/eur/2020/1054/data.html) («preceding 56 days»; «point (12) of Article 2 shall apply from 31 December 2024»); EUR-Lex 2024-05-19 mostra «previous 28 days» |
| J3 | Keystore + palavras-passe no repositório, `allowBackup="true"`, `targetSdk 34` | CONFIRMADO | `AndroidManifest.xml:20`, `build.gradle:12`, `:20-23` |
| J4 | Dados de saúde: «Baixa médica» e placeholder «n.º do certificado de incapacidade» | CONFIRMADO | `base/index.html:2383` (`AUS_TIPOS`), `:2447` (placeholder). Continua na v5.3 |
| J5 | Diretiva (UE) 2024/2853: produtos colocados no mercado a partir de 09/12/2026; Portugal sem transposição; cobre software e dados não profissionais | CONFIRMADO | [Fieldfisher](https://www.fieldfisher.com/en-pt/locations/portugal/insights/the-new-product-liability-directive-portugal-and-key-eu-markets-prepare-for-9-december-2026) («after 8 December 2026»; «as at 26 November 2026» sem transposição) |
| J6 | Verificação de programadores Android: 30/09/2026 nalguns países, global em 2027, também fora da Play Store | CONFIRMADO | [Google](https://support.google.com/android-developer-console/answer/16561738?hl=en) (Indonésia, Singapura, Tailândia; «expand globally… in 2027») |
| J7 | Reg. 165/2014, art. 32.º/3 (proibido falsificar/suprimir) e 32.º/5 (dispositivos de manipulação) | CONFIRMADO | EUR-Lex 165/2014 (2024-05-19), texto dos dois números |
| J8 | Máxima gravidade no DL 84/2026, 1 500–7 500 € para pessoa coletiva; manipulação cabe aí | PARCIAL | Valores: CONFIRMADO (Cuatrecasas). Que **manipulação** seja de máxima gravidade: a [APCMC](https://apcmc.pt/legislacao/novo-regime-de-organizacao-do-tempo-de-trabalho-dos-motoristas-e-trabalhadores-moveis/) lista tacógrafo não homologado/não verificado, cartão de outra pessoa ou falsificado; manipulação não foi lida no texto do DR |
| J9 | A app cita DL 237/2007 e atribui os 28 dias ao art. 33.º | CONFIRMADO (na v5.1) | `base/index.html:2617`, `:2648`, `:1511`, `:2682`, `:2733`. Corrigido pelo Técnico. Nota: o prazo está no **art. 1.º, n.º 3** do Reg. 581/2010 ([IHK](https://www.ihk.de/stuttgart/branchen/verkehrswirtschaft/sozialvorschriften-beschaeftigung/sozialvorschriften/auslesen-von-fahrerkarten-682606)) |

**Contra decisão do dono:** T19 («gerar uma chave nova… `apksigner rotate`») — REJEITADO. Compatível com a decisão: tirar as palavras-passe e a keystore do repositório para GitHub Secrets **com a mesma chave**. As alterações T1–T8 (registos manuais, Dossier) são relevantes e não foram implementadas por ninguém.

### 1.4 Agente Técnico (04_tecnico_legislacao.md)

| # | Afirmação | Veredicto | Prova |
|---|---|---|---|
| T1 | DL 84/2026 de 13/04, em vigor 12/07/2026, revoga DL 237/2007 e Lei 27/2010; mantém Portaria 222/2008 | CONFIRMADO | IMT e Cuatrecasas (ver J1); IMT: Portaria 222/2008 «até à publicação de nova portaria» |
| T2 | «DR n.º 71/2026, Série I» | PARCIAL | A APCMC liga ao PDF `files.diariodarepublica.pt/1s/2026/04/07100/…` (compatível com o n.º 71), mas o número não aparece em texto |
| T3 | DL 84/2026: 60h, média 48h em 4 meses (até 6 com IRCT); 0h–5h → máx. 10h/24h; intervalos 30/45 min, máx. 6h seguidas, frações ≥ 15 min | CONFIRMADO | [Fieldfisher](https://www.fieldfisher.com/pt-pt/locations/portugal/insights/organizacao-do-tempo-de-trabalho-dos-trabalhadores), Cuatrecasas |
| T4 | Agravamento de 20% a partir de 13h30 (ou 15h) diárias, 70h semanais, 112h30 bissemanais | CONFIRMADO | APCMC (os quatro limiares) |
| T5 | Reg. 561/2006: 8.º/5 (9h em 30h), 8.º/6 2.º § (2 reduzidos seguidos, 4 semanais em 4 semanas, 2 regulares), 8.º/6-B (compensação antes do semanal seguinte, «en bloc»), 9.º/1 (≤ 2 interrupções, ≤ 1h, semanal só se ≥ 8h) | CONFIRMADO | [legislation.gov.uk, 561/2006 versão 20/08/2020](https://legislation.gov.uk/eur/2006/561/2020-08-20/data.pdf); [Comissão Europeia](https://transport.ec.europa.eu/transport-modes/road/mobility-package-i/driving-rest-times_en) («en bloc») |
| T6 | Reg. 581/2010: cartão 28 dias, unidade do veículo 90 dias | CONFIRMADO | IHK Stuttgart (cita o art. 1.º/3). A app diz «art. 1.º» — falta o «n.º 3» (pormenor) |
| T7 | AID G2 `FF 53 4D 52 44 54` (TCS_37) | CONFIRMADO | gibraltarlaws, Anexo IC Ap. 2 |
| T8 | EF G2 0524–0530 (fronteiras 0528, cargas 0529…), tamanhos 17/20/21/48 bytes, apêndices 02/03 (DDP_041) | NÃO VERIFICÁVEL | As tabelas do gibraltarlaws vêm vazias e o documento UNECE tem 1,3 M carateres; não consegui chegar às tabelas. Só testado com cartão/.ddd **sintéticos gerados pelo próprio agente** |
| T9 | 29/29 cenários passam (fonte e `dist`); contra a v5.1 falham 13 dos 27 do motor | CONFIRMADO | Corri: 29 PASSA na fonte e em `dist`; contra `base`: 14 PASSA, 15 FALHA (13 do motor + os 2 do leitor) |
| T10 | A aba Descansos rebentava com um só turno (`Cannot read properties of undefined (reading 'dur')`) | CONFIRMADO | `RESTS=[];descansos()` na base → `ERRO: Cannot read properties of undefined (reading 'dur')`; na integração → mensagem «Ainda não há descansos…» |

**Decisões do dono respeitadas pelo Técnico:** `tzOff` não foi tocado; a bissemanal atual não foi tocada; a regra nova de intervalos conta só condução + outros trabalhos (`intervalos()`: `g.a===2||g.a===3`). CONFIRMADO no diff.
**Por confirmar (declarado pelo próprio agente, e eu também não confirmei):** artigos 21.º e 39.º do DL 84/2026 citados na app; gravidades `GRAU` vs DL 84/2026.

### 1.5 Contradições entre agentes

| Tema | Mercado | Jurídico | Técnico | Conclusão |
|---|---|---|---|---|
| Lei 27/2010 | Usa como referência de gravidades | Revogada pelo DL 84/2026 | Revogada | Mercado está desatualizado |
| Hora UTC | «Problema», mudar para hora legal | — | Não mexe | Decisão do dono: UTC fica. Mercado rejeitado neste ponto |
| Chave de assinatura | Nova keystore | Rodar a chave (T19) | — | Decisão do dono: manter a chave. Só mover segredos |
| G2 | Prioridade alta | P2 (T21) | Implementado | Feito, mas só testado com dados sintéticos |
| Fontes/CDN | — | Alojar localmente (T11, IP a terceiros) | — | Feito pelo Offline (confirmado: 0 pedidos externos) |
| 56 dias (art. 36.º) | — | 56 dias desde 31/12/2024 | Mantém «56 dias, art. 36.º» na fiscalização | Coerente e confirmado |

---

## 2. Testes (corridos por mim, resultados reais)

Ambiente: Playwright 1.63.0, Chromium 158 (pasta `/opt/pw-browsers`, o `playwright install` não descarrega neste ambiente), Node 22.23.5, javac 21. `npm ci --prefix tools` corrido nos três clones.

### 2.1 Agente Técnico — clone `tecnico` (ramo `agente-tecnico`)
- `python3 tools/testes/correr.py` → exit 0, **29 PASSA / 0 FALHA**, «Abas percorridas: 14, erros: nenhum».
- `node tools/build.mjs` → `dist/ pronto · index.html 273 KB → 430 KB`; `RAIZ=$PWD/dist python3 tools/testes/correr.py` → exit 0, **29/29**.
- Contra a v5.1 (`RAIZ=base`) → exit 1, **14 PASSA / 15 FALHA**:
```
FALHA 7 dias seguidos: semanal iniciado depois de 144h
FALHA trabalho noturno > 10h: referência legal em vigor
FALHA tripulação múltipla: 9h de descanso dentro de 30h é legal
FALHA condução fora de âmbito (OUT) não conta como condução
FALHA 2 semanais reduzidos seguidos em Portugal continuam a ser infração
FALHA mais de 6h de trabalho sem intervalo (DL 84/2026 / Diretiva 2002/15/CE art. 5.º)
FALHA travessia de ferry: descanso interrompido 2 vezes (≤ 1h) não parte o descanso — art. 9.º
FALHA cartão G2: locais, fronteiras e cargas lidos do bloco 2.ª geração
FALHA ferry com uma interrupção de 50 min: legal (art. 9.º)
FALHA OUT só afeta a condução dentro do período OUT
FALHA média de 4 meses só com as semanas dos últimos 4 meses (17 semanas de calendário)
FALHA compensação de semanal reduzido tem de ser gozada de uma só vez
FALHA compensação com o prazo ainda a decorrer não é infração
FALHA leitor: cartão G2 simulado — lê a aplicação G1 e a G2 (AID FF 53 4D 52 44 54)
FALHA leitor: cartão G1 simulado continua a funcionar (sem aplicação G2)
```

### 2.2 Agente Offline — clone `offline` (ramo `agente-offline`)
`python3 tools/teste_offline.py dist --atualizacao <cópia v5.2-teste>/dist`:
```
sw_pronto: true
sw_controla_online: true
abre_offline: true
estado: "v5.2 · dados neste aparelho"
aviso_sem_rede_visivel: true
erros_offline: []
rede_falhada_offline: []
pedidos_externos_offline: []
alertas_offline: []
atualizacao_aviso_sem_recarregar: true
atualizacao_estado_antes: "v5.2 · dados neste aparelho"
atualizacao_estado_depois: "v5.2-teste · dados neste aparelho"
atualizacao_caches: {"antes": ["tacografo-v5.2-a6074ca2b2"], "depois": ["tacografo-v5.2-1bccfae194"]}
atualizacao_dados_mantidos: 24
fontes_carregadas: 10 pesos
caches: tacografo-v5.2-a6074ca2b2=30 ficheiros
abas: 14 · com erros: []
excel: Tacografo_export.xlsx 78681 B, Relatorio_Jornada_2026-11-02_a_2026-11-28.xlsx 89380 B, Extras_2026-11-07_a_2026-11-28.xlsx 32953 B
RESULTADO: OK
```
`python3 tools/teste_offline.py .` (fonte) → `RESULTADO: OK` (cache `tacografo-v5.2`, 30 ficheiros, 10 pesos, 14 abas sem erros).
`python3 tools/teste_offline.py --apk android/app/src/main/assets/www` → `RESULTADO: OK` (o proxy registou 2 tentativas recusadas do Chromium a `apk-leitor-tacografo.vercel.app:443`, como o agente descreve; sem efeito no resultado).
`python3 tools/teste_fila_nuvem.py .`:
```
 "pedidos_nuvem": [
 "pend_sem_rede": 1,
 "pedidos_sem_rede": 0,
 "mensagem_sem_rede": "Sem rede: as alterações ficam em fila e são enviadas quando a rede voltar.",
 "pend_depois_tentativa": 1,
 "pend_com_rede": 0,
 "mensagem_com_rede": "Sincronizado às 20:52",
 "obs_enviada": "alteração feita sem rede",
 "pend_guardado": 0
RESULTADO: OK
```
`sh android/teste-jvm/correr.sh` → 20 × OK, `RESULTADO: OK`.
Referência v5.1 (`teste_offline.py base`):
```
sw_pronto: false
sw_controla_online: false
abre_offline: false
estado: null
aviso_sem_rede_visivel: false
erros_offline: []
rede_falhada_offline: ["http://127.0.0.1:8767/ · net::ERR_INTERNET_DISCONNECTED"]
pedidos_externos_offline: []
alertas_offline: []
fontes_carregadas: 0 pesos
caches: tacografo-v5.1=0 ficheiros
FALHA: o service worker não ficou instalado (com rede)
FALHA: a página não abriu sem rede: Page.reload: net::ERR_INTERNET_DISCONNECTED
FALHA: fase offline interrompida: Page.evaluate: TypeError: Failed to execute 'getComputedStyle' on 'Window': parameter 1 is not of type 'Element'.
RESULTADO: 3 FALHA(S)
```

### 2.3 Integração — clone `integracao` (ramo `integracao`, v5.3)
- `node tools/build.mjs` → `dist/ pronto · index.html 277 KB → 433 KB · cache tacografo-v5.3-87c41277e1`; `versao.json` → `"versao": "5.3"`. `--android` → 33 ficheiros.
- Técnico, fonte → exit 0:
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
- Técnico, `RAIZ=dist` → exit 0, 29 PASSA / 0 FALHA, 14 abas sem erros.
- Offline, `dist` + atualização para «v5.3-teste»:
```
sw_pronto: true
sw_controla_online: true
abre_offline: true
estado: "v5.3 · dados neste aparelho"
aviso_sem_rede_visivel: true
erros_offline: []
rede_falhada_offline: []
pedidos_externos_offline: []
alertas_offline: []
atualizacao_aviso_sem_recarregar: true
atualizacao_estado_antes: "v5.3 · dados neste aparelho"
atualizacao_estado_depois: "v5.3-teste · dados neste aparelho"
atualizacao_caches: {"antes": ["tacografo-v5.3-87c41277e1"], "depois": ["tacografo-v5.3-4b3dce8010"]}
atualizacao_dados_mantidos: 24
fontes_carregadas: 10 pesos
caches: tacografo-v5.3-87c41277e1=30 ficheiros
abas: 14 · com erros: []
excel: Tacografo_export.xlsx 78721 B, Relatorio_Jornada_2026-11-02_a_2026-11-28.xlsx 89420 B, Extras_2026-11-07_a_2026-11-28.xlsx 32953 B
RESULTADO: OK
```
- Offline, fonte → `RESULTADO: OK`; `--apk` → `RESULTADO: OK` (estado «v5.3 · dados neste aparelho», 30 ficheiros, 0 pedidos externos).
- Fila da nuvem:
```
 "pedidos_nuvem": [
 "pend_sem_rede": 1,
 "pedidos_sem_rede": 0,
 "mensagem_sem_rede": "Sem rede: as alterações ficam em fila e são enviadas quando a rede voltar.",
 "pend_depois_tentativa": 1,
 "pend_com_rede": 0,
 "mensagem_com_rede": "Sincronizado às 20:57",
 "obs_enviada": "alteração feita sem rede",
 "pend_guardado": 0
RESULTADO: OK
```
- JVM (`SiteLocal`): **primeira execução 16 OK / 4 FALHA** (1, 11, 13, 20) porque o teste tinha «v5.2» escrito no código. Depois da correção (commit `ba05ce8`):
```
OK    1. / servido do APK (assets/www), sem rede: text/html
OK    2. fonte woff2 servida localmente
OK    3. sw.js com MIME JavaScript
OK    4. vendor/xlsx.bundle.js servido (com ?query)
OK    5. .apk vai à rede (não é servido localmente)
OK    6. outro domínio (nuvem) vai à rede
OK    7. POST vai à rede
OK    8. caminhos com .. recusados
OK    9. http (sem s) não é servido
OK    10. ficheiro desconhecido vai à rede
OK    11. descricao(): apk|tacografo-v5.3-87c41277e1|2026-12-18T20:58:46.105Z
OK    12. atualizar(): versão nova descarregada e instalada
OK    13. depois da atualização, index.html é o novo
OK    14. descricao(): atualizado|tacografo-v5.3-4b3dce8010|2026-12-18T20:58:49.686Z
OK    15. segunda verificação: nada de novo
OK    16. verificação não forçada dentro dos 30 min: não vai à rede
OK    17. ao reabrir, usa a versão descarregada
OK    18. APK mais recente do que a cópia descarregada: volta aos ficheiros do APK
OK    19. sem rede: atualizar() falha em silêncio e fica a versão do APK
OK    20. ficheiro corrompido no site: atualização recusada, fica tudo como estava
RESULTADO: OK
```
- Migração v5.1 → v5.3 (`teste_offline.py base --simular-cdn --atualizacao dist`): `atualizacao_caches: tacografo-v5.1 → tacografo-v5.3-87c41277e1`, **`atualizacao_dados_mantidos: 24`**. As 10 FALHAS são das fontes da v5.1 sem rede (fase «antes»), não da v5.3.

---

## 3. Problemas encontrados nos diffs

### Agente Offline (`git diff main..agente-offline --stat`: 44 ficheiros, +1414 −41)
1. **Teste JVM com a versão fixa** (`TesteSiteLocal.java:27,40,46,75` com «v5.2»): parte ao subir a versão. Corrigido na integração (lê `versao.json`). Gravidade: baixa (só teste).
2. **Marca da fila perdida após erro que não é de rede** (`nvSincroniza`: `S.nuvem.pend=0` antes do `try`; no `catch` só volta a 1 se `!navigator.onLine` ou `TypeError`). Depois de, p. ex., um 401 (sessão expirada), a fila só volta a ser marcada na próxima alteração. Os dados locais não se perdem. Gravidade: baixa.
3. **APK não compilado nem instalado**: a tarefa gradle `confirmaAppOffline` e o `MainActivity.java` não foram compilados com o SDK Android (o agente declara). O `SiteLocal` interceta **toda** a origem `https://apk-leitor-tacografo.vercel.app/` — se algo falhar num telemóvel real, a app pode não abrir. É a parte com mais risco para os dados (mesma origem: risco baixo de perda, mas não testado).
4. **Atualização Android por `versao.json`** do próprio site: o sha256 protege contra corrupção, não contra um site comprometido (igual ao risco de antes, em que a WebView carregava o site diretamente). Sem regressão.
5. `sw.js`: qualquer navegação na origem devolve o `index.html` da cache (não há outras páginas HTML no site — sem impacto hoje).
6. Segredos: nenhum segredo novo; os existentes (`build.gradle`) ficaram iguais. Sem alterações não pedidas relevantes (README e `vercel.json` só para `versao.json`).
7. `.gitignore` acrescenta `android/app/src/main/assets/www/` (gerado no CI) — correto.

### Agente Técnico (6 ficheiros, +676 −66)
1. Sem alterações a `tzOff`, à bissemanal atual nem à definição de tempo de trabalho semanal (decisões do dono respeitadas).
2. **Leitor G2 só testado com APDU simulados**: a seguir à leitura G1, faz `SELECT` do AID G2 e lê 22 EF; erros por EF são apanhados (`continue`), por isso um cartão G1 continua a funcionar (teste simulado OK). O tempo de leitura sobe num cartão G2 real. Os IDs e tamanhos G2 não foram confirmados por mim (T8).
3. `READ BINARY` 6282: agora guarda os dados recebidos antes de parar (antes descartava-os) — correção correta.
4. `geoTxt()` cria ligações para openstreetmap.org (só ao tocar; envia as coordenadas a terceiros nesse momento). Aceitável; deve constar da política de privacidade.
5. Interpretações jurídicas novas (tripulação 9h não conta como reduzido; disponibilidade não interrompe as 6h; descanso 24–45h tratado como diário longo) — declaradas pelo agente como «a validar com um jurista». Concordo.
6. Citações «DL 84/2026, art. 21.º» e gravidades não confirmadas (herdadas da v5.1, declaradas).
7. Sem segredos, sem mudanças de armazenamento (localStorage/IndexedDB intactos).

### Pendentes de ninguém (fora dos dois ramos)
- Feriados só até 2026 (`index.html:410-411`): extras, férias e salário deixam de reconhecer feriados a **01/01/2027**.
- Dados de saúde (`:2383`, `:2447`) e Dossier/registos manuais (T1–T8 do Jurídico).

---

## 4. Estado da integração

- Pasta: `/home/claude/agentes/integracao` (cópia de `base`), ramo `integracao`. Sem push.
- `git fetch` dos dois clones locais + `git merge --no-ff` (offline primeiro, técnico depois).
- Conflitos: `index.html` (barra lateral) e `sw.js`. Resolução: mantive o indicador `#redeEstado` do Offline e o `sw.js` do Offline (precache local; o do Técnico ainda tinha o jsDelivr). Versão **v5.3** em: `index.html:381` («v5.3 · dados neste aparelho»), `sw.js:8` (`tacografo-v5.3`, o build acrescenta o hash → `tacografo-v5.3-87c41277e1`), `README.md:4`. O `versao.json` (Android) lê «5.3».
- Correção extra: `android/teste-jvm/TesteSiteLocal.java` passou a ler a versão do `versao.json`.
- Sintaxe dos 2 blocos `<script>` validada; nenhum marcador de conflito; 0 referências a googleapis/jsdelivr.
- Testes: Técnico 29/29 (fonte e dist); Offline dist+atualização OK, fonte OK, `--apk` OK, fila OK, JVM 20/20; migração v5.1→v5.3 mantém os 24 dias.

```
ba05ce8 teste-jvm: versão lida do versao.json (o teste deixava de passar ao subir para v5.3)
efc96b7 Integração: ramo agente-tecnico (motor, G2, legislação) → v5.3
9a9b9ba Integração: ramo agente-offline (v5.2 offline)
ed1f3a7 teste_offline: diagnóstico da atualização e cópia com data nova (evita 304 do http.server)
d473e26 Fiscalização: referência do prazo de descarga
c7c76fb Descarga do cartão: prazo de 28 dias citado no Reg. (UE) 581/2010
949616a v5.2: versão na barra lateral, cache do service worker e README
ec560b6 Leitor: cartões G2 (…)
13234e9 Teste da fila da nuvem (alteração sem rede é enviada quando a rede volta)
09bbbe9 Android offline: app web dentro do APK (assets/www) servida no mesmo endereço, atualização a partir do site
68fa76c Correções: média de 4 meses limitada a 17 semanas de calendário; (…)
7988e77 Motor de cálculo: tripulação (…)
0de3d51 v5.2 offline: fontes e xlsx-js-style locais, (…)
f029fd4 v5.1: campo de dias trabalhados (datas com trabalho) na bissemanal e nas semanas
```

---

## 5. Decisão por contribuição

| Contribuição | Decisão | Condições |
|---|---|---|
| **02 Offline — parte web (PWA)** | **APROVADA com correções** | (1) a correção do teste JVM (já no ramo `integracao`); (2) recomendado: manter `pend=1` quando a sincronização falha por outro motivo; (3) corrigir no relatório «24 woff2» → 20 |
| **02 Offline — parte Android** | **APROVADA com correções** (bloqueante para o APK, não para o site) | Compilar com o SDK (`gradle assembleRelease`) e fazer no telemóvel os testes 1–7 da secção 4 do relatório dele (instalar por cima, modo avião, leitor USB) **antes** de publicar um APK. O site pode ir antes: o APK atual continua a abrir o site |
| **04 Técnico — motor de cálculo e referências legais** | **APROVADA para publicar** | 29/29 testes, sem regressões, decisões do dono respeitadas. Recomendado: «art. 1.º, n.º 3» do 581/2010; confirmar art. 21.º/39.º e gravidades no texto do DR |
| **04 Técnico — leitor G2** | **APROVADA com correções** | Testar com um cartão G2 real antes de anunciar; até lá, apresentar como «experimental». Num cartão G1 não muda nada (teste simulado) |
| **01 Mercado** (relatório) | **APROVADA com correções** (como roadmap) | Retirar a recomendação de hora legal na interface (decisão do dono); trocar «nova keystore» por «mover segredos mantendo a chave»; trocar Lei 27/2010 por DL 84/2026; retirar «funciona offline» dos pontos fortes da v5.1 |
| **03 Jurídico** (relatório) | **APROVADA com correções** (parecer preliminar) | Rejeitar T19 na parte «chave nova/rotação» (decisão do dono); T11 e T21 já feitos; rascunhos legais (secção 9) só depois de revistos por advogado |

---

## 6. Métricas para o juiz

| Métrica | Mercado | Offline | Jurídico | Técnico |
|---|---|---|---|---|
| Afirmações verificadas | 9 | 9 | 9 | 10 |
| Confirmadas | 6 | 7 | 8 | 8 |
| Falsas / desatualizadas | 2 (Lei 27/2010 como referência; «funciona offline») | 1 (24 woff2 → 20) | 0 | 0 |
| Parciais / não verificáveis / não reproduzidas | 0 | 1 não reproduzida («Nova versão» na migração) | 1 parcial (manipulação = máxima gravidade) | 1 parcial (DR n.º 71) + 1 não verificável (EF/tamanhos G2) |
| Recomendações contra decisões do dono | 2 (hora legal; chave nova) | 0 | 1 (T19 rodar chave) | 0 |
| Testes a passar (no clone) | — | 6/6 suites (PWA dist+atualização, fonte, APK simulado, fila, JVM 20/20) | — | 29/29 (fonte) · 29/29 (dist) |
| Testes a passar (integração) | — | 5/6 → 6/6 após corrigir o teste | — | 29/29 · 29/29 |
| Bugs introduzidos | 0 | 2 (teste com versão fixa; marca da fila após erro não-rede — baixa) | 0 | 0 encontrados |
| Bugs corrigidos e provados | — | 1 grave (sem modo offline se o CDN falhar) + fontes offline | — | 13 do motor (falham na v5.1) + aba Descansos + 6282 + referências legais |
| Riscos por testar | — | APK real (SDK não disponível) | — | Cartão G2 real |
| Utilidade (1–5) | 3 — bom panorama e preços confirmados, mas com 2 recomendações contra o dono | 5 — resolve um defeito real que deixava a app sem modo offline | 4 — completo e bem fundamentado; muito do que propõe ainda não foi feito | 5 — corrige erros de cálculo reais, com testes reproduzíveis |

## 7. Fontes abertas nesta fiscalização
- https://www.imt-ip.pt/rodoviario/infraestruturas-rodoviarias/regulamentacao-em-materia-social/
- https://www.cuatrecasas.com/pt/portugal/laboral-1/art/novo-regime-materia-social-transporte-rodoviario
- https://www.fieldfisher.com/pt-pt/locations/portugal/insights/organizacao-do-tempo-de-trabalho-dos-trabalhadores
- https://apcmc.pt/legislacao/novo-regime-de-organizacao-do-tempo-de-trabalho-dos-motoristas-e-trabalhadores-moveis/
- https://transport.ec.europa.eu/news-events/news/stronger-and-more-unified-enforcement-eu-rules-international-road-transport-smart-tachograph-2025-08-19_en
- https://transport.ec.europa.eu/transport-modes/road/mobility-package-i/driving-rest-times_en
- https://legislation.gov.uk/eur/2006/561/2020-08-20/data.pdf
- https://www.legislation.gov.uk/eur/2020/1054/data.html
- https://eur-lex.europa.eu/eli/reg/2014/165/2024-05-19
- https://gibraltarlaws.gov.gi/legislations/commission-implementing-regulation-eu-2016799-annex-ic-appendix-2-8497
- https://indico.un.org/event/1000534/attachments/6257/16819/English.pdf (só o índice foi acessível)
- https://www.ihk.de/stuttgart/branchen/verkehrswirtschaft/sozialvorschriften-beschaeftigung/sozialvorschriften/auslesen-von-fahrerkarten-682606
- https://tachogram.com/pricing
- https://www.fieldfisher.com/en-pt/locations/portugal/insights/the-new-product-liability-directive-portugal-and-key-eu-markets-prepare-for-9-december-2026
- https://support.google.com/android-developer-console/answer/16561738?hl=en
- npm: `xlsx-js-style@1.2.0`, `@fontsource/barlow-condensed@5.3.1`, `@fontsource/ibm-plex-sans@5.3.1`, `@fontsource/ibm-plex-mono@5.3.2`
