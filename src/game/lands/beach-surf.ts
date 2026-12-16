// Surf either way. Steering is always screen-relative, even on the way back.
// The current carries you to dry land if you never touch the controls.
export const channel = 53.8;
export const pier = 32;
export const gates = [
  { x: channel - 1.8, z: 22, action: 'dive' },
  { x: channel + 1.8, z: 13, action: 'jump' },
  { x: channel - 1.9, z: 5, action: 'jump' },
  { x: channel + 1.7, z: -5, action: 'dive' },
  { x: channel - 1.8, z: -13, action: 'jump' },
  { x: channel + 1.8, z: -22, action: 'dive' }
] as const;
export type Trick = (typeof gates)[number]['action'];
export type SurfInput = { x: number; z: number; jump: boolean; dive: boolean };

export function startSurf(side: number, x: number, help: number) {
  return {
    x: Math.max(channel - 2.45, Math.min(channel + 2.45, x)),
    z: side * pier,
    direction: -side,
    next: side > 0 ? 0 : gates.length - 1,
    help,
    tricks: 0,
    timer: 0,
    height: 0,
    action: null as Trick | null,
    finished: false
  };
}
export type Surfer = ReturnType<typeof startSurf>;

export function surfStep(s: Surfer, input: SurfInput, dt: number) {
  if (s.finished || dt <= 0) return false;
  const speed = 5.4 - 1.65 * s.help + 1.6 * input.z * s.direction;
  s.z += s.direction * speed * dt;
  s.x = Math.max(channel - 2.45, Math.min(channel + 2.45, s.x + 5.4 * dt * input.x));
  if (s.timer <= 0 && (input.jump || input.dive)) {
    s.action = input.jump ? 'jump' : 'dive';
    s.timer = 1;
  }
  s.timer = Math.max(0, s.timer - dt / (1 + 0.2 * s.help));
  if (!s.timer) s.action = null;
  const arc = 4 * s.timer * (1 - s.timer);
  s.height = s.action === 'jump' ? 1.65 * arc : -0.84 * arc;
  s.finished = s.z * s.direction >= pier;
  const gate = gates[s.next];
  if (!gate) return false;
  const remaining = (gate.z - s.z) * s.direction;
  const margin = 0.68 + 0.75 * s.help;
  // A missed trick never sends a child back. Try the next wave instead.
  if (remaining < -margin) s.next -= s.direction;
  else if (
    remaining <= margin &&
    s.action === gate.action &&
    arc > 0.61 - 0.25 * s.help &&
    Math.abs(s.x - gate.x) < 1.05 + 0.85 * s.help
  ) {
    s.next -= s.direction;
    s.tricks++;
    return true;
  }
  return false;
}
