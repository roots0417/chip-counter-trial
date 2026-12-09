#!/usr/bin/env bash
set -euo pipefail
project_dir="$(cd "$(dirname "$0")/.." && pwd)"
recovery_build="$project_dir/android-recovery/build"
recovery_tools="/workspace/.chip-grid-test-toolchain/build-tools/android-15"
recovery_jar="/workspace/.chip-grid-test-toolchain/platforms/android-35-ext15/android.jar"
recovery_signing="/workspace/.chip-grid-test-signing"
mkdir -p "$recovery_build" "$recovery_signing"
python3 "$project_dir/android-recovery/restore-native.py"
node "$project_dir/android-recovery/build-test.mjs"
"$recovery_tools/aapt2" link -I "$recovery_jar" --manifest "$project_dir/android-recovery/AndroidManifest.xml" -A "$recovery_build/assets" -o "$recovery_build/unsigned.apk"
python3 - "$recovery_build" <<'PY'
import sys,zipfile
from pathlib import Path
p=Path(sys.argv[1])
with zipfile.ZipFile(p.parent/'original/chip-counter-trial-v0.15.apk') as original,zipfile.ZipFile(p/'unsigned.apk','a',zipfile.ZIP_DEFLATED) as target:
 target.writestr('classes.dex',original.read('classes.dex'))
PY
"$recovery_tools/zipalign" -P 16 -f 4 "$recovery_build/unsigned.apk" "$recovery_build/aligned.apk"
if [[ ! -f "$recovery_signing/grid-test.jks" ]]; then
 keytool -genkeypair -keystore "$recovery_signing/grid-test.jks" -storepass android -keypass android -alias gridtest -dname 'CN=Chip Counter Separate Grid Test,O=Trial,C=KR' -keyalg RSA -keysize 2048 -validity 10000 -storetype JKS -noprompt
 chmod 600 "$recovery_signing/grid-test.jks"
fi
"$recovery_tools/apksigner" sign --ks "$recovery_signing/grid-test.jks" --ks-key-alias gridtest --ks-pass pass:android --key-pass pass:android --out "$recovery_build/chip-counter-grid-test-v0.16.apk" "$recovery_build/aligned.apk"
"$recovery_tools/apksigner" verify --verbose "$recovery_build/chip-counter-grid-test-v0.16.apk"
"$recovery_tools/zipalign" -c -P 16 4 "$recovery_build/chip-counter-grid-test-v0.16.apk"
cp "$recovery_build/chip-counter-grid-test-v0.16.apk" /workspace/chip-counter-grid-test-v0.16.apk
