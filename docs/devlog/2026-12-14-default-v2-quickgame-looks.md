# 2026-12-14 · Default v2 body + Quick Game appearance mix

**Base:** `main` at `8e04904`. Local branch `review/default-v2-roster-looks`; not pushed or deployed.

## Changes

**v2 body is the default.** `?body=legacy` keeps the box body. `?body=v2` and the old `?body=v2&looks=N` demo still work.

**Quick Game appearance** (`WGN.quickGameLooks`, presets.js):
- each team has both skin tones;
- each of the six newer hairstyles appears once, including the revised side sweep;
- hair style, hair colour and tone are set independently.

It is applied through the preset layer to `possession-rules` (the active default), `player-roles` (Pages), `red-decide` (a copy) and `mobile-input-playtest`. The parity-locked `v0.17` keeps the original looks.

**Demo URL.** `resolveConfig` lets a `?body=v2&looks=N` demo roster keep its generated looks over the preset's; explicit overrides still win.

**Unchanged:** Circuit opponents and recruits keep their own data. The Circuit's starting trio is the Quick Game snapshot, as before, so it carries these looks. Every non-appearance roster field is unchanged.

## Evidence

**Tests:** `npm test` 250/250, including a new `tests/default-looks.test.cjs`. Its two feature tests failed on the base before the change.

**Pages build** (`player-roles --playtest`, real Chrome, no flags, actual Quick Game from Home, 390×844 and 375×667):
- the court identities match the pregame roster, and still match after `reset('game')` and after a Circuit visit;
- live pass, move and shot work;
- no scroll and no errors.

**Override and demo URLs:** checked in the same build at both sizes.
- `?body=legacy` gives box bodies.
- `?body=v2&looks=2` gives the generated demo roster.

## Release notes

- New Pages build SHA-256: `e226dea21062f70a1b8c70e465ae0b563da37fe6ff5aa9a52956917811ea6a2c`.
- The workflow pin (`f9f73ca1…`, from `003c308`) already did not match `8e04904`'s build (`2b568801…`), so the pin must be updated at release.
