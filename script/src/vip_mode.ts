// VIP (Assassination) mode for as_oilrig. Milestone 1: proves the TypeScript -> single-file cs_script pipeline.
// The rules in docs/mode-spec.md are implemented in milestone 3.
import { Instance } from 'cs_script/point_script';

const TAG = 'AS_OILRIG';
const log = (msg: string): void => Instance.Msg(`${TAG} ${msg}`);

log('vip_mode: loaded');

Instance.OnRoundStart(() => {
  log('vip_mode: round started');
});

Instance.OnPlayerReset(({ player }) => {
  if (player && player.IsValid()) log(`vip_mode: player reset team=${player.GetTeamNumber()}`);
});
