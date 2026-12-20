// Sweep south, turn back up the three candy steps, jump across the
// singing ghosts' stage and race down the striped ramp on the other side.
export const fairCourse = {
  game: 'choir',
  name: 'Spokensprint',
  seconds: 12,
  points: [
    [-6, 0.65, 7, 1.8],
    [-13, 2.25, 14, 1.5],
    [-21, 0.65, 32, 1.6],
    [-21, 1.65, 28.4, 1.3],
    [-21, 2.3, 25.3, 1.3],
    [-21, 3.05, 22.2, 1.3],
    [-21, 3.77, 17.9, 1.55],
    [-27, 5.3, 18, 1.55],
    [-33, 1.03, 29.5, 1.65]
  ]
} as const;
