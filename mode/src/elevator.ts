// The west elevator (docs/design.md §2): the button calls the script, which runs the 1.6 cycle (up 3 s after the
// press, 5 s at the top, back down) with the motor sound only while the car moves. It never crushes and never pins:
// a CS2 mover with no block damage comes down onto a player and leaves them stuck inside it, so while the car goes
// down, a living player under it sends it back up, and it tries again 3 s later, as a real lift's safety edge does.
import { Instance, Entities, type Entity } from 'cs_script/point_script';
import { ENT, TAG } from './constants';

const log = (msg: string): void => Instance.Msg(`${TAG} ${msg}`);

const TRAVEL = 507;                     // units, the mover's `to` (map/original/ref_ops.mjs)
const SPEED = 100;
const TRIP = TRAVEL / SPEED;
const START_DELAY = 3;                  // 1.6 timing: the car leaves 3 s after the press
const TOP_WAIT = 5;                     // and waits 5 s at the top
const RETRY_WAIT = 3;                   // after backing off from a player
// The car's footprint (map/original/ref_ops.mjs: mins/maxs of the mover), with a margin for the player's hull.
const X0 = -448 - 16, X1 = -88 + 16, Y0 = -1192 - 16, Y1 = -848 + 16;
const CAR_HALF = 11;                    // the origin is the car's centre; it spans -659 to -637
const PLAYER_HEIGHT = 72;

type State = 'idle' | 'waiting' | 'up' | 'top' | 'down';
let state: State = 'idle';
const setState = (next: State): void => { if (next !== state) log(`elevator: ${state} -> ${next}`); state = next; };
let until = 0;                          // game time the current wait or trip ends
let car: Entity | undefined;
let baseZ = 0;                          // the car's origin z at the bottom
let topWait = TOP_WAIT;                 // TOP_WAIT, or RETRY_WAIT after backing off from a player

const fire = (name: string, input: string): void => Instance.EntFireAtName({ name, input });
/** The car's motor sound and the landing's warning beacon run together, only while the car moves. */
const motor = (on: boolean): void => { fire(ENT.elevatorMotor, on ? 'StartSound' : 'StopSound'); fire(ENT.elevatorBeacon, on ? 'Enable' : 'Disable'); };

function carEntity(): Entity | undefined {
  if (car && car.IsValid()) return car;
  car = Entities.FindByName(ENT.elevator)[0];
  // Found while idle at the bottom (call() looks it up before the first trip).
  if (car && state === 'idle') baseZ = car.GetAbsOrigin().z;
  return car;
}

/** A living player whose hull overlaps the column the car is about to move through. */
function playerUnderCar(bottomZ: number): boolean {
  for (const c of Instance.GetAllPlayerControllers()) {
    const p = c.GetPlayerPawn();
    if (!p || !p.IsValid() || !p.IsAlive()) continue;
    const at = p.GetAbsOrigin();
    if (at.x < X0 || at.x > X1 || at.y < Y0 || at.y > Y1) continue;
    // Feet below the car's underside and head within 24 units of it (the next ~0.25 s of travel).
    if (at.z < bottomZ && at.z + PLAYER_HEIGHT > bottomZ - 24) return true;
  }
  return false;
}

function goUp(now: number): void {
  const e = carEntity();
  // From wherever it is: the remaining distance at SPEED.
  const done = e ? Math.min(Math.max((e.GetAbsOrigin().z - baseZ) / TRAVEL, 0), 1) : 0;
  fire(ENT.elevator, 'Open');
  motor(true);
  setState('up');
  until = now + TRIP * (1 - done);
}

/** Called by the button (I/O: RunScriptInput elevator_call). */
export function call(): void {
  if (state !== 'idle') return;
  carEntity();
  setState('waiting');
  until = Instance.GetGameTime() + START_DELAY;
}

/** Round restart puts the mover back at the bottom: forget the cycle. */
export function reset(): void {
  if (state !== 'idle') motor(false);
  setState('idle');
}

export function think(): void {
  if (state === 'idle') return;
  const now = Instance.GetGameTime();
  const e = carEntity();
  if (!e) { setState('idle'); return; }
  const lift = e.GetAbsOrigin().z - baseZ;
  switch (state) {
    case 'waiting':
      if (now >= until) { topWait = TOP_WAIT; goUp(now); }
      break;
    case 'up':
      if (now >= until) { motor(false); setState('top'); until = now + topWait; }
      break;
    case 'top':
      if (now >= until) {
        if (playerUnderCar(baseZ + lift - CAR_HALF)) { until = now + RETRY_WAIT; break; }
        fire(ENT.elevator, 'Close');
        motor(true);
        setState('down');
        until = now + TRIP;
      }
      break;
    case 'down':
      if (lift > 1 && playerUnderCar(baseZ + lift - CAR_HALF)) {
        log(`elevator: player under the car at ${Math.round(lift)} up, going back up`);
        topWait = RETRY_WAIT;
        goUp(now);
        break;
      }
      if (now >= until && lift <= 1) { motor(false); setState('idle'); }
      break;
  }
}

export function init(): void {
  Instance.OnScriptInput('elevator_call', () => call());
  log('elevator: ready');
}
