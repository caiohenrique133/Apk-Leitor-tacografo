# 06 — Design, UX, marca e marketing · Controle de Tacógrafo v5.1

Feito a 18/12/2026 no clone `/home/claude/agentes/design`, ramo **`agente-design`** (commit local, sem push). Entregas em `/home/claude/agentes/design_entregas/`.
Todos os prints usam **dados fictícios** ("CONDUTOR EXEMPLO", cartão inventado `P00000012345670`), gerados com o gerador de `.ddd` sintéticos do agente técnico (`tecnico/tools/testes/gerador.js`, copiado para `design_entregas/scripts/` com o nome trocado para "EXEMPLO"). Relógio do browser fixo em 18/12/2026 15:00 UTC; telemóvel 390×844, escala 2.

---

## 1. Resumo

1. A app tem uma identidade forte (asfalto + âmbar, Barlow Condensed) e o ecrã inicial já tem a melhor peça: "Posso voltar a trabalhar a partir de…". Mas **não responde a "quanto ainda posso conduzir"** e o resto do Painel são totais do período.
2. Em **tema claro** (o padrão) as cores de estado **falhavam o contraste WCAG AA**: âmbar de aviso 2,95:1, verde 3,41:1, verde sobre etiqueta 2,99:1, "muito grave" ≈2,9:1. Corrigido: agora todas ≥4,7:1.
3. **Quase todos os alvos de toque tinham menos de 44 px** (campos 27–35 px, botões 35–37 px, caixas de seleção 13–16 px). Corrigido no telemóvel: 0 alvos abaixo de 44 px em 12 das 14 abas (nas outras 2 sobram só caixas de seleção de 22 px).
4. As alterações são **só CSS**, num único bloco no fim do `<style>` (93 linhas inseridas, nenhuma alterada) → junta-se facilmente com o trabalho dos outros agentes. As 14 abas abrem sem erros de JavaScript, antes e depois, em claro e escuro.
5. Marca recomendada: **Pausa45**. Ficha da Play Store, landing page, 6 capturas 1080×1920, plano de 30 dias e preços prontos em `design_entregas/`.

---

## 2. Auditoria — os 10 problemas mais importantes

Prints "antes": `/home/claude/agentes/design_entregas/prints/antes/NN_<aba>_<light|dark>.png` (página inteira, 780 px de largura = 390 px × 2). Prints "depois": mesma estrutura em `prints/depois/`. `00_menu_*.png` = menu aberto.

| # | Problema | Onde se vê (prints antes) | Medição | Estado |
|---|---|---|---|---|
| 1 | **Ecrã inicial não diz "o que preciso de saber agora"**. Mostra a hora a que pode voltar a trabalhar (bom), mas não mostra condução restante hoje / esta semana / bissemanal nem a próxima pausa obrigatória; as margens (13:15 até 60 h, 47:30 até 90 h) estão escondidas na aba **Lei 84**. Abaixo vêm totais do período (km totais, % condução) que não ajudam a decidir nada. O cartão "Condução > 9H: 9" a âmbar mistura contagem do período com alerta. | `01_painel_light.png`, `06_lei84_light.png` | — | **Não feito** (precisa de JS). Proposta na secção 2.1 |
| 2 | **Contraste insuficiente no tema claro** (o tema por defeito): textos de estado e etiquetas abaixo de 4,5:1, `--faint` 2,61:1, cor "muito grave" `#e8742c` fixa no código. Ao sol, na cabine, os números verdes/âmbar dos cartões e as etiquetas "EM CURSO", "Faltam 6:45" leem-se mal. | `06_lei84_light.png`, `11_alertas_light.png`, `01_painel_light.png` | ver tabela 3.2 | **Corrigido** |
| 3 | **Alvos de toque pequenos** para quem usa a app no suporte da cabine, de luvas ou com pressa: campos 27–35 px, botões 35–37 px, "chips" 33 px, `summary` 19 px, caixas de seleção 13–16 px. | todas; pior em `04_manual`, `10_ferias`, `14_conta`, `02_registos` | 184/185 alvos <44 px em Registos; ver tabela 3.3 | **Corrigido** (exceto caixas de seleção de tabela: 22 px) |
| 4 | **Texto dos campos a 14 px** → o iPhone faz zoom automático ao tocar num campo (<16 px) e desarruma o ecrã. | `04_manual_light.png`, `14_conta_light.png` | 14 px | **Corrigido** (16 px no telemóvel) |
| 5 | **Formulários desalinhados**: rótulo e campo na mesma linha, quebras irregulares, campos de larguras diferentes (Discos, Férias, Conta, Destinos). Difícil de ler e de tocar. | `04_manual_light.png`, `10_ferias_light.png`, `14_conta_light.png` | — | **Corrigido** (rótulo por cima, campo a toda a largura, via `:has()`) |
| 6 | **Botão de tema flutuante tapa conteúdo** (números de cartões, colunas de tabelas, texto do rodapé) em todas as abas, no canto inferior direito, onde o polegar toca. | `01_painel_light.png` (tapa "% condução"), `07_descansos_light.png`, `13_exportar_light.png` | — | **Corrigido** (passa para o canto do cabeçalho, sai do caminho ao deslizar) |
| 7 | **Cabeçalho ocupa ~40 % do primeiro ecrã** e os filtros aparecem cortados ("Todas as semana"). O subtítulo mostra o **n.º completo do cartão** em todas as abas (aparece em qualquer print ou partilha de ecrã). | `01_painel_light.png`, `02_registos_light.png` | selects limitados a 150 px | **Parcial**: filtros a toda a largura e sem corte. Encurtar o cabeçalho e mascarar o cartão (`***5670`) precisa de JS |
| 8 | **Tabelas largas sem sinal de que há mais colunas** (Registos, Descansos, Alertas, Lei 84, Jornada): colunas como km, observações, estado ficam fora do ecrã e o utilizador não sabe que pode deslizar. | `02_registos_light.png`, `07_descansos_light.png`, `11_alertas_light.png` | — | **Corrigido** (sombra na margem quando há mais conteúdo). Ideal: cartões por dia no telemóvel (JS) |
| 9 | **Foco do teclado/comando quase invisível**: contorno âmbar de 2 px sobre branco (1,78:1) e campos com sombra a 18 % de opacidade. Contornos de campos e botões a 1,31:1. | todas (tema claro) | 1,78:1 / 1,31:1 | **Corrigido** (anel escuro de 3 px + halo âmbar; contornos de campos 3,4:1) |
| 10 | **Inconsistências visuais e de formato**: emojis (📷 🖼 🔓 ✉ ⇩ 📄 🖨 ✅ ❌) misturados com ícones SVG do menu; números em formato inglês (`0.00 €`, `79.4%` em vez de `0,00 €`, `79,4 %`); a etiqueta "Válido: 18/12/2026 12:45" parece um botão; a Fiscalização tem "Checklist de inspeção" com ✅/❌ e semáforo, com aspeto de documento oficial (o relatório 03, R2, pede para mudar). | `09_extras_light.png`, `12_fisc_light.png`, `13_exportar_light.png`, `04_manual_light.png` | — | **Não feito** (textos e ícones estão dentro do JS de cada aba) |

Nota: os campos de data aparecem como `mm/dd/yyyy` nos prints porque o Chromium sem interface usa o formato do sistema; num telemóvel em português aparece o formato local. Não é um problema da app.

### 2.1 Proposta para o ecrã inicial (para quem mexer no JS)
Ordem de cima para baixo, só o que serve para decidir agora:
1. **Estado agora** (uma frase grande): "Em descanso desde 12:45 · podes voltar às 21:45 (reduzido) ou 23:45 (regular)" — já existe.
2. **Três barras de "quanto falta"**: condução hoje (x de 9 h/10 h), condução esta semana (x de 56 h), condução em 2 semanas (x de 90 h); e "próxima pausa obrigatória em hh:mm" se estiver a conduzir. Os valores já são calculados para a aba Lei 84.
3. **Avisos dos últimos 7 dias** (máx. 3, com link para Alertas).
4. Prazo da descarga do cartão (dias até aos 28).
5. Totais do período (km, horas) → descer para o fim ou para Registos.

---

## 3. Alterações feitas e testadas

Commit `38294c8` no ramo `agente-design` — só `index.html`, **93 linhas inseridas num único bloco antes de `</style>`** ("Design v5.2"), nenhuma linha existente alterada, nenhuma função, ID, classe ou lógica mexida. Para reverter, apagar o bloco.

### 3.1 O que muda
- **Tokens do tema claro** (sobrepostos no fim): `--ok #14794F`, `--warn #8A5A00`, `--bad #B42318`, `--info #2B5F8E`, `--dim #565E68`, `--faint #6B737C`, `--line #D6D3CA`; novos `--campo` (contorno de campos), `--laranja` (muito grave), `--foco`, `--toque: 44px`. O âmbar `#FFB400` da marca mantém-se para fundos e destaques (não é usado como cor de texto sobre branco).
- **Tema escuro**: `--bad #EF6B6B`, `--faint #A0A7B0`, `--line #3A4048`, `--campo`, `--laranja #F0883E`, foco âmbar.
- **Foco visível** em botões, campos, ligações e `summary`.
- **"Muito grave"** passa a usar `--laranja` (antes `#e8742c` fixo).
- **Tabelas**: sombra nas margens quando há colunas escondidas.
- **Telemóvel (≤980 px)**: botões/campos/chips ≥44 px; texto dos campos a 16 px; caixas de seleção 22 px; formulários com rótulo por cima; textos pequenos (+1 px: etiquetas dos cartões, notas, cabeçalhos de tabela, rodapé); botão de tema no canto do cabeçalho; filtros a toda a largura; número do Painel maior (44 px) e moldura mais grossa.
- **Impressão**: botão de tema escondido, tabelas com fundo branco.
- Ecrãs >980 px (computador): sem alterações visíveis além das cores e do foco (verificado em `prints/depois/desktop/`).

### 3.2 Contraste (WCAG 2.1) — medido com `scripts/contraste.py`

| Par (tema claro) | Antes | Depois |
|---|---|---|
| texto secundário sobre fundo | 4,43:1 | 5,96:1 |
| `--faint` sobre branco | 2,61:1 ✗ | 4,81:1 |
| verde OK sobre branco | 3,41:1 ✗ | 5,42:1 |
| âmbar de aviso sobre branco | 2,95:1 ✗ | 5,93:1 |
| vermelho sobre branco | 4,38:1 ✗ | 6,57:1 |
| azul info sobre branco | 4,45:1 ✗ | 6,71:1 |
| verde sobre etiqueta verde | 2,99:1 ✗ | 4,74:1 |
| âmbar sobre etiqueta âmbar | 2,65:1 ✗ | 5,33:1 |
| vermelho sobre etiqueta vermelha | 3,64:1 ✗ | 5,46:1 |
| "muito grave" sobre branco | ≈2,9:1 ✗ | 5,43:1 |
| contorno de campos | 1,31:1 ✗ | 3,40:1 (≥3:1, critério 1.4.11) |

Tema escuro: já passava quase tudo; `--faint` 2,96 → 6,67:1 e vermelho sobre etiqueta 4,28 → 5,08:1.

### 3.3 Alvos de toque — medido com `scripts/alvos.py` (elementos visíveis com altura ou largura <44 px, tema claro, 390 px)

| Aba | Antes | Depois |
|---|---|---|
| Painel | 3/4 | 0/5 |
| Registos | 184/185 | 45/186 (só as caixas de seleção da tabela, 22 px) |
| Leitor | 3/4 | 0/5 |
| Discos | 19/20 | 0/21 |
| Jornada | 4/5 | 0/6 |
| Lei 84 | 4/5 | 0/6 |
| Descansos | 3/4 | 0/5 |
| Destinos | 6/7 | 0/8 |
| Extras | 15/16 | 0/17 |
| Férias | 15/16 | 0/17 |
| Alertas | 3/4 | 0/5 |
| Fiscalização | 9/10 | 0/11 |
| Exportar | 12/13 | 0/14 |
| Conta | 33/34 | 7/35 (só as caixas de seleção dos dias da escala, 22 px) |

(O total muda +1 porque o botão de tema passou a contar como parte da página.)

### 3.4 Testes
- `scripts/prints.py` percorre as 14 abas (`TABS`, `TAB='x';nav();render()`) em **claro e escuro**, antes e depois: **0 erros de JavaScript** (`pageerror` e `console.error`) nas 4 passagens.
- Computador 1280 px (Painel, Discos, Fiscalização, menu): sem erros, aspeto igual ao original.
- Os únicos pedidos de rede falhados foram ao `cdn.jsdelivr.net` (biblioteca Excel, bloqueada pelo proxy deste ambiente) — não afeta as abas.
- **Não testado**: Safari/iPhone real e WebView Android antigo. A disposição dos formulários usa `:has()` (Chrome/WebView 105+, Safari 15.4+); num motor mais antigo a regra é ignorada e fica a disposição original.

### 3.5 Para quem juntar os ramos
- O bloco está imediatamente antes de `</style>`. Se outro agente acrescentar CSS no mesmo sítio, manter o bloco "Design v5.2" **por último** (sobrepõe tokens).
- `sw.js` continua com `CACHE = 'tacografo-v5.1'`: quem tem a PWA instalada pode continuar a ver o CSS antigo até a cache mudar. Subir a versão na junção final (não mexi para não criar conflito).

---

## 4. Marca

O relatório 03 diz que "Controle de Tacógrafo" é demasiado descritivo para registar. Propostas (nomes evocativos, curtos, que se dizem bem em português de Portugal e do Brasil):

| Nome | Ideia | O que encontrei na pesquisa | Avaliação |
|---|---|---|---|
| **Pausa45** ⭐ | A pausa de 45 min que todo o motorista conhece; número fácil de lembrar | Nenhuma app chamada "Pausa45" nas pesquisas. Existem apps de bem-estar com "Pausa" no nome ([Pausa — Guided breathing](https://apps.apple.com/app/id6733246058), [Pausa medvetet](https://apps.apple.com/app/id1466688239), [Pausapp](https://apps.apple.com/za/app/pausapp/id1477271625)). A pesquisa "Pausa 45" + tacógrafo só devolveu páginas de regras e outras apps de tacógrafo ([DriverPro](https://apps.apple.com/kn/app/driverpro/id1663772593), [Tachograph](https://apps.apple.com/py/app/tachograph/id1324222679)) | **Recomendado.** Ligado ao setor, sem ser descritivo do produto; o "45" dá distinção. Risco: "pausa" é palavra comum — a marca protege o conjunto, não a palavra |
| **Rodagem** | "Faixa de rodagem", "estar em rodagem" | Nenhuma app "Rodagem" encontrada; nomes parecidos: [Rodar](https://apps.apple.com/us/app/rodar/id1579726054), [Rodado](https://apps.apple.com/us/app/rodado/id6467675321), [Rodopag](https://apps.apple.com/sn/app/rodopag/id6504822548), [Rodar Mobile](https://apps.apple.com/br/app/rodar-mobile/id1107818934) | Alternativa. Palavra comum do português; pode ser mais difícil de registar e de encontrar em pesquisas |
| **Ponteiro** | O ponteiro do disco analógico | Encontrei **[Ponteiro Online](https://apps.apple.com/br/app/ponteiro-online/id6480212944?l=en-GB)** (Brasil, categoria Negócios, **controlo de ponto/horas de trabalho**) e apps de jornada de motoristas com "Ponto" ([Pontotel](https://www.pontotel.com.br/tacografo/), [Ponto Motoristas](https://apps.apple.com/us/app/id1534185111)) | **Não recomendado** se houver planos para o Brasil: mesmo setor (horas de trabalho) → risco de confusão |

**Não foi feita** pesquisa de marcas registadas (TMview / INPI / EUIPO, classes 9 e 42) nem de disponibilidade de domínios; é obrigatória antes de escolher (relatório 03, R18). Nada foi registado.

**Slogan:** *"As tuas horas de estrada, claras como o dia."* · Alternativa curta: *"Sabe a que horas voltas ao volante."*

**Paleta** (já em uso, valores finais com contraste verificado):

| Papel | Cor | Uso |
|---|---|---|
| Asfalto | `#15191E` | fundo escuro, texto principal, botões no tema claro |
| Âmbar sinal | `#FFB400` | marca, destaques, botão principal, faixa tracejada (nunca texto sobre branco) |
| Papel | `#F4F4F1` / branco | fundo e cartões do tema claro |
| Verde estrada | `#14794F` (claro) / `#2FB87D` (escuro) | dentro dos limites |
| Âmbar escuro | `#8A5A00` / `#F2C14E` | aviso em texto |
| Laranja | `#B54708` / `#F0883E` | muito grave |
| Vermelho | `#B42318` / `#EF6B6B` | infração / limite ultrapassado |
| Azul | `#2B5F8E` / `#5A9AD6` | informação, outros trabalhos |
Tipos: Barlow Condensed (títulos, números grandes), IBM Plex Sans (texto), IBM Plex Mono (horas e datas).

**Tom de voz:**
- Fala como um **colega de cabine experiente**, não como polícia nem como advogado. Trata por **"tu"** (a app já o faz).
- Frases curtas, número primeiro: "Podes voltar às 21:45." e não "O período de repouso diário termina às…".
- Verbos honestos: *mostra, avisa, ajuda a perceber, confirma no tacógrafo*. Nunca: *garante, certifica, oficial, aprovado, zero multas*.
- Português de Portugal: camião, telemóvel, ecrã, descarga, fiscalização. Siglas só com explicação na primeira vez.
- Quando há um aviso: dizer o quê, quando e a regra — sem dramatizar.

---

## 5. Marketing — índice dos ficheiros

Pasta: `/home/claude/agentes/design_entregas/`

| Ficheiro | Conteúdo |
|---|---|
| `ficha_google_play.md` | Título (30/30 car.), descrição curta (76/80), descrição longa (2204/4000), 8 textos para capturas, avisos antes de publicar |
| `landing_page.md` | Texto da página: topo, problema, como funciona, funcionalidades, privacidade, "feito por um motorista", empresas, preços, FAQ, rodapé legal, chamadas à ação |
| `capturas/captura_1_painel.png` … `captura_6_jornada.png` | 6 capturas promocionais **1080×1920 PNG** (moldura de telemóvel + título + "Dados de exemplo · ecrã real da app"), feitas da app **depois** das melhorias. Na captura 3 (Fiscalização) foi escondida, só na imagem, a secção "Checklist de inspeção" que vem por baixo da lista de infrações (o relatório 03 pede para mudar esse texto). Regenerar: `python3 scripts/capturas.py <app> capturas` |
| `plano_lancamento_30dias.md` | 4 semanas com canais (WhatsApp, grupos de Facebook, TikTok/Reels, YouTube, fórum, anúncios, áreas de serviço, centros de formação CAM, ANTRAM, sindicatos, transportadoras), mensagens e custos (≈240–430 €) |
| `precos.md` | Grátis / Pro 2,99 €/mês ou 24,99 €/ano / Empresa 3,49 €/condutor/mês (anual), justificado com Tachogram, TachoData, TachoScan e Tachomaster |
| `prints/antes/`, `prints/depois/` | 30 + 30 prints (14 abas × claro/escuro + menu), `prints/depois/desktop/` (4) |
| `scripts/` | `prints.py` (prints + teste das 14 abas), `alvos.py` (alvos de toque), `contraste.py` (WCAG), `capturas.py` (imagens promocionais), `dados_exemplo.js` + `gerador.js` (dados fictícios) |

Afirmações evitadas em todos os textos: "aprovado pela ACT/IMT", "oficial", "garante zero multas", "lê todos os cartões", "funciona no iPhone com leitor". Cada texto inclui o aviso de ferramenta pessoal de apoio.

---

## 6. Pesquisas feitas (links)

- Marca: pesquisas "Pausa45 app", "Pausa 45 tacógrafo/camionista/motorista app", "CronoRota app/marca" (descartado: muitos nomes "Crono…" em controlo de horas, ex. [Veosat Crono](https://apps.apple.com/us/app/id1499444944), [Cronotime](https://apps.apple.com/pg/app/cronotime-timecontrol/id1214369441)), "Ponteiro app motoristas tacógrafo", "Ponteiro app apps.apple.com", "Rodagem app". Resultados relevantes nos links da secção 4.
- ANTRAM: [brochura de associados 2024](https://antram.pt/attachments/upload/Documentos%20Associativos/Brochura%20ANTRAM%20Site_v2024.pdf) — tem Programa de Parcerias (inclui informática), Revista ANTRAM, newsletter e vende a plataforma de registo de tempos **RITT**; não indica número de associados nem preços de publicidade.
- Grupos de Facebook / WhatsApp e canais de YouTube de motoristas portugueses: **não confirmados** — as pesquisas ("grupo Facebook motoristas de pesados Portugal", "YouTube canal camionista português") só devolveram notícias e listas genéricas. O plano inclui encontrá-los à mão.
- Sindicatos: FECTRANS aparece numa [notícia](https://www.noticiasaominuto.com/economia/1310666/fectrans-vai-pedir-inspecoes-para-impedir-fugas-contributivas); interesse em parceria não confirmado.
- Fórum: [forum.motorguia.net](https://forum.motorguia.net/goto/post?id=1129114) apareceu nos resultados; existência de secção de pesados não confirmada.
- Preços dos concorrentes: do relatório 01 (não repetidos aqui).

---

## 7. Próximos passos sugeridos (fora do âmbito "só CSS")
1. Ecrã inicial com "quanto falta" (secção 2.1).
2. Formatação portuguesa dos números (`toLocaleString('pt-PT')`) e máscara do n.º do cartão no cabeçalho.
3. Trocar emojis por ícones SVG do mesmo conjunto do menu.
4. Registos/Descansos/Alertas em cartões por dia no telemóvel, em vez de tabelas largas.
5. Mudar o texto da Fiscalização conforme o relatório 03 (T6/T24) e só depois usá-la no marketing.
6. Ícone da app com a nova marca (proposta: o camião atual + selo âmbar "45") — não desenhado.
