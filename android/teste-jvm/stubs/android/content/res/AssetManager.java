package android.content.res;
/* Stub: assets lidos de uma pasta. */
public class AssetManager {
    public java.io.File raiz;
    public java.io.InputStream open(String p) throws java.io.IOException {
        java.io.File f = new java.io.File(raiz, p);
        if (!f.isFile()) throw new java.io.FileNotFoundException(p);
        return new java.io.FileInputStream(f);
    }
}
