/* ============================================================================
 * PLACEHOLDER — this is NOT the V5.1.0 release file.
 *
 * The real app/src/main/assets/js/test_data.js is a 1,530-question data
 * module (1.44 MB). A file this large cannot be committed through the API
 * transfer path used to build this repository, so the real module is NOT
 * here. It ships byte-identical inside the release archive:
 *
 *   JK_BANK_V5_1_0_COMPLETE_SOURCE_PROJECT.zip
 *   real-file SHA-256:
 *   3bc4e45166412f80704d3bfcf15d3dc8961075a2c0608c820b626ee65833a1ed
 *   (also listed in docs/MANIFEST.sha256)
 *
 * To complete the working tree, either:
 *   1. run  tools/complete-repo-from-zip.sh  (preferred), or
 *   2. copy the file manually from the archive:
 *        unzip JK_BANK_V5_1_0_COMPLETE_SOURCE_PROJECT.zip \
 *          'JKBankClerkPrep/app/src/main/assets/js/test_data.js'
 *        cp JKBankClerkPrep/app/src/main/assets/js/test_data.js \
 *          app/src/main/assets/js/test_data.js
 *
 * The app shell boots without this file (dashboard states, lessons, study
 * material and service worker all load), but no questions or tests are
 * available. The warning below is intentional: a checkout should never
 * silently run without its question bank.
 * ========================================================================== */
console.warn('[jkbankprep] test_data.js placeholder: question banks not loaded.');
console.warn('[jkbankprep] Restore the real 1.44 MB module from the release ZIP (see file header).');
