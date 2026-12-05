package de.baustelle.app;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.ContentValues;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.os.Environment;
import android.os.Parcelable;
import android.provider.MediaStore;
import android.util.Base64;
import android.view.View;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import androidx.core.content.FileProvider;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;
import java.util.ArrayList;

/**
 * Zeigt die Baustelle-App. Alle Daten bleiben im Speicher dieser App auf dem Handy.
 * Zusätzlich kann die App Mails mit Empfänger und Anhang vorbereiten, Dateien teilen und speichern.
 */
public class MainActivity extends Activity {
    static final String START_URL = "https://vleybach.github.io/Baustellen-App/";
    static final String HOST = "vleybach.github.io";
    static final String AUTHORITY = "de.baustelle.app.files";
    static final int REQ_FILE = 1;

    WebView web;
    ValueCallback<Uri[]> fileCallback;
    Uri cameraUri;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        web = new WebView(this);
        setContentView(web);
        getWindow().setStatusBarColor(0xFFFFFFFF);
        getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR);

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(true);
        s.setSupportMultipleWindows(false);
        s.setCacheMode(WebSettings.LOAD_DEFAULT);
        web.addJavascriptInterface(new Bridge(), "AndroidBridge");

        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) {
                Uri u = req.getUrl();
                if ("https".equals(u.getScheme()) && HOST.equals(u.getHost())) return false;
                // tel:, mailto:, geo:, Google Kalender usw. in der passenden App öffnen
                try { startActivity(new Intent(Intent.ACTION_VIEW, u)); }
                catch (ActivityNotFoundException e) { toast("Keine passende App gefunden"); }
                return true;
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
                if (fileCallback != null) fileCallback.onReceiveValue(null);
                fileCallback = cb;
                Intent pick = p.createIntent();
                pick.addCategory(Intent.CATEGORY_OPENABLE);
                boolean images = false;
                for (String t : p.getAcceptTypes()) if (t != null && (t.startsWith("image") || t.isEmpty())) images = true;
                Intent chooser = Intent.createChooser(pick, "Datei wählen");
                if (images) {
                    try {
                        File dir = new File(getCacheDir(), "camera");
                        dir.mkdirs();
                        File f = new File(dir, "foto_" + System.currentTimeMillis() + ".jpg");
                        cameraUri = FileProvider.getUriForFile(MainActivity.this, AUTHORITY, f);
                        Intent cam = new Intent(MediaStore.ACTION_IMAGE_CAPTURE);
                        cam.putExtra(MediaStore.EXTRA_OUTPUT, cameraUri);
                        cam.addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_READ_URI_PERMISSION);
                        chooser.putExtra(Intent.EXTRA_INITIAL_INTENTS, new Parcelable[]{cam});
                    } catch (Exception e) { cameraUri = null; }
                }
                try { startActivityForResult(chooser, REQ_FILE); }
                catch (ActivityNotFoundException e) { fileCallback = null; return false; }
                return true;
            }
        });

        if (state != null) web.restoreState(state);
        else web.loadUrl(START_URL);
    }

    @Override
    protected void onActivityResult(int req, int res, Intent data) {
        super.onActivityResult(req, res, data);
        if (req != REQ_FILE || fileCallback == null) return;
        Uri[] result = null;
        if (res == RESULT_OK) {
            if (data != null && (data.getData() != null || data.getClipData() != null)) {
                result = WebChromeClient.FileChooserParams.parseResult(res, data);
            } else if (cameraUri != null) {
                result = new Uri[]{cameraUri};
            }
        }
        fileCallback.onReceiveValue(result);
        fileCallback = null;
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        web.saveState(out);
    }

    @Override
    public void onBackPressed() {
        if (web.canGoBack()) web.goBack();
        else super.onBackPressed();
    }

    void toast(String t) { runOnUiThread(() -> Toast.makeText(this, t, Toast.LENGTH_SHORT).show()); }

    /** Legt Dateien aus der Web-App (Base64) als teilbare Dateien ab. */
    ArrayList<Uri> writeShared(String filesJson) throws Exception {
        ArrayList<Uri> uris = new ArrayList<>();
        if (filesJson == null || filesJson.isEmpty()) return uris;
        File dir = new File(getCacheDir(), "shared");
        if (dir.exists()) for (File old : dir.listFiles()) old.delete();
        dir.mkdirs();
        JSONArray arr = new JSONArray(filesJson);
        for (int i = 0; i < arr.length(); i++) {
            JSONObject o = arr.getJSONObject(i);
            String name = o.getString("name").replaceAll("[^\\wäöüÄÖÜß.\\-]+", "_");
            File f = new File(dir, name);
            try (FileOutputStream out = new FileOutputStream(f)) { out.write(Base64.decode(o.getString("data"), Base64.DEFAULT)); }
            uris.add(FileProvider.getUriForFile(this, AUTHORITY, f));
        }
        return uris;
    }

    /** Öffnet WhatsApp direkt. Ist es nicht installiert, kommt das normale Teilen-Menü. */
    void openWhatsApp(ArrayList<Uri> uris, String text) {
        Intent i;
        if (uris.isEmpty()) { i = new Intent(Intent.ACTION_SEND); i.setType("text/plain"); }
        else if (uris.size() == 1) { i = new Intent(Intent.ACTION_SEND); i.setType(getContentResolver().getType(uris.get(0))); i.putExtra(Intent.EXTRA_STREAM, uris.get(0)); }
        else { i = new Intent(Intent.ACTION_SEND_MULTIPLE); i.setType("*/*"); i.putParcelableArrayListExtra(Intent.EXTRA_STREAM, uris); }
        if (!uris.isEmpty()) {
            ClipData clip = ClipData.newRawUri("", uris.get(0));
            for (int k = 1; k < uris.size(); k++) clip.addItem(new ClipData.Item(uris.get(k)));
            i.setClipData(clip);
            i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
        }
        if (text != null && !text.isEmpty()) i.putExtra(Intent.EXTRA_TEXT, text);
        for (String pkg : new String[]{"com.whatsapp", "com.whatsapp.w4b"}) {
            try { i.setPackage(pkg); startActivity(i); return; } catch (ActivityNotFoundException e) { /* nächstes versuchen */ }
        }
        i.setPackage(null);
        toast("WhatsApp nicht gefunden");
        try { startActivity(Intent.createChooser(i, "Teilen")); } catch (Exception e) { /* nichts */ }
    }

    /** Öffnet direkt die Mail-App (Gmail o. a.) – ohne Teilen-Menü, damit der Empfänger erhalten bleibt. */
    void openMail(String to, String subject, String body, ArrayList<Uri> uris) {
        String[] rcpt = (to == null || to.trim().isEmpty()) ? new String[0] : new String[]{to.trim()};
        Intent mailto = new Intent(Intent.ACTION_SENDTO, Uri.parse("mailto:" + (rcpt.length > 0 ? Uri.encode(rcpt[0], "@") : "")));
        Intent i;
        if (uris.isEmpty()) {
            i = mailto;
        } else {
            i = new Intent(uris.size() == 1 ? Intent.ACTION_SEND : Intent.ACTION_SEND_MULTIPLE);
            i.setType(uris.size() == 1 ? getContentResolver().getType(uris.get(0)) : "*/*");
            if (uris.size() == 1) i.putExtra(Intent.EXTRA_STREAM, uris.get(0));
            else i.putParcelableArrayListExtra(Intent.EXTRA_STREAM, uris);
            ClipData clip = ClipData.newRawUri("", uris.get(0));
            for (int k = 1; k < uris.size(); k++) clip.addItem(new ClipData.Item(uris.get(k)));
            i.setClipData(clip);
            i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            i.setSelector(new Intent(Intent.ACTION_SENDTO, Uri.parse("mailto:")));
        }
        i.putExtra(Intent.EXTRA_EMAIL, rcpt);
        i.putExtra(Intent.EXTRA_SUBJECT, subject);
        i.putExtra(Intent.EXTRA_TEXT, body);
        try {
            startActivity(i);
            return;
        } catch (ActivityNotFoundException e) { /* weiter unten: Ersatzweg */ }
        // Ersatz: ohne Mail-Filter, Auswahl aller Apps (Empfänger steht trotzdem drin, wenn eine Mail-App gewählt wird)
        try {
            i.setSelector(null);
            startActivity(Intent.createChooser(i, "Mail senden mit"));
        } catch (Exception e2) { toast("Keine Mail-App gefunden"); }
    }

    class Bridge {
        @JavascriptInterface
        public boolean available() { return true; }

        /** Mail-App mit Empfänger, Betreff, Text und Anhängen öffnen. Nur noch „Senden“ drücken. */
        @JavascriptInterface
        public boolean email(String to, String subject, String body, String filesJson) {
            final ArrayList<Uri> uris;
            try { uris = writeShared(filesJson); } catch (Exception e) { toast("Anhang konnte nicht vorbereitet werden"); return false; }
            runOnUiThread(() -> openMail(to, subject, body, uris));
            return true;
        }

        /** Direkt an WhatsApp (oder WhatsApp Business) teilen, mit Dateien und Text. */
        @JavascriptInterface
        public boolean whatsapp(String filesJson, String text) {
            final ArrayList<Uri> uris;
            try { uris = writeShared(filesJson); } catch (Exception e) { toast("Anhang konnte nicht vorbereitet werden"); return false; }
            runOnUiThread(() -> openWhatsApp(uris, text));
            return true;
        }

        /** Teilen-Menü mit Dateien und Text (WhatsApp, Mail …). */
        @JavascriptInterface
        public void share(String filesJson, String text, String subject) {
            try {
                ArrayList<Uri> uris = writeShared(filesJson);
                Intent i;
                if (uris.isEmpty()) { i = new Intent(Intent.ACTION_SEND); i.setType("text/plain"); }
                else if (uris.size() == 1) { i = new Intent(Intent.ACTION_SEND); i.setType(getContentResolver().getType(uris.get(0))); i.putExtra(Intent.EXTRA_STREAM, uris.get(0)); }
                else { i = new Intent(Intent.ACTION_SEND_MULTIPLE); i.setType("*/*"); i.putParcelableArrayListExtra(Intent.EXTRA_STREAM, uris); }
                if (text != null && !text.isEmpty()) i.putExtra(Intent.EXTRA_TEXT, text);
                if (subject != null && !subject.isEmpty()) i.putExtra(Intent.EXTRA_SUBJECT, subject);
                i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                startActivity(Intent.createChooser(i, "Teilen"));
            } catch (Exception e) { toast("Teilen nicht möglich"); }
        }

        /** Datei im Ordner „Downloads“ speichern (z. B. Sicherung). */
        @JavascriptInterface
        public boolean saveFile(String name, String mime, String base64) {
            try {
                ContentValues v = new ContentValues();
                v.put(MediaStore.Downloads.DISPLAY_NAME, name);
                v.put(MediaStore.Downloads.MIME_TYPE, mime);
                v.put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS);
                Uri u = getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
                try (OutputStream out = getContentResolver().openOutputStream(u)) { out.write(Base64.decode(base64, Base64.DEFAULT)); }
                toast("Gespeichert in Downloads: " + name);
                return true;
            } catch (Exception e) { toast("Speichern nicht möglich"); return false; }
        }
    }
}
