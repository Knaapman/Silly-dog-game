// Follow the open lane west of the henhouse, then climb the four hay bales
// from the south. The last two jumps turn east towards the loft bell.
export const farmCourse = {
  game: 'flock',
  revision: 'Kuikens',
  name: 'Hooibaalsprint',
  seconds: 16,
  points: [
    [-7.5, 0.65, 0.5, 1.9],
    [-17.5, 0.65, -7, 1.8],
    [-26, 0.65, -3, 1.7],
    [-30, 0.65, -16, 1.75],
    [-43, 2.05, -26, 1.45],
    [-43, 3.05, -29.4, 1.4],
    [-42, 4.05, -33, 1.4],
    [-39, 5.05, -35, 1.4],
    [-32, 5.15, -36, 1.75]
  ]
} as const;
