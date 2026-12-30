# Kannada pilot: implementation plan and local pilot status

## Scope (this pass)
- Deliver a **full Kannada implementation plan** and **two locally produced Kannada pilot episodes** for the existing **Incredible India** world.
- Do **not** upload to R2, do not read `.local/studio-upload.env`, do not run `pipelines/conversation_upload.py`, and do not commit/push unless explicitly requested.
- Do **not** touch the shipped 1.0.9 (10) release artifacts.

## Audience / register (pilot decision)
- **Learner:** English-speaking beginner who is new to Bengaluru.
- **Language:** Spoken everyday Kannada as heard in Bengaluru neighborhood shops.
- **Register:** Polite/friendly (`ನೀವು`, `ಕೊಡಿ`, `ಬನ್ನಿ`) for shopkeeper-customer/new-neighbor context; natural English loanwords where normal (`ಪಾಕೆಟ್`).
- **UI language:** English remains the app UI language. Kannada appears as lesson content (script + optional Latin reading + English meaning). App localization is a separate project.
- **Reviewer required before publish:** a fluent Kannada speaker familiar with everyday Bengaluru speech (language/politeness/naturalness) plus a learner check.

## Pilot series
- **World (app/Studio):** `india` / Incredible India
- **Language:** `kn` (`kn-IN` for device speech recognition)
- **Series:** `first-days-in-bengaluru` (working title: *First Days in Bengaluru*)
- **Setting:** Lakshmi Stores, a Bengaluru neighborhood shop
- **Recurring cast:** Lakshmi Rao (shopkeeper, polite/warm) and Rohan Rao (son, friendly helper); learner plays the visiting neighbor/customer.

## Two pilot episodes produced locally

| # | Episode ID | Title | Learner can… | Main expressions | Choice / role-play |
|---|---|---|---|---|---|
| 1 | `meeting-the-shopkeeper` | Hello, Lakshmi Stores! | Greet politely, give name, say they are new to the area, respond to a welcome | `ನಮಸ್ಕಾರ`, `ನನ್ನ ಹೆಸರು ...`, `ಹೊಸದಾಗಿ ಇಲ್ಲಿಗೆ ಬಂದಿದ್ದೀರಾ?`, `ಸ್ವಾಗತ` | Lakshmi asks your name; learner chooses a simple name intro or name + “I just moved here”. |
| 2 | `asking-for-an-item` | One Packet of Curd | Ask for one item politely, understand sold-out, choose an available alternative | `ಒಂದು ಪಾಕೆಟ್ ... ಕೊಡಿ`, `ಇದೆಯೇ?`, `ಅಥವಾ`, `ಮಜ್ಜಿಗೆ` | Lakshmi asks what you need; learner asks for curd (request or availability). Rohan offers small curd or buttermilk; learner chooses. |

Both scripts include: Kannada line text, Latin reading with long-vowel diacritics, English meaning, exact vocabulary segmentation, grammar/register/example per word, one choice branch per episode, and reviewed learning metadata (`topic`, `objectives`, `skills`, `tags`, `keyExpressions`, `curriculumStage`).

## Local artifacts produced

### Studio source (authoring)
- Scripts:
  - `/Users/aakash/Documents/GitHub/scenavio-studio/conversations/india/meeting-the-shopkeeper/v1.json`
  - `/Users/aakash/Documents/GitHub/scenavio-studio/conversations/india/asking-for-an-item/v1.json`
- India library records:
  - `/Users/aakash/Documents/GitHub/scenavio-studio/content/india/universes/india.yaml`
  - `/Users/aakash/Documents/GitHub/scenavio-studio/content/india/characters/lakshmi.yaml`
  - `/Users/aakash/Documents/GitHub/scenavio-studio/content/india/characters/rohan.yaml`
  - `/Users/aakash/Documents/GitHub/scenavio-studio/content/india/voices/lakshmi.yaml`
  - `/Users/aakash/Documents/GitHub/scenavio-studio/content/india/voices/rohan.yaml`
  - `/Users/aakash/Documents/GitHub/scenavio-studio/content/india/environments/lakshmi-shop.yaml`
- Original pilot art/rig assets:
  - `/Users/aakash/Documents/GitHub/scenavio-studio/assets/characters/lakshmi-v1.svg`
  - `/Users/aakash/Documents/GitHub/scenavio-studio/assets/characters/rohan-v1.svg`
  - `/Users/aakash/Documents/GitHub/scenavio-studio/assets/environments/lakshmi-shop-v1.svg`
- Generated placeholder audio (46 WAVs, 24 kHz mono PCM16):
  - `/Users/aakash/Documents/GitHub/scenavio-studio/assets/voices/india/` (line + word WAVs for both episodes)
  - Manifest: `/Users/aakash/Documents/GitHub/scenavio-studio/.local/india-pilot-audio-manifest.json`

### Rendered local conversation drafts (no R2/upload)
- `meeting-the-shopkeeper` v1: `/Users/aakash/Documents/GitHub/scenavio-studio/exports/conversations/meeting-the-shopkeeper/v1/1ef426df47ff1ff5f9a0`
  - 6 scenes, 17 vocabulary, 23 audio assets, 1 clip (`clips/meeting-the-shopkeeper.mp4`, 5,031,329 bytes), cover JPG; checksums verified (28 entries).
- `asking-for-an-item` v1: `/Users/aakash/Documents/GitHub/scenavio-studio/exports/conversations/asking-for-an-item/v1/1cdd308a3fc32bfa7c74`
  - 5 scenes, 18 vocabulary, 23 audio assets, 1 clip (`clips/asking-for-an-item.mp4`, 3,675,330 bytes), cover JPG; checksums verified (28 entries).

## Validation performed
- `Script.model_validate_json(...)` passed for both scripts.
- `pipelines.story_creator.validate_script(...)` passed for both scripts against the loaded Studio library.
- `pipelines.conversation.build(...)` completed for both scripts (local only).
- Rendered manifest checksums verified (all files match `checksums.json`).
- App-side `scripts/verifyConversation.ts` accepted both rendered manifests (no app import performed).
- Studio targeted tests passed: `tests/test_schema_story_curriculum.py tests/test_conversation.py tests/test_studio_workflow.py tests/test_vocal_audio.py tests/test_sound_pilot.py` (**36 passed**).

## Studio implementation notes (completed for local pilot)
- Added a real `recording` speech provider in `providers/voices.py` (`recorded-wav`, no synthesis; requires attached WAV per line/word). This matches the existing “attach licensed recording” path and avoids mislabeling Edge TTS as Kokoro.
- Updated Studio Voice view to explain recording-only profiles.
- Updated conversation renderer to use Rhubarb phonetic lip sync for recorded-speech lines (`line.sound` on a `recording` profile), while keeping amplitude cues for nonverbal/after-sound cases.
- Updated schema test expectation to accommodate the new India universe/characters/environment.
- Added India universe/characters/voices/environment records and original SVG rig/background assets.

## Audio approach and rights gate (important)
- **Current pilot audio is placeholder TTS**, generated locally with `edge-tts` voices `kn-IN-SapnaNeural` (Lakshmi) and `kn-IN-GaganNeural` (Rohan), then normalized to 24 kHz mono 16-bit WAV.
- **Rights status:** `review` / not cleared for redistribution. Do **not** publish or upload these WAVs to R2 / Play / production catalog.
- **Before publishing:** replace every line and vocabulary WAV with licensed human Kannada recordings (or a provider with verified commercial redistribution rights), obtain named pronunciation/language review, update voice rights metadata, re-render, and re-verify.

## App compatibility gaps (must be fixed before exposing Kannada to learners)

| Area | Current gap | Required change | Verification |
|---|---|---|---|
| Discovery / catalog | `india` is `coming-soon` and defaults to Hindi (`hi`); remote merge rejects coming-soon worlds. Kannada episodes would be dropped. | Make world/series availability driven by published episode language/catalog entries; keep India visible only when a reviewed Kannada episode is published (or use a private test catalog). Do not expose unavailable India languages as playable. | Private test catalog shows Kannada under India; Hindi/other unavailable remain non-playable; Japan unaffected. |
| Speech normalization | `speechMatch.ts` normalizes by stripping non-letter/number chars and lowercasing; this drops meaningful Kannada vowel signs/marks in practice comparisons and can accept wrong words. | Preserve Kannada script distinctions (do not strip combining vowel signs/matras). Compare normalized Kannada strings with a Kannada-aware normalizer; keep Latin/Japanese behavior intact. | Unit tests: `ಬೆಲೆ` != `ಬಲೆ`; equivalent spacing/punctuation accepted; genuinely different words rejected. |
| Speech coaching / reading | Word-by-word rhythm/hint coaching is Japanese-reading specific (`wanakana`/romaji beats). Kannada has no Japanese reading tokens. | Use honest whole-line retry feedback for Kannada pilot (no fake word-beat coaching). Keep Listen/slow replay/Continue available even when recognition unavailable. | Manual: Kannada practice shows line-level prompt/retry; no Japanese-specific hint artifacts. |
| Device STT | App requests `kn-IN` (good) but device/service may be unavailable. | Handle unavailable `kn-IN` gracefully; keep lesson playable (listen/continue) and show clear unavailable state. | Android 13 Samsung + newer Android: permission flow, recognition available/unavailable, correct/wrong line. |
| Progress/offline | Existing lesson model should work if imported/published correctly. | Verify saved progress, replay, and downloaded/offline lesson playback with Kannada pack. | Complete choice + role-play; reopen app; replay offline. |

## Studio/content gaps remaining after local pilot
- Add a small Kannada authoring kit/example in Studio story creator (currently Japanese-oriented examples/placeholders).
- Add a rights/review checklist entry for Kannada human voice recordings.
- Consider a lightweight “recorded dialogue” QA report (missing WAV, loudness, clipping, duration, transcript/line mismatch).
- If more episodes are added, keep series/episode numbering and vocabulary reuse disciplined (`first-days-in-bengaluru`).

## Publishing gate (blocked until cleared)
1. Human Kannada language review sign-off (script, readings, meanings, register, naturalness).
2. Licensed human voice recordings + rights metadata updated to cleared/reviewed as appropriate.
3. App compatibility fixes landed (India/Kannada discovery, Kannada-safe speech matching, whole-line coaching fallback).
4. Private test catalog verified on Android 13 Samsung and a newer Android.
5. Only then publish learning metadata/media through the existing Studio remote catalog flow (explicit approval required). **No R2 upload performed in this task.**

## Suggested next implementation order
1. App: Kannada-safe `speechMatch` normalization + tests.
2. App: make Practice/Role Play fallback whole-line for non-Japanese languages.
3. App: private-catalog path for India/Kannada (do not expose publicly until content reviewed).
4. Studio: swap placeholder Edge TTS WAVs with licensed human recordings, re-render.
5. QA: run private end-to-end on-device rehearsal, then publish only with approval.
