# Building a remote-only production AAB

The reusable OpenCode workflow for this is in
`.opencode/skills/remote-release-build/SKILL.md`. Follow that skill before every
release build.

For the hackathon privacy policy, credits, asset provenance and release
disclosures, see `docs/release-privacy-and-credits-notes.md`.

The production AAB must **not** contain any bundled lesson media (MP4, WAV, MP3, M4A).  
Media is streamed from versioned R2 pack URLs at runtime.

The app checks the public live catalog at
`https://scenavio-studio-upload.skytechapps-ai.workers.dev/catalog/v1.json`
on launch, foregrounding and periodically. `EXPO_PUBLIC_CATALOG_BASE_URL` can
override its HTTPS origin at build time. `EXPO_PUBLIC_CONTENT_BASE_URL` remains
the legacy bundled-pack media origin. New catalog episodes require committed
v1 conversation manifests and use immutable IDs; this feature must first be
installed in an app update.

If a locally imported draft has not been published, exclude its ID from a
remote-only build when preparing the registry, for example:
`SCENAVIO_EXCLUDE_EPISODES=morning-habits python3 scripts/prepare_remote_release.py`.
Keep the source draft; after it is reviewed and published it can be discovered
from the remote catalog.

Speaking practice uses the `expo-speech-recognition` native module and requires
a newly built app; Expo Go does not contain that module. The build requests
microphone permission when the learner starts speaking. Recognition uses the
device's configured service, which may require internet access and process
audio remotely. Review the privacy policy and store disclosures before release.
With the web server running, `npm run smoke:practice` exercises the interface
using a mock recognizer; this does not replace a real microphone test.
`npm run smoke:home` checks the Home ordering at phone and tablet widths, and
`npm run smoke:decision` checks choice guidance with and without reduced motion.

## Do not use the local Gradle bundle task

`./gradlew bundleRelease` in the `android/` folder still packages the local media assets.  
That output is **not** suitable for Play Console.

## Correct build path

1. Prepare the remote-only registries:

   ```sh
   python3 scripts/prepare_remote_release.py
   ```

2. Set the required environment variables, for example:

   ```sh
   export SCENAVIO_REMOTE_ONLY=1
   export EXPO_PUBLIC_REMOTE_ASSETS=1
   export EXPO_PUBLIC_CONTENT_BASE_URL=https://scenavio-content.skytechapps-ai.workers.dev
   ```

3. Build with EAS:

   ```sh
   eas build --profile production
   ```

The three environment variables must also be configured in the EAS build
environment; local shell exports are not automatically available to a cloud
build.

The resulting AAB must contain no `base/res/raw/assets_*` files.
If any `.mp4`, `.wav`, `.mp3`, or `.m4a` entries appear, the build used the wrong mode.
