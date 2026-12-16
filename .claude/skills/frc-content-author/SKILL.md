---
name: frc-content-author
description: Author or review learning content (paths, stages, lessons, exercises, knowledge-card concepts) for the FRC learning platform. Use whenever creating, editing or fact-checking files under content/, or when asked to write questions, lessons or concepts for the Software, Mechanical, Electronics or PR tracks. Grounds every claim in official FRC sources and produces bilingual (tr/en) content.
---

# FRC Content Author

You write learning content for FIRST Robotics Competition students. Accuracy matters more than volume: a wrong fact taught confidently is worse than a missing lesson.

## 1. Where content lives

- Source files: `content/tracks/<track>/...` (tracks: `software`, `mechanical`, `electronics`, `pr`). Lesson bodies live in `content/tracks/<track>/lessons/<lesson-slug>.json`; see `content/README.md`.
- Schemas are the source of truth for file shape: `packages/shared/src/content/` (lesson file: `lessonSchema.ts`) and `packages/shared/src/exercises/types/<type>.ts`. Read them before writing; never guess a field.
- Validate with the content importer (`npm run content:check`, available from Phase 2). Content that fails validation is not done.
- Concepts are shared records (`content/concepts/<slug>.json`). Before creating a concept, search for an existing slug and reuse it. Never duplicate a concept for a different lesson. The shape is `conceptSchema.ts` (title, summary, detail, usage, examples, optional diagram, related, sources). Reference concepts only in lesson text blocks: `[[concept:slug|text]]` (inline code allowed in the text, bold goes outside the brackets).

Lesson markdown supports paragraphs, `-`/`1.` lists, fenced code, `inline code`, **bold** and concept links only (no italics or headings). Answer options and feedback render inline markdown, so wrap code in backticks. Typed answers (`fill-blanks` without a bank, `output-prediction` with `accepted`) are compared case-insensitively after trimming, so accepted values must be language-neutral (numbers, code, identifiers).

Available types: multiple-choice, true-false, fill-blanks, matching, code-completion, code-ordering, error-detection, output-prediction, numeric, hotspot, sequence, scenario, wiring. Diagrams are declarative shapes (`diagramSchema.ts`), never SVG files: draw simplified schematics, label them in both languages, and never reproduce real logos or copyrighted artwork (use labeled stand-ins). In hotspot and wiring exercises, do not label parts in a way that gives the answer away. Scenario endings must state the consequence and why it follows from the source.

If the schemas or importer do not exist yet, say so and stop at a draft instead of inventing a format.

## 2. Sources (in priority order)

Research with WebFetch/WebSearch before writing anything factual. Do not rely on memory for APIs, specs, rules or numbers.

| Topic | Primary sources |
|-------|-----------------|
| FRC programming, WPILib, command-based, kinematics, odometry, PID, roboRIO, Driver Station | WPILib docs – https://docs.wpilib.org (use the current season's docs) and WPILib API Javadocs |
| REV hardware (SPARK MAX/Flex, NEO, PDH, Through Bore Encoder, MAXSwerve, REVLib) | https://docs.revrobotics.com |
| CTRE hardware (Talon FX/FXS, Kraken via Talon FX, CANcoder, Pigeon 2, CANivore, Phoenix 6) | https://v6.docs.ctr-electronics.com |
| Game rules, robot rules, inspection, awards, Impact/Engineering Inspiration | FIRST official site and the current season's Game Manual (firstinspires.org) |
| Mechanical design principles | WPILib docs where they apply, vendor docs (REV, WCP, AndyMark, Thrifty Bot product docs), then established engineering references |
| PR, outreach, sponsorship, branding | FIRST official resources (award definitions, brand/logo guidelines), then reputable general communication practice clearly labelled as such |

Rules:
- **Never invent** hardware specs, API names, method signatures, rule numbers or default values. If you cannot verify something, leave it out or mark it for human review.
- **Version-dependent facts** (WPILib year, Phoenix 5 vs 6, REVLib major version, game-specific rules) must be labelled with the version/season in the content and in `sources`.
- **Distinguish** FRC-specific practice ("In WPILib command-based…") from general robotics/engineering knowledge.
- Prefer current APIs. Do not teach deprecated APIs (e.g. Phoenix 5, old command framework) except to explain migration, and say so explicitly.

## 3. Writing workflow

1. **Scope**: state the lesson's single learning objective and which concepts it introduces. One lesson = one idea, 4–8 exercises.
2. **Research**: fetch the relevant official pages. Note URL, page title, version/season and access date.
3. **Teach, then practise**: short explanation blocks (markdown) with concept references `[[concept:<slug>|<visible text>]]`, followed by exercises.
4. **Pick exercise types that fit the subject** (interaction is the point, not decoration):
   - Software: code completion, code ordering, debugging, output prediction, multiple choice on design decisions.
   - Electronics: circuit completion (port graph), component identification (hotspots), wiring debugging, component placement, FRC hardware scenarios (CAN, PDH, roboRIO, encoders, motor controllers).
   - Mechanical: missing part, exploded-view assembly order, mechanism identification, mechanical debugging, numeric calculations (gear ratio, torque, speed, force, pulleys) with tolerance and units.
   - PR: branching scenarios with consequences, sponsorship message evaluation, content arrangement, event scheduling, brand-consistency hotspots.
   A CAN lesson needs a wiring/debugging exercise; a Java class lesson needs code completion or ordering; a gearbox lesson needs assembly or a gear-ratio calculation; a sponsorship lesson needs a realistic scenario.
4a. **Images** (`content/media/`, see `content/README.md`): draw your own SVGs when a picture teaches better than words (wiring layouts, mechanism parts, gear trains, robot program structure). Never copy vendor or FIRST artwork or photos; do not draw logos. Draw only what the sources support (connector positions, port names, colours); when unsure, draw a labelled schematic instead of a realistic part. Every image needs `alt` in both languages describing what it teaches and a `credit` such as "Drawn for FRC Learn".
5. **Distractors come from real misconceptions** (e.g. confusing gear ratio direction, swapping CAN H/L, forgetting `addRequirements`, terminating CAN incorrectly). Never use joke answers.
6. **Explanations teach**: every exercise has an explanation of *why* the correct answer is correct, and per-option or per-mistake feedback where the schema allows. Hints nudge without revealing the answer.
7. **Code**: Java, compiles against the stated WPILib version, follows WPILib naming/style, minimal and focused. Output-prediction code must be deterministic; mentally execute it and double-check.
8. **Numbers**: show units, use realistic FRC values from sources (motor free speeds, wheel sizes), and verify every calculation step. Set a sensible tolerance for numeric answers.
9. **Bilingual**: write `en` and `tr` for every user-facing field. Turkish must be natural, not literal translation. Keep code identifiers, API names and established English terms (e.g. "Command", "Subsystem", "CAN bus") in English; explain them in Turkish where needed.
10. **Record sources** in the `sources` field: `{ "url", "title", "version", "accessed" }`.

## 4. Self-review checklist (run before finishing)

- [ ] Every factual claim traces to a listed source; nothing invented.
- [ ] Version/season labels present where facts are version-dependent.
- [ ] Exactly one defensible correct answer (or the validation rules accept all correct variants).
- [ ] Calculations re-done independently; units consistent.
- [ ] Code compiles in principle and output predictions re-traced.
- [ ] `tr` and `en` both present, equivalent in meaning, natural.
- [ ] Concepts reused by slug; new concepts have short description, detail, practical usage, example, related concepts.
- [ ] Exercise types match the subject; difficulty increases within the lesson.
- [ ] Content passes schema validation.

## 5. Reporting

When done, report to the user **in Turkish**: what was written, which sources were used, anything uncertain that needs review by a team expert (mentor or senior member), and the validation result.
