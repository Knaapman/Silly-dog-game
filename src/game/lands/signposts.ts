import { crossings } from '../worldspace';

// Two verges for each connection, in park coordinates. The boundaries of
// the districts are not suitable sign locations: several run through rooms,
// hedges and the river. Keep the two directions on their own approach.
const verges: [number, number, number, number][] = [
  [-66, -131, -57, -121], // Dream garden – snow
  [57, -131, 81, -121], // Snow – fair
  [-71, -5, -32, 4], // Dino – village, clear of the stage and hedges
  [32, 3.4, 66, 5], // Village – beach, before the lift fork
  [-68, 103.5, -52, 115], // Between the yard play field and the bridge railings
  [-133, -64, -123, -52], // Dream garden – dino
  [-133, 46, -123, 64], // Either bank of the western bridge
  [-6, -68, -5, -46.8], // Between the terrace backs and the grotto
  [-5, 26, 4.8, 64], // Village – farm
  [123, -84, 133, -47], // Fair – beach
  [51, 105, 55, 115], // Farm – forest
  [123, 38, 133, 55] // Either bank of the eastern bridge
];

export const signposts = crossings.flatMap(({a,b,east},i) => {
  const [ax,az,bx,bz] = verges[i];
  const dir = east ? Math.PI/2 : Math.PI;
  return [
    {x:ax,z:az,to:b,dir},
    {x:bx,z:bz,to:a,dir:dir-Math.PI}
  ];
});

export function clearOfSigns(x:number,z:number,radius:number) {
  // The face is 3.64 m across, so reserve more than just the pole.
  return !signposts.some(p => Math.abs(p.x-x) < 2+radius && Math.abs(p.z-z) < 1+radius);
}
