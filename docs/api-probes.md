# cs_script API probes

Run on 2026-12-18 in CS2 Workshop Tools (listen server, `-dx11`, Iris Xe) on the test map `vip_lab`, with
`script/src/probe.ts` (cheat commands `probe_*`, output lines `PROBE ...`). These settle the open risks the
handoff listed before the mode is built. Re-run them after a CS2 update that touches cs_script.

| # | Question | Result | Consequence for the mode |
|---|---|---|---|
| 1 | Does `SetArmor(200)` stick? | Yes. Reads 200 at once and a second later. Under fire it absorbs as usual (200 → 150 over 8 hits, health took ~half). Helmet via `SetHasHelmet(true)`. | VIP gets 200 armor + helmet, as in 1.6. |
| 2 | Does armor survive respawn? | No: `OnPlayerReset` reports armor 0 (or whatever the economy gives). | Apply the VIP kit in `OnPlayerReset`, after the engine's own loadout. |
| 3 | Does `SetModel` work on a player? | Yes on a live pawn (`ctm_sas` → `ctm_fbi_varianta` reads back at once). Reset to the team default at respawn. | Set the VIP model in `OnPlayerReset`. Precache it with `Instance.Precache` first (Valve's `mdlchange.js` does this). |
| 4 | Can the loadout be replaced? | Yes: `DestroyWeapons()` + `GiveNamedItem('weapon_knife')` + `GiveNamedItem('weapon_usp_silencer', true)`. | VIP kit = knife + USP-S. |
| 5 | Reserve ammo units | `GetReserveAmmo`/`SetReserveAmmo` count **magazines**: USP-S 12 + 2, AK 30 + 3, P2000 13 + 4 (the HUD shows the same). Can be lowered (2 → 1), not raised past the weapon's default (24 → stays 2). | Spec's `vip_reserve_ammo` is in magazines; default 2 (= 24 rounds, 1.6 value). More than the default is impossible. |
| 6 | Is there a buy event? | No. `OnWeaponPickup` fires for bought weapons, for the spawn loadout (knife, pistol), and for picked-up weapons. `IsBuyMenuOpen()` was false at buy time (console `buy`). | Restrictions are enforced in `OnWeaponPickup`. |
| 7 | Can a bought weapon be undone? | Yes: `DestroyWeapon(weapon)` + `AddMoneySpendableNow(price)` in `OnWeaponPickup`. FAMAS bought for 1950 was removed and refunded; loadout intact. | Restriction = destroy + refund + HUD notice. Spawn loadout passes through the same hook, so the allow-list must include the default pistols and knives. |
| 8 | Script-owned round end | `GameRules.TerminateRound(reason, delay)` ends the round; `AddTeamScore` adds the point (TerminateRound alone does not). Works with `mp_ignore_round_win_conditions 1`. | Built-in win rules off; the script ends rounds and scores them. |
| 9 | Round-end text | The stock win panel prints stock text: `CTS_WIN` while both teams are alive shows "CT eliminated the Terrorists in 0 seconds" (console: "reason is UNKNOWN"). | The real reason goes in our own HUD banner (row 13). |
| 10 | Team money | `AddTeamMoney(team, reason)` uses the stock reason text (e.g. "for rescuing a hostage"). `AddTeamMoney(team, NONE, 3500)` shows a neutral "+$3500 to the team". | Use `NONE` with explicit amounts from the settings. |
| 11 | Custom convars | `Console.GetConvarNumber('vip_test')` → undefined + warning "unknown convar". Stock convars read and write fine (`mp_roundtime`, `mp_ignore_round_win_conditions`). | Settings can't be new convars. Defaults live in the script; overrides come from another channel (milestone 4). |
| 12 | Save data | `SetSaveData` / `GetSaveData` keeps a string across rounds in a session (written to `cfg/workshop_saves/save_local.txt`). | Candidate store for server-set overrides and stats. |
| 13 | Messages | `Entities.Spawn` refuses `game_text` and `env_hudhint`. Map-placed `game_text` and `env_hudhint` fired from the script showed nothing. `ServerCommand('say ...')` prints as chat from the host player on a listen server. `custom_hud_layout` + Panorama layout: see below. | HUD via `custom_hud_layout`. |
| 14 | Damage hooks | `OnModifyPlayerDamage` sees type flags (bullet 2, headshot 8194, burn 8) and can return `{ damage }`. Fire x2 doubled each tick. Kill credited to `inferno`. | Usable for VIP-specific rules and hazards (moon-pool water). |
| 15 | Reload | Redeploying a `.vjs` hot-reloads it in the running map; old cheat commands are re-registered. | Fast iteration with `npm run deploy`. |
| 16 | Glow | `Glow(color)` works on a player pawn. | Option for the VIP outline for CTs (to decide in playtests). |

## Custom HUD

`addon/panorama/layout/custom_game/as_oilrig_hud.xml` + `addon/panorama/styles/custom_game/as_oilrig_hud.css`,
compiled by `npm run deploy`, shown through a `custom_hud_layout` entity named `as_oilrig_hud` with
`layout = panorama/layout/custom_game/as_oilrig_hud.vxml`. Panels: `banner` (round-end reason), `notice` (short
per-player notices), `vip_tag` (only on the VIP's screen). Text is set with `SetDialogVariableString[ForPlayer]`,
visibility with the `Hidden` class.

**Result: works.** Banner, a per-player notice and a VIP-only tag all render over the stock HUD (screenshot
checked 2026-12-18). The VIP tag sits under the radar because the bottom-left corner is chat and money.
A `radar_element` is a `CSRadarPoint` and shows on the radar.

| # | Question | Result | Consequence |
|---|---|---|---|
| 17 | Do cheat commands run without `sv_cheats`? | No: "Cheat command 'probe_save' ignored." | The settings console can't rely on them (milestone 4). |
