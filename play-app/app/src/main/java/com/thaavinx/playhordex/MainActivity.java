package com.thaavinx.playhordex;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ClipData;
import android.content.ContentValues;
import android.content.Intent;
import android.graphics.Color;
import android.net.ConnectivityManager;
import android.net.NetworkInfo;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.MediaStore;
import android.util.Base64;
import android.view.View;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import java.io.OutputStream;

/**
 * Casca do jogo: abre a versão publicada no site. Toda atualização do site
 * aparece aqui sozinha, sem reinstalar o APK.
 */
public class MainActivity extends Activity {
    private WebView web;
    private boolean showingOffline = false;

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        if (Build.VERSION.SDK_INT >= 28) {
            getWindow().getAttributes().layoutInDisplayCutoutMode =
                    WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
        }

        web = new WebView(this);
        web.setBackgroundColor(Color.parseColor("#2F8FFC"));
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setLoadWithOverviewMode(true);
        s.setUseWideViewPort(true);
        // Online: sempre busca a versão mais nova. Offline: usa o que ficou guardado.
        s.setCacheMode(isOnline() ? WebSettings.LOAD_NO_CACHE : WebSettings.LOAD_CACHE_ELSE_NETWORK);

        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) {
                Uri u = req.getUrl();
                String game = Uri.parse(BuildConfig.GAME_URL).getHost();
                if (u.getHost() != null && u.getHost().equals(game)) return false;
                try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception ignored) {}
                return true;
            }

            @Override
            public void onReceivedError(WebView view, WebResourceRequest req, WebResourceError err) {
                if (req.isForMainFrame()) showOffline();
            }
        });

        web.addJavascriptInterface(new Ponte(), "AppPlay");
        setContentView(web);
        hideSystemBars();
        if (savedInstanceState != null) web.restoreState(savedInstanceState);
        else web.loadUrl(BuildConfig.GAME_URL);
    }

    /** O que o jogo pode pedir ao Android: só abrir a tela de compartilhar com a imagem do resultado. */
    private class Ponte {
        @JavascriptInterface
        public void compartilhar(String png, String texto) {
            Uri imagem = guarda(png);
            runOnUiThread(() -> {
                Intent i = new Intent(Intent.ACTION_SEND);
                i.putExtra(Intent.EXTRA_TEXT, texto);
                if (imagem == null) i.setType("text/plain");
                else {
                    i.setType("image/png");
                    i.putExtra(Intent.EXTRA_STREAM, imagem);
                    i.setClipData(ClipData.newRawUri(null, imagem));
                    i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                }
                try { startActivity(Intent.createChooser(i, "Compartilhar resultado")); } catch (Exception ignored) {}
            });
        }
    }

    /** Guarda a imagem na galeria, na pasta Play Hordex. Antes do Android 10 isso pediria permissão, então vai só o texto. */
    private Uri guarda(String png) {
        if (Build.VERSION.SDK_INT < 29) return null;
        try {
            ContentValues v = new ContentValues();
            v.put(MediaStore.Images.Media.DISPLAY_NAME, "play-hordex-" + System.currentTimeMillis() + ".png");
            v.put(MediaStore.Images.Media.MIME_TYPE, "image/png");
            v.put(MediaStore.Images.Media.RELATIVE_PATH, "Pictures/Play Hordex");
            Uri u = getContentResolver().insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, v);
            if (u == null) return null;
            try (OutputStream o = getContentResolver().openOutputStream(u)) { o.write(Base64.decode(png, Base64.DEFAULT)); }
            return u;
        } catch (Exception e) { return null; }
    }

    private void showOffline() {
        showingOffline = true;
        String html = "<html><body style='margin:0;height:100vh;display:flex;flex-direction:column;"
                + "align-items:center;justify-content:center;background:#2f8ffc;font-family:sans-serif;"
                + "color:#1d2440;text-align:center'><h2>Sem internet</h2>"
                + "<p>O Play Hordex precisa de conexão para abrir.</p>"
                + "<button onclick='location.href=\"" + BuildConfig.GAME_URL + "\"' "
                + "style='font-size:20px;padding:12px 28px;border:0;border-radius:14px;"
                + "background:#ff8a3d;color:#fff'>Tentar de novo</button></body></html>";
        web.loadDataWithBaseURL(BuildConfig.GAME_URL, html, "text/html", "utf-8", BuildConfig.GAME_URL);
    }

    private boolean isOnline() {
        ConnectivityManager cm = (ConnectivityManager) getSystemService(CONNECTIVITY_SERVICE);
        if (cm == null) return true;
        NetworkInfo ni = cm.getActiveNetworkInfo();
        return ni != null && ni.isConnected();
    }

    @SuppressWarnings("deprecation")
    private void hideSystemBars() {
        getWindow().getDecorView().setSystemUiVisibility(
                View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                        | View.SYSTEM_UI_FLAG_FULLSCREEN
                        | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                        | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                        | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                        | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN);
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) hideSystemBars();
    }

    @Override
    protected void onResume() { super.onResume(); web.onResume(); }

    @Override
    protected void onPause() { web.onPause(); super.onPause(); }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        web.saveState(out);
    }

    @SuppressWarnings("deprecation")
    @Override
    public void onBackPressed() {
        if (showingOffline) { super.onBackPressed(); return; }
        // o jogo fecha a janela aberta ou pausa; se não havia nada para fechar, sai do app
        web.evaluateJavascript("window.voltaApp ? voltaApp() : false", r -> { if (!"true".equals(r)) finish(); });
    }

    @Override
    protected void onDestroy() {
        if (web != null) web.destroy();
        super.onDestroy();
    }
}
