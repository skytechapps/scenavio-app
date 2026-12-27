---
name: Remote Android release
description: Prepare and verify a versioned, remote-only Android App Bundle for Google Play internal testing or release.
---

# Remote-only Play Console release

Work in `scenavio-app`. Prepare an AAB; do not upload, publish, commit, push,
delete files, or install anything unless separately requested. Never expose
signing passwords, tokens, private keys, or R2 credentials.

## Before the build

1. Inspect the worktree, `app.config.ts`, `eas.json`, the Android version
   configuration, `metro.config.js`, and `scripts/prepare_remote_release.py`.
   Preserve all existing changes and source assets.
2. Determine the highest version code already uploaded in Play Console or
   configured as the authoritative EAS remote version. Do not assume the
   checked-in or local Gradle value is the latest Play version. If it cannot be
   verified, ask the user for the highest uploaded version code before choosing
   a higher one. Confirm the intended version name when ambiguous.
3. Set the version in the actual configuration used by the chosen build path.
   Generated/ignored `android/` values may differ from Expo configuration:
   inspect both and verify the final artifact, rather than assuming either wins.
4. Run `npm run check` and `npm test`. Report failures rather than masking them.
5. Prepare remote-only registries from the repository root:
   `python3 scripts/prepare_remote_release.py`. Configure `SCENAVIO_REMOTE_ONLY=1`,
   `EXPO_PUBLIC_REMOTE_ASSETS=1`, and the existing public
   `EXPO_PUBLIC_CONTENT_BASE_URL` in the environment that actually performs the
   build. For EAS cloud builds, verify these are available to the selected EAS
   environment and that generated registries are included or generated there;
   local shell exports and ignored files alone are not a guarantee.
6. Use `eas build --platform android --profile production` when EAS is configured
   and authenticated. If blocked, explain the blocker. Do not imply EAS is the
   only possible path, or substitute an unverified local build. Never build a
   normal media-bundled Gradle release as the Play artifact.

## Verify the actual AAB

- Inspect the entire archive for lesson video/audio including `.mp4`, `.wav`,
  `.mp3`, and `.m4a`; fail closed if the archive cannot be read or any are found.
  Also inspect `base/res/raw/assets_*` for lesson media. Do not treat a failed
  `unzip | grep` pipeline as a successful check.
- Use `bundletool dump manifest --bundle=<file> --module=base` or equivalent
  binary-manifest tooling to verify application ID, version name and integer
  version code. `strings` alone cannot reliably decode the version code.
- Verify the AAB signature with `jarsigner -verify` and compare the signer
  certificate fingerprint with the known Play upload certificate when available.
  Do not claim Play will accept it without that comparison and a confirmed code.
- Confirm remote-only configuration and content availability; exercise startup,
  streaming and requested feature flows if feasible. Tests and archive inspection
  alone do not establish runtime correctness.
- Report the exact file path, name/code, size, checks passed, and any unverified
  items. Draft release notes only for verified changes. Never upload automatically.

## Lessons from previous builds

An ordinary local Gradle build included lesson MP4 and WAV files and was too
large. A previous APK was also mistaken for a Play-ready artifact. APKs and AABs
are different; use an AAB for Play, verify the archive and signing, and ensure the
version code is greater than every version already uploaded.
