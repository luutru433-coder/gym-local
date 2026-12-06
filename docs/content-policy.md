# Content policy

Core guidance must be bilingual except as noted below for newly composed detailed technique guides. Guidance must be source-traceable and reviewed at the movement and equipment-variant levels. Exercise records use immutable IDs and explicit status values: `draft`, `reviewed`, or `deprecated`.

Project-authored guidance points to this policy through `sourcePath`; external material uses an HTTPS `sourceUrl` plus creator, license/terms, attribution, and review date. Placeholder URLs and search-result URLs are rejected.

## Written technique guides

Each built-in equipment variation has a guide authored by Gym Local. Newly composed detailed guides use Vietnamese in both locale slots; existing bilingual guides retain their English text. The technique reference registry in `packages/catalog/src/technique/references.ts` identifies the consulted sources; each guide links to an exercise or gives a specific section in the NSCA manual. These references underpin movement principles; equipment adaptations, diagrams and wording are ours. The app does not reproduce source text or media. A publisher link can point to a table of contents rather than the paid instructions themselves.

Citations do not imply approval or independent review. Guides remain marked draft until reviewed; the guide displays that status separately from media attribution. Custom and locally imported ExerciseDB exercises are outside the built-in review and coverage requirements.

## Exercise media

- Every reviewed equipment variant must have exactly one direct instructional guide in `content/exercise-video-guides.json`.
- A guide records immutable variant ID, direct YouTube video ID, title, creator, duration, review method, and review date.
- The review gate checks that title/creator metadata corresponds to the exercise and equipment variant. It is a content review, not a medical endorsement.
- Videos are embedded only after a click through `youtube-nocookie.com`; autoplay, download, offline caching, and YouTube search pages are prohibited.
- Missing, blocked, or removed videos fall back to project-authored setup, execution, breathing, and safety cues plus a direct source link.
- Every reviewed equipment variant has one bundled animation (three frames; a frame whose upstream trace is unusable is skipped and listed in `frameOverrides`) listed in `content/exercise-animations.json`, with frames under `public/exercise-animations/`. Frames are unmodified Workout Guide drawings (Bryl Lim, partly adapted from Everkinetic, CC BY-SA 4.0) pinned to an upstream commit and regenerated with `scripts/build-exercise-animations.mjs`. They are precached by the PWA and never fetched from a remote host.
- When upstream has no drawing for the exact equipment, the entry is marked `closest` and the app names the exercise actually shown.
- The worked-muscle diagram uses the public-domain React Muscle Map body artwork (Unlicense), bundled in the app.
- No exercise image is loaded from a remote host. The earlier hot-linked Free Exercise DB photos were removed; the bundled drawings replace them.

Every new media host must be added to the allowlist in `packages/media`, carry a source record, and add an allowlist test. Automated checks validate direct-video coverage, unique variant IDs, creator metadata, URLs, translations, equipment references, sources, licenses/terms, review dates, and routine-template references.

`pnpm media:health` produces the deterministic release report without making network requests. The weekly/manual `media-health.yml` workflow runs `pnpm media:health:online`, which checks YouTube oEmbed metadata only; it never downloads video or thumbnails. Availability results remain separate from editorial review and never update `lastVerifiedAt` automatically.

## Nutrition content

- The offline pack contains only sources declared in `public/nutrition-pack-manifest.json`; byte size and SHA-256 are release gates.
- USDA Foundation, SR Legacy, and FNDDS records are normalized without converting missing micronutrients to zero.
- Vietnamese dish values are labeled as estimates and retain traceable ingredient/source identifiers.
- Vietnamese aliases and accentless aliases are search terms, not duplicate nutrient records.
- Online Open Food Facts results retain their source URL and quality status.

Link availability is reported separately because remote creators/providers can remove content after a release. Any correction keeps historical workout and meal snapshots unchanged.
