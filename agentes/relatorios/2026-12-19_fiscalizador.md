# Fiscalizador — 19/12/2026 (sábado)

Agentes do dia: **Técnico** (cartões de 2.ª geração) e **Jurídico** (privacidade, termos, licenças).
Os dois ramos foram juntados em `agentes-diario` sem conflitos (commits `3c3bad1` e `137ebda`).

## Decisões do dono — verificação
Nenhum dos commits mexe nos cálculos de tempos: hora UTC do cartão, trabalho noturno em hora de Portugal, "bissemanal atual" (2 semanas fixas, condução + outros trabalhos + disponibilidade) e limite de 90 h só para a condução ficam como estavam. **Nenhum commit rejeitado.**

## Agente Técnico — `db4c198` (aceite)
Li o diff completo de `parseDDD`, `temAppG2` e `rdLerCartao`.
- A leitura G1 no leitor não mudou: o SELECT da aplicação G2 só é feito no fim, depois de ler tudo, e os erros são apanhados.
- `parseDDD` passa a aceitar blocos appendix 02/03. Lê a identificação e as atividades G2. Os outros blocos G2 ficam em `p.g2.ignorados`.
- O campo `p.gen` mudou de significado. Confirmei com grep que não é usado noutro sítio.

Testes repetidos por mim:
```
node --test tests/*.test.mjs   → tests 7 · pass 7 · fail 0
tests/navegador.cjs            → separadores percorridos: 14 | parseDDD G2 no navegador: {"gen":2,"ign":[1315],...} · erros: nenhum
```
Teste meu, independente (`.ddd` sintético G1+G2 com 7 dias, carregado na app com `RAW.push` + `rebuild()` e todas as abas percorridas COM dados):
```
{"gen":2,"dias":7,"ident":"NOME TESTE","ign":[1312,1316],"rows":7,"avisoFisc":true,"avisoPainel":false,"legal":true}
erros: nenhum
```
**Ressalva:** o EUR-Lex não abriu neste ambiente. O agente leu as tabelas do Anexo IC em cópias onde estavam em imagem, e por isso disse com honestidade o que ficou por confirmar: FIDs e tamanhos G2, e a correspondência appendix 02/03 ↔ DF Tachograph_G2.

## Agente Jurídico — `b09ccdb` (aceite)
Li o diff completo e comparei as afirmações dos textos com o código:
- A app Android abre `https://apk-leitor-tacografo.vercel.app/` (MainActivity.java): ✔ certo.
- "As fotos dos discos não são enviadas": as fotos ficam numa IndexedDB separada (`FDB`), e `nvFicheiros` só envia a base `IDB`: ✔ certo.
- O botão ✕ em "Contas neste aparelho" apaga o localStorage e as duas bases de dados: ✔ certo. **Pequena imprecisão:** na app Android as fotos são também copiadas para *Transferências › Tacografo › Fotos discos*, e essa cópia **não** é apagada. Fica pendente corrigir o texto.
- O xlsx-js-style é mesmo carregado do jsDelivr (`index.html` e `sw.js`): ✔ certo.

Teste: o ecrã "Privacidade e termos" abre e mostra as licenças e a CNPD. O aviso "não é documento oficial" aparece na Fiscalização e não no Painel (ver o teste acima).

## Build
`npm ci --prefix tools && node tools/build.mjs` → `dist/ pronto · index.html 266 KB → 421 KB` (saída 0). A pasta `dist/` não está no git.

## Pendente para os próximos dias
1. Técnico: confirmar no EUR-Lex (versão HTML, tabelas em texto) os FIDs e tamanhos G2 antes de ler os EFs G2 no leitor.
2. Jurídico: corrigir o texto sobre apagar as fotos (cópia na pasta Transferências do Android). Pôr o aviso no Excel e no CSV. Avisar quando um dia da aba Discos já tem dados do cartão.
3. O script `tests/navegador.cjs` só funciona na porta 8123 (porta fixa no código).
