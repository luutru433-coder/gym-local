# ADR 0029: Personal workout rest duration

## Status

Accepted.

## Context

Routines already define per-exercise rest, and a live timer can be adjusted in 15-second steps. A personal value should apply without editing each routine or losing those durations.

## Decision

- Store an optional whole number from 0 to 900 in `Profile.workoutRestSeconds`, so the preference works offline and is included in ZIP export and restore. When absent, keep routine rest or the 90-second default for individually added exercises. Zero skips the countdown.
- Snapshot the configured value onto the exercise blocks when creating a workout from a routine (including adaptive plans) or adding an exercise. Do not rewrite routines, existing blocks, workout history, or a running timer. Superset transitions and live timer adjustments work as before.
- The field is additive in the existing profile record and backup payload. No IndexedDB migration or backup version bump is needed: existing profiles and backups omit the field; older readers accept extra profile fields.
