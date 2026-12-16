# Content review checklist

Claims in the learning content that an experienced mentor or senior team member should confirm.
They are written from official sources where possible (see each lesson's `sources`), but these
points rest on interpretation, community references, season-dependent rules or unverified details.
Tick an item (or fix the lesson) once checked; add new items when content is written.

## Season changes to recheck at the 2027 kickoff (January 2027)

- [ ] `roborio-overview`, `robot-radio`, `breakers-and-wire-gauge`, `pwm-vs-can`: all rules are labelled
      2026 (Game Manual TU22). The lesson quotes FIRST (blog, 17 Nov 2026) that Systemcore is the only
      legal main controller in 2027; WPILib 2027 port details are pre-release.
- [ ] `java-classes`, `java-inheritance`: "WPILib projects use Java 17; 2027 moves to Java 25" (inferred
      from the 2024 and 2027 changelogs). With Java 25 the "`super(...)` must come first" rule is relaxed.
- [ ] `wpilib-introduction`, `command-based-overview`: `robotInit()` removal and Commands v3 notes are
      from 2027 pre-release docs.
- [ ] `subsystems`: uses `SmartDashboard.putNumber`; the 2027 changelog removes the SmartDashboard and
      Shuffleboard apps.

## Electronics

- [ ] `roborio-overview`: DIO 0–9 and Analog In 0–3 port counts (WPILib stable); PWM header count not stated.
- [ ] `can-bus-basics`: CAN ID range left out on purpose (REV pages say 1–62 and 1–63).
- [ ] `pwm-vs-can`: PWM cable orientation (black/brown toward the roboRIO's outside) is from a WPILib page
      that may date from 2025.
- [ ] `robot-radio`: "the radio is configured by a provided computer (Radio Kiosk) at events" combines
      WPILib and Vivid-Hosting pages; only 4-digit team numbers are shown in the 10.TE.AM.x example.

## Mechanical

- [ ] `measuring-tools`: "most decent calipers are accurate to about ±0.001″" (Make: article, not a spec).
- [ ] `gear-ratios`: Kraken X60 6000 rpm free speed (WCP table; 5800 rpm with FOC).
- [ ] Community-sourced (FRCDesign): arm reductions of 30:1–200:1, flanged bearings flange-inward,
      bolt and washer in tapped shaft ends, 0.005″–0.010″ clearance for 3D-printed parts, 7075 hex shafts.
- [ ] `shafts-and-bearings`, `chains-and-belts`: assembly and tensioning step orders are reasonable
      practice, not taken step by step from a source.

## Software

- [ ] `encoders-in-code`: Phoenix 6 `getPosition()` equals motor rotations with the default
      `SensorToMechanismRatio` (default not confirmed); no REVLib method names are taught.
- [ ] `gyros-in-code`: `ADXRS450_Gyro.getAngle()` is clockwise-positive while `getRotation2d()` is
      counterclockwise-positive (WPILib 2026.2.2 Javadoc); the lesson is built on this.
- [ ] `pid-introduction`: "raise kD to reduce lag when tracking a moving setpoint" summarises the
      WPILib turret tuning article.
- [ ] `commands`: "don't block in `execute()`" and "a binding inside `teleopPeriodic` is created every
      loop" are reasoned from the scheduler docs, not stated there.
- [ ] Robot control and FRC programming snippets were written against the 2026 Javadoc but not compiled
      (the Java OOP snippets were compiled with `javac --release 17`).

## PR

- [ ] `outreach-basics`: FIRST Impact Award wording ("most prestigious", "last 3 years") is from the
      2027-season awards pages.
- [ ] `finding-sponsors`: 2–5 % positive response rate for cold contacts (Fundraising Guide, Rev. July 2026);
      tier count differs between sources (3–5 vs. at most 3), no exercise depends on it.
- [ ] `outreach-basics`: photo consent rule comes from the YPP online-communication appendix; confirm it
      fits event photography. Core Values matching pairs are the author's illustrations.
- [ ] The guides are US-centred; Turkish legal and financial details of receiving donations are not
      covered. A native speaker should check the e-mail phrases and the term "ayni bağış".

## Known limitations

- Several drawings use short English labels (technical terms and a few phrases such as "runs team
  code"); alt text and captions are bilingual.
