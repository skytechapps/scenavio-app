# Remote episode pilot

The app can optionally stream one already-installed episode's video, artwork,
and audio. Its manifest is fetched and compared to the installed copy; a
mismatch or fetch failure retains the installed metadata. This is a test bridge,
not remote catalog delivery or a way to publish new episode versions.

Set `EXPO_PUBLIC_REEL_PILOT_EPISODE` to an existing episode ID and
`EXPO_PUBLIC_REEL_PILOT_URL` to its HTTPS MP4 URL, and
`EXPO_PUBLIC_MANIFEST_PILOT_URL` to its HTTPS manifest URL before starting Metro
or building the app. These variables are public and become part of the client;
never put tokens or signed private URLs in them. With either variable absent,
or with an invalid URL, the app uses its bundled video. Localhost HTTP is
accepted only in development.

The remote file must be **byte-identical** to the currently bundled video.
The manifest's scene timing, branch seeks, and saved progress depend on that
exact reel. Verify the SHA-256 checksum manually before configuring the URL;
the client does not currently verify it. Do not overwrite versioned objects.

If an explicitly configured remote URL becomes unavailable, the player
reports a playback error; it does not yet automatically switch to the bundled
file. Artwork can fall back to the bundled image in a regular build; audio
does not automatically fall back. Offline download is disabled for the pilot.

For a separate Android **test build**, set all three variables above, run
`python3 scripts/prepare_remote_pilot.py`, then run the Android build with
`SCENAVIO_PILOT_NO_BUNDLE=1`. Metro substitutes an ignored registry that omits
only that episode's bundled media. The original registry and regular builds are
unchanged. Such a test build needs a network connection for the pilot and must
not be used as an offline or production release.

The existing Worker routes expose matching bucket objects to anyone with the
URL; private bucket access alone does not make those routes private. Pilot
content uploaded there remains a review draft, not production-approved.
Approval enforcement, live catalog updates, and Android network/branch testing
are still required.
