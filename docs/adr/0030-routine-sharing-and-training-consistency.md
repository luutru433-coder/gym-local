# ADR 0030: Routine-only sharing and derived training consistency

- Status: Accepted
- Date: 2026-12-07

## Context

OpenGym's product documentation suggests useful on-device improvements: sharing routine definitions without health history, and seeing a training year/consistency. Gym Local already has a full personal backup, plate math, supersets, workout editing, timers and recovery views. Its core remains accountless and device-local.

## Decision

Add a separate JSON exchange format, `gym-local-routines`, version 1. It contains routine definitions plus only their referenced custom movement/variant text. Explicit schemas strip unknown fields, completed-set metadata and all media/provenance URLs. It never contains profile, nutrition, body metrics, workout history or settings. This is not an OpenGym file importer and does not call OpenGym's API.

Import validates the entire file and exact movement/variant references before showing a preview. Confirmation regenerates routine, item, target and custom catalog IDs; built-in catalog IDs remain unchanged. A storage-owned add-only transaction saves all copies together. Duplicate IDs abort rather than overwrite. Existing routines, programs, workouts, exact-variant history and active-session settings are untouched. Repeated imports intentionally create separate copies, as stated in the preview.

Imported custom exercises receive a unique numbered name when needed so both originals and copies remain editable. Legacy fractional rep targets are rounded to whole reps in the exchange boundary, without rewriting the source routine; negative, non-finite and inverted ranges still reject before rounding. The editor also saves whole rep targets. The UI discloses these normalizations, and imported records stay valid for personal backups.

Unicode-safe name shortening uses native `Intl.Segmenter` where available and the bundled MIT-licensed `grapheme-splitter` fallback otherwise, keeping routine imports usable on older supported browsers and offline without exceeding the PWA precache budget.

Training consistency is derived from existing completed sessions, by local completion date. A qualifying Monday–Sunday week meets the profile's current distinct-day goal. Multiple sessions on one day count once. An unfinished current week preserves the previous streak until the week ends; meeting the goal extends it immediately. Best streak uses the current goal across all history. Future timestamps are excluded. No new persistent streak counters or calendar records exist.

## Migration and compatibility

No IndexedDB schema, data or personal backup format changes; no data migration is needed. Current and previous backup readers are unchanged. Imported records use existing routine/custom exercise contracts and therefore continue to round-trip through existing personal backups. Tests cover the new file round trip and transactional failed imports.

## Rollback

Removing the UI and exchange reader leaves imported routines as ordinary editable/deletable records. No destructive migration or history rewrite is needed.

## Consequences

- Sharing is a manual file operation that works offline, not syncing or restoring a personal backup.
- Custom exercise images/videos are deliberately not redistributed; custom text travels with the routine.
- Streaks change when the current weekly goal or saved workouts change; the UI explains that rule.
- The annual heatmap has a text summary and native date picker for exact values, avoiding hundreds of tiny interactive controls.
