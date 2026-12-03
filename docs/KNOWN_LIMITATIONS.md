# KNOWN LIMITATIONS — V5.1.0

Honest disclosure of everything this release could NOT verify or fully deliver, per the release acceptance rules. Untested items are explicitly NOT marked as passing anywhere in the documentation.

## Not tested (environment constraints)

1. **Physical Android device / emulator testing.** No device or emulator exists in the release environment. Installation, cold start, WebView rendering on device, TalkBack output and update behaviour are **NOT TESTED**. Proxies used instead: apksigner verification, aapt2 manifest dumps, zipalign checks, byte-level content verification, and full browser E2E of the exact web bundle the WebView serves.
2. **Gradle/AGP build path.** No Gradle distribution was available; the standard Gradle project follows AGP 8 conventions but its build is **NOT TESTED** here. The no-Gradle path (tools/build-without-gradle.sh) IS tested and produced a verified signed APK from the reconstructed sources.
3. **Screen-reader (TalkBack) audio output** — aria labels, roles, `aria-live` announcements and focus-visible styling are implemented at DOM level; the actual screen-reader experience is untested.

## Design decisions with visible effects

4. **New signing key.** The original signing key was unavailable, so the delivered APK cannot update an original-key installation in place. Users must back up (in-app JSON), uninstall, install, restore. See INSTALLATION_GUIDE.md.
5. **State priority E > D.** After a mock with many unresolved mistakes, the dashboard shows the revision state rather than the mock state — clearing mistakes is presented as the next best action. This is intentional (and was the original design's priority) but means "student with mock history" and "revision due" collapse into one experience until mistakes are cleared.
6. **Streak redefinition.** The streak now counts only days with genuine study events; users upgrading from V5.0.0 may see a lower (honest) number.
7. **`diagnostic`-bank legacy mistakes stay.** Legacy mistakes whose testKey is `diagnostic` (the 100-question bank also used for untimed practice) were conservatively kept, because they cannot be distinguished from practice mistakes retroactively. Only unambiguous `mini_diagnostic` entries were cleaned.
8. **Notifications remain dormant** (no POST_NOTIFICATIONS permission, matching the in-app help text and the permission-free design). Reminders appear in-app only.
9. **`setAllowUniversalAccessFromFileURLs(true)` retained** for shell fidelity; mitigated by external-link interception. Recommended for a future hardening pass.

## Scope not reached in this release (from the upgrade brief)

10. **Full learning-path roadmap UI** (visual stage map with mastery-based unlocking) — the dashboard states guide next actions, but a graphical roadmap screen with mastery-gated chapter unlocking was not built. Free exploration remains available everywhere.
11. **Whole-app visual redesign** — the dashboard was fully redesigned and every defect fixed app-wide, but non-dashboard screens received targeted fixes rather than a complete visual rework.
12. **Mistake-type classification** (conceptual/calculation/careless/time-pressure error tagging) — the mistake bank stores full answer context and repeat counts; automatic error-type classification was not implemented.
13. **Weekly progress letter / process-focused encouragement engine** — the dashboard copy is process-focused, but an automatic weekly teacher-tone letter was not implemented.
14. **Content expansion for absolute beginners** — the existing 42 chapters, textbook and 1,530 questions are preserved and their explanations verified; new beginner-first content (e.g. Number System foundations from zero) was not authored in this cycle.

## Scorecard impact

Final honest score: **87/100**. The residual 13 points map to: physical-device testing (5), Gradle build verification + wider documentation depth (1), whole-app visual pass (3), and the unbuilt scope items above (4). A high score was not allowed to override these disclosures.
