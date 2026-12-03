# Facial expressions and body language

## Finalized facial expressions

The visor tester in `/rebuilt/` has 29 choices. Use the dropdown, Previous and Next, or Play demo. Neutral restores the model’s eye and mouth meshes and its automatic blink.

- **Core and gameplay** — Neutral, Happy, Surprised, Exhausted, Angry, Fight mode, Victory, Sad, Talking.
- **Social and playful** — Laughing, Wink, Love, Starstruck, Embarrassed, Playful, Singing.
- **Reactions and attitude** — Puzzled, Suspicious, Bored, Scared, Worried, Crying, Sleepy, Dizzy, Glitched, Pouting, Unimpressed, Determined, Shocked.

Talking, Exhausted, Sleepy and Singing animate the mouth. Talking currently uses a silent mouth-shape loop. The catalog is approved for the tester. Contextual game triggers and lip sync are separate future decisions.

## Gesture scenarios

| # | Scenario | Face and body language | Status |
| --- | --- | --- | --- |
| 1 | Greet the player | Happy. One-handed wave with a head tilt. | Wave clip exists. Automatic face pairing is planned. |
| 2 | Ready to go | Happy. Raise one thumb with the other fingers curled into the palm, then nod. | In the tester with corrected hand pose. |
| 3 | Give double approval | Happy. Both thumbs rise briefly at chest height. | In the tester (`Double thumbs-up`, paired with `Happy`). |
| 4 | Show the way | Focused. Head turns toward the destination before the arm points. | In the tester (`Pointing`, paired with `Determined`). |
| 5 | Beckon | Happy. Turn one palm up and curl the fingers inward twice. | In the tester (`Beckon`, `leftOnly`, paired with `Happy`). |
| 6 | Say thank you | Happy. Touch the chest plate and take a small bow. | In the tester (`Thank you bow`, `fullBody`, paired with `Happy`). |
| 7 | Own a mistake | Embarrassed. Raise a palm, tuck the shoulders and glance down. | In the tester (`Embarrassed`, `leftOnly`, paired with `Embarrassed`). |
| 8 | Dab | Playful. Tuck the head toward the bent arm in a quick diagonal pose. | In the tester (`Dab`, paired with `Playful`). |
| 9 | Tell a story | Talking. Alternate relaxed open-hand gestures with pauses. | In the tester (`Talking` loop, paired with animated `Talking` face). |
| 10 | Sing along | Singing. Keep time with one hand while the shoulders sway. | In the tester (`Singing` loop, paired with animated `Singing` face). |
| 11 | Spot something unexpected | Surprised. Draw back the head and open both hands. | In the tester (`Surprised`, paired with `Surprised`). |
| 12 | Inspect an object | Puzzled. Tilt the head and raise one hand toward the chin. | In the tester (`Inspect / Thinking`, paired with `Puzzled`). |
| 13 | Suspect a trap | Suspicious. Lean back and hold out a waiting palm. | In the tester (`Suspicious`, `fullBody`, paired with `Suspicious`). |
| 14 | Read a tiny label | Focused. Lean in and brace one hand on a knee. | In the tester (`Read tiny label`, `fullBody`, paired with `Determined`). |
| 15 | Solve a puzzle | Happy. Straighten and lift one finger as the idea clicks. | In the tester (`Aha! Idea`, `fullBody`, paired with `Happy`). |
| 16 | Find a rare collectible | Starstruck. Cup the object and bring it toward the visor. | In the tester (`Rare collectible`, paired with `Starstruck`). |
| 17 | Startle at a noise | Scared. Lift the shoulders and sweep one arm across the chest. | In the tester (`Startled / Scared`, `fullBody`, paired with `Scared`). |
| 18 | Recover from a near miss | Worried to Neutral. Lower a raised palm as the shoulders settle. | In the tester (`Near miss relief`, `Worried` → `Neutral`). |
| 19 | Get frustrated | Angry. Close both fists toward the palms and flare one shoulder. | In the tester with corrected fists. |
| 20 | Feel disappointed | Sad. Lower the head and let both arms hang. | In the tester (`Disappointed`, paired with `Sad`). |
| 21 | Slow clap | Unimpressed. Clap slowly and then glance sideways. | In the tester (`Slow clap`, paired with `Unimpressed`). |
| 22 | Wait too long | Bored. Shift onto one leg and tap the opposite forearm. | In the tester (`Bored / Waiting`, `fullBody` loop, paired with `Bored`). |
| 23 | Recover after sprinting | Exhausted. Hands on knees with slow shoulder rises. | In the tester (`Exhausted pant`, `fullBody` loop, paired with animated `Exhausted`). |
| 24 | Drift off while idle | Sleepy. Let the head dip and then snap awake. | In the tester (`Drift off / Wake`, `Sleepy` → `Surprised`). |
| 25 | Enter fight mode | Fight mode. Hold a compact guard with clear space between the hands. | Upper-body preview available. Full-body stance and footwork are planned. |
| 26 | Walk in guard | Fight mode. Take short steps with the elbows tucked in. | First-draft `Walk in guard` (`fullBody` loop) in the tester; gameplay locomotion integration planned. |
| 27 | Open the combo | Fight mode. Extend a lead-hand jab and retract into guard. | Revised first punch playable in the rebuilt arena. |
| 28 | Follow through | Determined. Rotate the torso into the second strike before recovering. | First-draft `Combo cross (2nd)` (`fullBody`) in the tester; live combat rework planned. |
| 29 | Finish the combo | Angry. Land a heavy final hit and recover from a planted stance. | First-draft `Uppercut finisher (3rd)` (`fullBody`) in the tester; live combat rework planned. |
| 30 | Swing and miss | Surprised. Let the arm travel farther and take a short recovery step. | In the tester (`Swing and miss`, `fullBody`, paired with `Surprised`). |
| 31 | Block an impact | Fight mode. Compress the guard, absorb the hit and rebound. | In the tester (`Block impact`, `fullBody`, paired with `Fight mode`). |
| 32 | Dodge past danger | Fight mode. Keep the head toward the threat during a side slip. | In the tester (`Side slip dodge`, `fullBody`, paired with `Fight mode`). |
| 33 | Take a side hit | Shocked. Let the head and upper body recoil with the impact. | In the tester (`Take side hit`, `fullBody`, paired with `Shocked`). |
| 34 | Land hard | Determined. Bend the knees and flare the arms for balance. | In the tester (`Hard landing`, `fullBody`, paired with `Determined`). |
| 35 | Recover from a knockdown | Exhausted to Determined. Plant one hand to push upright. | In the tester (`Knockdown recovery`, `fullBody`, paired with `Exhausted`). |
| 36 | Stand down | Fight mode to Neutral. Open the fists and lower the hands one beat apart. | In the tester (`Stand down`, `Fight mode` → `Neutral`). |
| 37 | Finish a small objective | Happy. Give a compact waist-height fist pump. | In the tester (`Small fist pump`, `fullBody`, paired with `Happy`). |
| 38 | Win a round | Victory. Raise the fists and lift the chest. | Victory clip exists. Automatic face pairing and pose review are planned. |
| 39 | High-five the player | Victory. Lift an open palm toward the camera. | In the tester (`High-five`, `fullBody`, paired with `Victory`). |
| 40 | Lose and retry | Sad to Determined. Dip the head, then straighten with a small fist pump. | In the tester (`Lose and retry`, `fullBody`, `Sad` → `Determined`). |
| 41 | Front push kick | Determined. Chamber lead knee high, snap heel forward to push back, retract to guard. | In the tester (`Front push kick` / `FrontKickPreview`). |
| 42 | Roundhouse kick | Angry. Pivot supporting foot and whip shin horizontally at torso height. | In the tester (`Roundhouse kick` / `RoundhouseKickPreview`). |
| 43 | Side kick | Determined. Turn hips sideways, chamber knee, drive heel laterally toward target. | In the tester (`Side kick` / `SideKickPreview`). |
| 44 | Low sweep kick | Fight mode. Drop weight onto supporting leg and sweep opposite leg low across the floor. | In the tester (`Low sweep kick` / `LowSweepPreview`). |
| 45 | Jump / flying kick | Angry. Two-beat launch extending lead leg forward-downward mid-air, then grounded landing. | In the tester (`Jump / flying kick` / `FlyingKickPreview`). |
| 46 | Fighter bounce stance | Fight mode. Light rhythmic boxing hop and weight shift on balls of the feet in compact guard. | In the tester (`Fighter bounce stance` / `FighterBouncePreview`, loop). |
| 47 | "Bring it on" taunt | Playful / Determined. Hold half-guard while one hand beckons the opponent forward. | In the tester (`Bring it on taunt` / `BringItOnPreview`). |
| 48 | Parry / deflect | Fight mode. Crisp forearm/palm slap across centerline to knock an incoming strike aside. | In the tester (`Parry / deflect` / `ParryPreview`). |
| 49 | Backstep evade | Surprised to Fight mode. Fast grounded hop-step backward, leaning torso out of reach. | In the tester (`Backstep evade` / `BackstepEvadePreview`). |
| 50 | Guard break / stagger | Shocked. Crossed guard blown wide open, chest snaps back, wide recovery step. | In the tester (`Guard break / stagger` / `GuardBreakPreview`). |
| 51 | Spinning backfist | Angry. Tight 360° pivot whipping the back of the lead fist at shoulder height. | In the tester (`Spinning backfist` / `SpinBackfistPreview`). |
| 52 | Power-up / battle cry | Determined / Angry. Deep braced crouch pulling fists to ribs, then flare chest and arms outward. | In the tester (`Power-up / battle cry` / `BattleCryPreview`). |
| 53 | Combat flourish / glove tap | Victory. Tap both fists together at chest height and drop smoothly back to neutral. | In the tester (`Combat glove tap` / `GloveTapPreview`). |

## Motion work to review

- Check the thumb silhouette and fist closure at gameplay distance and in front and side views.
- Review hand and forearm clearance during entrances, transitions and the guard loop.
- Rework the second and third strikes after agreeing on the feel of the first. Review each strike’s contact pose against its sound and gameplay hit timing.
- Add contextual face and body triggers once the standalone gestures read clearly. Keep body gestures compatible with movement, carrying, jumping and combat priorities.
