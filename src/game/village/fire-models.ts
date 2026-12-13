import { Model } from './market-models';

const red = '#ee383a',
  cherry = '#ad1e35',
  lemon = '#ffcb31',
  milk = '#fff9e6',
  aqua = '#68ebf6',
  navy = '#243049',
  steel = '#7793ab',
  chrome = '#c6e0e8',
  blue = '#1879dc';

// Positive z is the cab. The low windscreen and open roof keep both children visible.
function engine() {
  const m = new Model();
  m.box(navy, [0, 0.49, 0], [1.84, 0.37, 3.54], 0.15);
  m.box(red, [0, 0.86, 0], [2.12, 0.62, 3.6], 0.15);
  m.box(lemon, [0, 0.85, 0], [2.15, 0.135, 3.62], 0.065);
  m.box(cherry, [0, 1.04, -0.34], [1.81, 0.18, 2.4], 0.08);
  m.box(red, [0, 1.14, 1.38], [2.08, 0.44, 0.87], 0.16);
  m.box(milk, [0, 1.29, 1.22], [2.06, 0.22, 0.37], 0.075);
  m.box('#1485af', [0, 1.49, 1.2], [1.93, 0.36, 0.19], 0.08, [0.21, 0, 0]);
  m.box(aqua, [0, 1.51, 1.23], [1.82, 0.29, 0.17], 0.08, [0.21, 0, 0]);
  m.box(chrome, [0, 0.47, 1.84], [2.22, 0.25, 0.24], 0.11);
  m.box(chrome, [0, 0.47, -1.84], [2.22, 0.25, 0.24], 0.11);
  m.box(navy, [0, 0.86, 1.827], [0.99, 0.48, 0.12], 0.06);
  for (let i = 0; i < 3; i++) m.rod(steel, [-0.39, 0.716 + i * 0.142, 1.89], [0.39, 0.716 + i * 0.142, 1.89], 0.027);
  m.box(blue, [0, 1.165, 0.46], [1.03, 0.21, 0.76], 0.1);
  m.box(blue, [0, 1.35, -0.02], [1.03, 0.53, 0.18], 0.08);
  m.box(red, [0, 1.235, -0.95], [2.06, 0.37, 1.63], 0.13);
  m.box(chrome, [0, 1.425, -0.87], [1.27, 0.1, 1.1], 0.05);
  m.box(blue, [0, 1.51, -0.82], [1, 0.17, 0.89], 0.08);
  for (const d of [-1, 1]) {
    const x = d * 1.04;
    // Rubber tyres with whitewalls, red hubs and three chrome lugs.
    for (const z of [-1.12, 1.12]) {
      m.rod(navy, [0.78 * d, 0.45, z], [1.175 * d, 0.45, z], 0.46);
      m.rod(milk, [1.17 * d, 0.45, z], [1.201 * d, 0.45, z], 0.315);
      m.rod(cherry, [1.2 * d, 0.45, z], [1.24 * d, 0.45, z], 0.245);
      m.rod(chrome, [1.23 * d, 0.45, z], [1.27 * d, 0.45, z], 0.115);
      for (let j = 0; j < 3; j++) {
        const a = (2 * Math.PI * j) / 3;
        m.oval(milk, [d * 1.25, 0.45 + 0.174 * Math.cos(a), z + 0.174 * Math.sin(a)], [0.028, 0.036, 0.036]);
      }
      m.box(red, [x, 0.986, z], [0.43, 0.17, 1.18], 0.078);
    }
    m.box(chrome, [x, 0.46, 0], [0.44, 0.14, 1.08], 0.06);
    m.rod(lemon, [d * 0.774, 1.127, 1.74], [d * 0.774, 1.127, 1.866], 0.218);
    m.oval(milk, [d * 0.774, 1.127, 1.864], [0.16, 0.16, 0.085]);
    m.box(lemon, [d * 0.776, 0.814, -1.82], [0.32, 0.21, 0.09], 0.04);
    m.box(steel, [d * 0.83, 1.447, -1.42], [0.25, 0.14, 0.35], 0.04);
    m.oval(blue, [d * 0.83, 1.594, -1.42], [0.14, 0.184, 0.15]);
    m.box(red, [x, 1.21, 0.57], [0.2, 0.37, 1.03], 0.06);
    // A pair of doors with shields bearing a water drop.
    m.rod(milk, [x, 1.076, 0.32], [d * 1.164, 1.076, 0.32], 0.244);
    m.oval(blue, [1.167 * d, 1.05, 0.32], [0.03, 0.118, 0.123]);
    m.oval(blue, [1.167 * d, 1.118, 0.32], [0.024, 0.118, 0.064]);
    for (const y of [1.01, 1.348]) m.rod(lemon, [x, y, -1.68], [x, y, -0.235], 0.053);
    for (let i = 0; i < 6; i++) m.rod(milk, [x, 1.02, -1.58 + i * 0.245], [x, 1.345, -1.58 + i * 0.245], 0.032);
    m.rod(chrome, [x, 1.29, 1.12], [x * 1.154, 1.57, 1.12], 0.044);
    m.box(navy, [x * 1.154, 1.58, 1.12], [0.187, 0.27, 0.11], 0.05);
    m.rod(navy, [d * 0.279, 1.426, 0.967], [d * 0.279, 1.55, 1.035], 0.044);
  }
  m.rod(navy, [-0.283, 1.55, 1.035], [0.283, 1.55, 1.035], 0.045);
  m.rod(chrome, [0, 1.4, -1.58], [0, 2.83, -1.58], 0.125);
  m.rod(blue, [0, 2.75, -1.58], [0, 2.75, -0.81], 0.124);
  return m.finish();
}

function hose() {
  const m = new Model();
  m.oval(cherry, [0, 0, 0], [0.268, 0.252, 0.252]);
  m.rod(blue, [0, 0, 0.06], [0, 0.24, 0.89], 0.167);
  m.rod(lemon, [0, 0.13, 0.48], [0, 0.151, 0.57], 0.208);
  m.rod(chrome, [0, 0.206, 0.77], [0, 0.283, 1.064], 0.223);
  m.rod(navy, [0, 0.283, 1.06], [0, 0.289, 1.098], 0.165);
  m.rod(aqua, [0, 0.289, 1.096], [0, 0.29, 1.11], 0.097);
  return m.finish();
}

function daisy(color: string) {
  const m = new Model();
  m.rod('#229957', [0, 0.015, 0], [0, 1.54, 0], 0.094);
  for (const d of [-1, 1]) m.oval('#74c936', [d * 0.326, 0.44 + 0.1 * d, 0], [0.44, 0.15, 0.23], [0, 0, d * 0.52]);
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    m.oval(color, [0.474 * Math.cos(a), 1.43 + 0.388 * Math.sin(a), -0.265 * Math.sin(a)], [0.393, 0.236, 0.145], [-0.6, 0, a]);
  }
  m.oval(lemon, [0, 1.45, 0.042], [0.45, 0.449, 0.257], [-0.6, 0, 0]);
  for (const d of [-1, 1]) {
    m.oval(navy, [d * 0.16, 1.62, 0.231], [0.052, 0.08, 0.063], [-0.6, 0, 0]);
    m.oval('#fd7a61', [d * 0.263, 1.487, 0.228], [0.085, 0.054, 0.047], [-0.6, 0, 0]);
    m.rod(navy, [d * 0.102, 1.514, 0.29], [0, 1.479, 0.32], 0.025);
  }
  return m.finish();
}

function patch() {
  const m = new Model();
  m.rod('#d78340', [0, 0.016, 0], [0, 0.115, 0], 0.856);
  m.rod('#8f5138', [0, 0.113, 0], [0, 0.126, 0], 0.68);
  for (let j = 0; j < 12; j++) {
    const a = (j * Math.PI) / 6;
    m.oval(j % 2 ? milk : '#ffc863', [Math.sin(a) * 0.756, 0.128, Math.cos(a) * 0.756], [0.219, 0.113, 0.129], [0, a, 0]);
  }
  return m.finish();
}

function thirst() {
  const m = new Model();
  m.oval('#0794ed', [0, 0, 0], [0.23, 0.223, 0.181]);
  m.oval('#0794ed', [0, 0.139, 0], [0.145, 0.257, 0.122]);
  m.oval(milk, [-0.066, 0.051, 0.157], [0.054, 0.071, 0.037]);
  return m.finish();
}

export function fireModels() {
  return { engine: engine(), hose: hose(), patch: patch(), thirst: thirst(), daisies: ['#ff6ba7', '#ff793f', '#ae7cfe'].map(daisy) };
}
