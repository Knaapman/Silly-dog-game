// Take the southeast string of islands. A moon jump to the next cloud
// takes about 1.65 s. Ease off in midair to land before changing direction.
export const dreamCourse = {
  game: 'comets',
  name: 'Wolkenzigzag',
  seconds: 15,
  points: [
    [6, 0.65, 10, 1.9],
    [11, 1.65, 25, 1.8],
    [18, 3.05, 28, 1.65],
    [25, 4.45, 25, 1.6],
    [31, 5.75, 29, 1.55],
    [37, 7.05, 34, 1.4],
    [34, 8.35, 41, 1.45],
    [27, 9.65, 44, 1.85]
  ]
} as const;
