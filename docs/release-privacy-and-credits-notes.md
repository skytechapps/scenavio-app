# Hackathon release: privacy, credits and content notes

**Working checklist, not a published privacy policy or legal clearance.** Verify
the exact release build, services and assets before publishing. Completing this
document or adding credits cannot guarantee freedom from legal or platform issues.

## Where this information should go

- **Privacy policy:** explain actual data processing and user choices. Publish a
  publicly accessible policy URL for the store and hackathon, and link it from
  the app. Keep it consistent with the Google Play Data safety form.
  Published at
  https://skytechapps.github.io/scenavio-app/privacy-policy.html (source:
  `docs/privacy-policy.html`, served with GitHub Pages from `/docs` on `main`);
  linked from Profile → Preferences → Privacy Policy in the app. Re-verify the
  final release build against every statement before submitting.
- **Credits and licenses:** provide a separate, accessible page or section,
  reachable from Profile/Privacy. Include applicable license text, notices,
  attribution and links after checking the exact assets distributed.
- **About / prototype notice:** describe the app as a hackathon prototype and
  explain that AI-generated speech and language explanations can contain
  mistakes. Give users a working way to report issues.
- **Hackathon submission:** check whether the event requires AI, third-party
  materials, attribution or other disclosures in the submission itself; an
  in-app page may not be sufficient.

There is currently no full Privacy or Credits page in the app. The Profile page
has a conditional ad-privacy-options control; that is **not** a privacy policy.

## Privacy facts to verify for the actual release

The current code stores learner state locally: progress, XP, streak, story
choices, preferences, saved words and saved/downloaded episodes. Native state
uses SQLite; explicit offline episode media is stored on the device. Temporary
video caching is separate. Browser behavior and storage are different and
should be checked separately if web is released.

Before writing user-facing promises, confirm and disclose as applicable:

- What data is collected, stored, shared or processed, by whom, for what
  purposes, and for how long. Describe how users can delete local data and
  any data held by the operator or service providers.
- Network requests to the content host when streaming or downloading stories:
  hosting/network providers may process IP addresses and request logs. Confirm
  actual provider settings and retention rather than assuming they collect none.
- The live catalog feature also requests the Cloudflare Worker catalog on
  launch, when returning to the app and periodically while it is open; it caches
  episode metadata on-device. Check actual Cloudflare logging, retention and
  any relevant disclosures for the deployed configuration.
- Speaking practice requests microphone and (where applicable) speech-recognition
  permission only when started. It uses the device or browser's selected speech
  recognition service, which may process audio over the network; review that
  service's actual practices, platform settings and Play Data safety disclosures.
  The app does not intentionally save recordings or recognition transcripts.
- Whether Google Mobile Ads is enabled in the release, which ad formats and
  identifiers or device data are involved, the SDK/provider's practices,
  consent requirements and how users can revisit privacy choices.
- Any analytics, crash reporting, accounts, user submissions, sharing, or
  additional SDKs actually enabled in the shipped build. The operating system
  share sheet is invoked only when a user selects Share; check the destination
  and any data shared. Do not claim a feature is absent without verification.
- Intended audience and whether children may use the app; check applicable
  platform, advertising, consent and child-privacy rules for the launch regions.
- Contact details, effective date, policy-update process, and any applicable
  regional rights and international data transfers.

Avoid blanket claims such as “we collect no data,” “everything stays on your
device,” “no third parties,” or “no ads” until they are verified for every
enabled service and flow.

## Speech, reactions and third-party notices

- **Speaking practice dependencies:** retain and include the MIT notices for
  `expo-speech-recognition` and WanaKana (`docs/licenses/`) in distributed
  credits. The app still needs an accessible credits/licenses page.
- **Kokoro v1.0:** the [official model page](https://huggingface.co/hexgrad/Kokoro-82M)
  identifies Apache-2.0 model weights and says deployment in production is
  permitted. The project uses locally generated speech, not runtime Kokoro
  inference in the app. Record the precise model, voice pack and versions used.
- **Kokoro ONNX:** its [license](https://github.com/thewh1teagle/kokoro-onnx/blob/main/LICENSE)
  is MIT. Check whether the relevant distribution requires notices and retain
  applicable license texts; include other shipped dependencies as appropriate.
- **Japanese voice sources:** the [upstream voice list](https://huggingface.co/hexgrad/Kokoro-82M/blob/main/VOICES.md)
  links CC BY sources for `jm_kumo`, `jf_tebukuro`, `jf_gongitsune` and
  `jf_nezumi`; `jf_alpha` has no CC BY link in that table. The model page
  describes CC BY training audio. Verify attribution obligations for the exact
  assets and use rather than assuming the table alone settles output licensing.
  Studio currently records the voice profiles as `review`.
- **Spoken reactions:** Studio's Yuki/Ren pilot acknowledgements, thinking and
  surprise clips are generated with Kokoro and marked `under_review`. Check
  which reactions are actually in the released reels and apply the relevant
  model and voice-source review.
- **Recorded effects:** Studio documentation describes
  `assets/voices/yuki-laugh.wav` and `assets/voices/mochi-meow.wav` as CC0.
  Their original source pages and evidence of license have **not been
  independently verified here**. Locate and retain source/license evidence;
  if it cannot be established, replace the effect with a clearly licensed or
  original recording. Check each other sound separately.
- **Other media:** audit every artwork, sound, clip and any music actually used
  in the release. The Studio sound guide says there is no general music or
  ambience bus, but that alone does not establish the contents or rights of
  every finished reel.

Relevant Studio references: `docs/review-publishing-rights.md`,
`docs/vocal-reactions.md`, `content/audio/reaction-pilot.json` and
`content/japan/voices/`.

## Characters and artwork

- The six Studio SVGs—Yuki, Ren, Emi, Kenji, Sachiko and Mochi—are described
  in the project as original Scenavio Studio designs. Their source records
  currently mark commercial rights as `review`; a label alone is not proof of
  ownership or clearance.
- The project owner reported checking the characters with Google image search
  and finding no duplicates. Record this as an **owner-reported search**, not
  an independent exhaustive comparison or a guarantee that no similar design
  exists. Generic names and anime-inspired visual features are not by
  themselves proof of copying.
- Preserve the original SVGs, creation dates, author information, prompts,
  reference images, agreements and search notes where available. Verify any
  source or generator terms before asserting ownership or commercial rights.
- Check backgrounds, logos and other visual assets separately. Consider a
  trademark/brand search if publishing beyond the hackathon.

## Prototype wording — adapt after verification

> Scenavio is a hackathon prototype for practicing everyday language.
> Some voices are generated using AI. Pronunciation, translations and cultural
> explanations may contain mistakes. If you notice an issue, please contact
> [working contact method].

This is a product notice, not a substitute for accurate privacy disclosures,
license compliance, platform requirements or appropriate professional advice.

## Release checklist

- [ ] Audit the exact release assets, dependencies, versions and enabled SDKs.
- [ ] Retain source/license evidence and resolve missing or uncertain rights.
- [ ] Prepare and publish the privacy policy; complete Play Data safety accurately.
- [ ] Add accessible credits, applicable license notices and a prototype notice.
- [ ] Verify hackathon disclosure and eligibility requirements.
- [ ] Test actual consent/advertising and offline behavior in the release build.
- [ ] Review sample Japanese dialogue and pronunciation; obtain fluent review
      when feasible, and provide a working correction/reporting channel.
- [ ] Follow Studio's existing publication/review gates where applicable; this
      checklist does not override or satisfy those gates.
