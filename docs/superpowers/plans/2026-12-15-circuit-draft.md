# Circuit Draft Implementation Plan

Historical three-rating review plan. Fresh Pages drafts now use the Speed + IQ rules in the design spec below.

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the Park prototype's automatic starter draw with a named, three-pick Circuit draft and fair, optional recruiting.

**Architecture:** Extend the seeded roster builder and versioned Circuit checkpoint, preserving existing authored and opt-in Park saves. Let the new draft UI present offers without ranking and keep the existing recruit or keep path.

**Tech Stack:** Plain browser JavaScript, Node built-in test runner.

**Spec:** docs/superpowers/specs/2026-12-14-rec-campaign-design.md, Procedural Players & Circuits.

## Global Constraints

- Use an exact common trial budget of 150 across the three ratings. No extra 75 cap, stat growth, XP, mandatory recruits, or rules changes.
- Preserve older saves, names, permanent clears, Quick Game, and boss identities. Keep the candidate off main.

## Review Focus

- No draft reroll or checkpoint loss on reload, map exit, or opening a replacement draft.
- All visible candidates remain equally selectable; no hidden recommendations.
- Recruited person and actual defeated opponent match, with no identity or jersey duplication.
- Boss normalization affects only fresh draft runs; existing authored and legacy runs are unchanged.
- Phone-size draft and recruit screens remain readable without breaking controls.

## Tasks

- [x] Write failing generator tests for exact totals, deterministic offers, distinct names, role tradeoffs, unchanged old data and varied spreads; implement and rerun.
- [ ] (logic covered by a stubbed-storage smoke run; harness tests in tests/circuit-draft.test.cjs need a local run) Write failing save-flow tests for interrupted draft, restart, existing and future saves, three courts, recruiting/keep, and exact restored offers; implement and rerun.
- [ ] (wired; phone-size browser check pending) Wire the neutral three-pick and comparison UI with existing portraits and controls; run complete test suite and a browser flow at 375×667 and 390×844.
- [ ] Check a balanced and specialized trio against bosses without recruiting. Record actual gameplay versus fixtures or simulations, and flag balance still needing human playtest.
