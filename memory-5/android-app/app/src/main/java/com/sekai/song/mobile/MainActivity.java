package com.sekai.song.mobile;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.CookieManager;
import android.webkit.JsResult;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceResponse;
import java.io.IOException;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.TextView;
import java.util.ArrayList;

/** Website account and playlist client with the system document picker. */
public class MainActivity extends Activity {
    private static final int PICK_FILES = 20;
    private static final String ORIGIN = "https://sekaisong.com";
    private WebView web;
    private ProgressBar progress;
    private TextView notice;
    private ValueCallback<Uri[]> picker;
    private FrameLayout frame;
    private View fullscreen;
    private WebChromeClient.CustomViewCallback fullscreenCallback;

    private boolean trusted(Uri uri) {
        return "https".equals(uri.getScheme()) &&
                ("sekaisong.com".equals(uri.getHost()) || "www.sekaisong.com".equals(uri.getHost()));
    }

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        LinearLayout layout = new LinearLayout(this);
        layout.setOrientation(LinearLayout.VERTICAL);
        layout.setBackgroundColor(0xfff3f9fa);
        layout.setOnApplyWindowInsetsListener((view, insets) -> {
            view.setPadding(insets.getSystemWindowInsetLeft(), insets.getSystemWindowInsetTop(),
                    insets.getSystemWindowInsetRight(), insets.getSystemWindowInsetBottom());
            return insets;
        });
        notice = new TextView(this);
        notice.setPadding(16, 8, 16, 8);
        notice.setVisibility(View.GONE);
        layout.addView(notice);
        progress = new ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal);
        layout.addView(progress, new LinearLayout.LayoutParams(-1, 5));
        android.content.pm.PackageInfo engine = WebView.getCurrentWebViewPackage();
        if (engine != null && engine.versionName != null) {
            try {
                String version = engine.versionName;
                int dot = version.indexOf('.');
                int major = Integer.parseInt(dot < 0 ? version : version.substring(0, dot));
                if (major < 100) {
                    setContentView(layout);
                    showNotice("当前系统网页组件版本过旧，请先更新 Android System WebView 或 Chrome，再重新打开应用。");
                    return;
                }
            } catch (NumberFormatException ignored) { }
        }
        frame = new FrameLayout(this);
        web = new WebView(this);
        frame.addView(web, new FrameLayout.LayoutParams(-1, -1));
        layout.addView(frame, new LinearLayout.LayoutParams(-1, 0, 1));
        LinearLayout nav = new LinearLayout(this);
        addNav(nav, "歌单", () -> web.loadUrl(ORIGIN + "/playlists"));
        addNav(nav, "本地文件", () -> web.loadUrl(ORIGIN + "/local-player"));
        addNav(nav, "返回", () -> { if (web.canGoBack()) web.goBack(); });
        addNav(nav, "刷新", () -> web.reload());
        layout.addView(nav);
        setContentView(layout);
        if (android.os.Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                    android.window.OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::handleBack);
        }
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setUseWideViewPort(true);
        settings.setLoadWithOverviewMode(true);
        settings.setTextZoom(100);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(true);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setMediaPlaybackRequiresUserGesture(true);
        settings.setUserAgentString(settings.getUserAgentString() + " SekaiSongAndroid/0.2");
        CookieManager.getInstance().setAcceptCookie(true);
        CookieManager.getInstance().setAcceptThirdPartyCookies(web, false);
        web.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                String path = uri.getPath();
                if (!trusted(uri) || !"GET".equals(request.getMethod()) || path == null || path.contains("..")) return null;
                if (!(path.startsWith("/js/") || path.startsWith("/css/") || path.equals("/mobile-stage.html") || path.equals("/images/login-music-room.png"))) return null;
                try {
                    String mime = path.endsWith(".js") ? "application/javascript" : path.endsWith(".css") ? "text/css" : path.endsWith(".png") ? "image/png" : "text/html";
                    return new WebResourceResponse(mime, path.endsWith(".png") ? null : "UTF-8", getAssets().open("web" + path));
                } catch (IOException missing) { return null; }
            }
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                if (trusted(uri)) return false;
                if ("https".equals(uri.getScheme()) || "http".equals(uri.getScheme())) {
                    try { startActivity(new Intent(Intent.ACTION_VIEW, uri)); }
                    catch (ActivityNotFoundException ignored) { showNotice("手机没有可用的浏览器"); }
                }
                return true;
            }
            @Override public void onPageStarted(WebView view, String url, android.graphics.Bitmap icon) {
                notice.setVisibility(View.GONE);
            }
            @Override public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
                if (request.isForMainFrame()) showNotice("网页暂时无法连接，请检查网络后点击刷新。");
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public void onProgressChanged(WebView view, int value) {
                progress.setProgress(value);
                progress.setVisibility(value == 100 ? View.GONE : View.VISIBLE);
            }
            @Override public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (!trusted(Uri.parse(view.getUrl()))) { callback.onReceiveValue(null); return true; }
                if (picker != null) picker.onReceiveValue(null);
                picker = callback;
                Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT);
                intent.addCategory(Intent.CATEGORY_OPENABLE);
                intent.setType("*/*");
                intent.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, params.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE);
                intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION);
                try { startActivityForResult(intent, PICK_FILES); }
                catch (ActivityNotFoundException error) {
                    picker.onReceiveValue(null); picker = null;
                    showNotice("无法打开系统文件选择器");
                }
                return true;
            }
            @Override public boolean onJsAlert(WebView view, String url, String message, JsResult result) {
                new AlertDialog.Builder(MainActivity.this).setMessage(message)
                        .setPositiveButton("确定", (dialog, which) -> result.confirm())
                        .setOnCancelListener(dialog -> result.cancel()).show();
                return true;
            }
            @Override public boolean onJsConfirm(WebView view, String url, String message, JsResult result) {
                new AlertDialog.Builder(MainActivity.this).setMessage(message)
                        .setPositiveButton("确定", (dialog, which) -> result.confirm())
                        .setNegativeButton("取消", (dialog, which) -> result.cancel())
                        .setOnCancelListener(dialog -> result.cancel()).show();
                return true;
            }
            @Override public void onShowCustomView(View view, CustomViewCallback callback) {
                if (fullscreen != null) { callback.onCustomViewHidden(); return; }
                fullscreen = view; fullscreenCallback = callback;
                frame.addView(view, new FrameLayout.LayoutParams(-1, -1));
                web.setVisibility(View.GONE);
            }
            @Override public void onHideCustomView() { hideFullscreen(); }
        });
        if (state == null || web.restoreState(state) == null) web.loadUrl(ORIGIN + "/playlists");
    }

    private void addNav(LinearLayout nav, String text, Runnable action) {
        Button button = new Button(this);
        button.setText(text); button.setTextSize(13); button.setAllCaps(false);
        button.setOnClickListener(view -> action.run());
        nav.addView(button, new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1));
    }
    private void showNotice(String text) { notice.setText(text); notice.setVisibility(View.VISIBLE); }
    private void hideFullscreen() {
        if (fullscreen == null) return;
        frame.removeView(fullscreen); fullscreen = null; web.setVisibility(View.VISIBLE);
        if (fullscreenCallback != null) fullscreenCallback.onCustomViewHidden();
        fullscreenCallback = null;
    }
    @Override protected void onActivityResult(int request, int result, Intent data) {
        super.onActivityResult(request, result, data);
        if (request != PICK_FILES || picker == null) return;
        ArrayList<Uri> files = new ArrayList<>();
        if (result == RESULT_OK && data != null) {
            if (data.getClipData() != null) {
                for (int i = 0; i < data.getClipData().getItemCount(); i++) files.add(data.getClipData().getItemAt(i).getUri());
            } else if (data.getData() != null) files.add(data.getData());
            files.removeIf(uri -> !"content".equals(uri.getScheme()));
            for (Uri uri : files) {
                try { getContentResolver().takePersistableUriPermission(uri, Intent.FLAG_GRANT_READ_URI_PERMISSION); }
                catch (SecurityException ignored) { /* One-time grants still support this selection. */ }
            }
        }
        picker.onReceiveValue(files.isEmpty() ? null : files.toArray(new Uri[0])); picker = null;
    }
    @Override protected void onSaveInstanceState(Bundle state) { if (web != null) web.saveState(state); super.onSaveInstanceState(state); }
    @Override public void onBackPressed() { handleBack(); }
    private void handleBack() {
        if (fullscreen != null) hideFullscreen();
        else if (web != null && web.canGoBack()) web.goBack();
        else finish();
    }
    @Override protected void onPause() { if (web != null) web.onPause(); CookieManager.getInstance().flush(); super.onPause(); }
    @Override protected void onResume() { super.onResume(); if (web != null) web.onResume(); }
    @Override protected void onDestroy() {
        if (picker != null) { picker.onReceiveValue(null); picker = null; }
        if (web != null) web.destroy(); super.onDestroy();
    }
}
