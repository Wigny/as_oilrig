# VIP mode spec (cs_script)

The behaviour the `point_script` must implement. Defaults follow the decisions in the handoff's Decisions log (Classic 1.6). Every rule is one entry in the settings schema below.

## Round flow

```
warmup ──► round start (OnRoundStart)
             │ read pending settings → active settings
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

## Settings schema (defaults = classic)

| Name | Type | Default | Range / values |
|---|---|---|---|
| vip_count | int | 1 | 1–4 |
| vip_health | int | 100 | 1–500 |
| vip_armor | int | 200 | 0–255 |
| vip_helmet | bool | 1 | |
| vip_primary | string | "" | weapon class or "" |
| vip_secondary | string | weapon_usp_silencer | weapon class |
| vip_spawn_knife | bool | 1 | |
| vip_healthshot | bool | 0 | |
| vip_give_grenades | bool | 0 | |
| vip_give_taser | bool | 0 | |
| vip_can_buy | bool | 0 | |
| vip_buy_grenades | bool | 0 | only applies if vip_can_buy |
| vip_buy_taser | bool | 0 | only applies if vip_can_buy |
| vip_pickup_weapons | bool | 0 | |
| vip_reserve_mags | int | 2 | 0–2 (API limit, see below) |
| vip_fire_damage_mult | float | 1.0 | 0–5 |
| vip_glow | int | 0 | 0 off, 1 teammates only (if possible), 2 everyone |
| escape_mode | enum | fixed | fixed, random |
| weapon_restrictions | enum | classic | off, classic, classic_strict |
| timeout_result | enum | t_win | t_win, draw, ct_win |
| elimination_wins | bool | 1 | |

Notes:
- vip_armor 200 is above CS2's normal cap of 100. **Tested: `SetArmor(200)` holds** and absorbs damage normally ([api-probes.md](api-probes.md) row 1). It is lost at respawn, so the VIP kit is applied in `OnPlayerReset`.
- The VIP's USP gets two spare magazines (24 reserve rounds). Sources differ between one and two; two is chosen. The API counts reserve ammo in magazines and can't go above the weapon's default (USP-S: 2), so `vip_reserve_mags` is an int 0–2, default 2.

## Weapon restrictions: CS 1.6 to CS2

`classic_strict` maps the original list literally. `classic` (the default) also restricts CS2 weapons that fill the same roles, so the original's intent holds: Ts get no shotguns, heavy SMGs, snipers other than the AWP, or machine guns.

| 1.6 weapon (restricted for) | CS2 class | In classic_strict | In classic |
|---|---|---|---|
| M3 (T) | weapon_nova | yes | yes |
| XM1014 (T) | weapon_xm1014 | yes | yes |
| — (T, shotgun role) | weapon_sawedoff | no | yes |
| MP5 (T) | weapon_mp5sd | yes | yes |
| — (T, shares the MP5 slot) | weapon_mp7 | no | yes |
| P90 (T) | weapon_p90 | yes | yes |
| Scout (T) | weapon_ssg08 | yes | yes |
| SG552 (T) | weapon_sg556 | yes | yes |
| G3SG1 (T) | weapon_g3sg1 | yes | yes |
| M249 (T) | weapon_m249 | yes | yes |
| — (T, machine-gun role) | weapon_negev | no | yes |
| Scout (CT) | weapon_ssg08 | yes | yes |
| AWP (CT) | weapon_awp | yes | yes |

Ts keep the pistols, MAC-10, UMP-45, PP-Bizon, Galil AR, AK-47 and AWP. CTs keep everything else. Buying can't be blocked (there is no buy event), so a restricted weapon is destroyed and refunded in `OnWeaponPickup`, which fires for buys, pickups and the spawn loadout. Tested: works, loadout intact ([api-probes.md](api-probes.md) rows 6–7). The player sees a HUD notice.

## Console interface

- **Open (milestone 4):** `RegisterCheatCommand` commands only run with `sv_cheats 1`, and the API can't create convars, so this interface works for testing but not on a normal server. Alternatives logged in the review log.
- `vip_settings` prints every setting with its value and default. `vip_get <name>`, `vip_set <name> <value>`, `vip_reset [name]` and `vip_help` complete the set. These are registered cheat commands.
- Chat: `!vip <name> <value>` for the listen-server host only. How to identify the host is unconfirmed.
- Changes are queued and applied at the next round start. They persist through SetSaveData.

## Escape zone entities (Hammer)

- `trigger_vip_escape` (`trigger_multiple`, named `vip_escape`): the box beside the helicopter on the helipad. It is the same zone as the original's `func_vip_safetyzone` at x 1588 to 1656, y −492 to −365, scaled to the remake.
- For escape_mode random: other `vip_escape_*` zones with helicopter props that the script shows or hides.
