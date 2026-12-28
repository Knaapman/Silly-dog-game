// The painted road between the construction site and the farm climbs
// onto a low deck. Keep the physics ramps and walkable heights in sync.
export const bridge = { x: -66.5, z: 109, halfWidth: 3.3 };
export function bridgeHeight(localX: number) {
  return Math.max(0, Math.min(1.05, (18-Math.abs(localX))*.175));
}
export function bridgeDeck(x:number,z:number) {
  return Math.abs(z-bridge.z) <= bridge.halfWidth ? bridgeHeight(x-bridge.x) : 0;
}
export const spans=[-18,-12,12].map((x,i)=>{
  const end=[-12,12,18][i];
  const a=bridgeHeight(x),b=bridgeHeight(end);
  return {x:(x+end)/2, y:(a+b)/2-.11, angle:Math.atan2(b-a,end-x), length:Math.hypot(end-x,b-a)};
});
