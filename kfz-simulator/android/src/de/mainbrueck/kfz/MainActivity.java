package de.mainbrueck.kfz;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.HashMap;
import java.util.Map;

/** Hülle um die Webanwendung in assets/www. Alles kommt aus dem Paket, es gibt keine Netzverbindung. */
public class MainActivity extends Activity {
  /** Reservierter Name (wie bei androidx.webkit): sicherer Ursprung für Module, localStorage und Zwischenablage */
  static final String HOST = "appassets.androidplatform.net", START = "https://" + HOST + "/index.html";
  static final Map<String, String> MIME = new HashMap<>();
  static {
    String[][] m = {{"html", "text/html"}, {"js", "text/javascript"}, {"css", "text/css"}, {"webp", "image/webp"}, {"png", "image/png"}, {"jpg", "image/jpeg"}, {"svg", "image/svg+xml"}, {"ttf", "font/ttf"}, {"txt", "text/plain"}, {"json", "application/json"}, {"mp3", "audio/mpeg"}};
    for (String[] x : m) MIME.put(x[0], x[1]);
  }
  FrameLayout root; WebView web; View full; WebChromeClient.CustomViewCallback fullEnd;

  @Override protected void onCreate(Bundle st) {
    super.onCreate(st);
    root = new FrameLayout(this); root.setBackgroundColor(getColor(R.color.navy)); setContentView(root);
    getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    if (Build.VERSION.SDK_INT >= 30) getWindow().setDecorFitsSystemWindows(false);
    /* Frontkamera und Bildschirmtastatur aussparen */
    root.setOnApplyWindowInsetsListener((v, in) -> {
      if (Build.VERSION.SDK_INT >= 30) { cut = in.getInsets(WindowInsets.Type.displayCutout()); rest = in.getInsets(WindowInsets.Type.ime() | WindowInsets.Type.systemBars()); polster(); return WindowInsets.CONSUMED; }
      v.setPadding(in.getSystemWindowInsetLeft(), in.getSystemWindowInsetTop(), in.getSystemWindowInsetRight(), in.getSystemWindowInsetBottom()); return in.consumeSystemWindowInsets();
    });
    make(st);
  }

  /* Beim Fahren reicht das Bild unter die Frontkamera, die Bedienelemente rücken um --cl, --ct, --cr, --cb ein. Sonst bleibt die Aussparung frei */
  Insets cut, rest; boolean randlos;
  void polster() {
    if (cut == null || web == null) return; Insets i = randlos ? rest : Insets.max(cut, rest); root.setPadding(i.left, i.top, i.right, i.bottom); float d = getResources().getDisplayMetrics().density; String js = ""; String[] n = {"l", "t", "r", "b"}; int[] c = {cut.left - i.left, cut.top - i.top, cut.right - i.right, cut.bottom - i.bottom};
    for (int k = 0; k < 4; k++) js += "document.documentElement.style.setProperty('--c" + n[k] + "','" + Math.round(Math.max(0, c[k]) / d) + "px');"; web.evaluateJavascript(js, null);
  }
  class Bruecke { @JavascriptInterface public void rand(boolean an) { runOnUiThread(() -> { randlos = an; if (Build.VERSION.SDK_INT >= 30) polster(); }); } }

  void make(Bundle st) {
    web = new WebView(this); web.setBackgroundColor(getColor(R.color.navy)); web.setOverScrollMode(View.OVER_SCROLL_NEVER);
    WebSettings s = web.getSettings(); s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setMediaPlaybackRequiresUserGesture(false); s.setAllowFileAccess(false); s.setAllowContentAccess(false); s.setTextZoom(100); s.setUseWideViewPort(true); s.setSupportZoom(false);
    randlos = false; web.addJavascriptInterface(new Bruecke(), "KfzApp");
    web.setWebViewClient(new WebViewClient() {
      @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest q) { return HOST.equals(q.getUrl().getHost()) ? asset(q.getUrl().getPath()) : null; }
      @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest q) {
        Uri u = q.getUrl(); if (HOST.equals(u.getHost())) return false;
        if ("https".equals(u.getScheme()) || "http".equals(u.getScheme())) try { startActivity(new Intent(Intent.ACTION_VIEW, u).addCategory(Intent.CATEGORY_BROWSABLE)); } catch (RuntimeException e) { /* kein Browser vorhanden */ }
        return true;
      }
      @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) { root.removeAllViews(); full = null; v.destroy(); make(null); return true; }
    });
    web.setWebChromeClient(new WebChromeClient() {
      @Override public void onShowCustomView(View v, CustomViewCallback cb) { if (full != null) { cb.onCustomViewHidden(); return; } full = v; fullEnd = cb; web.setVisibility(View.GONE); root.addView(v); }
      @Override public void onHideCustomView() { if (full == null) return; root.removeView(full); full = null; web.setVisibility(View.VISIBLE); fullEnd.onCustomViewHidden(); }
    });
    root.addView(web, new FrameLayout.LayoutParams(-1, -1));
    if (st == null || web.restoreState(st) == null) web.loadUrl(START);
  }

  WebResourceResponse asset(String path) {
    String p = path == null || path.equals("/") ? "/index.html" : path, x = p.substring(p.lastIndexOf('.') + 1), m = MIME.get(x);
    Map<String, String> h = new HashMap<>(); h.put("Cache-Control", "no-cache");
    try { return new WebResourceResponse(m == null ? "application/octet-stream" : m, m != null && (m.startsWith("text") || x.equals("json") || x.equals("svg")) ? "utf-8" : null, 200, "OK", h, getAssets().open("www" + p)); }
    catch (IOException e) { return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", h, new ByteArrayInputStream(new byte[0])); }
  }

  void bars() {
    if (Build.VERSION.SDK_INT >= 30) { WindowInsetsController c = getWindow().getInsetsController(); if (c != null) { c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE); c.hide(WindowInsets.Type.systemBars()); } }
    else getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_STABLE);
  }
  @Override public void onWindowFocusChanged(boolean f) { super.onWindowFocusChanged(f); if (f) bars(); }
  @Override protected void onSaveInstanceState(Bundle b) { super.onSaveInstanceState(b); web.saveState(b); }
  /* Ton im Hintergrund anhalten */
  @Override protected void onPause() { web.evaluateJavascript("globalThis.KFZ?.Sound?.ctx?.suspend()", null); web.onPause(); super.onPause(); }
  @Override protected void onResume() { super.onResume(); web.onResume(); web.evaluateJavascript("globalThis.KFZ?.Sound?.ctx?.resume()", null); }
  @Override protected void onDestroy() { root.removeAllViews(); web.destroy(); super.onDestroy(); }
  /* Zurück: Vollbild, dann Dialog, dann Seite, dann beenden */
  @SuppressWarnings("deprecation") @Override public void onBackPressed() {
    if (full != null) { web.getWebChromeClient().onHideCustomView(); return; }
    web.evaluateJavascript("(()=>{const d=document.querySelector('dialog[open]');if(!d)return 0;d.close();return 1})()", r -> { if ("1".equals(r)) return; if (web.canGoBack()) web.goBack(); else finish(); });
  }
}
