# Learning content

Source of truth for tracks, paths, stages and lessons. Imported into the database with
`npm run content:import` (validate only: `npm run content:check`). Author content with the
`frc-content-author` skill (`.claude/skills/frc-content-author/SKILL.md`).

```
tracks/<track>/track.json         track metadata and ordered path slugs
tracks/<track>/paths/<path>.json  path with stages and lesson outlines
```

Rules (enforced by the importer):

- Slugs are lowercase-hyphenated, globally unique per kind, and match their file/folder names.
  A slug is the item's identity: renaming it creates a new item and archives the old one.
- Every user-facing text has both `en` and `tr`.
- `requires` lists path slugs (any track) that must be completed first. Omit it to require the
  previous path of the same track; use `[]` for no prerequisites. Cycles are rejected.
- Removing an item archives it instead of deleting it, so user progress is preserved.
