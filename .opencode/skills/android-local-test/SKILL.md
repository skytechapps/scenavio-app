---
name: Android local test
description: Build and install the current Scenavio remote-only Android test APK on a connected phone.
---

# Android local test

Work in `scenavio-app`. Build an APK for direct installation, not a Play AAB.
Do not commit, push, submit, uninstall, clear app data, or delete files unless
the user independently requests it. Installing over an existing app must use
`adb install -r`; if signing or version conflicts prevent it, stop and ask.

1. Check `adb devices -l` and the phone ABI. If no phone or multiple phones are
   connected, ask the user to connect or select one. Preserve uncommitted changes.
2. Check `metro.config.js`, `scripts/prepare_remote_release.py`, and the current
   public content configuration. Run the preparation script from the project root.
   Use the existing public content URL; never invent or expose credentials.
3. Build a standalone release APK with `SCENAVIO_REMOTE_ONLY=1`,
   `EXPO_PUBLIC_REMOTE_ASSETS=1`, and `EXPO_PUBLIC_CONTENT_BASE_URL` set for
   the build. The local Gradle command for an arm64 phone is:

   ```sh
   ./android/gradlew -p android assembleRelease --no-daemon -PreactNativeArchitectures=arm64-v8a
   ```

   Use a different ABI only if the device requires it. Set a sufficient timeout
   for background builds; wait for the completion notification.
4. Verify the newly built APK exists and inspect the ZIP for bundled lesson
   video or audio (`.mp4`, `.wav`, `.mp3`, `.m4a`). Stop if any are present.
   Check package and version with Android SDK `aapt dump badging`.
5. Install the APK with `adb -s <serial> install -r <apk>`. Do not uninstall to
   work around conflicts. Launch only if requested. Report install success and
   what was actually tested; a successful build is not functional verification.

The local test APK is not automatically suitable for Play Console. Do not claim
onboarding, audio, offline playback, or buffering works without testing it.
