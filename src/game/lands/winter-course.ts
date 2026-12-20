export const winterCourse = {
  game: 'bowling',
  revision: 'Sneeuwbal',
  name: 'Sneeuwtopsprint',
  seconds: 11,
  points: [
    [-0.9, 0.65, -4.5, 1.65],
    [-0.6, 0.65, -13.6, 1.6],
    [5.1, 0.65, -19.2, 1.5],
    [1.4, 0.65, -26.4, 1.45],
    [5.4, 0.65, -31.1, 1.45],
    // Land on the first snowy rock, then follow the odd-numbered caps to the gold one.
    [9, 2.08, -33, 1.35],
    [14.3, 5.34, -35.78, 1.35],
    [19.6, 8.2, -38.56, 1.35],
    [24.9, 10.96, -41.34, 1.35]
  ]
} as const;
