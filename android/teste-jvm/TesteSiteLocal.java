package pt.caio.tacografo;

import android.content.Context;
import android.content.res.AssetManager;
import android.net.Uri;
import android.webkit.WebResourceResponse;
import java.io.File;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;

/** Testa SiteLocal numa JVM: java TesteSiteLocal <assets www (versão do APK)> <files dir vazio> <url do site com versão nova> */
public class TesteSiteLocal {
    static int falhas = 0;
    static void ok(boolean c, String m) { System.out.println((c ? "OK    " : "FALHA ") + m); if (!c) falhas++; }
    static String corpo(WebResourceResponse r) throws Exception { return r == null ? null : new String(SiteLocal.tudo(r.data), StandardCharsets.UTF_8); }

    public static void main(String[] a) throws Exception {
        Context c = new Context();
        c.assets = new AssetManager(); c.assets.raiz = new File(a[0]).getParentFile(); // assets/ (contém www/)
        c.filesDir = new File(a[1]);
        SiteLocal s = new SiteLocal(c, a[2]);
        s.iniciar();
        String H = "https://" + SiteLocal.HOST;
        // versão do APK (ex.: 5.3) lida do versao.json gerado pelo build — o teste não depende do número da versão
        String V = new String(Files.readAllBytes(new File(a[0], "versao.json").toPath()), StandardCharsets.UTF_8)
            .replaceAll("(?s).*\"versao\"\\s*:\\s*\"([^\"]*)\".*", "$1");

        WebResourceResponse r = s.servir("GET", Uri.parse(H + "/"));
        String html = corpo(r);
        ok(r != null && r.mime.equals("text/html") && html.contains("v" + V + " · dados neste aparelho"), "1. / servido do APK (assets/www), sem rede: " + (r == null ? null : r.mime));
        r = s.servir("GET", Uri.parse(H + "/fonts/ibm-plex-sans-latin-400-normal.woff2"));
        ok(r != null && r.mime.equals("font/woff2") && r.enc == null, "2. fonte woff2 servida localmente");
        r = s.servir("GET", Uri.parse(H + "/sw.js"));
        ok(r != null && r.mime.equals("application/javascript") && "/".equals(r.headers.get("Service-Worker-Allowed")), "3. sw.js com MIME JavaScript");
        r = s.servir("GET", Uri.parse(H + "/vendor/xlsx.bundle.js?x=1"));
        ok(r != null, "4. vendor/xlsx.bundle.js servido (com ?query)");
        ok(s.servir("GET", Uri.parse(H + "/Tacografo.apk")) == null, "5. .apk vai à rede (não é servido localmente)");
        ok(s.servir("GET", Uri.parse("https://xxxx.supabase.co/rest/v1/dados")) == null, "6. outro domínio (nuvem) vai à rede");
        ok(s.servir("POST", Uri.parse(H + "/index.html")) == null, "7. POST vai à rede");
        ok(s.servir("GET", Uri.parse(H + "/../../etc/passwd")) == null && SiteLocal.caminho("/a/../b") == null, "8. caminhos com .. recusados");
        ok(s.servir("GET", Uri.parse("http://" + SiteLocal.HOST + "/")) == null, "9. http (sem s) não é servido");
        ok(s.servir("GET", Uri.parse(H + "/nao-existe.js")) == null, "10. ficheiro desconhecido vai à rede");
        ok(s.descricao().startsWith("apk|tacografo-v" + V + "-"), "11. descricao(): " + s.descricao());

        // atualização a partir do «site»
        boolean nova = s.atualizar(true);
        ok(nova, "12. atualizar(): versão nova descarregada e instalada");
        html = corpo(s.servir("GET", Uri.parse(H + "/index.html")));
        ok(html != null && html.contains("v" + V + "-teste · dados neste aparelho"), "13. depois da atualização, index.html é o novo");
        ok(s.descricao().startsWith("atualizado|"), "14. descricao(): " + s.descricao());
        ok(!s.atualizar(true), "15. segunda verificação: nada de novo");
        ok(!s.atualizar(false), "16. verificação não forçada dentro dos 30 min: não vai à rede");

        // reinício: files/www mais recente do que o APK → continua a usar o atualizado
        SiteLocal s2 = new SiteLocal(c, a[2]); s2.iniciar();
        ok(s2.descricao().startsWith("atualizado|"), "17. ao reabrir, usa a versão descarregada");
        // APK novo, mais recente do que a descarregada → apaga files/www
        File vj = new File(a[1], "www/versao.json");
        String j = new String(Files.readAllBytes(vj.toPath()), StandardCharsets.UTF_8).replaceFirst("\"gerado\": \"[^\"]+\"", "\"gerado\": \"2000-01-01T00:00:00.000Z\"");
        Files.write(vj.toPath(), j.getBytes(StandardCharsets.UTF_8));
        SiteLocal s3 = new SiteLocal(c, a[2]); s3.iniciar();
        ok(s3.descricao().startsWith("apk|") && !new File(a[1], "www").exists(), "18. APK mais recente do que a cópia descarregada: volta aos ficheiros do APK");

        // site sem rede / inacessível → nada muda
        SiteLocal s4 = new SiteLocal(c, "http://127.0.0.1:9/"); s4.iniciar();
        ok(!s4.atualizar(true) && s4.descricao().startsWith("apk|"), "19. sem rede: atualizar() falha em silêncio e fica a versão do APK");
        // ficheiro corrompido no site (sha256 não bate certo) → não instala nada
        if (a.length > 3) {
            File sv = new File(a[3]);
            File vs = new File(sv, "versao.json");
            String jj = new String(Files.readAllBytes(vs.toPath()), StandardCharsets.UTF_8)
                .replaceFirst("\"gerado\": \"[^\"]+\"", "\"gerado\": \"2999-01-01T00:00:00.000Z\"").replaceFirst("\"cache\": \"[^\"]+\"", "\"cache\": \"tacografo-corrompida\"");
            Files.write(vs.toPath(), jj.getBytes(StandardCharsets.UTF_8));
            Files.write(new File(sv, "index.html").toPath(), "<html>alterado</html>".getBytes(StandardCharsets.UTF_8));
            SiteLocal s5 = new SiteLocal(c, a[2]); s5.iniciar();
            boolean inst = s5.atualizar(true);
            String h5 = corpo(s5.servir("GET", Uri.parse(H + "/index.html")));
            ok(!inst && h5.contains("v" + V + " · dados neste aparelho") && !new File(a[1], "www-novo").exists(), "20. ficheiro corrompido no site: atualização recusada, fica tudo como estava");
        }
        System.out.println(falhas == 0 ? "RESULTADO: OK" : "RESULTADO: " + falhas + " FALHA(S)");
        System.exit(falhas == 0 ? 0 : 1);
    }
}
