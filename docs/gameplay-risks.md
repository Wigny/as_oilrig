# Gameplay risks of the original, and how the remake fixes them

The remake keeps the original's layout and landmarks (see `landmarks.md`). This document lists what made the original hard or unfair to play, with measurements, and the fix for each. The rule: **keep the shape, fix the play**. Every fix keeps the landmark it touches recognisable.

Timings come from the CZ nav mesh at 250 u/s running speed, with ladders at about 200 u/s and the elevator at about 8 s including the wait (`reference/timings.txt`). They are estimates and will be measured again in CS2 after the block-out.

## 1. Balance

### 1.1 Ts spawn next to the CTs (spawn rush)
- Measured: 6 of the 21 T spawns are inside the rig, in Basement, BackHall, Middle, Stairwell and SideHall. A T reaches **CTSpawn in 6.5 s** and the **Basement, right below CT spawn, from the first second**. Ts are also first at BackHall, Middle, LongHall and Ramp.
- Effect: the VIP can be killed before the CTs have set up, and rounds are decided by spawn luck. The wiki's "jump through the window into the CT spawn" trick makes it worse.
- **Fix:** all T spawns go topside (Outside, Roof and the Stairwell top), plus one in the Tower. Each spawn must be at least about 12 s from the CT spawn exits, so CTs get the first few seconds to pick a route. Cut the window jump into CT spawn, or make it one-way and slow.

### 1.2 One escape zone that Ts reach very early
- Measured: the VIP needs **about 34 s** to reach the helicopter. The closest T needs **6.6 s**, and 7 T spawns are within 9 s of the zone.
- Effect: Ts can always set up on the helipad first. This is the defining tension of the mode, so it stays, but it must not be a guaranteed lock. The wiki calls the single zone easy to guard.
- **Fix:**
  - The helipad gets **three ways in**: the diagonal ramp-bridge, the north catwalk, and a lower approach from the Side or LongHall area up a stair, each with cover.
  - The zone becomes a wider strip along the helicopter's side, so one angle can't cover it all.
  - `escape_mode random` stays available as a setting, but the default is the single, classic zone.
  - Tune `mp_roundtime` so the VIP has time for a slower route. The starting proposal is 2:30, to be tuned in playtests.

### 1.3 Ts hold all the high ground
- Measured: the Tower is the map's highest point (z about 230). Roofs sit at z 16 to 96 above the main deck (−144). Ts spawn on all of them. The straight line from the Tower to the escape zone is about **2000 units**, so an AWP covers the whole finish. Ts may buy the AWP in the original.
- **Fix:**
  - Keep the Tower as the sniper landmark, but put cover on the helipad and the bridge (crates, a container, the helicopter's own body), so the Tower sees part of the route, not all of it.
  - Give CTs a way up to at least one roof, as the wiki suggests ("if CTs gain access to the rooftop...").
  - Every other T spawn spot must be reachable by CTs too (see 3.3).

### 1.4 Dark interiors and camping spots
- The wiki says the map is "quite dark" with many camping spots.
- **Fix:** CS2 lighting follows its readability practice: players stand out against the background, no pitch-black corners, and lights at every corner and ladder top. Dead-end nooks get cut, or get a second way in.

### 1.5 Weapon restrictions made the map unpopular
- The original was the only official map with restricted weapons, and that is the first reason the wiki gives for its unpopularity.
- Status: you chose classic restrictions as the default, so they stay. `weapon_restrictions off` is one setting away for servers that want it. Flagged so you know this risk was considered.

## 2. Movement and collision (CS 1.6 to CS2)

### 2.1 Crouch height and vents
- CS 1.6's crouch hull is 36 units tall. CS2's is 54. The **Ducts** and the T vent sniper nest were built for 36, so CS2 players won't fit.
- **Fix:** rebuild the vents at a 64-unit interior height, keeping their routes and openings.

### 2.2 Nine ladders
- CS2 ladders are slow and clumsy, and they are death traps under fire. The wiki calls the single Basement ladder a kill spot.
- **Fix:**
  - Keep the iconic ones: the Tower ladder, and one moon-pool ladder.
  - Replace the ladders on main routes with stairs, or add stairs next to them: the CT spawn floor link, LongHall east, Stairwell, the side ladder and the roof ladder near the helicopter. Stairs and ramps also help bots.

### 2.3 Snagging on railings, grates, pipes and props
- Rigs are full of thin geometry that catches players.
- **Fix:** smooth `playerclip` over pipes, railings, beams and grate edges. No step over 18 units on a route. Every catwalk is at least 96 wide, and main routes at least 128.

### 2.4 Jump and boost spots behave differently in CS2
- CS2's jump height differs from 1.6, so old boosts and jumps either break or open new ones.
- **Fix:**
  - Clip every roof that isn't meant to be reached.
  - Block the known exploit of boosting through the CT spawn ceiling.
  - Check every intended jump with CS2's movement during block-out.

## 3. Environmental deaths and traps

### 3.1 The moon pool trap
- CT bots climb the ladder down into the pool and drown, and humans get stuck too. The water is about 190 units deep, and players drown after 11 s.
- **Fix:** the pool stays, since it's a landmark. It gets two exits (the ladder, plus a climbable platform or stair onto the ledge) and a shallow ledge all around. The nav mesh avoids the water.

### 3.2 Falling off the rig
- In the original, anything below z −624 outside the rig kills instantly, and bots die there often.
- **Fix:**
  - Keep the lethal sea, which is part of the oil-rig identity.
  - Put railings or a clipped lip along every walkway edge on a main route. Open edges are kept only where they are a deliberate risk, such as the ledge by the Tower.
  - Add nav blockers so bots never path over edges.

### 3.3 Spawns that need a boost to leave
- Some original T spawns sit on roofs with no ladder.
- **Fix:** every spawn can be reached on foot and left on foot.

### 3.4 The elevator
- The elevator crushes for 200 damage, its sound plays when it isn't moving, and its noise gives the VIP away.
- **Fix:** keep the elevator as a landmark. Give it a clear warning light and sound only while it moves, and stop it from crushing (it reverses when blocked). Its noise giving the VIP away is good tension, so that stays.

## 4. Size and scale

- The original is compact but tall: about 2900 × 2500 units and 1570 units high, with 7 floor levels.
- Run times (VIP to zone 34 s, first contacts 5 to 15 s) are in the normal range for CS. The remake keeps scale 1:1 so the timings carry over, then checks them in CS2.
- Targets for the CS2 block-out:
  - VIP to zone 30 to 40 s by the fastest route.
  - No T can reach CT spawn exits within 12 s.
  - Each of the three helipad approaches within 25% of the others' run time.

## 5. Bots

- Known 1.6 and CZ bot failures: drowning in the pool, falling off the rig, getting stuck at the top of a ladder near the escape zone, and VIP bots fighting instead of escaping.
- **Fix:** the stairs, railings and pool exits above, a hand-checked CS2 nav mesh, and the VIP behaviour tree (milestone 5) that makes the VIP bot avoid fights and follow escorts.

## 6. Performance

- Open sea, a big sky and long sightlines are costly, and the dev PC uses integrated graphics.
- **Fix:** fog and distance fade on the sea and far geometry, and simple skybox geometry for the horizon. Check frame time on this PC in every playtest.

## Verification

After the block-out, a debug cs_script times every route in-game and compares it with the targets in section 4. Bots run 20-round matches to show the CT/T win ratio by end reason. The goal is 45–55% CT wins on default settings.
