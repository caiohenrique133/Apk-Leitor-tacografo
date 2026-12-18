#!/bin/sh
# Teste do SiteLocal (servir ficheiros locais + atualização) numa JVM, sem SDK Android.
# Uso (na raiz do repositório): sh android/teste-jvm/correr.sh
set -e
RAIZ=$(cd "$(dirname "$0")/../.." && pwd)
T=$(mktemp -d)
# versão do APK: dist atual em assets/www
node "$RAIZ/tools/build.mjs" >/dev/null
mkdir -p "$T/assets" && cp -r "$RAIZ/dist" "$T/assets/www" && rm -f "$T/assets/www/Tacografo.apk"
# versão «nova» do site: mesma app com o texto da versão mudado
mkdir -p "$T/v2/tools"
cp -r "$RAIZ/index.html" "$RAIZ/sw.js" "$RAIZ/manifest.json" "$RAIZ/icons" "$RAIZ/fonts" "$RAIZ/vendor" "$T/v2/"
cp "$RAIZ/tools/build.mjs" "$T/v2/tools/" && ln -s "$RAIZ/tools/node_modules" "$T/v2/tools/node_modules"
sed -i 's/>v\([0-9.]*\) · dados neste aparelho</>v\1-teste · dados neste aparelho</' "$T/v2/index.html"
sleep 1; node "$T/v2/tools/build.mjs" >/dev/null
python3 -m http.server 8799 --bind 127.0.0.1 -d "$T/v2/dist" >/dev/null 2>&1 & SRV=$!
sleep 1
mkdir -p "$T/classes" "$T/files"
javac -nowarn -encoding UTF-8 -d "$T/classes" $(find "$(dirname "$0")/stubs" -name '*.java') \
  "$RAIZ/android/app/src/main/java/pt/caio/tacografo/SiteLocal.java" "$(dirname "$0")/TesteSiteLocal.java"
java -Dstdout.encoding=UTF-8 -cp "$T/classes" pt.caio.tacografo.TesteSiteLocal "$T/assets/www" "$T/files" "http://127.0.0.1:8799/" "$T/v2/dist" || R=$?
kill $SRV; rm -rf "$T"
exit ${R:-0}
