# Six Draft Ratings Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make all six attributes change gameplay for new draft rosters without crowding phones or changing old saves.

**Architecture:** Version the draft schema, wire rating selectors at the shooting and movement boundaries, and compact rating display for new rosters only. Preserve old checkpoints and neutral old gameplay.

**Tech Stack:** Plain JS, CSS, Node tests, phone-viewport browser check.

**Spec:** docs/superpowers/specs/2026-12-14-rec-campaign-design.md (Six-stat Circuit experiment).

## Global Constraints
Exact 300 trial points, same for all new draft players. Keep old runs, Quick Game, touchscreen controls and Circuit progression unchanged. Review only; no controller work.

## Review Focus
- Separation of wings and slashers on both controlled and AI shots, including stationary close shots.
- Dribbling speed never exceeds that player's own comparable off-ball pace.
- All six stats and comparison values visible on narrow screens.
- Exact legacy saves, names, unfinished offers and picks are accepted and kept.
- Seeded new rosters preserve budget and specialization.

## Tasks
- [x] Add failing fixtures for exact new budget and old save compatibility; implement versioned data and run generator/save tests.
- [x] Add fixed-state shooting and movement tests that isolate each new rating and verify the neutral legacy path; wire the gameplay helpers and test.
- [x] Implement 2 × 3 draft and recruit comparison UI, keep portraits/names/actions, test at 375 × 667 and 390 × 844.
- [x] Full suite: 370 passed. Phone emulation: draft, resume and recruit comparison checked at 375 × 667 (Park) and 390 × 844 (Underpass), using a test win to reach the recruit offer. An authored Rec save with a pending offer and permanent Park clear from the published-source build also resumed unchanged. The 300-point spreads and no-recruit boss difficulty still need human playtesting.

## Superseded (2026-12-16)
New drafts now use Speed + IQ (schema 4, checkpoint v5); see the spec section "Speed + IQ Circuit draft". This Dribbling draft stays a supported save format only (schema 3, checkpoint v4).
