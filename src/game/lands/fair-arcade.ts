// Fixed court, expressed relative to the centre so the same limits drive the
// rubber skirt, the cars and the four corners of the star hunt.
export const court = { x: -8, z: -29, half: 9.5 };
export const rubber = 1.18;
export const limit = court.half - rubber - 0.22;
export function parked(index: number) {
  return { x: (index - 1.5) * 3.48, z: 6, vx: 0, vz: 0, yaw: Math.PI };
}
type Car = ReturnType<typeof parked>;
export function steer(car: Car, x: number, z: number, dt: number, boost: boolean) {
  const magnitude = Math.hypot(x, z);
  if (magnitude > 0.08) {
    const turn = Math.atan2(x, z) - car.yaw;
    car.yaw += Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-14 * dt));
  }
  const accel = 1 - Math.exp(-5.3 * dt);
  const speed = 9.7 / Math.max(1, magnitude);
  car.vx += (x * speed - car.vx) * accel;
  car.vz += (z * speed - car.vz) * accel;
  if (boost) {
    const direction = magnitude > 0.08 ? Math.atan2(x, z) : car.yaw;
    car.vx += 11 * Math.sin(direction);
    car.vz += 11 * Math.cos(direction);
  }
  car.x += car.vx * dt;
  car.z += car.vz * dt;
}
export function rebound(car: Car) {
  let impact = 0;
  if (Math.abs(car.x) > limit) {
    impact = Math.abs(car.vx);
    car.x = Math.sign(car.x) * limit;
    car.vx = -Math.sign(car.x) * impact * 0.78;
  }
  if (Math.abs(car.z) > limit) {
    impact = Math.max(impact, Math.abs(car.vz));
    car.z = Math.sign(car.z) * limit;
    car.vz = -Math.sign(car.z) * Math.abs(car.vz) * 0.78;
  }
  return impact;
}
export function bump(a: Car, b: Car) {
  const dx = b.x - a.x,
    dz = b.z - a.z;
  const distance = Math.hypot(dx, dz);
  if (distance >= 2 * rubber) return 0;
  const nx = distance ? dx / distance : 1,
    nz = distance ? dz / distance : 0;
  const correction = rubber - distance / 2;
  a.x -= nx * correction;
  a.z -= nz * correction;
  b.x += nx * correction;
  b.z += nz * correction;
  const impact = Math.max(0, (a.vx - b.vx) * nx + (a.vz - b.vz) * nz);
  a.vx -= nx * impact * 0.94;
  a.vz -= nz * impact * 0.94;
  b.vx += nx * impact * 0.94;
  b.vz += nz * impact * 0.94;
  return impact;
}

// The prize is at rest during a grab. Only the faster, three-star cabinet
// moves the toy between attempts. Pressing early never spends a ticket.
export function clawAim(seconds: number, round: number, expert: boolean, misses: number) {
  const x = Math.sin(seconds * (expert ? 2.45 : 1.55)) * 2.2;
  const target = [-0.95, 1.15, -0.3][round % 3] + (expert ? 0.74 * Math.sin(seconds * 1.65) : 0);
  const tolerance = expert ? 0.43 : Math.min(1.16, 0.71 + misses * 0.15);
  return { x, target, aligned: Math.abs(target - x) <= tolerance };
}
