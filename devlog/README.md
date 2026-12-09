# Devlog capture workflow

This is a small two-job handoff. A build/QA pass records what actually changed and captures evidence; a later producer turns selected entries into one story. The repo contains public-safe notes and clip IDs only. Raw media, its local ID map, private Library links, chat, and private working notes stay off GitHub. There is no producer automation.

## Build and QA pass

1. **Before editing**, when a visual or behavioral change has a meaningful comparison, capture the baseline through the entry point being changed. Note the date, why the change is being tried, and the scenario.
2. Keep a brief dated record of what was tried, why, what happened, and what failed. Run the relevant build/tests and inspect the actual entry point.
3. Capture that same scenario on the tested build: same plan, camera, viewport/orientation, relevant inputs, and entry point. Record the full base and result commit SHAs. If the result was captured from an uncommitted working tree, label it **UNCOMMITTED** and give its base SHA; do not invent a result commit.
4. Add one concise dated entry per meaningful change using [the entry template](entries/TEMPLATE.md). Include the outcome, verification notes, before/after clip IDs and source build IDs. If capture was not possible, record the specific reason.
5. Call a comparison **matched** only when the scenario and capture conditions match. Describe unmatched material as a single-take or separate observation, never as an A/B. Screenshots prove static UI only; do not imply motion from stills.
6. Keep entries public-safe: no raw media, personal details, local/absolute paths, credentials, chat screenshots/logs, private Library links, or unpublished private notes. Clip IDs should be safe short keys; their private file mapping belongs only in the local manifest.

## Minimum capture checklist

- Capture the before state before edits; record source SHA and the entry point.
- Use real gameplay and normal controls. Prefer the existing Windows Playwright game-page recording path when available; if it is unavailable, use a manual Android/iPhone screen recording when practical. Record only the game surface, with notifications and unrelated UI out of frame.
- Repeat the same plan, camera, viewport/orientation, inputs, and entry point after the change. Note any mismatch.
- Keep the original recording unchanged. Use screenshots for static layout checks, not as substitute gameplay footage. If a capture tool or device is unavailable, state that rather than claiming a capture.
- Put raw files and review exports in a private local folder such as:

~~~text
Devlog Studio/
  Who Got Next/
    raw/YYYY-MM-DD-short-title/
    review/YYYY-MM-DD-short-title/
    manifest.json
~~~

The private manifest maps public-safe clip IDs to relative local file paths, file hashes, source build SHAs, and scenario details. Keep it local; never copy its paths or private links into an entry. Example shape (all IDs and values below are placeholders):

~~~json
{
  "clips": {
    "fixture-before": {
      "file": "raw/fixture/before.webm",
      "sha256": "<local-file-sha256>",
      "build": "<BASE_SHA>",
      "scenario": "<same-scenario-key>"
    },
    "fixture-after": {
      "file": "raw/fixture/after.webm",
      "sha256": "<local-file-sha256>",
      "build": "<RESULT_SHA>",
      "scenario": "<same-scenario-key>"
    }
  }
}
~~~

## Later producer handoff

Once, on request, one producer reads entries newer than the last episode marker, resolves their clip IDs through the private local manifest, and chooses one story with the clearest verified evidence. The producer drafts a short script and shot list, uses the approved local Qwen profile for narration, adds captions, and makes a private review MP4 only when requested. This is a manual handoff, not a scheduled job or extra service.

**Handoff dry run — illustrative fixture only; not actual QA or footage:** look up `fixture-before` and `fixture-after` in the example manifest, then check that both scenario keys and the captured conditions match before calling them a pair. If an entry has only one real clip, the producer labels it a single-take story and does not say “before/after.” No game test or recording is claimed by this example.

## Copy into a future Codex or Claude build/QA prompt

~~~text
For a visual or behavior change, capture the baseline before editing when a meaningful comparison exists. Keep short dated notes: why, what you tried, what happened, and what failed. After building/testing, capture the same scenario through the same entry point with the same plan, camera, viewport/orientation, and relevant inputs. Record full base/result SHAs (label an uncommitted build clearly), public-safe before/after clip IDs, and verification results. Say why a capture is missing. Call it matched only when conditions match; never imply motion from screenshots. Keep raw media, private links, local paths, chat, and private notes out of the repo. Report anything you could not verify.
~~~

See [the project README](../README.md) for the game and test commands.
