# 00 — Project overview

**Status:** Working production brief; read first.

## Game

Rave Explorer is a third-person sci-fi mystery, exploration, puzzle and action-adventure. Rave, an expressive yellow-and-black combat-capable robot, awakens in an abandoned robotics research megastructure. Starting inside one chamber, he explores progressively accessible spaces, encounters conflicting automated intelligences, discovers a personal connection to the facility's past and eventually steps into a peaceful exterior. The whole journey feels like one large escape experience rather than a menu of unrelated games.

| Dimension | Direction | Status |
|---|---|---|
| World | Enclosed, expansive facility; bright spaces possible; true exterior withheld until ending | AGREED |
| Tone | Mystery, isolation, wonder, beauty, humor and occasional danger | AGREED |
| Main campaign | Under two hours | AGREED |
| Planning target | 60–90 minutes including ordinary exploration; validate with new players | PROPOSED |
| Theme | Identity, purpose, freedom | PROPOSED |
| Characters | Rave plus PATCH, ECHO, WARDEN, ARCHIVE, SPARK; voiced NPC encounters | AGREED in principle; names/details open |
| Twist | Forbidden research wing overturns earlier understanding | AGREED placement; details OPEN |
| Ending | Escape into calm nature, cinematic exterior reveal | AGREED direction |
| Platform | Existing browser/3D game and Blender workflow | REPORTED / inherited; inspect actual stack |

## Current state and priority

- Creator reports rebuilding Rave from scratch; it is sufficiently game-ready to progress, though not perfect. Preserve current character asset and working rig/animations; fix only demonstrated blockers.
- Repo reportedly has many minigames (14 reported in the earlier handoff), but no integrated story context. Exact inventory, architecture and quality are unverified.
- Start building the facility now. Refine story, NPC interactions, dialogue and challenges alongside sector work. Do not wait for full lore or a final script.
- First proposed vertical slice: activation chamber, short corridor, first atrium vista and a small meaningful interaction. A playable, visually coherent slice is the immediate target, not a finished eight-sector campaign.

## Non-goals and guardrails

Do not introduce mandatory multiplayer, runtime LLM NPCs, new minigames merely for quantity, or a wholesale engine rewrite. No requirement to make the game depend on Pico, children, portals or official PR continuity. Rave Explorer is a personal experiment, not an approved official RoboGames deliverable. Keep prototypes private unless mascot/branding/asset/voice permissions are confirmed. Do not assume competition funds or organizer workload. Protect existing work and core competition priorities.

See [story](01_story_architecture.md), [build order](production/build_order.md) and [open decisions](06_open_questions.md).
