import {gatePaths} from './gates';
import { CatmullRomCurve3, Vector3, MathUtils } from 'three';
import type { Vec2 } from '../layout';

// In world metres. Paths end inside the next plaza, track or walkable avenue.
// Keep the mountain pass clear of the chairlift, and enter the village along
// the pedestrian lane between the house and the station.
export const roads: Vec2[][] = [
  [
    [-118, -126],
    [-101, -129],
    [-83, -126],
    [-68, -126],
    [-55, -126],
    [-44, -125],
    [-33, -124],
    [-22, -121],
    [-14, -120],
    [-6, -119]
  ],
  [
    [-6, -119],
    [-4, -109],
    [4, -105],
    [14, -107],
    [21, -117],
    [31, -123],
    [40, -127],
    [55, -126],
    [70, -127],
    [83, -126],
    [94, -125],
    [109, -122],
    [118, -120],
    [128, -120]
  ],
  [
    [-116, -3],
    [-108, -2],
    [-95, 2],
    [-83, 2],
    [-73, 0],
    [-60, 1],
    [-45, 7],
    [-34, 9],
    [-27, 9]
  ],
  [
    [27, 9],
    [35, 9],
    [46, 7],
    [56, 2],
    [68, 0],
    [83, 1],
    [96, -1],
    [107, 0],
    [116, 1],
    [124, 4]
  ],
  [
    [-102, 110],
    [-92, 110],
    [-83, 110],
    [-72, 108],
    [-62, 109],
    [-50, 110],
    [-40, 111],
    [-31, 110]
  ],
  [
    [-128, -116],
    [-131, -104],
    [-128, -87],
    [-128, -66],
    [-128, -50],
    [-130, -39],
    [-126, -27],
    [-125, -18],
    [-126, -12]
  ],
  [
    [-126, 12],
    [-129, 22],
    [-126, 35],
    [-128, 46],
    [-128, 55],
    [-128, 65],
    [-128, 81]
  ],
  [
    [-6, -119],
    [-4, -109],
    [0, -98],
    [4, -85],
    [0, -71],
    [-2, -60],
    [1, -44],
    [0, -32],
    [0, -24],
    [0, -14]
  ],
  [
    [0, 17],
    [0, 24],
    [0, 33],
    [0, 42],
    [0, 49],
    [0, 59],
    [0, 65],
    [1, 74],
    [0, 82],
    [0, 97],
    [-1, 108]
  ],
  [
    [128, -120],
    [124, -112],
    [124, -106],
    [129, -95],
    [128, -86],
    [131, -72],
    [128, -60],
    [128, -45],
    [128, -30],
    [128, -18],
    [128, -10]
  ],
  [
    [31, 110],
    [39, 111],
    [50, 110],
    [56, 110],
    [77, 114],
    [105, 109],
    [112, 110],
    [117, 93],
    [130, 72],
    [128, 51]
  ],
  [
    [124, 4],
    [128, 10],
    [128, 23],
    [128, 32],
    [128, 45],
    [128, 51]
  ]
];
// The two southern forest entrances share this loop. Include the fork to the
// first musical mushroom and the lane to the campfire in the same painting.
const localPaths: Vec2[][] = [
  [
    [77, 114],
    [67, 103],
    [70, 87],
    [72.3, 84.9]
  ],
  [
    [105, 109],
    [104, 125],
    [118, 129],
    [135, 131],
    [144, 131],
    [153, 130],
    [154, 117],
    [145, 97],
    [130, 72]
  ],
  [
    [-128, -116],
    [-131, -124],
    [-126, -129],
    [-118, -126]
  ],
  [
    [-126, -12],
    [-117, -6],
    [-116, -3],
    [-117, 5],
    [-126, 12]
  ],
  [
    [128, -10],
    [127, -5],
    [130, 1],
    [124, 4]
  ],
  [
    [128, -120],
    [110, -121],
    [101, -130],
    [101, -145]
  ],
  [
    [128, -120],
    [142, -121],
    [154, -130]
  ],
  [
    [128, -120],
    [119, -112],
    [110, -98]
  ],
  [
    [-31, 110],
    [-31, 102],
    [-31, 87],
    [-22, 82],
    [0, 82],
    [12, 82],
    [25, 82],
    [31, 87],
    [31, 105],
    [31, 110],
    [31, 118],
    [31, 133],
    [25, 138],
    [-12, 138],
    [-25, 138],
    [-31, 133],
    [-31, 116],
    [-31, 110]
  ],
  [
    [-31, 104],
    [-15, 108],
    [0, 112]
  ],
  [
    [0, 112],
    [18, 114],
    [31, 116]
  ],
  [
    [0, 112],
    [-4, 120],
    [-14, 138]
  ],
  [
    [12, 82],
    [16.8, 88],
    [16.4, 96],
    [21, 100],
    [31, 105]
  ],
  [
    [21, -117],
    [25, -127],
    [26, -136]
  ],

  [
    [-31, 87],
    [-32, 80],
    [-32, 79.6]
  ],
  [
    [-4, -109],
    [-12, -106],
    [-22, -101]
  ]
];
localPaths.push([[-23,-24.5],[0,-24.5],[23,-24.5]],...gatePaths);
// These sections already have a surface: village paving, farm and yard tracks.
const paved: Vec2[][] = [
  [
    [-128, 0],
    [-126, -12]
  ],
  [
    [-128, 0],
    [-126, 12]
  ],
  [
    [-128, 81],
    [-128, 110],
    [-102, 110]
  ],
  [
    [-1, 108],
    [0, 110],
    [31, 110]
  ],
  [
    [-1, 108],
    [-6, 110],
    [-31, 110]
  ],
  [
    [-27, 9],
    [0, 9],
    [27, 9]
  ],
  [
    [0, -14],
    [0, 0],
    [0, 9],
    [0, 17]
  ]
];
export const riverZ = (x: number) => 53 + 2.3 * Math.sin(x * 0.081) + 1.4 * Math.cos(x * 0.17) - 5 * MathUtils.smoothstep(x, 53, 95);
export const bridges = [-128, 0, 128];
export const creek: Vec2[] = Array.from({ length: 205 }, (_, i) => [i * 2 - 204, riverZ(i * 2 - 204)]);
export function trace(points: Vec2[]): Vec2[] {
  const curve = new CatmullRomCurve3(points.map(([x, z]) => new Vector3(x, 0, z)));
  return curve.getPoints(Math.ceil(curve.getLength() / 1.25)).map((v) => [v.x, v.z]);
}
export const lanes = roads.map(trace);
export const sidePaths = localPaths.map(trace);
export const branches = [...sidePaths, ...paved.map(trace)];
// Keep the walking compass on through trails. Short spurs into rooms
// and portals must not become isolated waypoints on a longer quest.
export const network = [...roads, ...localPaths.slice(0,-gatePaths.length-1), ...paved];
