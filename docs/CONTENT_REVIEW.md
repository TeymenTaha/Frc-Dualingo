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
- [ ] `telemetry-basics`, `robot-modes-and-loop`, `driver-controls`: 2027 notes from the 2027 alpha changelog
      (SmartDashboard/Shuffleboard apps removed, Telemetry/Tunables replacing `SmartDashboard`/`SendableChooser`,
      Test mode renamed "Utility", a default gamepad deadband) may change before release.
- [ ] `java-enums`, `java-*`: WPILib 2026 projects compile as Java 17 (source: 2024 changelog); with Java 21+ a
      qualified enum case label (`case IntakeState.INTAKING`) compiles, which the lesson marks as an error in 17.
- [ ] `autonomous-commands`: the auto chooser uses SmartDashboard (see above); `Command.schedule()` and
      `deadlineWith` are taught as deprecated since 2025 (Javadoc 2026.2.2) while the Command Compositions page
      still shows `deadlineWith`. `trajectory-following`: RAMSETE constructors deprecated, LTV recommended.
- [ ] `frame-and-bumpers`, `tank-drive`, `bumper`, `frame-perimeter`, `traction-wheel`: 2026 robot rules
      (R101–R105, R201, R401–R412: 115 lb, 135 lb with bumpers, 110″/30″ perimeter, bumper zone 2.5″–5.75″).
- [ ] `cameras-and-apriltags`: 2026 field only (32 tags, IDs 1–32, 8.125″, R704 7.0 Mbit/s); `limit-switches`,
      `digital-input`: 2027 Systemcore 3.3 V Smart I/O note is pre-release. `wiring-for-inspection`: rule
      numbers and wording are 2026 TU22.
- [ ] `award-submissions`, `executive-summary`: 2027 Impact Award format (executive summaries removed, 3 essays
      of up to 4,000 characters; 12-minute interview with 7 minutes of presentation, at most 3 students;
      deadline 11 Feb 2027 15:00 ET; video 1–3 min) from the 2027 Judge Manual, FIA guidelines and a FIRST
      blog post (28 Aug 2026).

- [ ] `sponsor-pitch-meeting`, `team-budget`, `grants-and-applications`: budget numbers are illustrative (USD);
      sample season totals come from the FIRST Fundraising Guide (Rev. July 2026, "for example purposes only";
      its outside-North-America column adds to $65,500, not the printed $66,500). No grant programs named.
      Sponsor logo handling and impact-report structure are general practice, not FIRST rules.
- [ ] `event-planning`, `robot-demo-safety`: the Safety Manual (Rev. Sep 2026) has no demo chapter; demo habits
      (driver plus spotter, no autonomous near people) are general practice. 2026 DS keys (space = E-Stop,
      Enter = disable) vs 2027 Driver Station (Esc+I, from a WPILib blog). `first-progression-programs`: FLL
      ends after 2026-27; new K-8 programs from 2027-28 (names not announced); ages vary by region.
- [ ] `online-safety-and-privacy`: "each editor has their own login" is general practice adapted from the FTC
      social media guidelines (June 2024) and YPP Appendix D; no Turkish legal claims. `newsletters-and-updates`:
      rhythm and BCC advice are general practice.
- [ ] `pit-display`, `team-spirit-and-gp`: event rule numbers and limits (25 ft² banners, 5 members in the pit
      during ceremonies) are 2026 TU22; the 2027 manual (9 Jan 2027) restructures rules.
      `individual-awards`: Dean's List is now the FIRST Leadership Award; FLA interview 6–10 min (2027 Judge
      Manual) vs 5–7 min (Inside Look, Feb 2026); 4 Feb 2027 deadline; "one team award per event" from
      Inside Look only.
- [ ] Error-detection drafts in PR lessons are not localized: the exercise `code` field is a single string, so
      some drafts are English only and some put "EN / TR" on one line.

## Electronics

- [ ] `roborio-overview`: DIO 0–9 and Analog In 0–3 port counts (WPILib stable); PWM header count not stated.
- [ ] `can-bus-basics`: CAN ID range left out on purpose (REV pages say 1–62 and 1–63).
- [ ] `pwm-vs-can`: PWM cable orientation (black/brown toward the roboRIO's outside) is from a WPILib page
      that may date from 2025.
- [ ] `robot-radio`: "the radio is configured by a provided computer (Radio Kiosk) at events" combines
      WPILib and Vivid-Hosting pages; only 4-digit team numbers are shown in the 10.TE.AM.x example.

- [ ] `limit-switches`: COM/NO/NC terminal names and "COM to G, NO to S" are general microswitch convention;
      the S/V/G pin letters are the lesson's labels (roboRIO silkscreen not confirmed). The lesson follows the
      WPILib hardware page (open reads `true`, NO switch inverted with `!`), unlike the software page's example.
- [ ] `encoder-hardware`: `new Encoder(0, 1)` defaults to 4X decoding (from memory, not re-fetched); Through
      Bore wire colours and 2048 cycles are from REV V2 docs (V1 may differ); "Talon FX integrated encoder is
      read over CAN" generalised from Falcon 500; CANcoder LED meanings paraphrased.
- [ ] `crimping-and-connectors`: crimp quality criteria come from a Molex industrial handbook (2009), not FRC;
      ferrule step order is reasonable practice. Anderson Powerpole is not covered.
- [ ] `wiring-for-inspection`: strain relief and service loops are WPILib best practice, not numbered rules;
      the main-breaker hotspot positions illustrate R612.

- [ ] `rev-controllers`, `configuring-controllers`: REV gives CAN IDs as 1–63 and 1–62 (lesson uses 1–62);
      "Burn Flash"/"Persist Parameters" are REV Hardware Client 1.x names (Client 2 may differ); "factory
      defaults can always be restored" came from search snippets. SPARK MAX defaults (coast, brushless) from
      REV's parameter list. Hotspot port layout is simplified.
- [ ] `ctre-controllers`: Talon FX only for its integral motor (R504, 2026 TU22); CANivore's integrated
      termination (whether it can be switched off is not covered). Brushed motor list (CIM, BAG, RS775 Pro,
      HD Hex) is general knowledge. Whether REV's Smart Current Limit acts on stator or supply current is
      left out.
- [ ] `brownout-protection`: Stage 2 at 6.3 V (roboRIO 1.0, fixed) vs 6.75 V default on roboRIO 2.0, from
      WPILib; the 7.5 V recovery and 4.5/4.65 V blackout levels are assumed to apply to both.
- [ ] `battery-health`: "chargers above 6 A are not allowed in the pits", 11.5 Ah at 7.5 A, ~400 cycles and
      15-minute cool-down are WPILib guidance, not checked rule numbers.
- [ ] `compressor-and-storage`, `solenoids-and-cylinders`: REV PH specs (15 A compressor, 200 mA per channel,
      1.5 A total at 12 V / 3.2 A at 24 V), default CAN IDs (PH 1, PCM 0), Nason switch "about 120 psi";
      `DoubleSolenoid.toggle()` from `kOff` does nothing. PH 12/24 V selection, terminal layout and LED codes
      are left out; the plumbing-order sequence groups the parts after the tanks (Figure 8-14 not read).
- [ ] `driver-station-diagnostics`: the four CAN fault names are attributed to `getCANStatus()`, not the DS
      tab; the 42.7 % CAN utilization assumes CTRE's CAN 2.0 default frame rates. `multimeter-basics`: R611
      wording (>120 Ω from either PD battery post). REV Hardware Client 2 replaces the original client;
      older lessons (`can-bus-basics`) still name "REV Hardware Client".

## Mechanical

- [ ] `measuring-tools`: "most decent calipers are accurate to about ±0.001″" (Make: article, not a spec).
- [ ] `gear-ratios`: Kraken X60 6000 rpm free speed (WCP table; 5800 rpm with FOC).
- [ ] Community-sourced (FRCDesign): arm reductions of 30:1–200:1, flanged bearings flange-inward,
      bolt and washer in tapped shaft ends, 0.005″–0.010″ clearance for 3D-printed parts, 7075 hex shafts.
- [ ] `shafts-and-bearings`, `chains-and-belts`: assembly and tensioning step orders are reasonable
      practice, not taken step by step from a source.
- [ ] `tank-drive`: drop center of 1/16″–3/16″ (FIRST guide); "traction in the middle, omnis at the ends"
      combines the REV kit with the FIRST guide. The 120″ perimeter in the FIRST guide is outdated and used as
      the wrong answer in `frame-and-bumpers`.
- [ ] `mecanum-and-omni`: the X-pattern roller orientation in the drawing and the "wrongly mounted wheel"
      hotspot are derived from WPILib's "X from the top" rule; check against a real wheel set.
- [ ] `swerve-basics`: "absolute encoder because the angle must be known at power-on" is reasoned; SDS and
      AndyMark pages could not be reached, so no specs are cited from them.
- [ ] `choosing-motors`: R501 (allowed motors in any quantity) and R502 (at most 4 propulsion motors) are
      2026 TU22; FOC figures from WCP tables (whether FOC needs a Phoenix Pro licence is not stated); the
      "NEO 550 with about a 20 A limit" advice comes from REV's locked-rotor test, not a REV recommendation.
- [ ] `motor-curves`: the straight-line torque/current model is an approximation for brushless motors; the
      NEO's published 406 W is above the ideal ~386 W. `planetary-gearboxes`: VersaPlanetary is not covered
      (WCP pages unreachable); REV's MAXPlanetary page lists 3 or 5 cartridges in different places.
- [ ] `mechanism-loads`, `stalls-and-heat`: safety factor 4 and "continuous torque 1/3–1/2 of stall" are rules
      of thumb; current-limited torque ≈ stall torque × I / I_stall is a simplification; "brake mode cannot
      hold an arm at zero speed" is general motor physics.
- [ ] `intakes`, `flywheels`: R105/R106 extension rules are 2026; "a ball between wheel and fixed hood leaves at
      half the surface speed" is the ideal no-slip model. `climbers`: 2026 rung data and the reading of R204 as
      "a climber needs a manual pawl release".
- [ ] `elevators`: a cascade drive pulls about n × the carriage load (energy argument, no friction); bring-up
      order is general practice. `arms`: brake mode "is not a lock" is inferred.
- [ ] `sketches-and-constraints`, `assemblies-and-mates`: Onshape colour meanings and mate DOF counts from
      Onshape Help (UI may change); "dragging does not stop at collisions" comes from forum posts. Prototype
      numbers and the weight budget subsystem weights are illustrative; 115 lb (R103) is 2026.
- [ ] `holes-and-threads`: tap/clearance drills (#10-32: #21 tap, #9/#7 clearance; 1/4-20: #7 tap, F/H
      clearance; #8-32: #29) from the LittleMachineShop and UF charts (75 % thread in aluminum). Taper vs
      bottoming tap and broken-tap advice is general knowledge.
- [ ] `cutting-and-drilling`: "larger drills run slower", "the drill grabs at breakthrough", chop-saw blade
      advice and burr effects are general shop knowledge with weak sources. `cnc-and-3d-printing`: OMIO X8
      specs are vendor claims. `assembly-and-maintenance`: whether Loctite 243 has cured enough for the next
      match after a 20-minute pit repair is a mentor's call. `shop-safety`: event rules from the FIRST Safety
      Manual (Rev. Sep 2026); no Turkish legal claims.
- [ ] `drive-speed`: the 5:1 MAXSwerve ratio is an assumed exercise value; "real speed is lower than free
      speed" is general engineering. `frame-and-bumpers`: battery 13 lb and low mounting from FRCDesign;
      tipping explanations from University of Florida course notes.

## Software

- [ ] `encoders-in-code`: Phoenix 6 `getPosition()` equals motor rotations with the default
      `SensorToMechanismRatio` (default not confirmed); no REVLib method names are taught.
- [ ] `gyros-in-code`: `ADXRS450_Gyro.getAngle()` is clockwise-positive while `getRotation2d()` is
      counterclockwise-positive (WPILib 2026.2.2 Javadoc); the lesson is built on this.
- [ ] `pid-introduction`: "raise kD to reduce lag when tracking a moving setpoint" summarises the
      WPILib turret tuning article.
- [ ] `commands`: "don't block in `execute()`" and "a binding inside `teleopPeriodic` is created every
      loop" are reasoned from the scheduler docs, not stated there.
- [ ] `field-coordinates`: "origin at the blue alliance wall, right side" and +Y direction come from the NWU
      convention plus `AprilTagFieldLayout.OriginPosition`; the 2026 field layout is not discussed.
- [ ] `differential-odometry`: the Javadoc says to zero encoders before resetting the pose, the docs say to
      pass the current readings to `resetPosition`; the lesson teaches the docs and mentions the Javadoc.
      Wheel-slip drift is general robotics knowledge.
- [ ] `drive-kinematics`: wheel-speed formulas are from allwpilib source v2026.2.2; methods such as
      `setDesiredState` and `resetPose` in snippets are team code, not WPILib.
- [ ] `trajectory-following`: the 3.0 s answer assumes an ideal trapezoid profile (±0.05 s); "`sample()`
      clamps past the end" is from memory of the source. PathPlanner and Choreo are third-party.
- [ ] `motor-controllers-in-code`: the REVLib 2026 API (`new SparkMax(id, MotorType.kBrushless)`, `SparkMaxConfig`,
      `configure(config, ResetMode.kResetSafeParameters, PersistMode.kPersistParameters)`) is from REV's 2026
      example repo; the live REV Javadoc shows a different (probably 2027 preview) API. Confirm against the
      installed REVLib 2026.0.x. Phoenix 6: `new TalonFX(id, CANBus.roboRIO())` because the 2026 changelog
      deprecates `TalonFX(int)` (the 26.3.1 Javadoc only deprecates the String constructor); current limit
      defaults (stator 120 A, supply 70 A then 40 A after 1 s) from the CurrentLimitsConfigs Javadoc;
      "`smartCurrentLimit` is for brushless motors only" may come from the preview docs.
- [ ] `robot-modes-and-loop`: call order in one loop (exit, init, mode periodic, `robotPeriodic`) and "missed
      periods are skipped" read from the v2026.2.2 source; Motor Safety stopping motors during `Timer.delay`.
- [ ] `telemetry-basics`: an exFAT USB stick makes DataLogManager fall back to `/home/lvuser/logs` (inferred
      from source). `driver-controls`: deadband formula (|v| − d)/(1 − d) from Javadoc and source.
- [ ] `trigger-bindings`: a binding created in `periodic()` piles up every loop and cannot be removed (reading
      of the Trigger API). `trigger-composition`: the 160 ms debounce answer ignores 20 ms loop sampling.
- [ ] `command-interruption`: the print order (default command rescheduled in the same loop after a `runOnce`),
      a parallel group interrupted as a whole, and "the command scheduled from `end()` fights the interrupter"
      are traced from scheduler rules, not quoted. `conditional-commands`: either/select require the union
      of all branches' subsystems (inferred from the composition rule).
- [ ] `subsystem-design`: "one subsystem per independently moving mechanism" is a rule of thumb.
- [ ] `constants-and-units`: `Inches.of(10).magnitude()` returns 10 (Javadoc, not run); the duplicate CAN ID
      symptom is simplified. `robot-container-wiring`: two `new Drivetrain()` instances bypass requirements
      (vendor/HAL allocation errors not checked).
- [ ] `robot-simulation`: sim input voltage `m_motor.get() * RobotController.getBatteryVoltage()` and
      `setInputVoltage` (Javadoc) differ from the docs' `PWMSim`/`setInput` example.
- [ ] `version-control`: the WPILib `.gitignore` entries come from vscode-wpilib `main`, not a 2026 tag;
      `logging-and-replay`: AdvantageKit/AdvantageScope are third-party; scenario numbers are illustrative.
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

- [ ] `photos-and-video`, `photo-consent`: Youth Protection wording is quoted; "in Türkiye an identifying
      photo can be personal data under KVKK" is an interpretation, not legal advice. Music copyright advice
      and composition tips are general practice. Team Media access rules are recommendations.
- [ ] `social-media-plan`, `content-calendar`, `writing-posts`: platform advice is from the FIRST Tech
      Challenge social media guide (2024) applied to FRC; the content calendar is general practice.
      Decide whether Turkish suffixes such as "FIRST'ün" need guidance (the English possessive breaks the
      trademark rule).
- [ ] `collecting-evidence`, `engagement-metrics`: Started/Mentored/Hosted/Reached summaries condensed from
      FIA Definitions (Rev. Aug 2026); numeric Reach answers (450, 620) apply its examples to new numbers.
- [ ] `award-submissions`, `judges-interview`, `engineering-inspiration-award`: native-language interviews in
      Türkiye (Judge Manual list; confirm with the local partner); award summaries condensed from the Award
      Workbook (Rev. Oct 2026).
- [ ] A native speaker should check the new Turkish terms: "yönetici özeti", "etki kanıtı", "harekete
      geçirme çağrısı", "düşük orta teker" (drop center), "konsol teker", "dingil mesafesi".

## Known limitations

- Several drawings use short English labels (technical terms and a few phrases such as "runs team
  code"); alt text and captions are bilingual.
