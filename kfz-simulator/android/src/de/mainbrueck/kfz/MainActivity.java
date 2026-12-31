package de.mainbrueck.kfz;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Insets;
import android.hardware.input.InputManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.view.InputDevice;
import android.view.InputEvent;
import android.view.KeyEvent;
import android.view.MotionEvent;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.view.inputmethod.InputMethodManager;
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

/** Hülle um die Webanwendung in assets/www. Alles kommt aus dem Paket, ins Netz geht nur der Spielstand (js/wolke.js, api.github.com). */
public class MainActivity extends Activity {
  /** Reservierter Name (wie bei androidx.webkit): sicherer Ursprung für Module, localStorage und Zwischenablage */
  static final String HOST = "appassets.androidplatform.net", START = "https://" + HOST + "/index.html";
  static final Map<String, String> MIME = new HashMap<>();
  static {
    String[][] m = {{"html", "text/html"}, {"js", "text/javascript"}, {"css", "text/css"}, {"webp", "image/webp"}, {"png", "image/png"}, {"jpg", "image/jpeg"}, {"svg", "image/svg+xml"}, {"ttf", "font/ttf"}, {"woff2", "font/woff2"}, {"txt", "text/plain"}, {"json", "application/json"}, {"mp3", "audio/mpeg"}};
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
    ((InputManager) getSystemService(INPUT_SERVICE)).registerInputDeviceListener(geraete = new InputManager.InputDeviceListener() {
      @Override public void onInputDeviceAdded(int id) { InputDevice d = InputDevice.getDevice(id); if (pad(d)) { nimm(id, d); sende(); } }
      @Override public void onInputDeviceRemoved(int id) { if (geraet.indexOfKey(id) < 0) return; geraet.delete(id); if (geraet.size() == 0) { padId = -1; js("globalThis.KFZ?.Pult?.nativ(null)"); } else if (id == padId) padId = geraet.keyAt(0); } 
      @Override public void onInputDeviceChanged(int id) { }
    }, null);
  }

  /* Controller: Die Hülle nimmt Achsen und Tasten selbst entgegen und gibt den Zustand höchstens einmal je Bild an js/pult.js weiter.
     So löst Taste B nicht "Zurück" aus, und die Bedienung hängt nicht von der Gamepad-Schnittstelle der WebView ab */
  static final int[] TASTEN = {KeyEvent.KEYCODE_BUTTON_A, KeyEvent.KEYCODE_BUTTON_B, KeyEvent.KEYCODE_BUTTON_X, KeyEvent.KEYCODE_BUTTON_Y, KeyEvent.KEYCODE_BUTTON_L1, KeyEvent.KEYCODE_BUTTON_R1, KeyEvent.KEYCODE_BUTTON_L2, KeyEvent.KEYCODE_BUTTON_R2, KeyEvent.KEYCODE_BUTTON_SELECT, KeyEvent.KEYCODE_BUTTON_START, KeyEvent.KEYCODE_BUTTON_THUMBL, KeyEvent.KEYCODE_BUTTON_THUMBR, KeyEvent.KEYCODE_DPAD_UP, KeyEvent.KEYCODE_DPAD_DOWN, KeyEvent.KEYCODE_DPAD_LEFT, KeyEvent.KEYCODE_DPAD_RIGHT};
  InputManager.InputDeviceListener geraete; volatile int padId = -1; String padName = ""; final int[] achse = new int[ACHSEN.length]; int da; int tasten, hut; boolean geplant;
  static boolean pad(InputDevice d) { return d != null && !d.isVirtual() && (d.supportsSource(InputDevice.SOURCE_GAMEPAD) || d.supportsSource(InputDevice.SOURCE_JOYSTICK)); }
  /* Reihenfolge wie in pult.js, dort wird gedeutet: Nachbauten legen Trigger und rechten Knüppel auf unterschiedliche Achsen */
  static final int[] ACHSEN = {MotionEvent.AXIS_X, MotionEvent.AXIS_Y, MotionEvent.AXIS_Z, MotionEvent.AXIS_RZ, MotionEvent.AXIS_RX, MotionEvent.AXIS_RY, MotionEvent.AXIS_LTRIGGER, MotionEvent.AXIS_RTRIGGER, MotionEvent.AXIS_BRAKE, MotionEvent.AXIS_GAS};
  /* Manche Nachbauten melden sich als zwei Geräte, Tasten hier und Achsen dort: gleiche Kennung zählt als ein Controller. geraet: Nummer und Achsen, roh: letzter Wert je Achse */
  final android.util.SparseArray<int[]> geraet = new android.util.SparseArray<>(); final android.util.SparseIntArray roh = new android.util.SparseIntArray(); String kennung = "";
  void nimm(int id, InputDevice d) {
    if (geraet.indexOfKey(id) >= 0) return; String k = d == null ? "" : String.format("%04x:%04x", d.getVendorId(), d.getProductId());
    if (geraet.size() == 0 || !k.equals(kennung) || k.equals("0000:0000")) { geraet.clear(); roh.clear(); java.util.Arrays.fill(achse, 0); tasten = hut = da = 0; padId = id; padName = d == null ? "" : d.getName(); kennung = k; }
    java.util.TreeSet<Integer> A = new java.util.TreeSet<>(); if (d != null) for (InputDevice.MotionRange m : d.getMotionRanges()) if ((m.getSource() & InputDevice.SOURCE_CLASS_JOYSTICK) != 0) A.add(m.getAxis());
    int[] L = new int[A.size()]; int n = 0; for (int a : A) L[n++] = a; geraet.put(id, L); da |= vorhanden();
  }
  int vorhanden() { int m = 0; for (int g = 0; g < geraet.size(); g++) for (int a : geraet.valueAt(g)) for (int i = 0; i < ACHSEN.length; i++) if (ACHSEN[i] == a) m |= 1 << i; return m; }
  void js(String s) { if (web != null) web.evaluateJavascript(s, null); }
  void merke(InputEvent e) { nimm(e.getDeviceId(), e.getDevice()); if (da == 0) da = vorhanden(); }
  void sende() {
    if (geplant || web == null) return; geplant = true;
    web.postOnAnimation(() -> { geplant = false; if (padId < 0) return; js("globalThis.KFZ?.Pult?.nativ(" + java.util.Arrays.toString(achse) + "," + da + "," + (tasten | hut) + "," + org.json.JSONObject.quote(padName) + "," + alle() + "," + org.json.JSONObject.quote(kennung + (geraet.size() > 1 ? " x" + geraet.size() : "")) + ")"); });
  }
  String alle() { StringBuilder b = new StringBuilder("{"); for (int i = 0; i < roh.size(); i++) b.append(i > 0 ? "," : "").append(roh.keyAt(i)).append(':').append(roh.valueAt(i)); return b.append('}').toString(); }
  @Override public boolean dispatchKeyEvent(KeyEvent e) {
    if (full == null && pad(e.getDevice())) for (int i = 0; i < TASTEN.length; i++) if (TASTEN[i] == e.getKeyCode()) {
      merke(e); if (e.getAction() == KeyEvent.ACTION_DOWN) tasten |= 1 << i; else if (e.getAction() == KeyEvent.ACTION_UP) tasten &= ~(1 << i); if (e.getRepeatCount() == 0) sende(); return true;
    }
    return super.dispatchKeyEvent(e);
  }
  @Override public boolean dispatchGenericMotionEvent(MotionEvent e) {
    if (full != null || (e.getSource() & InputDevice.SOURCE_CLASS_JOYSTICK) == 0 || !pad(e.getDevice()) || e.getAction() != MotionEvent.ACTION_MOVE) return super.dispatchGenericMotionEvent(e);
    merke(e); boolean kreuz = false; for (int a : geraet.get(e.getDeviceId())) { roh.put(a, Math.round(e.getAxisValue(a) * 1000)); if (a == MotionEvent.AXIS_HAT_X) kreuz = true; } for (int i = 0; i < ACHSEN.length; i++) achse[i] = roh.get(ACHSEN[i]);
    /* Ruhewert -1 festhalten: Mehrere Ereignisse fallen in ein Bild, der Beleg für eine Triggerachse ginge sonst verloren */
    for (int p = 0; p < 2; p++) { int a = achse[2 + 2 * p], b = achse[3 + 2 * p]; if ((a < -960 || a == 0) && (b < -960 || b == 0) && (a != 0 || b != 0)) da |= 1 << 10 + p; }
    float hx = e.getAxisValue(MotionEvent.AXIS_HAT_X), hy = e.getAxisValue(MotionEvent.AXIS_HAT_Y); if (kreuz) hut = (hy < -0.5f ? 1 << 12 : 0) | (hy > 0.5f ? 1 << 13 : 0) | (hx < -0.5f ? 1 << 14 : 0) | (hx > 0.5f ? 1 << 15 : 0); sende(); return true;
  }
  /* da = 0: keine Achse gilt, auch keine mit Ruhewert -1 */ void loslassen() { java.util.Arrays.fill(achse, 0); roh.clear(); tasten = hut = da = 0; if (padId >= 0) sende(); }

  /* Beim Fahren reicht das Bild unter die Frontkamera, die Bedienelemente rücken um --cl, --ct, --cr, --cb ein. Sonst bleibt die Aussparung frei */
  Insets cut, rest; boolean randlos;
  void polster() {
    if (cut == null || web == null) return; Insets i = randlos ? rest : Insets.max(cut, rest); root.setPadding(i.left, i.top, i.right, i.bottom); float d = getResources().getDisplayMetrics().density; String js = ""; String[] n = {"l", "t", "r", "b"}; int[] c = {cut.left - i.left, cut.top - i.top, cut.right - i.right, cut.bottom - i.bottom};
    for (int k = 0; k < 4; k++) js += "document.documentElement.style.setProperty('--c" + n[k] + "','" + Math.round(Math.max(0, c[k]) / d) + "px');"; web.evaluateJavascript(js, null);
  }
  class Bruecke { @JavascriptInterface public void rand(boolean an) { runOnUiThread(() -> { randlos = an; if (Build.VERSION.SDK_INT >= 30) polster(); }); }
    /** Motoren im Controller, st 0 bis 255 */
    @JavascriptInterface public void ruettel(int st, int ms) {
      InputDevice d = InputDevice.getDevice(padId); if (d == null || st < 1 || ms < 1) return; Vibrator v = Build.VERSION.SDK_INT >= 31 ? d.getVibratorManager().getDefaultVibrator() : d.getVibrator();
      if (v != null && v.hasVibrator()) try { v.vibrate(VibrationEffect.createOneShot(Math.min(ms, 1000), Math.min(st, 255))); } catch (RuntimeException e) { /* Gerät gerade getrennt */ }
    }
    @JavascriptInterface public void tastatur() { runOnUiThread(() -> { web.requestFocus(); ((InputMethodManager) getSystemService(INPUT_METHOD_SERVICE)).showSoftInput(web, 0); }); }
  }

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
  @Override public void onWindowFocusChanged(boolean f) { super.onWindowFocusChanged(f); if (f) bars(); else loslassen(); }
  @Override protected void onSaveInstanceState(Bundle b) { super.onSaveInstanceState(b); web.saveState(b); }
  /* Ton im Hintergrund anhalten */
  @Override protected void onPause() { web.evaluateJavascript("globalThis.KFZ?.Sound?.ctx?.suspend()", null); web.onPause(); super.onPause(); }
  @Override protected void onResume() { super.onResume(); web.onResume(); web.evaluateJavascript("globalThis.KFZ?.Sound?.ctx?.resume()", null); }
  @Override protected void onDestroy() { ((InputManager) getSystemService(INPUT_SERVICE)).unregisterInputDeviceListener(geraete); root.removeAllViews(); web.destroy(); web = null; super.onDestroy(); }
  /* Zurück: Vollbild, dann Dialog, dann Seite, dann beenden */
  @SuppressWarnings("deprecation") @Override public void onBackPressed() {
    if (full != null) { web.getWebChromeClient().onHideCustomView(); return; }
    web.evaluateJavascript("(()=>{const d=document.querySelector('dialog[open]');if(d){d.close();return 1}if(/^#lernen-/.test(location.hash)){location.replace('#lernen');return 1}return 0})()", r -> { if ("1".equals(r)) return; if (web.canGoBack()) web.goBack(); else finish(); });
  }
}
