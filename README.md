# chip-counter-trial
## Recovered grid/reflection trial v0.16

The cloud checkout had only the initial README. Public v0.15 sources were recovered
from deployment commit `65b6045cac68c89416456c32ae92c01c0b5a590f`. The original private
APK signing key is still missing. This recovery does not overwrite that key or claim
that the original cloud snapshot has been restored.

The counter now estimates chip-center spacing on both axes and refits a projective
lattice. The configured target determines active slots: 2201 slots in a 50-column
partial sheet are 44 full bottom rows and one top-left slot (or top-right if selected).
The boundary search measures seam gaps instead of blurring a fixed 5x5 pixel window.
Neutral outer highlights are rejected as sheet boundaries; nearby blue tape and
local chip references are used for all models. Clipped white cells remain uncertain.
Unstable phase fits stop automatic counting rather than declaring a final quantity.
Saved automatic geometry is invalidated; manually saved fixed regions remain intact.

`npm test` runs synthetic grid, reflection and classification regressions. Fixtures
are synthetic and their vacancy counts are test data, not the unknown count of the
user's 2201-slot photograph. Their passing results do not establish real-photo accuracy.
`node tools/serve.mjs` serves only public files on loopback for local validation.
`node tools/render-fixtures.mjs` generates test images under
`/workspace/chip-grid-validation`. `node tools/browser-check.cjs` checks source and
recovered APK assets with local servers on ports 8080 and 8081.

### Separate Android test app

`Chip Counter 격자시험` uses application ID `com.roots0417.chipcounter.gridtest`,
so the original installed Chip Counter and its saved records remain separate.
Profiles and measurement records are not automatically copied into the test app.
It is NOT an in-place update of `com.roots0417.chipcounter.trial`.

The unchanged native dex and native export bridge are recovered from the immutable
published v0.15 APK, verified against its SHA-256. The JS bundle is rebuilt targeting
Chrome 61/ES2017 with the original compatibility and fixed-viewport code. A separate
new development key is kept outside the repository at
`/workspace/.chip-grid-test-signing/grid-test.jks`. It is not the original key.

Prerequisites: Node, Java 21, Python 3, and SDK tools. Run:

```
python3 android-recovery/setup-toolchain.py
npm install --prefix /workspace/.chip-tools --no-audit --no-fund playwright@1.56.1 esbuild@0.25.12 acorn@8.15.0
./android-recovery/build-test.sh
```

The SDK archives are checked against official Google repository checksums.
The APK verifies with v2/v3 signatures, is aligned and retains landscape orientation.
Browser verification covers the recovered APK's bundled UI, not actual Android
hardware or installation. Hardware camera, native picker, native PC transfer and
real-sheet accuracy still require field testing. Do not uninstall the original app.
