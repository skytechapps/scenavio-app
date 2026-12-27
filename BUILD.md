# Building a remote-only production AAB

The reusable OpenCode workflow for this is in
`.opencode/skills/remote-release-build/SKILL.md`. Follow that skill before every
release build.

The production AAB must **not** contain any bundled lesson media (MP4, WAV, MP3, M4A).  
Media is streamed from versioned R2 pack URLs at runtime.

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
