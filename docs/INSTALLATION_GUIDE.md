# INSTALLATION GUIDE — J&K Bank Clerk Preparation V5.1.0

## What you are installing

`JK_BANK_CLERK_PREPARATION_V5_1_0.apk` — a fully offline exam-preparation app for the J&K Bank Banking Associate (Clerk) exam: 1,530 verified questions, 42 study chapters, daily lessons, 10 full mocks, 9 sectional tests, formula book, mistake bank, spaced revision and an adaptive dashboard that tells you what to study next.

## Requirements

- Android 8.0 (API 26) or newer
- ~15 MB of free storage
- **No permissions are requested** and no internet connection is needed after installation

## Installing (fresh install)

1. Copy the APK to your phone (download, USB, file share).
2. Open it. Android will ask to allow installs from that source (e.g. your browser/file manager) — allow once.
3. Tap **Install**. Done.
4. Optional: verify the file before installing — its SHA-256 is in `JK_BANK_CLERK_PREPARATION_V5_1_0.apk.sha256`:
   `sha256sum JK_BANK_CLERK_PREPARATION_V5_1_0.apk`

## Important: updating from the previous version

This build is signed with a **new release key** (the original key was not available to this release). Android will refuse an in-place update over an installation signed with the old key. To keep your progress:

1. Open the OLD app → Profile/Settings → **Backup** — save the JSON backup file somewhere safe.
2. Uninstall the old app.
3. Install this APK.
4. Open the new app → Settings → **Restore** — choose the backup file. Your streak-relevant history, mistakes, bookmarks, lesson progress, exam history and settings return (the V5.1.0 migration then cleanly separates your diagnostic results from your study statistics).

If you skip step 1 the old progress cannot be recovered after uninstalling.

## First session (recommended 20 minutes)

1. The welcome screens explain the exam in one page.
2. Take the **15-minute mini-diagnostic** (30 questions) — this is baseline only: it will not count as "study" in your statistics and cannot clutter your revision queue.
3. Read your baseline card on the dashboard (strongest subject, focus-first subject, recommended first lesson).
4. Start Day 1 of the study plan.

## Where your data lives

- Everything is stored on your device only (WebView local storage). The app has no INTERNET permission and never sends data anywhere.
- Android system backups exclude this app by design (privacy). Use the in-app Backup/Restore JSON for device changes.

## Troubleshooting

| Symptom | Fix |
|---|---|
| "App not installed" | An old-key installation is present — uninstall it first (backup first!) |
| Reminders do not notify | By design: this build uses no notification permission; reminders show inside the app |
| Exam lost after app kill | It is not lost — reopen the app; the dashboard shows "Exam in progress" with the real remaining time |
| Streak looks smaller after update | The streak now counts only days with genuine study activity (a defect fix), so inflated values were corrected |
