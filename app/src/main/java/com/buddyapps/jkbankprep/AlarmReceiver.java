package com.buddyapps.jkbankprep;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;

/**
 * RECONSTRUCTED source (V5.1.0) — fires study-reminder notifications when an
 * alarm triggers.
 *
 * NOTE (verified against the original manifest): no <receiver> element is
 * registered in AndroidManifest.xml, so this receiver can only be targeted
 * via explicit PendingIntents from JsBridge (which is exactly how the app
 * uses it). BOOT_COMPLETED rescheduling code exists in the original dex but
 * is inert without a manifest receiver entry — this reconstruction keeps the
 * same effective behaviour and documents the limitation.
 */
public class AlarmReceiver extends BroadcastReceiver {

    private static final String CHANNEL_ID = "study_reminders";

    @Override
    public void onReceive(Context context, Intent intent) {
        try {
            int id = intent.getIntExtra("id", 0);
            SharedPreferences sp = context.getSharedPreferences("jkprep_native", Context.MODE_PRIVATE);
            String spec = sp.getString("reminder_" + id, null);
            if (spec == null) return;
            String[] parts = spec.split("\\|", -1);
            String title = parts.length > 3 ? parts[3] : "J&K Bank Clerk Prep";
            String body = parts.length > 4 ? parts[4] : "Your study session is scheduled now.";

            NotificationManager nm = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm == null) return;
            if (Build.VERSION.SDK_INT >= 26 && nm.getNotificationChannel(CHANNEL_ID) == null) {
                nm.createNotificationChannel(new NotificationChannel(
                        CHANNEL_ID, "Study reminders", NotificationManager.IMPORTANCE_DEFAULT));
            }
            Notification.Builder builder = (Build.VERSION.SDK_INT >= 26)
                    ? new Notification.Builder(context, CHANNEL_ID)
                    : new Notification.Builder(context);
            Notification n = builder
                    .setSmallIcon(android.R.drawable.ic_dialog_info)
                    .setContentTitle(title)
                    .setContentText(body)
                    .setAutoCancel(true)
                    .build();
            // Without POST_NOTIFICATIONS (not declared in this build), this
            // call is a documented no-op on Android 13+.
            nm.notify(1000 + id, n);
        } catch (Exception ignored) {
            // Never crash the app from a reminder.
        }
    }
}
