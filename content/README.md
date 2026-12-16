# Learning content

Source of truth for tracks, paths, stages and lessons. Imported into the database with
`npm run content:import` (validate only: `npm run content:check`). Author content with the
`frc-content-author` skill (`.claude/skills/frc-content-author/SKILL.md`).

```
tracks/<track>/track.json         track metadata and ordered path slugs
tracks/<track>/paths/<path>.json  path with stages and lesson outlines
tracks/<track>/lessons/<lesson>.json  lesson body: sources, text blocks and exercises
concepts/<concept>.json           knowledge card shared by every lesson that mentions it
media/<file>.svg                  images shown under text blocks (also .png, .jpg, .webp)
```

Rules (enforced by the importer):

- Slugs are lowercase-hyphenated, globally unique per kind, and match their file/folder names.
  A slug is the item's identity: renaming it creates a new item and archives the old one.
- Every user-facing text has both `en` and `tr`.
- `requires` lists path slugs (any track) that must be completed first. Omit it to require the
  previous path of the same track; use `[]` for no prerequisites. Cycles are rejected.
- A lesson file must match a lesson outlined in a path of the same track. It needs at least one
  `sources` entry, two blocks and one exercise; exercise `key`s are unique within the lesson and
  identify the exercise (renaming one archives the old exercise).
- Exercise shapes are defined in `packages/shared/src/exercises/types/<type>.ts`. Placeholders use
  `{{id}}` and must appear exactly once in both locales.
- Diagrams (in `hotspot`, `numeric`, `sequence`, `scenario` and the `board` of `wiring`) use the
  declarative shapes in `packages/shared/src/content/diagramSchema.ts`; coordinates are in the
  diagram's own units and regions/components must lie inside it.
- Concepts (`packages/shared/src/content/conceptSchema.ts`) belong to one track and list `related`
  concept slugs. Lessons reference them as `[[concept:slug|text]]` **only in text blocks** (exercise
  options are buttons); the text may contain `code` but not bold. Unknown slugs are rejected. The
  first lesson in curriculum order that references a concept is shown as where it was introduced.
- Images: a text block may have `image: { file, alt: {en, tr}, caption?: {en, tr}, credit }`. The file
  must exist in `media/` (lowercase-hyphenated name, at most 512 KiB). SVGs must be plain drawings:
  no scripts, event handlers, `foreignObject`, entities, embedded images or links/`url()` to anything
  outside the file. Draw for a light background (images sit on a light panel in both themes), use
  real text (not outlined paths) at a readable size, and keep labels short; the alt text must describe
  what the drawing teaches, not just name it. `credit` records who made it and its licence.
- Lessons without a content file are shown as "in preparation" and block progress past them.
- Removing an item archives it instead of deleting it, so user progress is preserved.
