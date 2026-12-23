# APK Leitor tacografo
Leitor de dados tacografo

App **Controle de Tacógrafo (v5.5)**, publicada como PWA no Vercel:
https://apk-leitor-tacografo.vercel.app/

Sem dados pessoais no código: quem abre a app pela primeira vez cria a sua conta de condutor no ecrã de
boas-vindas. Cada aparelho pode ter várias contas, cada uma com os seus próprios dados (notas, ficheiros do
cartão e fotos dos discos), guardados só nesse aparelho.

## Vercel

O repositório está pronto para o Vercel sem compilação: em vercel.com → **Add New → Project** → importar
`Apk-Leitor-tacografo` → Framework Preset **Other**, Build Command e Output Directory vazios → **Deploy**.
O `vercel.json` impede que o `sw.js`, o `manifest.json` e o `index.html` fiquem presos em cache,
para que cada push chegue logo ao telemóvel.

## Funciona sem internet (desde a v5.2)

- Tudo o que a app precisa está no repositório: fontes em `fonts/` (OFL), biblioteca Excel em `vendor/`
  (xlsx-js-style 1.2.0). O `index.html` não carrega nada de servidores externos (o `build.mjs` recusa).
- `sw.js` guarda todos os ficheiros na instalação e serve-os da cache. Versão nova: descarrega-se em segundo
  plano e aparece «Nova versão · Atualizar». O build acrescenta ao nome da cache um hash do conteúdo.
- A nuvem (Supabase) é a única coisa que precisa de rede: as alterações feitas sem rede ficam em fila e
  sincronizam quando a rede volta (com «Sincronizar ao abrir e quando a rede voltar» ligado).
- Teste: `python3 tools/teste_offline.py dist` (PWA) e `python3 tools/teste_offline.py --apk android/app/src/main/assets/www`
  (imita a app Android sem rede desde o primeiro arranque); `sh android/teste-jvm/correr.sh` testa o `SiteLocal.java`.

## App Android

A pasta `android/` tem a app nativa: abre a app no endereço do Vercel e dá-lhe acesso direto ao leitor de cartões USB
(ponte `window.AndroidUsb`), que o Chrome bloqueia em páginas web. Os ficheiros da app vão dentro do APK
(`assets/www`, gerados por `node tools/build.mjs --android`) e são servidos localmente pelo `SiteLocal.java` no
mesmo endereço (mesma origem: os dados guardados continuam lá). Com rede, a app descarrega sozinha as versões
novas do site (`versao.json` + sha256). Cada alteração em `android/` é compilada
pelo GitHub Actions e publicada em **Releases**:
https://apk-leitor-tacografo.vercel.app/Tacografo.apk
(o GitHub Actions coloca cada APK novo em `apk/` e o Vercel publica-o; o repositório é privado)

## Código fonte e versão publicada

- Código fonte legível: `index.html`, `sw.js`, `manifest.json`, `icons/` e `android/` (raiz do repositório).
- Versão publicada: o Vercel corre `node tools/build.mjs`, que gera `dist/` com o JavaScript ofuscado e o
  HTML/CSS minificado. É essa versão que o site e a app Android abrem.
- Para gerar `dist/` no computador: `npm ci --prefix tools` e depois `node tools/build.mjs`.
- Licença: todos os direitos reservados (ver `LICENSE`).
