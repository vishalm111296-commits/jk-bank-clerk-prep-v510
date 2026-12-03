#!/bin/bash
# Complete this repository's working tree from the V5.1.0 release archive.
#
# The repository was populated through an API path that cannot transfer very
# large single-line/large files or binary assets. Those files live in the
# release archive (JK_BANK_V5_1_0_COMPLETE_SOURCE_PROJECT.zip) and this
# script restores them, making the checkout byte-identical to the release:
#
#   - app/src/main/assets/js/test_data.js          (1.44 MB question bank)
#   - app/src/main/assets/js/app.js, storage.js,   (large engine modules)
#     daily_study_engine.js, exam_engine.js,
#     speed_drill_engine.js, study_material_engine.js
#   - app/src/main/assets/index.html, css/styles.css
#   - app/src/main/assets/data/**                  (~2.3 MB content library)
#   - app/src/main/assets/icons/icon-192.png, icon-512.png (binary)
#   - app/src/main/res/mipmap/ic_launcher.png                (binary)
#
# Usage:
#   bash tools/complete-repo-from-zip.sh /path/to/JK_BANK_V5_1_0_COMPLETE_SOURCE_PROJECT.zip
#
# After it completes, verify integrity against the archive's own manifest:
#   sha256sum -c docs/MANIFEST.sha256   (run from the repo root)
set -e
ZIP="${1:-JK_BANK_V5_1_0_COMPLETE_SOURCE_PROJECT.zip}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
[ -f "$ZIP" ] || { echo "Archive not found: $ZIP"; echo "Usage: bash tools/complete-repo-from-zip.sh /path/to/JK_BANK_V5_1_0_COMPLETE_SOURCE_PROJECT.zip"; exit 1; }
TMP="$(mktemp -d)"
unzip -q "$ZIP" -d "$TMP"
# Overlays the archive's assets and res over the repo tree. Already-committed
# text files are identical (verified by git blob SHA); every missing file is
# restored. Repo-only additions (icons/README.md, res/mipmap/README.txt,
# the test_data.js placeholder is overwritten by the real module) are kept or
# superseded as appropriate.
cp -a "$TMP/JKBankClerkPrep/app/src/main/assets/." "$ROOT/app/src/main/assets/"
cp -a "$TMP/JKBankClerkPrep/app/src/main/res/." "$ROOT/app/src/main/res/"
rm -rf "$TMP"
echo "Working tree completed from archive."
echo "Verify with: cd $ROOT && sha256sum -c docs/MANIFEST.sha256"
