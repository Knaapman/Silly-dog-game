import { Vector3 } from 'three';
import { players, vehicleOf } from '../runtime';

// Cars publish the centre of their chassis in physics coordinates. Reading
// the driver's body instead would trail a frame behind a sharp turn or bump.
export function bumperSeat(slot: number, side: -1 | 1 = -1) {
  const driver = players.get(slot);
  const car = driver && !driver.bot && !driver.asleep && vehicleOf.get(driver);
  if (!car || !('bumper' in car) || !(car.bumper instanceof Vector3) ||
      !('yaw' in car) || typeof car.yaw !== 'number') return;
  const { bumper, yaw } = car;
  const dx = side * .81, dz = .035;
  const c = Math.cos(yaw), s = Math.sin(yaw);
  return {
    x: bumper.x + dx * c + dz * s,
    y: bumper.y + 1,
    z: bumper.z + dz * c - dx * s,
    yaw
  };
}
