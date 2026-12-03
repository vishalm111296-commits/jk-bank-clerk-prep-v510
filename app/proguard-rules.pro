# Keep the JavaScript bridge surface — the WebView calls these by reflection.
-keepclassmembers class com.buddyapps.jkbankprep.JsBridge {
    @android.webkit.JavascriptInterface <methods>;
}
-keep class com.buddyapps.jkbankprep.AlarmReceiver { *; }
