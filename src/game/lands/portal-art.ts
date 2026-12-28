import {titleFor} from '../sky/state';
import * as T from 'three';
import { Model } from '../village/market-models';
import { zone } from '../worldspace';

const brass = '#ffc050',
  ivory = '#fff4c4',
  navy = '#25305d';
export function makeFrame(id: number) {
  const m = new Model(),
    hue = zone(id).hue;
  // Enamel bow with concentric brass piping. The inner edge is the
  // exact width of the crossing, raised just above the landing inlay.
  for (const [r, tint, radius, d] of [
    [2.51, navy, 0.375, 0],
    [2.5, hue, 0.31, 0.16],
    [2.79, brass, 0.086, 0.18],
    [2.22, brass, 0.104, 0.18],
    [2.15, ivory, 0.055, 0.23]
  ] as const) {
    m.add(tint, new T.TorusGeometry(r, radius, 7, 32, Math.PI), [0, 2.1, d], [0, 0, 0]);
    for (const k of [-1, 1]) m.rod(tint, [r * k, 0.1, d], [r * k, 2.1, d], radius);
  }
  for (const k of [-1, 1]) {
    const x = k * 2.52;
    for (const [y, r, c] of [
      [0.28, 0.6, navy],
      [0.53, 0.53, brass],
      [0.67, 0.43, ivory],
      [2.08, 0.42, brass]
    ] as const)
      m.box(c, [x, y, 0], [r * 2, 0.24 + r * 0.24, r * 2], 0.12);
    for (let i = 0; i < 5; i++) {
      const a = 0.1 + i * 0.265;
      m.oval(ivory, [2.5 * Math.cos(a) * k, 2.1 + 2.5 * Math.sin(a), 0.475], [0.092, 0.092, 0.061]);
    }
    for (const j of [0, 1, 2]) {
      const h = [0.58, 1.04, 0.42][j];
      m.add(
        j === 1 ? hue : '#6ce4d0',
        new T.OctahedronGeometry(1).scale(0.32, h, 0.31),
        [k * (3 + j * 0.38), h * 0.6, -0.2 + j * 0.24],
        [0, 0, -k * (0.22 + j * 0.13)]
      );
    }
  }
  for (const [r, y, tint] of [
    [3.31, 0.007, navy],
    [3.17, 0.022, brass],
    [3.02, 0.036, hue],
    [2.77, 0.048, '#fff0c1']
  ] as const)
    m.add(tint, new T.CylinderGeometry(r, r, 0.017, 48).scale(1, 1, 0.65), [0, y, 0], [0, 0, 0]);
  for (const k of [-1, 1]) for (const x of [-0.14, 0.14]) m.rod(hue, [x * 3, 0.062, k * 1.24], [0, 0.062, k * 0.84], 0.073);
  return m.finish();
}
export function cartouche(id: number, locked: boolean) {
  const b = zone(id),
    canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 240;
  const c = canvas.getContext('2d')!;
  c.lineJoin = c.lineCap = 'round';
  const oval = (x: number, y: number, r: number, h: number, tint: string, rotation = 0) => {
    c.beginPath();
    c.ellipse(x, y, r, h, rotation, 0, Math.PI * 2);
    c.fillStyle = tint;
    c.fill();
  };
  const line = (coords: number[], w: number, col: string) => {
    c.beginPath();
    for (let i = 0; i < coords.length; i += 2) c.lineTo(coords[i], coords[i + 1]);
    c.lineWidth = w;
    c.strokeStyle = col;
    c.stroke();
  };
  for (const [a, col] of [
    [0, navy],
    [8, brass],
    [16, navy]
  ] as const) {
    c.fillStyle = col;
    c.beginPath();
    c.roundRect(25 + a, 78 + a, 718 - 2 * a, 142 - 2 * a, 70);
    c.fill();
  }
  c.fillStyle = '#fffbda';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.font = '400 87px "Lilita One",sans-serif';
  c.fillText(locked ? 'Open ' + b.name : id === -1 ? 'Terug' : titleFor(id), 427, 154, 510);
  oval(106, 122, 98, 98, navy);
  oval(106, 122, 90, 90, brass);
  oval(106, 122, 82, 82, b.hue);
  c.translate(106, 122);
  const white = '#fffbee';
  if (locked) {
    line([-30, 5, -30, -24, -17, -43, 17, -43, 30, -24, 30, 5], 13, white);
    c.fillStyle = brass;
    c.fillRect(-46, -5, 92, 55);
    oval(0, 20, 10, 14, navy);
  } else if (id === -1) {
    line([-31, 5, -31, 39, 31, 39, 31, 5], 18, white);
    line([-51, 1, 0, -46, 51, 1], 18, white);
    line([0, 31, 0, 7], 17, brass);
  } else if (id === -2) {
    oval(-7, 0, 53, 53, ivory);
    oval(17, -15, 47, 47, b.hue);
    oval(28, -9, 7, 15, white);
    oval(28, -9, 15, 6, white);
  } else if (id === -3) {
    line([-24, 45, -24, -41, -50, -15, 51, -15, 12, -40, -24, -40], 11, navy);
    line([29, -12, 29, 16], 7, white);
    c.fillStyle = white;
    c.fillRect(6, 14, 46, 31);
  } else if (id === -4) {
    oval(0, 0, 44, 55, ivory);
    for (const [x, y] of [
      [-13, -20],
      [21, 1],
      [-13, 26]
    ])
      oval(x, y, 13, 12, b.hue);
  } else if (id === -5) {
    line([0, -15, 4, -56, -4, -14, -32, -48, 5, -13, 34, -42], 13, '#396935');
    line([-17, -11, 19, -11, -5, 44, -17, -11], 24, '#ff632b');
    line([-12, 2, 6, 2], 6, ivory);
  } else if (id === -6) {
    for (let j = 0; j < 6; j++) {
      line([0, 0, 0, 56], 9, white);
      line([-16, 34, 0, 22, 16, 34], 8, white);
      c.rotate(Math.PI / 3);
    }
  } else if (id === -7) {
    oval(0, -15, 31, 31, '#ffde4f');
    for (const y of [20, 42]) line([-51, y, -29, y - 8, 0, y, 26, y - 8, 51, y], 10, white);
  } else if (id === -8) {
    line([-31, 53, 0, -5, 31, 53], 11, navy);
    c.translate(0, -9);
    for (let i = 0; i < 8; i++) {
      line([0, 0, 0, 45], 5, white);
      oval(0, 45, 11, 11, i % 2 ? white : brass);
      c.rotate(Math.PI / 4);
    }
  } else {
    line([0, 4, 0, 47], 16, navy);
    line([-25, -12, 0, -46, 25, -12, -25, -12, 0, -21, 38, 19, -38, 19, 0, -22], 17, white);
  }
  const t = new T.CanvasTexture(canvas);
  t.colorSpace = T.SRGBColorSpace;
  return t;
}

// Distort just the rim. Keep the centre clear so the wheel, surf and
// characters on the other side remain recognizable as they move.
export function makeGlass(id: number) {
  return new T.ShaderMaterial({
    uniforms: {
      picture: { value: null },
      open: { value: 0 },
      tint: { value: new T.Color(zone(id).hue) },
      now: { value: 0 },
      fade: { value: 1 }
    },
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 v;
   uniform sampler2D picture;uniform float now,open,fade;uniform vec3 tint;
   void main(){
    vec2 p=(v-.5)*2.;
    float d=length(vec2(p.x,max(p.y,0.)));
    if(d>1.) discard;
    float edge=max(d,p.y*(-1.));
    float flow=sin(now*3.+p.y*7.+cos(now*1.8+p.x*8.)+edge*8.);
    vec2 uv=clamp(v+p*.014*flow*edge,0.,1.);
    vec3 vista=texture2D(picture,uv).rgb;
    vec3 silk=mix(tint*.48,vec3(.31,.96,1.),.45+.32*p.y+.16*flow);
    vec3 c=mix(silk,vista,open*(1.-smoothstep(.65,1.,edge)*.94));
    c+=vec3(.74,1.,.92)*smoothstep(.92,1.,edge)+vec3(.19,.35,.32)*pow(max(0.,flow),6.)*(1.-.84*open);
    gl_FragColor=vec4(c,fade);
    #include <colorspace_fragment>
   }`
  });
}
