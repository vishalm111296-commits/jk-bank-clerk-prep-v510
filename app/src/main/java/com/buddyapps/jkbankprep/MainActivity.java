package com.buddyapps.jkbankprep;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.view.ViewGroup;
import android.webkit.SslErrorHandler;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

/**
 * RECONSTRUCTED source (V5.1.0) — behaviour derived from the original
 * classes.dex evidence (strings + referenced APIs), not decompiled code.
 * The officially delivered APK preserves the original classes.dex verbatim;
 * this file exists so the project is maintainable and rebuildable.
 *
 * Behaviour contract:
 *  - Loads the bundled PWA from file:///android_asset/index.html
 *  - JavaScript + DOM storage enabled (the PWA uses localStorage)
 *  - External http/https/mailto/tel links leave the WebView (ACTION_VIEW)
 *  - SSL errors are CANCELLED, never bypassed
 *  - Hardware back navigates WebView history, then exits
 *  - Exposes the AppNative JavaScript bridge (see JsBridge)
 */
public class MainActivity extends Activity {

    private WebView webView;
    private JsBridge jsBridge;

    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        webView = new WebView(this);
        webView.setLayoutParams(new ViewGroup.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        setContentView(webView);

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        // Local asset content only; external navigation is routed to the
        // browser via shouldOverrideUrlLoading, so universal file access
        // cannot be reached from remote content.
        settings.setAllowUniversalAccessFromFileURLs(true);

        jsBridge = new JsBridge(this);
        webView.addJavascriptInterface(jsBridge, "AppNative");
        webView.setWebChromeClient(new WebChromeClient());
        webView.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri url = request.getUrl();
                String scheme = url.getScheme();
                if ("http".equals(scheme) || "https".equals(scheme)
                        || "mailto".equals(scheme) || "tel".equals(scheme)) {
                    try {
                        startActivity(new Intent(Intent.ACTION_VIEW, url));
                    } catch (Exception ignored) {
                        // No handler for this link — stay in the app.
                    }
                    return true;
                }
                return false;
            }

            @Override
            public void onReceivedSslError(WebView view, SslErrorHandler handler,
                                           android.net.http.SslError error) {
                handler.cancel(); // SECURITY: never proceed past a certificate error
            }
        });

        webView.loadUrl("file:///android_asset/index.html");
    }

    @Override
    public void onBackPressed() {
        if (webView != null && webView.canGoBack()) {
            webView.goBack();
        } else {
            super.onBackPressed();
        }
    }

    @Override
    protected void onDestroy() {
        if (jsBridge != null) {
            jsBridge.cancelAllReminders();
        }
        if (webView != null) {
            webView.destroy();
        }
        super.onDestroy();
    }
}
