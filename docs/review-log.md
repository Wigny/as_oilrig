# Review log

Decisions Claude made alone, and things found along the way, kept for the owner to review when available.
Newest first. Each entry: what, why, and what to look at if you disagree. Nothing here blocks the work.

## 2026-12-18

### Done: mode MVP works on the test map
All round outcomes, the VIP kit, restrictions, money and the HUD pass on `vip_lab` ([playtest-log.md](playtest-log.md)).
Decisions taken while building it:
- **VIP model: `ctm_diver_varianta`** (SEAL frogman). No stock CT agent looks civilian like the 1.6 VIP; the diver has the most
  distinct silhouette (tanks, fins), still reads as CT, and fits a rig at sea. A CT who owns that agent is given the default
  CT model so the VIP stays unique. Setting `vip_model` changes it.
- **No VIP in warmup**; warmup keeps the stock rules (as Rush does).
- **Team restrictions apply to buying only**; picking up an enemy's restricted weapon is allowed, as in 1.6. A buy is told
  apart from a pickup by the money drop at that moment.
- **The VIP can't pick up weapons**: the weapon is dropped back at their feet (not destroyed, so a teammate's AWP isn't lost).
- **`vip_glow 1` (teammates only) isn't possible**: `Glow` shows to everyone. It acts as 0.
- **Money**: team win $3500, the escaped VIP $2500 personally, loss bonus from the engine.
- Nit: a VIP who switches team is reported as "assassinated" (still a T win, as in 1.6).

### Decision: the mode follows Valve's Rush script structure
Rush (decompiled from the game files) is the only shipped mode that replaces the stock win rules with a script. The VIP
mode copies its structure: win rules off only in live rounds, own elimination check, one think loop for timeout, a
`roundOver` guard, restart detection, custom HUD driven per player. Details in [prior-work.md](prior-work.md).

### Open: how server owners change settings
Cheat commands need `sv_cheats 1` and scripts can't create convars, so the planned `vip_set` console commands only
work on a test server. Options for milestone 4, my current pick first:
1. **Chat commands** (`OnPlayerChat`, no cheats needed) limited to the listen-server host (slot 0) and, on dedicated
   servers, to SteamIDs listed in a stock string convar the owner sets in server.cfg (to find one that is free).
2. Map variants with baked-in presets (e.g. a "classic" and a "modern" version of the map).
Defaults are classic, so the map is fully playable without any of this.

### Found: cs_script API risk probes (vip_lab)
Full results in [api-probes.md](api-probes.md). Short version, and what it changes:
- **200 armor works** and survives damage (armor absorbs as usual). But every respawn resets armor, model and loadout, so the mode re-applies them in `OnPlayerReset`. That was the plan already.
- **VIP model**: `SetModel` works on a live pawn and is lost at respawn. Same fix as armor.
- **Buy restriction**: there is no buy event. `OnWeaponPickup` fires for bought weapons (also for the spawn loadout and for any pickup). Destroying the weapon there and refunding the price works. **Decision:** enforce restrictions in `OnWeaponPickup` (destroy + refund + message), which also stops the VIP picking up dropped guns, as in 1.6.
- **Reserve ammo is counted in magazines** by `Get/SetReserveAmmo`, not bullets (USP = 2, AK = 3), and can't exceed the weapon's default. The spec now has `vip_reserve_mags` (0–2, default 2 = 24 rounds, as in 1.6).
- **Round end** belongs to the script: `TerminateRound` + `AddTeamScore` work even with `mp_ignore_round_win_conditions 1`. **But** the HUD banner shows stock text ("eliminated the Terrorists") and team money with a stock reason. **Decision:** turn built-in win conditions off, end rounds from the script, and show the real reason ("VIP escaped", "VIP assassinated") in our own `custom_hud_layout` banner (tested, works).
- **Custom convars don't exist**: `Console.GetConvarNumber('vip_test')` warns "unknown convar". Settings can't be our own convars. **Decision:** settings come from a server-side save string / script inputs (see milestone 4); defaults are baked into the script.
- **Save data** (`SetSaveData`) persists across rounds within a session.
- **Damage hooks** work: `OnModifyPlayerDamage` can scale damage by type (tested fire x2). Useful for VIP rules and for the moon-pool water.
- `Entities.Spawn` refuses `game_text` and `env_hudhint`; placed in the map and fired, they showed nothing. **Decision:** all mode text goes through the custom HUD (`addon/panorama/...`).
- **Money:** `AddTeamMoney(team, NONE, amount)` prints a neutral line. **Decision:** CT/T win pays 3500 to the team, the escaped VIP gets 2500 personally (1.6), losses use the engine's loss bonus.

### Decision: scripts deployed by `npm run deploy`
`script/tools/deploy.mjs` copies `dist/*.js` into the addon under `maps/scripts/as_oilrig/` and compiles them with resourcecompiler, the same way the MCP does. Scripts hot-reload in a running CS2 (no map restart needed). The MCP's `script_write` stays unused for the mode.
