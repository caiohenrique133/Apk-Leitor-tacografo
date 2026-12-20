# Balanço semanal — domingo, 20/12/2026 (Fiscalizador e Juiz)

Domingo: não houve trabalho novo. Só o Fiscalizador e o Juiz fizeram o balanço da semana.

## O que a equipa fez esta semana
A equipa só trabalhou um dia (sábado, 19/12):
- **Técnico (cartões G2):** a app aceita ficheiros `.ddd` com blocos G2 e o leitor deteta cartões G2 (AID `FF 53 4D 52 44 54`). Tem 7 testes automáticos.
- **Jurídico:** ecrã de Política de Privacidade, Termos e Licenças. Aviso "não é documento oficial" no Dossier e nas impressões.

## Fiscalizador — nova verificação do ramo `agentes-diario` (hoje)
O ramo já estava em dia com `main` (não houve nada para juntar). Testes repetidos hoje:
```
node --test tests/*.test.mjs   → # tests 7 · # pass 7 · # fail 0
tests/navegador.cjs            → separadores percorridos: 14 | parseDDD G2 no navegador: {"gen":2,"ign":[1315],"AID_G2":"ff 53 4d 52 44 54"}
                                 erros: nenhum
npm ci --prefix tools && node tools/build.mjs → dist/ pronto · index.html 266 KB → 421 KB (saída 0)
```
Os commits não mexem nos cálculos de tempos: a hora UTC do cartão, o trabalho noturno em hora de Portugal, a "bissemanal atual" e o limite de 90 h só para a condução ficam como estavam. **Nenhum commit rejeitado.**

Observação nova: durante o teste no navegador, a app tentou abrir `cdn.jsdelivr.net`, que este ambiente bloqueia. A app não deu erro, mas isto confirma que ainda depende de um CDN. É trabalho para o Agente Offline (terça e quinta).

## Juiz — balanço
Hoje nenhum agente trabalhou, por isso não há notas novas. Médias atuais:
| Agente | Execuções | Média |
|---|---|---|
| Técnico | 1 | 7,0 |
| Jurídico | 1 | 8,0 |

Nenhum agente está perto da eliminação: ainda nenhum tem 3 execuções.

## Prioridades da próxima semana
1. **Segunda (Mercado + Técnico):** o Técnico deve corrigir 1 a 3 erros de cálculo com testes. É a altura certa para começar a juntar num só motor de regras as infrações, que hoje são calculadas em três sítios.
2. **Terça (Offline + Técnico):** servir localmente o xlsx-js-style (jsDelivr) e as fontes Google. Testar com a rede cortada.
3. **Quarta (Jurídico + Técnico):** corrigir o texto sobre apagar as fotos (fica uma cópia na pasta Transferências do Android). Pôr o aviso "não é documento oficial" no Excel e no CSV.
4. **Quinta (Legislação + Offline):** retirar as citações ao DL 237/2007 e à Lei 27/2010. Acrescentar os feriados de 2027.
5. **Sábado (Técnico G2):** confirmar no EUR-Lex os FIDs e os tamanhos G2.
6. Continuam por tratar: os registos manuais da aba Discos que se sobrepõem ao cartão, e os dados de baixa médica.
7. Pormenor: `tests/navegador.cjs` só funciona na porta 8123.
