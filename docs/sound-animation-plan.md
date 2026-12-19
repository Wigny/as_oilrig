# Sound and animation plan

What moves and what is heard on the map. It starts from what the 1.6 original has (`reference/entities_summary.txt`),
and keeps every one of those as a landmark, done the CS2 way. Rule: **nothing here may change the gameplay or hide
footsteps.** Ambience stays quiet. A moving thing never blocks or crushes a player.

## What the original has

| 1.6 entity | What it does |
|---|---|
| `cycler_sprite` "fly" at the helipad + `ambient_generic` `apache/ap_rotor4.wav` "flysound" | The parked helicopter's spinning rotor and its sound: the escape zone can be heard. |
| 3 × `ambient_generic` `ambience/wind2.wav`, high over the deck | Wind topside. |
| `ambient_generic` `ambience/drips.wav` by the moon pool | Dripping water below deck. |
| 3 × `trigger_multiple` → `rocket_groan1..3.wav` (interior, z −300..−650) | Metal groans when someone walks past: the rig creaking. |
| `func_door` "elevator" + `func_button` | The elevator, with its moving sound (it also played when idle, a bug). |

## Animations

| What | Decision | How | Status |
|---|---|---|---|
| Helicopter | **Arrives at the start of each round and lands on the pad; takes off when the VIP escapes.** Rotors always turn. It never changes the rules: the escape zone is open from the first second, as in 1.6. | The flight is an animation baked into our own helicopter model (Blender), played on a `prop_dynamic` at round start and on the VIP escape. A model animation is plain stock behaviour, not script movement, so it can't break on a CS update. The moving model has **no collision**; the parked helicopter's collision is a fixed clip box that is always there (as the 1.6 helicopter always was), so a T standing on the pad is never crushed. | needs model |
| Why it fits the timing | The VIP needs about 34 s to reach the zone (`reference/timings.txt`). The landing takes about 12 s, so it is down long before the VIP can arrive, even with no freeze time. Ts can reach the pad in 7 s; they see the helicopter land, which marks the zone. | | |
| Why not OrelStealth's way | Their helicopter arrives during the round on a timer and the VIP can't escape until it lands. That is a new rule, and this remake keeps the 1.6 rules. | | decided |
| Flare flame | Burns all the time (see below). | Stock particle `fire_large`, light on the boom tip only. | placed |
| Elevator | Kept; moves only when pressed. | The existing mover; warning light while it moves. | placed (light planned) |
| Crane | Stays still (the boom over the deck would draw the eye at the wrong time); the hook sways slightly. | Hook on a hanging-constraint or a tiny looping animation, out of reach. | planned |
| Sea | Moving water. | CS2 water material with waves. | planned (art pass) |

## Sounds

| Where | Sound | Stock candidate (to listen to in game) | Status |
|---|---|---|---|
| Topside (Outside, Roof, helipad) | Wind gusts, sea below | `nuke.roof.wind` gusts; `light_waves_lp_01` / `tuscan_waves_01` | planned |
| Helipad | Rotor idle, louder close by: the beacon of the escape zone, as in 1.6 | `ambient/common/vehicles/hel1`, `hel2`; otherwise a CC0 rotor recording | planned |
| Helicopter landing and take-off | Rotor rising and falling | Same family, or with the model | needs model |
| Flare boom (west end) | Low gas roar, only near the west edge | `ambient/common/fire/fire_med_loop1` pitched down | planned |
| Interiors | Machinery hum, ventilation | Nuke/Overpass interior beds (to pick) | planned |
| Moon pool and Basement | Dripping, water lapping at the hull | `overpass.Inside.Drips1`, `drip_loop1` | planned |
| The three groan triggers | Metal creaks, same places as 1.6 | Stock metal stress/creak events (to pick) | planned |
| Elevator | Motor only while moving, end clunk | Stock lift/machinery sounds (to pick) | planned |

Areas get CS2 soundscapes, so the bed changes as players move between topside and inside, like Nuke and Vertigo.

## The endless flame

It fits. Production platforms flare all the time, so a flame that never goes out is what a real rig looks like (the
owner's reference photo shows exactly that). It's also the map's second landmark on the skyline besides the derrick.
Limits that keep it fair: it is out of reach at the west end, opposite the helipad; its light only lights the boom
tip, not the deck; it is not in the line of sight of any fight lane in a way that blinds (to check in game at sunset
light); its sound is heard only near the west edge.
