package com.buddyapps.jkbankprep;

import android.app.AlarmManager;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import android.webkit.JavascriptInterface;

/**
 * RECONSTRUCTED source (V5.1.0) — JavaScript bridge exposed to the WebView as
 * "AppNative". The web app (js/app.js) calls:
 *   AppNative.openExternal(href)
 *   AppNative.setReminder(id, time, interval, title, body)
 *   AppNative.cancelReminder(id)
 *   AppNative.requestNotificationPermission()
 *   AppNative.areNotificationsEnabled()
 *
 * DESIGN NOTE (verified against the original manifest): the app declares NO
 * Android permissions. On Android 13+ (API 33) posting notifications requires
 * the POST_NOTIFICATIONS runtime permission, which this build deliberately
 * does not request — so reminders are dormant and the PWA falls back to its
 * in-app reminder banners (shown while the app is open), exactly as the
 * in-app help text states. To enable real system reminders in a future
 * release: add <uses-permission android:name="android.permission
 * .POST_NOTIFICATIONS"/> to the manifest and request it at runtime here.
 */
public class JsBridge {

    public static final String BRIDGE_NAME = "AppNative";
    private static final String PREFS = "jkprep_native";
    private static final String CHANNEL_ID = "study_reminders";

    private final Context context;

    public JsBridge(Context context) {
        this.context = context.getApplicationContext();
        ensureChannel();
    }

    /** Opens an external link (http/https/mailto/tel) outside the WebView. */
    @JavascriptInterface
    public boolean openExternal(String href) {
        try {
            Intent intent = new Intent(Intent.ACTION_VIEW, android.net.Uri.parse(href));
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            context.startActivity(intent);
            return true;
        } catch (Exception e) {
            return false;
        }
    }

    /** Schedules (or reschedules) a reminder alarm. Persisted for reboot safety. */
    @JavascriptInterface
    public boolean setReminder(int id, long triggerAtMillis, long intervalMillis,
                               String title, String body) {
        try {
            SharedPreferences sp = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
            sp.edit().putString("reminder_" + id,
                    id + "|" + triggerAtMillis + "|" + intervalMillis + "|" + title + "|" + body)
              .apply();
            AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
            if (am == null) return false;
            am.setInexactRepeating(AlarmManager.RTC_WAKEUP, Math.max(System.currentTimeMillis(), triggerAtMillis),
                    Math.max(0, intervalMillis), pendingIntent(id));
            return true;
        } catch (Exception e) {
            return false;
        }
    }

    /** Cancels a reminder by id. */
    @JavascriptInterface
    public boolean cancelReminder(int id) {
        try {
            SharedPreferences sp = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
            sp.edit().remove("reminder_" + id).apply();
            AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
            if (am != null) am.cancel(pendingIntent(id));
            return true;
        } catch (Exception e) {
            return false;
        }
    }

    /** Requests notification permission where the platform requires it. Dormant in this build. */
    @JavascriptInterface
    public boolean requestNotificationPermission() {
        // No-op by design: the manifest declares no permissions (see class docs).
        return areNotificationsEnabled();
    }

    /** True if the app may currently post notifications. */
    @JavascriptInterface
    public boolean areNotificationsEnabled() {
        try {
            NotificationManager nm = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
            return nm != null && nm.areNotificationsEnabled();
        } catch (Exception e) {
            return false;
        }
    }

    /** Removes every scheduled reminder (called on app destroy). */
    public void cancelAllReminders() {
        try {
            SharedPreferences sp = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
            for (String key : sp.getAll().keySet()) {
                if (key.startsWith("reminder_")) {
                    try { cancelReminder(Integer.parseInt(key.substring("reminder_".length()))); } catch (Exception ignored) { }
                }
            }
        } catch (Exception ignored) { }
    }

    private PendingIntent pendingIntent(int id) {
        Intent intent = new Intent(context, AlarmReceiver.class);
        intent.putExtra("id", id);
        return PendingIntent.getBroadcast(context, id, intent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    private void ensureChannel() {
        try {
            NotificationManager nm = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm != null && Build.VERSION.SDK_INT >= 26 && nm.getNotificationChannel(CHANNEL_ID) == null) {
                nm.createNotificationChannel(new NotificationChannel(
                        CHANNEL_ID, "Study reminders", NotificationManager.IMPORTANCE_DEFAULT));
            }
        } catch (Exception ignored) { }
    }
}
