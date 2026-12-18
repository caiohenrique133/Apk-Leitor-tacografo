package pt.caio.tacografo;

import android.content.Context;
import android.net.Uri;
import android.webkit.WebResourceResponse;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.Locale;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * A app web servida de dentro do telemóvel, para arrancar sem rede.
 *
 * Os pedidos ao endereço de sempre (https://apk-leitor-tacografo.vercel.app/...) são respondidos com:
 *   1. files/www  — a última versão descarregada do site (se for mais recente do que a do APK), ou
 *   2. assets/www — a versão que veio dentro do APK (gerada por «node tools/build.mjs --android»).
 * A origem continua a ser a mesma (https://apk-leitor-tacografo.vercel.app), por isso o localStorage,
 * o IndexedDB e o service worker de antes continuam lá: não há dados a migrar.
 *
 * Atualização: com rede, {@link #atualizar(boolean)} lê versao.json do site, descarrega só os ficheiros
 * que mudaram, confirma o sha256 de cada um e troca a pasta de uma só vez. Se algo falhar, fica tudo
 * como estava. O APK (.apk) e os outros domínios (nuvem) vão sempre pela rede.
 */
final class SiteLocal {

    static final String HOST = "apk-leitor-tacografo.vercel.app";
    static final long INTERVALO_MS = 30L * 60 * 1000;   // no máximo uma verificação a cada 30 min (salvo se forçada)
    static final int MAX_FICHEIRO = 20 * 1024 * 1024;

    final Context ctx;
    final String base;          // endereço do site, terminado em '/'
    final File dir, novo, velho;
    volatile boolean usaFicheiros;
    long ultimaVerificacao;

    SiteLocal(Context c) { this(c, "https://" + HOST + "/"); }

    SiteLocal(Context c, String base) {
        this.ctx = c;
        this.base = base;
        File f = c.getFilesDir();
        dir = new File(f, "www");
        novo = new File(f, "www-novo");
        velho = new File(f, "www-velho");
    }

    /* ---------- versao.json ---------- */
    static final class Versao {
        String cache = "", gerado = "";
        final Map<String, String> ficheiros = new LinkedHashMap<>();
    }

    /** Lê o versao.json gerado pelo tools/build.mjs (formato fixo: "cache", "gerado" e "ficheiros": {"caminho": "sha256"}). */
    static Versao le(String json) {
        if (json == null) return null;
        Versao v = new Versao();
        Matcher m = Pattern.compile("\"cache\"\\s*:\\s*\"([^\"]*)\"").matcher(json);
        if (m.find()) v.cache = m.group(1);
        m = Pattern.compile("\"gerado\"\\s*:\\s*\"([^\"]*)\"").matcher(json);
        if (m.find()) v.gerado = m.group(1);
        int i = json.indexOf("\"ficheiros\"");
        if (i < 0) return null;
        m = Pattern.compile("\"([^\"]+)\"\\s*:\\s*\"([0-9a-f]{64})\"").matcher(json.substring(i));
        while (m.find()) v.ficheiros.put(m.group(1), m.group(2));
        return v.ficheiros.isEmpty() || v.cache.isEmpty() ? null : v;
    }

    Versao versaoAssets() {
        try (InputStream in = ctx.getAssets().open("www/versao.json")) { return le(texto(in)); }
        catch (IOException e) { return null; }
    }

    Versao versaoFicheiros() {
        File f = new File(dir, "versao.json");
        if (!f.isFile()) return null;
        try (InputStream in = new FileInputStream(f)) { return le(texto(in)); }
        catch (IOException e) { return null; }
    }

    Versao versaoAtual() { return usaFicheiros ? versaoFicheiros() : versaoAssets(); }

    /** Ao arrancar: usa files/www só se for mais recente do que a versão do APK (um APK novo traz ficheiros novos). */
    void iniciar() {
        apaga(novo);
        apaga(velho);
        Versao a = versaoAssets(), f = versaoFicheiros();
        if (f != null && (a == null || f.gerado.compareTo(a.gerado) > 0)) usaFicheiros = true;
        else { usaFicheiros = false; apaga(dir); }
    }

    /** Descrição curta para diagnóstico: origem e nome da cache. */
    String descricao() {
        Versao v = versaoAtual();
        if (v == null) return "rede";
        return (usaFicheiros ? "atualizado" : "apk") + "|" + v.cache + "|" + v.gerado;
    }

    /* ---------- servir pedidos da WebView e do service worker ---------- */
    WebResourceResponse servir(String metodo, Uri u) {
        try {
            if (u == null || !"GET".equalsIgnoreCase(metodo)) return null;
            if (!HOST.equalsIgnoreCase(u.getHost()) || !"https".equalsIgnoreCase(u.getScheme())) return null;
            String p = caminho(u.getPath());
            if (p == null) return null;
            InputStream in = abre(p);
            if (in == null) return null;   // ficheiro desconhecido: vai à rede, como antes
            Map<String, String> h = new HashMap<>();
            h.put("Cache-Control", "no-cache");
            if (p.equals("sw.js")) h.put("Service-Worker-Allowed", "/");
            String mime = mime(p);
            boolean texto = mime.startsWith("text/") || mime.endsWith("javascript") || mime.endsWith("json");
            return new WebResourceResponse(mime, texto ? "utf-8" : null, 200, "OK", h, in);
        } catch (Exception e) {
            return null;
        }
    }

    /** Caminho relativo seguro dentro de www/ (null = não é para servir localmente). */
    static String caminho(String path) {
        String p = path == null ? "" : path;
        while (p.startsWith("/")) p = p.substring(1);
        if (p.isEmpty() || p.endsWith("/")) p = p + "index.html";
        if (p.contains("..") || p.contains("\\") || p.contains("//")) return null;
        if (p.toLowerCase(Locale.ROOT).endsWith(".apk")) return null;
        return p;
    }

    InputStream abre(String p) {
        if (usaFicheiros) {
            File f = new File(dir, p);
            if (f.isFile()) try { return new FileInputStream(f); } catch (IOException e) { }
        }
        try { return ctx.getAssets().open("www/" + p); } catch (IOException e) { return null; }
    }

    static String mime(String p) {
        String n = p.toLowerCase(Locale.ROOT);
        if (n.endsWith(".html")) return "text/html";
        if (n.endsWith(".js")) return "application/javascript";
        if (n.endsWith(".css")) return "text/css";
        if (n.endsWith(".json")) return n.endsWith("manifest.json") ? "application/manifest+json" : "application/json";
        if (n.endsWith(".png")) return "image/png";
        if (n.endsWith(".woff2")) return "font/woff2";
        if (n.endsWith(".svg")) return "image/svg+xml";
        if (n.endsWith(".txt")) return "text/plain";
        return "application/octet-stream";
    }

    /* ---------- atualização a partir do site ---------- */

    /**
     * Procura uma versão nova no site e, se houver, instala-a em files/www.
     * Corre numa thread de fundo. Devolve true se instalou uma versão nova.
     */
    synchronized boolean atualizar(boolean forcar) {
        long agora = System.currentTimeMillis();
        if (!forcar && agora - ultimaVerificacao < INTERVALO_MS) return false;
        ultimaVerificacao = agora;
        try {
            byte[] bruto = baixa("versao.json");
            Versao r = le(new String(bruto, StandardCharsets.UTF_8));
            if (r == null) return false;
            Versao a = versaoAtual();
            if (a != null && (r.cache.equals(a.cache) || r.gerado.compareTo(a.gerado) <= 0)) return false;

            apaga(novo);
            if (!novo.mkdirs()) return false;
            for (Map.Entry<String, String> e : r.ficheiros.entrySet()) {
                String p = caminho(e.getKey());
                if (p == null || !p.equals(e.getKey())) throw new IOException("caminho inválido: " + e.getKey());
                byte[] d = null;
                if (a != null && e.getValue().equals(a.ficheiros.get(p))) {  // igual ao que já temos: copia
                    InputStream in = abre(p);
                    if (in != null) try (InputStream x = in) { d = tudo(x); }
                    if (d != null && !e.getValue().equals(sha256(d))) d = null;
                }
                if (d == null) d = baixa(p);
                if (!e.getValue().equals(sha256(d))) throw new IOException("sha256 diferente: " + p);
                File f = new File(novo, p);
                File pai = f.getParentFile();
                if (pai != null && !pai.isDirectory() && !pai.mkdirs()) throw new IOException("sem pasta: " + pai);
                try (OutputStream o = new FileOutputStream(f)) { o.write(d); }
            }
            // versao.json é o último: sem ele a pasta não conta como completa
            try (OutputStream o = new FileOutputStream(new File(novo, "versao.json"))) { o.write(bruto); }
            // troca de uma só vez
            apaga(velho);
            if (dir.exists() && !dir.renameTo(velho)) throw new IOException("não consegui trocar a pasta");
            if (!novo.renameTo(dir)) { velho.renameTo(dir); throw new IOException("não consegui trocar a pasta"); }
            usaFicheiros = true;
            apaga(velho);
            return true;
        } catch (Exception e) {
            apaga(novo);
            return false;
        }
    }

    byte[] baixa(String p) throws IOException {
        HttpURLConnection c = (HttpURLConnection) new URL(base + p).openConnection();
        try {
            c.setUseCaches(false);
            c.setConnectTimeout(10000);
            c.setReadTimeout(20000);
            c.setRequestProperty("Cache-Control", "no-cache");
            if (c.getResponseCode() != 200) throw new IOException("HTTP " + c.getResponseCode() + " " + p);
            try (InputStream in = c.getInputStream()) {
                return tudo(in);
            }
        } finally {
            c.disconnect();
        }
    }

    static byte[] tudo(InputStream in) throws IOException {
        ByteArrayOutputStream o = new ByteArrayOutputStream();
        byte[] b = new byte[16384];
        int n;
        while ((n = in.read(b)) > 0) {
            o.write(b, 0, n);
            if (o.size() > MAX_FICHEIRO) throw new IOException("ficheiro grande demais");
        }
        return o.toByteArray();
    }

    static String texto(InputStream in) throws IOException { return new String(tudo(in), StandardCharsets.UTF_8); }

    static String sha256(byte[] d) {
        try {
            byte[] h = MessageDigest.getInstance("SHA-256").digest(d);
            StringBuilder s = new StringBuilder();
            for (byte x : h) s.append(String.format("%02x", x));
            return s.toString();
        } catch (Exception e) {
            return "";
        }
    }

    static void apaga(File f) {
        if (f == null || !f.exists()) return;
        File[] l = f.listFiles();
        if (l != null) for (File x : l) apaga(x);
        f.delete();
    }
}
