# VIP mode spec (cs_script)

The behaviour the `point_script` must implement. The rules are fixed Classic 1.6 rules, in `script/src/rules.ts` (no runtime settings: owner decision 2026-12-19,
review log problem 6). Stock rules (round time, freeze time, friendly fire, ...) stay the server's own convars.

## Round flow

```
warmup ──► round start (OnRoundStart)
             │ mp_ignore_round_win_conditions 1
             │ pick VIP: random alive CT (not the previous round's VIP, if another CT exists)
             │ equip VIP (also re-applied in OnPlayerReset)
             ▼
           live ── VIP pawn touches trigger_vip_escape ─► CT win ("The VIP has escaped!")
             │  ── VIP killed (OnPlayerKill) ───────────► T win ("The VIP has been assassinated!")
             │  ── all Ts dead (elimination_wins) ──────► CT win
             │  ── all CTs dead (elimination_wins) ─────► T win
             │  ── timer hits 0 ────────────────────────► timeout_result (default T win)
             ▼
           round end: GameRules.AddTeamScore + TerminateRound(reason, mp_round_restart_delay); HUD banner
           (the stock win panel only knows stock reasons, so the real reason is our custom_hud_layout banner)
```

Edge cases:
- No CT at round start: no VIP, play the round as elimination only.
- The VIP disconnects or switches team: same as the VIP being killed (T win). This matches 1.6.
- The VIP kills himself (fall, drowning, crush): T win.
- A team-kill of the VIP still counts as a T win.
- Only one round end per round: guard with a `roundOver` flag.

## Money (CS 1.6 values, to confirm against CS2's economy during the MVP)

| Event | Reward |
|---|---|
| VIP escapes | CT team win bonus. In 1.6 the VIP also got $2500 personally. |
| VIP assassinated | T team win bonus |

The API exposes it: `GameRules.AddTeamMoney(team, CSTeamMoneyReason.NONE, amount)` shows a neutral "+$N to the team" line, and `AddMoneySpendableNow` pays one player (the VIP's $2500). Stock reasons print stock text ("for rescuing a hostage"), so they are not used. Amounts: win 3500 (CS2's elimination win), VIP escape bonus 2500 to the VIP, loss bonus left to the engine (to check in the MVP).

## Rules (fixed, Classic 1.6)

| Rule | Value |
|---|---|
| VIPs per round | 1, a random living CT (not last round's VIP when another CT can take it) |
| VIP health | 100 |
| VIP armor | 200 with helmet |
| VIP weapons | knife and USP-S with 2 spare magazines; nothing else (no buying, no pickups) |
| VIP model | `ctm_diver_varianta` |
| Escape zone | fixed, on the helipad (as in 1.6) |
| Time runs out | Terrorists win |
| Elimination | wiping the other team wins the round |
| Money | team win $3500, the escaped VIP $2500; loss bonus from the engine |

Notes:
- vip_armor 200 is above CS2's normal cap of 100. **Tested: `SetArmor(200)` holds** and absorbs damage normally ([api-probes.md](api-probes.md) row 1). It is lost at respawn, so the VIP kit is applied in `OnPlayerReset`.
- The VIP's USP gets two spare magazines (24 reserve rounds). Sources differ between one and two; two is chosen. The API counts reserve ammo in magazines and can't go above the weapon's default (USP-S: 2), so the rule is 2 magazines.

## The VIP can't buy

CS2 has no per-player buy block, so the VIP's money is held: taken when the VIP is chosen, given back at round end
(or in `OnBeginRoundRestart` on a match restart). Rationale in the review log.

## Weapon restrictions

None. The original banned some guns per team (Ts: shotguns, MP5, P90, Scout, SG552, G3SG1, M249; CTs: Scout, AWP).
The owner decided on 2026-12-18 not to port them: they don't help the gameplay, they were the main reason the original
was unpopular, and CS2 can't ban buys per team without a fragile trick. Balance comes from the map instead
([gameplay-risks.md](gameplay-risks.md)). The VIP's own limits (pistol only) are a separate rule, below.

## Console interface

None for players or server owners. `vip_status` (a cheat command, test servers only) prints the mode's state for
development.

## Escape zone entities (Hammer)

- `trigger_vip_escape` (`trigger_multiple`, named `vip_escape`): the box beside the helicopter on the helipad. It is the same zone as the original's `func_vip_safetyzone` at x 1588 to 1656, y −492 to −365, scaled to the remake.
- For escape_mode random: other `vip_escape_*` zones with helicopter props that the script shows or hides.
