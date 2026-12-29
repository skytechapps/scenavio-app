# Learning metadata release plan

This is a metadata-only release, not a story or media migration. The existing
episode IDs, runs, saved words and media paths remain unchanged. The bundled
editorial snapshot is `src/content/learning-metadata.json`; new Studio stories
may carry their own `episode.learning` metadata. A remote snapshot can override
the bundled display metadata without replacing any story or media.

Keep the editorial snapshot with the private content inputs. To restore the
published topics in a fresh content directory, use the JSON from
`https://scenavio-studio-upload.skytechapps-ai.workers.dev/catalog/learning-v1.json`
as `src/content/learning-metadata.json`. Remote-only builds generate a filtered
copy using the selected episode manifests, so local draft topics stay out of the AAB.

## Local dry run

```sh
python3 scripts/prepare_learning_metadata.py \
  --revision review-2026-12-29 --exclude morning-habits
```

Current dry run: 17 episode records, 2,521 UTF-8 bytes. `morning-habits` is an
unpublished draft and is excluded from this release. The script lists every
episode and topic, checks that every included episode has a topic, and does not
connect to R2. Review the list against the dialogue before release.

| Episode ID | Topic |
| --- | --- |
| hello-little-host | Greetings & introductions |
| shoes-off | Polite requests |
| welcome-to-our-home | Family introductions |
| breakfast-table | Food & offers |
| mochis-favorite-things | Likes & dislikes |
| where-is-my-bag | Finding things |
| what-did-you-eat | Talking about meals |
| yesterday-was-fun | Talking about yesterday |
| small-shopping-list | Shopping & needs |
| shall-we-go-to-the-park | Making invitations |
| tomorrows-weather | Weather & plans |
| a-visit-to-the-cafe | Ordering drinks |
| our-weekend-plan | Making weekend plans |
| welcome-party | Offering drinks |
| cherry-tree-promise | Sharing memories |
| mochi-wont-wake-up | Morning invitations |
| missing-breakfast | Hunger & questions |

After review, create a new local file (the script refuses to overwrite one):

```sh
python3 scripts/prepare_learning_metadata.py \
  --revision review-2026-12-29 --exclude morning-habits \
  --write ./learning-release-review-2026-12-29.json
```

## Production plan — requires explicit approval

The Studio Worker must first be deployed with its new
`GET /catalog/learning-v1.json` handler. Then, using authenticated Cloudflare
access and after checking the actual bucket:

1. Download `metadata/learning/current.json`, if it exists, and preserve its
   bytes and SHA-256 outside the bucket as a backup. If it does not exist,
   record that this is the first publication.
2. Upload the reviewed snapshot to the new, immutable key
   `metadata/learning/snapshots/review-2026-12-29.json`. Refuse to overwrite an
   existing object with different bytes.
3. Verify the uploaded object's bytes and SHA-256 against the local snapshot.
4. Only then replace `metadata/learning/current.json` with the verified bytes.
   Serialize publishers and check that the current object has not changed
   since the backup; stop on conflict.
5. Fetch `/catalog/learning-v1.json`, verify the revision, content and hash,
   and exercise refresh and offline restart in the new app.

Use the Cloudflare dashboard or a reviewed, authenticated deployment procedure;
the repository script intentionally cannot publish or overwrite production.
For rollback, restore the previously backed-up bytes to `current.json` under
the same serialized-publisher check and verify the public endpoint. If this was
the first publication, publish a valid empty snapshot instead; clients fall
back to their bundled metadata. Never delete or replace media.

The endpoint permits 60 seconds of public caching. The app retains a validated
copy locally and falls back to bundled topics when offline or when individual
entries are absent. Old app versions do not understand this metadata API and
need one app update before they can receive these remote changes.
