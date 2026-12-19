# Art direction: CS2 style, as_oilrig essence

**Goal:** the map looks like it shipped with CS2, and anyone who played the original still recognises it at first sight. Every visual choice serves gameplay readability first. CS2's style is grounded, real-world, physically based materials and clean silhouettes, with players always standing out from the background.

Measured from the original map: `reference/texture_colours.txt` (colour and share of surface per texture), the `light_environment` and light entities, and the overview. The contact sheet `reference/texture_sheet.png` stays local only (MacMan's art).

## 1. What the original looks like (the essence to keep)

**Setting.** A working offshore oil rig in open sea, in daytime, mid-witness-protection-escape. Weathered, not ruined: rust and grime on solid industrial steel.

**Palette** (by share of surface):

| Role | Original texture | Average colour | Share |
|---|---|---|---|
| Neutral steel hull plating, light to mid grey | tshull8/9/1, tsnoskd (non-skid deck) | #908d8b, #a9a9aa, #837f7a, #646266 | about 36% |
| Dark weathered panels, warm brown-grey | tshull4/5 | #584e45, #5f5c58 | about 21% |
| Pale gravel roofs | tsroof, tsrfgrvl | #aba294, #bab1aa | about 15% |
| Sea / moon pool water, very dark teal | !water2b | #001b25 | about 15% |
| Floor gratings | tsflrgrt | #434249 | about 8% |
| **Green algae/moss** on wet steel near the water | tsmoss, tssptsmss | #4f620b | about 5% |
| **Rust-red painted steel** and rusty floor | tsplainred, tscprflr, tsibeam | #543b27, #663921 | about 8% |
| **Yellow/black caution stripes** | tscaution | #6a3c15 | under 1%, but iconic |

**Light.**
- **The sky is a storm at sunset.** Confirmed in the game files: worldspawn `skyname "blue"` =
  `Half-Life/cstrike/gfx/env/blue{up,dn,lf,ft,rt,bk}.tga` (ships with CS 1.6; CZ has no own as_oilrig, it uses
  cstrike's). Local sheet: `reference/sky_blue_sheet.png` (gitignored). Six 256×256 faces: dark purple-blue storm
  clouds all round; the sun on the horizon in **ft** with a red-orange band that continues on the right of **rt**;
  a purple glow in **lf**; **bk** darkest; sea painted into the lower half of every face and the whole **dn** face
  (sun glitter below the sun). Matches the owner's in-game screenshot (2026-12-19).
  Too low-resolution to reuse: a reference for the look only.
  **Open:** which world direction **ft** faces (where the sun is). Check in 1.6 by looking at the sun with
  `cl_showpos 1` before placing the CS2 sun.
- The 1.6 sun light (255 249 128, brightness 200, ~35° high, yaw 78) doesn't match that sky; GoldSrc often
  mismatched them. In CS2 the sun light follows the sky: a **low warm-orange sun** (aim ~10–15° high, the lowest that
  still lights the decks well), from the sky's sun direction, giving long shadows.
- A deep blue-purple sky ambient (1.6: 38 56 130). The warm-sun / cold-shadow contrast is the map's mood.
- Gameplay checks for the low sun: no main sightline looks straight into it, and players stay readable against
  the bright horizon (silhouettes) and in the long shadows.
- Below deck it's dark, with one **cyan-blue light (0 153 244) in the moon pool** and warm work lights elsewhere.

**Signature details** (each is small, but they make it *as_oilrig*):
- The **"56" stencil** on the hull plating, which is the rig's number.
- The **"ATTENTION – SWIM AT YOUR OWN RISK – NOT PATROLLED BY LIFEGUARDS"** sign at the moon pool, the map's joke.
- The **"map and textures by MacMan"** plaque.
- Blue-grey riveted hatch doors, X-braced rusty girders with moss at their feet, roll-up shutters.
- The **orange-and-white search-and-rescue helicopter** on the brown helipad (seen in the overview).

**Sound.** Wind topside, dripping water below, the crane's metal groans, and the helicopter's rotor. (These sounds come from the original's ambient entities.)

## 2. How it translates to CS2

| Original | CS2 remake |
|---|---|
| Flat 1.6 textures | PBR materials with the same palette: grey hull steel with real wear (edge rust, paint chips, streaks), wet roughness near the water. |
| Moss texture | Algae and wet-grime blends on steel near the waterline and in the moon pool, fading out going up. |
| Rust-red slabs | Red-oxide primer and painted steel on structural beams, the derrick and the CT block. |
| Caution texture | Clean yellow/black hazard paint at edges, ladders, the elevator and stairs. CS2 uses it for wayfinding. |
| Grates | Modelled grating. It's see-through, so the floors must keep players readable from below (see section 4). |
| "blue" sky texture | A high-quality stormy sunset sky in the same mood: heavy dark clouds, sun on the horizon, red-orange horizon band, sun glitter on the sea. From CS2's own skies if one fits, else built from a CC0 photo sky. |
| Flat water | CS2 sea water with waves and foam at the legs. Darker, calmer water in the moon pool, lit blue from below. |
| Apache, then Wessex | An orange-and-white SAR helicopter with spinning rotors. It is the escape zone's beacon. |
| Simple brush rig | Real rig anatomy: a derrick (the Tower), pipe racks, cranes, lifeboats, flare boom, legs going into the sea, and the moon pool under the derrick. |

Real-world reference: a North Sea semi-submersible drilling rig. It has a moon pool under the derrick, a helideck at one end, and accommodation blocks (the CT block and SideHall).

## 3. Assets

1. **CS2 stock first.** CS2's industrial sets (from maps such as Nuke, Vertigo, Overpass and Train) cover pipes, catwalks, railings, containers, cranes, hazard paint, metal doors, fluorescent lights and signs. The exact model and material paths will be listed in an **asset survey** once CS2 is installed (Workshop Tools asset browser). None are listed here yet because they aren't confirmed.
2. **Custom, made new for this map** (not copied from the original's files):
   - Hull plate material with the **"56" stencil**.
   - **"Swim at your own risk"** sign, a new PBR decal with the same text.
   - **MacMan tribute plaque.** Ask MacMan for permission first, and credit him and Agent Orange in the Workshop description either way.
   - **SAR helicopter.** Use a CS2 stock helicopter if a suitable one exists, recoloured orange and white. Otherwise build a simple model with ModelDoc. Agent Orange's model is not reused without permission.
3. **3D skybox:** the open sea, a distant supply ship and a second far-off rig for scale. All low-detail, for the integrated GPU.

## 4. Readability rules (these override decoration)

- **Players stand out.** No large surfaces close to player-model colours on main sightlines. The CT and T models must read against grey steel, rust red, and sky.
- **No light/dark traps.** The interior keeps its moody contrast, but every corner, ladder top and doorway is lit enough to see a player. (The original's "quite dark" was a gameplay complaint.)
- **Grates:** sightlines from below through grating stay limited to deliberate spots. Elsewhere, plate the floor or add a solid backing.
- **Clutter stays out of the way:** detail goes on walls and above head height. Floors on routes stay clean. Every prop that can block movement or bullets has a simple, predictable collision shape.
- **Wayfinding by colour.** Each callout gets one visual identity, so players learn the map fast:
  - Tower: red derrick.
  - Ramp: yellow hazard ramp.
  - Moon pool: blue light.
  - CT block: white accommodation.
  - Helipad: brown deck with a big "H" and a yellow circle.
  - Big painted signs at junctions name the decks and point to the helideck, the way CS2 maps label sites.

## 5. Performance (integrated GPU dev PC)

- Fog and distance fade on the sea. Detail props fade out with distance. Keep the 3D skybox cheap.
- Bake lighting at medium quality during iteration, and do final bakes on a stronger PC if one is available.

## 6. Order of work

1. After install: the **asset survey**, listing the stock models and materials that fit each section-2 row.
2. **Block-out** (grey boxes with dev textures), and the timing and gameplay checks from `gameplay-risks.md`.
3. **Art pass in layers:** sky and sun, then the main materials and palette, then structure props (derrick, cranes, pipes), then signature details, then decals and wear.
4. Screenshot comparisons at fixed camera spots (helipad, moon pool, Tower view, CT spawn), each checked against this document.
