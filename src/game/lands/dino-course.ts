// Stay east of the safari mount, then turn onto the five staggered stumps.
// The finish is on the far lip of the crater, clear of the leaf slide.
export const dinoCourse = {
  game: 'hatch',
  name: 'Vulkaansprong',
  revision: 'Tweeling',
  forks: { 1: [14, 0.65, -4.5, 1.8], 2: [14, 0.65, -21, 1.8] },
  seconds: 14,
  points: [
    [9, 0.65, 3, 1.85],
    [10, 0.65, -6.5, 1.65],
    [9, 0.65, -23, 1.55],
    [13.7, 1.8, -31, 1.35],
    [16.7, 2.95, -29.75, 1.35],
    [19.7, 4.1, -31.07, 1.3],
    [22.7, 5.25, -32.25, 1.3],
    [25.7, 6.4, -30.85, 1.3],
    [30, 7.65, -31.9, 1.6]
  ]
} as const;
