package android.webkit;
/* Stub: guarda o que a WebView receberia. */
public class WebResourceResponse {
    public final String mime, enc, razao; public final int status; public final java.util.Map<String, String> headers; public final java.io.InputStream data;
    public WebResourceResponse(String mime, String enc, int status, String razao, java.util.Map<String, String> headers, java.io.InputStream data) {
        this.mime = mime; this.enc = enc; this.status = status; this.razao = razao; this.headers = headers; this.data = data;
    }
}
