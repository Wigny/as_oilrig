// Mode settings: schema, classic defaults (docs/mode-spec.md) and persistence through the script's save data.
// Changes are queued and become active at the next round start, so a round never changes rules half-way.
import { Instance } from 'cs_script/point_script';

type Kind = 'int' | 'float' | 'bool' | 'string' | 'enum';
interface Spec { kind: Kind; def: number | boolean | string; min?: number; max?: number; values?: readonly string[]; help: string }

export const SCHEMA = {
  vip_health:          { kind: 'int', def: 100, min: 1, max: 500, help: 'VIP health' },
  vip_armor:           { kind: 'int', def: 200, min: 0, max: 255, help: 'VIP armor (1.6: 200)' },
  vip_helmet:          { kind: 'bool', def: true, help: 'VIP gets a helmet' },
  vip_primary:         { kind: 'string', def: '', help: 'VIP primary weapon class, empty for none' },
  vip_secondary:       { kind: 'string', def: 'weapon_usp_silencer', help: 'VIP secondary weapon class' },
  vip_reserve_mags:    { kind: 'int', def: 2, min: 0, max: 2, help: 'spare magazines for the VIP pistol (API counts magazines)' },
  vip_spawn_knife:     { kind: 'bool', def: true, help: 'VIP gets a knife' },
  vip_give_grenades:   { kind: 'bool', def: false, help: 'VIP may hold grenades' },
  vip_give_taser:      { kind: 'bool', def: false, help: 'VIP may hold a Zeus' },
  vip_can_buy:         { kind: 'bool', def: false, help: 'VIP may buy (only what the kit allows)' },
  vip_pickup_weapons:  { kind: 'bool', def: false, help: 'VIP may pick up weapons' },
  vip_fire_damage_mult:{ kind: 'float', def: 1.0, min: 0, max: 5, help: 'fire damage multiplier on the VIP' },
  vip_glow:            { kind: 'int', def: 0, min: 0, max: 2, help: '0 off, 2 VIP outlined for everyone (1 = teammates only is not possible with the API, acts as 0)' },
  vip_model:           { kind: 'string', def: 'agents/models/ctm_diver/ctm_diver_varianta.vmdl', help: 'VIP player model' },
  vip_escape_bonus:    { kind: 'int', def: 2500, min: 0, max: 16000, help: 'money for the VIP who escapes (1.6: 2500)' },
  win_money:           { kind: 'int', def: 3500, min: 0, max: 16000, help: 'team money for a round win' },
  weapon_restrictions: { kind: 'enum', def: 'classic', values: ['off', 'classic', 'classic_strict'], help: 'team buy restrictions' },
  timeout_result:      { kind: 'enum', def: 't_win', values: ['t_win', 'draw', 'ct_win'], help: 'who wins when time runs out' },
  elimination_wins:    { kind: 'bool', def: true, help: 'wiping the other team wins the round' },
} as const satisfies Record<string, Spec>;

export type SettingName = keyof typeof SCHEMA;
type Value<K extends SettingName> = (typeof SCHEMA)[K]['def'] extends boolean ? boolean
  : (typeof SCHEMA)[K]['def'] extends number ? number : string;
export type Settings = { [K in SettingName]: Value<K> };

function defaults(): Settings {
  const out: Record<string, unknown> = {};
  for (const [k, s] of Object.entries(SCHEMA)) out[k] = s.def;
  return out as Settings;
}

/** Parses a console value for a setting; returns an error string when invalid. */
export function parse(name: SettingName, raw: string): { value: number | boolean | string } | { error: string } {
  const s: Spec = SCHEMA[name];
  const t = raw.trim();
  switch (s.kind) {
    case 'bool':
      if (/^(1|true|on|yes)$/i.test(t)) return { value: true };
      if (/^(0|false|off|no)$/i.test(t)) return { value: false };
      return { error: `${name} takes 0 or 1` };
    case 'int': case 'float': {
      const n = Number(t);
      if (t === '' || !Number.isFinite(n) || (s.kind === 'int' && !Number.isInteger(n))) return { error: `${name} takes a${s.kind === 'int' ? 'n integer' : ' number'}` };
      if ((s.min !== undefined && n < s.min) || (s.max !== undefined && n > s.max)) return { error: `${name} must be ${s.min}–${s.max}` };
      return { value: n };
    }
    case 'enum':
      if (!s.values!.includes(t)) return { error: `${name} takes one of: ${s.values!.join(', ')}` };
      return { value: t };
    default:
      return { value: t };
  }
}

const SAVE_KEY = 'settings';

/** Active settings (used this round) and pending ones (applied at the next round start). */
export class SettingsStore {
  active: Settings = defaults();
  private pending: Partial<Record<SettingName, number | boolean | string>> = {};

  constructor() {
    try {
      const saved = JSON.parse(Instance.GetSaveData() || '{}')[SAVE_KEY] ?? {};
      for (const [k, v] of Object.entries(saved)) if (k in SCHEMA) this.pending[k as SettingName] = v as never;
    } catch { /* corrupt save data: keep defaults */ }
    this.applyPending();
  }

  queue(name: SettingName, value: number | boolean | string): void { this.pending[name] = value; this.save(); }
  reset(name?: SettingName): void {
    if (name) this.pending[name] = SCHEMA[name].def; else for (const k of Object.keys(SCHEMA) as SettingName[]) this.pending[k] = SCHEMA[k].def;
    this.save();
  }
  pendingValue(name: SettingName): number | boolean | string | undefined { return this.pending[name]; }

  /** Called at round start. */
  applyPending(): void {
    Object.assign(this.active, this.pending);
    this.pending = {};
  }

  private save(): void {
    const changed: Record<string, unknown> = {};
    const merged = { ...this.active, ...this.pending } as Record<string, unknown>;
    for (const [k, s] of Object.entries(SCHEMA)) if (merged[k] !== s.def) changed[k] = merged[k];
    let all: Record<string, unknown> = {};
    try { all = JSON.parse(Instance.GetSaveData() || '{}'); } catch { /* overwrite */ }
    all[SAVE_KEY] = changed;
    Instance.SetSaveData(JSON.stringify(all));
  }
}
