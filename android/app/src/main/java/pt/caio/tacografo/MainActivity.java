package pt.caio.tacografo;

import android.app.Activity;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.hardware.usb.UsbConstants;
import android.hardware.usb.UsbDevice;
import android.hardware.usb.UsbDeviceConnection;
import android.hardware.usb.UsbEndpoint;
import android.hardware.usb.UsbInterface;
import android.hardware.usb.UsbManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.print.PrintAttributes;
import android.print.PrintManager;
import android.provider.MediaStore;
import android.util.Base64;
import android.Manifest;
import android.content.pm.PackageManager;
import android.provider.Settings;
import android.content.ClipData;
import android.provider.DocumentsContract;
import android.app.DownloadManager;
import android.database.Cursor;
import android.net.ConnectivityManager;
import android.net.Network;
import android.webkit.JavascriptInterface;
import android.webkit.ServiceWorkerClient;
import android.webkit.ServiceWorkerController;
import android.webkit.WebResourceResponse;
import android.webkit.PermissionRequest;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;

/**
 * App Android do Controle de Tacógrafo.
 * Mostra a app (no endereço de sempre, https://apk-leitor-tacografo.vercel.app/) e dá-lhe acesso nativo ao
 * leitor de cartões USB (window.AndroidUsb), que o Chrome bloqueia em páginas web.
 * Offline: os ficheiros da app vêm dentro do APK (assets/www) e são servidos localmente por {@link SiteLocal},
 * por isso a app arranca sem rede, logo na primeira vez. Com rede, as versões novas do site são descarregadas
 * em segundo plano e a página mostra «Nova versão».
 */
public class MainActivity extends Activity {

    static final String URL = "https://apk-leitor-tacografo.vercel.app/";
    static final String HOST = "apk-leitor-tacografo.vercel.app";
    static final String ACTION_PERM = "pt.caio.tacografo.USB_PERMISSION";
    static final int REQ_FILE = 41;
    static final int REQ_CAM = 42;
    static final int REQ_PERM_CAM = 43;
    PermissionRequest pedidoCam;
    static final String RAIZ = "Tacografo"; // Transferências/Tacografo/{DDD, Fotos discos, Relatorios, Backups}

    WebView web;
    ValueCallback<Uri[]> fileCb;
    Uri camUri;
    String fotoSub = "";
    SiteLocal site;
    ConnectivityManager.NetworkCallback redeCb;

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        site = new SiteLocal(this);
        site.iniciar();
        web = new WebView(this);
        setContentView(web);
        try {
            IntentFilter uf = new IntentFilter(UsbManager.ACTION_USB_DEVICE_DETACHED);
            uf.addAction(UsbManager.ACTION_USB_DEVICE_ATTACHED);
            if (Build.VERSION.SDK_INT >= 33) registerReceiver(usbLigacoes, uf, Context.RECEIVER_EXPORTED);
            else registerReceiver(usbLigacoes, uf);
        } catch (Exception e) { }

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setAllowFileAccess(false);
        s.setCacheMode(WebSettings.LOAD_DEFAULT);
        s.setMediaPlaybackRequiresUserGesture(false); // pré-visualização da câmara dentro da app

        web.addJavascriptInterface(new UsbPonte(), "AndroidUsb");
        web.setDownloadListener(new android.webkit.DownloadListener() {
            @Override
            public void onDownloadStart(String url, String ua, String cd, String mime, long len) {
                try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url))); } catch (Exception e) { }
            }
        });

        // pedidos do service worker da página (instalação e cache) também vêm dos ficheiros locais
        try {
            ServiceWorkerController.getInstance().setServiceWorkerClient(new ServiceWorkerClient() {
                @Override
                public WebResourceResponse shouldInterceptRequest(WebResourceRequest r) {
                    return site.servir(r.getMethod(), r.getUrl());
                }
            });
        } catch (Exception e) { }

        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
                return site.servir(r.getMethod(), r.getUrl());
            }
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                Uri u = r.getUrl();
                // o APK abre-se no navegador do telemóvel, que o descarrega
                if (HOST.equals(u.getHost()) && !String.valueOf(u.getPath()).endsWith(".apk")) return false;
                try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception e) { }
                return true;
            }
            @Override
            public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) {
                if (r.isForMainFrame()) v.loadUrl("file:///android_asset/offline.html");
            }
        });

        web.setWebChromeClient(new WebChromeClient() {
            // câmara integrada: a página pede a câmara (getUserMedia) e a app autoriza só o seu próprio site
            @Override
            public void onPermissionRequest(final PermissionRequest req) {
                runOnUiThread(() -> {
                    boolean video = false;
                    for (String r : req.getResources()) if (PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(r)) video = true;
                    if (!video || req.getOrigin() == null || !HOST.equals(req.getOrigin().getHost())) { req.deny(); return; }
                    if (temCamara()) { req.grant(new String[]{PermissionRequest.RESOURCE_VIDEO_CAPTURE}); return; }
                    if (pedidoCam != null) pedidoCam.deny();
                    pedidoCam = req;
                    requestPermissions(new String[]{Manifest.permission.CAMERA}, REQ_PERM_CAM);
                });
            }
            @Override
            public void onPermissionRequestCanceled(PermissionRequest req) {
                if (pedidoCam == req) pedidoCam = null;
            }

            @Override
            public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
                if (fileCb != null) fileCb.onReceiveValue(null);
                fileCb = cb;
                boolean imagem = false;
                for (String a : p.getAcceptTypes()) if (a != null && a.startsWith("image")) imagem = true;
                // "Tirar foto" na aba Discos: abre a câmara e grava em Imagens/Discos Tacografo/AAAA-MM
                if (imagem && p.isCaptureEnabled() && abreCamara()) return true;
                Intent i = new Intent(Intent.ACTION_GET_CONTENT);
                i.addCategory(Intent.CATEGORY_OPENABLE);
                i.setType(imagem ? "image/*" : "*/*");
                i.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, p.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE);
                try { startActivityForResult(Intent.createChooser(i, "Escolher ficheiros"), REQ_FILE); }
                catch (Exception e) { fileCb = null; return false; }
                return true;
            }
        });

        if (b != null) { web.restoreState(b); camUri = b.getParcelable("camUri"); }
        else web.loadUrl(URL);

        // quando a rede aparece (e logo ao arrancar, se houver rede): procura versão nova do site
        try {
            ConnectivityManager cm = (ConnectivityManager) getSystemService(Context.CONNECTIVITY_SERVICE);
            redeCb = new ConnectivityManager.NetworkCallback() {
                @Override public void onAvailable(Network n) { procuraAtualizacao(true); }
            };
            cm.registerDefaultNetworkCallback(redeCb);
        } catch (Exception e) { redeCb = null; }
    }

    /* descarrega a versão nova do site em segundo plano; depois a página mostra «Nova versão» */
    void procuraAtualizacao(final boolean forcar) {
        new Thread(() -> {
            boolean nova = false;
            try { nova = site.atualizar(forcar); } catch (Throwable t) { }
            if (nova) runOnUiThread(() -> {
                if (web != null) web.evaluateJavascript("window.verificaAtualizacao&&window.verificaAtualizacao()", null);
            });
        }, "atualiza-site").start();
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        web.saveState(out);
        if (camUri != null) out.putParcelable("camUri", camUri);
    }

    /* caminho dentro de Transferências/Tacografo */
    String relDoc(String sub) {
        String x = sub == null ? "" : sub.replaceAll("[^0-9A-Za-z _/-]", "").replaceAll("/+", "/").replaceAll("^/|/$", "").trim();
        return Environment.DIRECTORY_DOWNLOADS + "/" + RAIZ + (x.isEmpty() ? "" : "/" + x);
    }

    String legivel(String rel) {
        return rel.replace(Environment.DIRECTORY_DOWNLOADS, "Transferências").replace("/", " › ");
    }

    String mimeDe(String nome) {
        String n = nome.toLowerCase(Locale.ROOT);
        if (n.endsWith(".jpg") || n.endsWith(".jpeg")) return "image/jpeg";
        if (n.endsWith(".json")) return "application/json";
        if (n.endsWith(".csv")) return "text/csv";
        if (n.endsWith(".xlsx")) return "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
        if (n.endsWith(".pdf")) return "application/pdf";
        return "application/octet-stream";
    }

    /* ficheiro já criado pela app nesta pasta? (Android 10+) */
    Uri procura(String rel, String nome) {
        try (Cursor c = getContentResolver().query(MediaStore.Downloads.EXTERNAL_CONTENT_URI,
                new String[]{MediaStore.Downloads._ID},
                MediaStore.Downloads.RELATIVE_PATH + "=? AND " + MediaStore.Downloads.DISPLAY_NAME + "=?",
                new String[]{rel + "/", nome}, null)) {
            if (c != null && c.moveToFirst())
                return android.content.ContentUris.withAppendedId(MediaStore.Downloads.EXTERNAL_CONTENT_URI, c.getLong(0));
        } catch (Exception e) { }
        return null;
    }

    /* modo: 0 = novo ficheiro · 1 = saltar se já existir · 2 = substituir. Devolve "ok|…", "existe|…" ou "erro|…" */
    String escrever(String sub, String nome, byte[] d, int modo) {
        String n = (nome == null || nome.isEmpty() ? "ficheiro" : nome).replaceAll("[^0-9A-Za-z _.()-]", "_");
        String rel = relDoc(sub);
        try {
            if (Build.VERSION.SDK_INT >= 29) {
                Uri u = modo > 0 ? procura(rel, n) : null;
                if (u != null && modo == 1) return "existe|" + legivel(rel);
                if (u == null) {
                    ContentValues v = new ContentValues();
                    v.put(MediaStore.Downloads.DISPLAY_NAME, n);
                    v.put(MediaStore.Downloads.MIME_TYPE, mimeDe(n));
                    v.put(MediaStore.Downloads.RELATIVE_PATH, rel);
                    u = getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
                }
                try (OutputStream o = getContentResolver().openOutputStream(u, "wt")) { o.write(d); }
            } else {
                File dir = new File(Environment.getExternalStorageDirectory(), rel);
                dir.mkdirs();
                File f = new File(dir, n);
                if (f.exists() && modo == 1) return "existe|" + legivel(rel);
                try (FileOutputStream o = new FileOutputStream(f)) { o.write(d); }
            }
            return "ok|" + legivel(rel);
        } catch (Exception e) {
            return "erro|" + e.getMessage();
        }
    }

    /* grava (substituindo) e devolve o endereço do ficheiro para o anexar a um e-mail — Android 10+ */
    Uri gravaUri(String sub, String nome, byte[] d) throws Exception {
        String n = (nome == null || nome.isEmpty() ? "ficheiro" : nome).replaceAll("[^0-9A-Za-z _.()-]", "_");
        String rel = relDoc(sub);
        Uri u = procura(rel, n);
        if (u == null) {
            ContentValues v = new ContentValues();
            v.put(MediaStore.Downloads.DISPLAY_NAME, n);
            v.put(MediaStore.Downloads.MIME_TYPE, mimeDe(n));
            v.put(MediaStore.Downloads.RELATIVE_PATH, rel);
            u = getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
        }
        try (OutputStream o = getContentResolver().openOutputStream(u, "wt")) { o.write(d); }
        return u;
    }

    String pastaRelativa(String sub) { return relDoc("Fotos discos/" + (sub == null ? "" : sub)); }

    boolean abreCamara() {
        if (Build.VERSION.SDK_INT < 29) return false; // nos Android antigos fica a galeria
        if (!temCamara()) { requestPermissions(new String[]{Manifest.permission.CAMERA}, REQ_PERM_CAM); return false; }
        try {
            String nome = "disco_" + new SimpleDateFormat("yyyy-MM-dd_HHmmss", Locale.US).format(new Date()) + ".jpg";
            ContentValues v = new ContentValues();
            v.put(MediaStore.Downloads.DISPLAY_NAME, nome);
            v.put(MediaStore.Downloads.MIME_TYPE, "image/jpeg");
            v.put(MediaStore.Downloads.RELATIVE_PATH, pastaRelativa(fotoSub));
            camUri = getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
            if (camUri == null) return false;
            Intent c = new Intent(MediaStore.ACTION_IMAGE_CAPTURE);
            c.putExtra(MediaStore.EXTRA_OUTPUT, camUri);
            c.addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_READ_URI_PERMISSION);
            startActivityForResult(c, REQ_CAM);
            return true;
        } catch (Exception e) {
            if (camUri != null) try { getContentResolver().delete(camUri, null, null); } catch (Exception x) { }
            camUri = null;
            return false;
        }
    }

    @Override
    protected void onActivityResult(int req, int res, Intent data) {
        if (req == REQ_CAM) {
            Uri u = camUri; camUri = null;
            boolean ok = res == RESULT_OK && u != null;
            if (!ok && u != null) try { getContentResolver().delete(u, null, null); } catch (Exception e) { }
            if (fileCb != null) { fileCb.onReceiveValue(ok ? new Uri[]{u} : null); fileCb = null; }
            return;
        }
        if (req != REQ_FILE || fileCb == null) { super.onActivityResult(req, res, data); return; }
        Uri[] r = null;
        if (res == RESULT_OK && data != null) {
            if (data.getClipData() != null) {
                int n = data.getClipData().getItemCount();
                r = new Uri[n];
                for (int k = 0; k < n; k++) r[k] = data.getClipData().getItemAt(k).getUri();
            } else if (data.getData() != null) {
                r = new Uri[]{data.getData()};
            }
        }
        fileCb.onReceiveValue(r);
        fileCb = null;
    }

    boolean temCamara() {
        return checkSelfPermission(Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED;
    }

    @Override
    public void onRequestPermissionsResult(int req, String[] perms, int[] res) {
        super.onRequestPermissionsResult(req, perms, res);
        if (req != REQ_PERM_CAM) return;
        getSharedPreferences("app", MODE_PRIVATE).edit().putBoolean("camPedida", true).apply();
        if (pedidoCam != null) {
            if (res.length > 0 && res[0] == PackageManager.PERMISSION_GRANTED)
                pedidoCam.grant(new String[]{PermissionRequest.RESOURCE_VIDEO_CAPTURE});
            else pedidoCam.deny();
            pedidoCam = null;
        }
        avisaCamara();
    }

    /* estado da permissão da câmara: concedida · porPedir · negada (pode pedir outra vez) · bloqueada (só nas definições) */
    String estadoCam() {
        if (temCamara()) return "concedida";
        if (!getSharedPreferences("app", MODE_PRIVATE).getBoolean("camPedida", false)) return "porPedir";
        return shouldShowRequestPermissionRationale(Manifest.permission.CAMERA) ? "negada" : "bloqueada";
    }

    void avisaUsb(int id, boolean ok) {
        runOnUiThread(() -> { if (web != null) web.evaluateJavascript("window.usbPermResultado&&window.usbPermResultado(" + id + "," + ok + ")", null); });
    }

    void avisaUsbMudou() {
        runOnUiThread(() -> { if (web != null) web.evaluateJavascript("window.usbMudou&&window.usbMudou()", null); });
    }

    /* leitor ligado ou desligado: a página atualiza a lista sozinha */
    final BroadcastReceiver usbLigacoes = new BroadcastReceiver() {
        @Override public void onReceive(Context c, Intent i) { avisaUsbMudou(); }
    };

    @Override
    protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        setIntent(i);
        if (UsbManager.ACTION_USB_DEVICE_ATTACHED.equals(i.getAction())) avisaUsbMudou();
    }

    @Override
    protected void onDestroy() {
        try { unregisterReceiver(usbLigacoes); } catch (Exception e) { }
        try { if (redeCb != null) ((ConnectivityManager) getSystemService(Context.CONNECTIVITY_SERVICE)).unregisterNetworkCallback(redeCb); } catch (Exception e) { }
        super.onDestroy();
    }

    void avisaCamara() {
        if (web != null) web.evaluateJavascript("window.camPermResultado&&window.camPermResultado('" + estadoCam() + "')", null);
    }

    @Override
    protected void onResume() {
        super.onResume();
        avisaCamara(); // ao voltar das definições do Android, a página fica a saber se a câmara foi autorizada
        if (site != null) procuraAtualizacao(false); // no máximo de 30 em 30 min
    }

    @android.annotation.SuppressLint({"MissingSuperCall", "GestureBackNavigation"})
    @Override
    public void onBackPressed() {
        // o botão "voltar" fecha primeiro a câmara / visualizador da página
        web.evaluateJavascript("window.voltarApp?window.voltarApp():false", v -> {
            if ("true".equals(v)) return;
            if (web.canGoBack()) web.goBack(); else finish();
        });
    }

    /* ============ Ponte para a página: window.AndroidUsb ============ */
    class UsbPonte {
        UsbDeviceConnection con;
        UsbInterface itf;
        UsbEndpoint epIn, epOut;

        UsbManager um() { return (UsbManager) getSystemService(Context.USB_SERVICE); }

        @JavascriptInterface
        public String list() {
            JSONArray a = new JSONArray();
            try {
                for (UsbDevice d : um().getDeviceList().values()) {
                    JSONObject o = new JSONObject();
                    o.put("id", d.getDeviceId());
                    String nome = null;
                    try { nome = d.getProductName(); } catch (Exception e) { }
                    if (nome != null) o.put("nome", nome);
                    o.put("vid", String.format("%04X", d.getVendorId()));
                    o.put("pid", String.format("%04X", d.getProductId()));
                    o.put("perm", um().hasPermission(d));
                    boolean cartao = d.getDeviceClass() == 0x0B;
                    for (int k = 0; k < d.getInterfaceCount(); k++) if (d.getInterface(k).getInterfaceClass() == 0x0B) cartao = true;
                    o.put("leitor", cartao);
                    a.put(o);
                }
            } catch (Exception e) { }
            return a.toString();
        }

        /* pedido de autorização sem bloquear a página: a resposta chega a window.usbPermResultado(id, ok) */
        @JavascriptInterface
        public void pedirUsb(final int id) {
            runOnUiThread(() -> {
                UsbDevice dev = null;
                for (UsbDevice d : um().getDeviceList().values()) if (d.getDeviceId() == id) dev = d;
                if (dev == null) { avisaUsb(id, false); return; }
                if (um().hasPermission(dev)) { avisaUsb(id, true); return; }
                BroadcastReceiver rx = new BroadcastReceiver() {
                    @Override public void onReceive(Context c, Intent i) {
                        try { unregisterReceiver(this); } catch (Exception e) { }
                        avisaUsb(id, i.getBooleanExtra(UsbManager.EXTRA_PERMISSION_GRANTED, false));
                    }
                };
                IntentFilter f = new IntentFilter(ACTION_PERM);
                if (Build.VERSION.SDK_INT >= 33) registerReceiver(rx, f, Context.RECEIVER_NOT_EXPORTED);
                else registerReceiver(rx, f);
                Intent pi = new Intent(ACTION_PERM).setPackage(getPackageName());
                int fl = Build.VERSION.SDK_INT >= 31 ? PendingIntent.FLAG_MUTABLE : 0;
                um().requestPermission(dev, PendingIntent.getBroadcast(MainActivity.this, id, pi, fl));
            });
        }

        boolean pedePermissao(UsbDevice d) throws InterruptedException {
            if (um().hasPermission(d)) return true;
            final CountDownLatch fim = new CountDownLatch(1);
            final boolean[] ok = {false};
            BroadcastReceiver rx = new BroadcastReceiver() {
                @Override public void onReceive(Context c, Intent i) {
                    ok[0] = i.getBooleanExtra(UsbManager.EXTRA_PERMISSION_GRANTED, false);
                    fim.countDown();
                }
            };
            IntentFilter f = new IntentFilter(ACTION_PERM);
            if (Build.VERSION.SDK_INT >= 33) registerReceiver(rx, f, Context.RECEIVER_NOT_EXPORTED);
            else registerReceiver(rx, f);
            Intent pi = new Intent(ACTION_PERM).setPackage(getPackageName());
            int fl = Build.VERSION.SDK_INT >= 31 ? PendingIntent.FLAG_MUTABLE : 0;
            um().requestPermission(d, PendingIntent.getBroadcast(MainActivity.this, 0, pi, fl));
            fim.await(120, TimeUnit.SECONDS);
            try { unregisterReceiver(rx); } catch (Exception e) { }
            return ok[0] || um().hasPermission(d);
        }

        @JavascriptInterface
        public String open(int id) {
            JSONObject r = new JSONObject();
            try {
                close();
                UsbDevice dev = null;
                for (UsbDevice d : um().getDeviceList().values()) if (d.getDeviceId() == id) dev = d;
                if (dev == null) return erro(r, "O leitor já não está ligado.");
                if (!pedePermissao(dev)) return erro(r, "Sem autorização para usar o leitor. Toca em OK quando o Android perguntar.");

                // escolhe a interface com 2 endpoints bulk; prefere a de smart card (0x0B)
                UsbInterface melhor = null;
                for (int k = 0; k < dev.getInterfaceCount(); k++) {
                    UsbInterface i = dev.getInterface(k);
                    int bulks = 0;
                    for (int e = 0; e < i.getEndpointCount(); e++)
                        if (i.getEndpoint(e).getType() == UsbConstants.USB_ENDPOINT_XFER_BULK) bulks++;
                    if (bulks < 2) continue;
                    if (melhor == null || i.getInterfaceClass() == 0x0B) melhor = i;
                }
                if (melhor == null) return erro(r, "Este aparelho não tem interface de dados — não parece ser um leitor de cartões.");

                UsbDeviceConnection c = um().openDevice(dev);
                if (c == null) return erro(r, "Não consegui abrir o leitor.");
                if (!c.claimInterface(melhor, true)) { c.close(); return erro(r, "O leitor está ocupado por outra app."); }

                epIn = null; epOut = null;
                for (int e = 0; e < melhor.getEndpointCount(); e++) {
                    UsbEndpoint ep = melhor.getEndpoint(e);
                    if (ep.getType() != UsbConstants.USB_ENDPOINT_XFER_BULK) continue;
                    if (ep.getDirection() == UsbConstants.USB_DIR_IN) { if (epIn == null) epIn = ep; }
                    else if (epOut == null) epOut = ep;
                }
                con = c; itf = melhor;
                String nome = null;
                try { nome = dev.getProductName(); } catch (Exception e) { }
                r.put("ok", true);
                r.put("nome", nome != null ? nome : "Leitor USB");
                r.put("itf", melhor.getId());
                r.put("cls", melhor.getInterfaceClass());
            } catch (Exception e) {
                return erro(r, "Erro: " + e.getMessage());
            }
            return r.toString();
        }

        String erro(JSONObject r, String m) {
            try { r.put("ok", false); r.put("erro", m); } catch (Exception e) { }
            return r.toString();
        }

        @JavascriptInterface
        public boolean out(String b64) {
            if (con == null || epOut == null) return false;
            byte[] d = Base64.decode(b64, Base64.DEFAULT);
            return con.bulkTransfer(epOut, d, d.length, 5000) >= 0;
        }

        @JavascriptInterface
        public String inp(int timeout) {
            if (con == null || epIn == null) return "";
            byte[] buf = new byte[16384];
            int n = con.bulkTransfer(epIn, buf, buf.length, timeout);
            if (n <= 0) return "";
            return Base64.encodeToString(buf, 0, n, Base64.NO_WRAP);
        }

        @JavascriptInterface
        public String descritores() {
            if (con == null) return "";
            byte[] d = con.getRawDescriptors();
            return d == null ? "" : Base64.encodeToString(d, Base64.NO_WRAP);
        }

        @JavascriptInterface
        public void close() {
            try { if (con != null && itf != null) con.releaseInterface(itf); } catch (Exception e) { }
            try { if (con != null) con.close(); } catch (Exception e) { }
            con = null; itf = null; epIn = null; epOut = null;
        }

        /* Guarda um ficheiro na pasta Transferências/Tacografo, na subpasta do seu tipo. */
        @JavascriptInterface
        public String guardar(String nome, String b64) {
            String n = nome == null ? "" : nome.toLowerCase(Locale.ROOT);
            String sub = n.endsWith(".ddd") || n.endsWith(".esm") || n.endsWith(".tgd") ? "DDD"
                    : n.endsWith(".json") ? "Backups" : n.endsWith(".jpg") ? "Fotos discos" : "Relatorios";
            String r = escrever(sub, nome, Base64.decode(b64, Base64.DEFAULT), 0);
            return r.startsWith("ok|") ? "Guardado em " + r.substring(3) + ":\n" + nome : "Não consegui guardar o ficheiro: " + r.substring(r.indexOf('|') + 1);
        }

        /* Envia um ficheiro por e-mail: grava-o na pasta Tacografo e abre a escolha da app de e-mail com o anexo. */
        @JavascriptInterface
        public String enviarEmail(String sub, String nome, String b64, String para, String assunto, String texto) {
            if (Build.VERSION.SDK_INT < 29) return "erro|Android antigo";
            try {
                Uri u = gravaUri(sub, nome, Base64.decode(b64, Base64.DEFAULT));
                Intent i = new Intent(Intent.ACTION_SEND);
                i.setType(mimeDe(nome));
                if (para != null && !para.trim().isEmpty()) i.putExtra(Intent.EXTRA_EMAIL, para.trim().split("[,; ]+"));
                i.putExtra(Intent.EXTRA_SUBJECT, assunto == null ? "" : assunto);
                i.putExtra(Intent.EXTRA_TEXT, texto == null ? "" : texto);
                i.putExtra(Intent.EXTRA_STREAM, u);
                i.setClipData(ClipData.newRawUri(nome, u));
                i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                final Intent esc = Intent.createChooser(i, "Enviar por e-mail");
                esc.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                runOnUiThread(() -> { try { startActivity(esc); } catch (Exception e) { } });
                return "ok";
            } catch (Exception e) {
                return "erro|" + e.getMessage();
            }
        }

        @JavascriptInterface
        public String guardarEm(String sub, String nome, String b64, int modo) {
            try { return escrever(sub, nome, Base64.decode(b64, Base64.DEFAULT), modo); }
            catch (Exception e) { return "erro|" + e.getMessage(); }
        }

        /* Abre a pasta Transferências/Tacografo (ou uma subpasta) no gestor de ficheiros. */
        @JavascriptInterface
        public void abrirPasta(String sub) {
            runOnUiThread(() -> {
                String rel = relDoc(sub);
                try {
                    Uri u = Uri.parse("content://com.android.externalstorage.documents/document/primary%3A" + Uri.encode(rel));
                    Intent i = new Intent(Intent.ACTION_VIEW);
                    i.setDataAndType(u, DocumentsContract.Document.MIME_TYPE_DIR);
                    i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
                    startActivity(i);
                } catch (Exception e) {
                    try { startActivity(new Intent(DownloadManager.ACTION_VIEW_DOWNLOADS)); } catch (Exception x) { }
                }
            });
        }

        /* De onde vêm os ficheiros da app: "apk|cache|data", "atualizado|cache|data" ou "rede". */
        @JavascriptInterface
        public String versaoLocal() { return site == null ? "rede" : site.descricao(); }

        /* Procurar já uma versão nova do site (botão na página, se existir). */
        @JavascriptInterface
        public void procurarAtualizacao() { procuraAtualizacao(true); }

        /* Permissão da câmara pedida a partir da página. */
        @JavascriptInterface
        public String estadoCamara() { return estadoCam(); }

        @JavascriptInterface
        public void pedirCamara() {
            runOnUiThread(() -> {
                if (temCamara()) { avisaCamara(); return; }
                requestPermissions(new String[]{Manifest.permission.CAMERA}, REQ_PERM_CAM);
            });
        }

        @JavascriptInterface
        public void abrirDefinicoes() {
            runOnUiThread(() -> {
                try {
                    startActivity(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.fromParts("package", getPackageName(), null)));
                } catch (Exception e) { }
            });
        }

        /* Mês da próxima foto tirada com a câmara (subpasta AAAA-MM). */
        @JavascriptInterface
        public void pastaFoto(String sub) { fotoSub = sub == null ? "" : sub; }

        /* Guarda uma foto de disco em Transferências/Tacografo/Fotos discos/AAAA-MM. */
        @JavascriptInterface
        public String guardarFoto(String nome, String sub, String b64) {
            String r = escrever("Fotos discos/" + (sub == null ? "" : sub), nome, Base64.decode(b64, Base64.DEFAULT), 1);
            return r.startsWith("erro|") ? "Não consegui guardar a foto: " + r.substring(5) : "Guardado em " + r.substring(r.indexOf('|') + 1);
        }

        /* Dossier de fiscalização → imprimir ou guardar em PDF. */
        @JavascriptInterface
        public void imprimir() {
            runOnUiThread(() -> {
                PrintManager pm = (PrintManager) getSystemService(Context.PRINT_SERVICE);
                pm.print("Dossier tacógrafo", web.createPrintDocumentAdapter("Dossier tacógrafo"),
                        new PrintAttributes.Builder().build());
            });
        }
    }
}
