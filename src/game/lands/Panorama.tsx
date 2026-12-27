import { effectiveQuality, parkView, useSettings } from '../settings';
import { useGameFrame } from '../clock';
import { nightLight } from '../night/daylight';
import { useEffect, useMemo } from 'react';
import * as T from 'three';
import { towers, ramp, slope } from '../village/dream-gardens';
import { rainbow } from '../village/dream-sculpt';
import { Model } from '../village/market-models';
import { zone } from '../worldspace';
import { colours } from './fair-art';
import { centers, gondolas, wheelRadius } from './fair-rail';

const tau = Math.PI * 2;
const cream = '#fff6db';

function ridges() {
  const m = new Model();
  // Two matching rings give each summit its own uneven snow line.
  function peak(x: number, z: number, h: number, r: number, rock: string) {
    const n = 10;
    const cap = new T.CylinderGeometry(0, r * 0.38, h * 0.38, n, 1, true);
    const base = new T.CylinderGeometry(r * 0.38, r, h * 0.62, n, 1, true);
    for (let i = 0; i <= n; i++) {
      const lift = Math.cos((3 * tau * i) / n + x) * h * 0.087;
      cap.attributes.position.setY(n + 1 + i, -h * 0.19 + lift);
      base.attributes.position.setY(i, h * 0.31 + lift);
    }
    m.add(rock, base, [x, h * 0.31, z], [0, 0, 0]);
    m.add('#f9fdff', cap, [x, h * 0.81, z], [0, 0, 0]);
  }
  for (let i = -7; i <= 7; i++) {
    const h = 15 + 4 * Math.sin(i * 3.9) + 7 * Math.exp(-i * i * 0.25);
    peak(i * 46 - 9, -272, h, 39, '#8daed6');
  }
  peak(-66, -236, 17, 26, '#929ddd');
  peak(-30, -250, 23, 32, '#739dd1');
  peak(12, -239, 20, 24, '#689cc9');
  peak(52, -249, 18, 30, '#7db1d4');
  // Low rolling foothills beyond the playable park, lavender towards Dromenland.
  for (let i = -10; i <= 10; i++) {
    const x = i * 31;
    const tint = x < -80 ? '#be9fe3' : x > 80 ? '#74c7b9' : '#96d4ea';
    m.oval(tint, [x, -2, -219 + 4 * Math.sin(i)], [34, 10 + 3 * Math.cos(i * 2.7), 25], undefined, 12);
  }
  for (let i = -4; i <= 4; i++) {
    const x = i * 15;
    for (let j = 0; j < 3; j++) {
      const h = 8 + 4 * Math.cos(x + j * 1.5);
      const at = x + j * 4, depth = -199 + 3 * Math.sin(j + x);
      m.oval('#599faa',[at,h*.24,depth],[h*.36,h*.51,h*.36],undefined,8);
      m.oval('#8ac7c9',[at,h*.57,depth],[h*.27,h*.42,h*.27],undefined,8);
    }
  }
  return m.finish();
}

function landmarks() {
  const m = new Model();
  const fair = zone(-8);
  const x = fair.x + centers.wheel[0],
    z = fair.z + centers.wheel[1],
    y = wheelRadius + 0.45;
  for (const d of [-1, 1]) m.rod('#0a9db7', [x, y, z - 1.62], [x + d * 4.25, 0.25, z - 2.4], 0.37);
  for (const r of [wheelRadius, wheelRadius * 0.52]) m.add(cream, new T.TorusGeometry(r, 0.19, 5, 40), [x, y, z - 1.52], [0, 0, 0]);
  for (let i = 0; i < gondolas; i++) {
    const a = (tau * i) / gondolas,
      px = x + wheelRadius * Math.sin(a),
      py = y - wheelRadius * Math.cos(a);
    const color = colours[i % colours.length];
    m.rod(color, [x, y, z - 1.52], [px, py, z - 1.52], 0.18);
    m.oval(color, [px, py, z], [1.15, 0.66, 0.85], undefined, 8);
    m.oval(cream, [px, py + 0.65, z], [0.93, 0.36, 0.71], undefined, 8);
  }
  m.oval('#ff5362', [x, y, z - 1.1], [1.62, 1.62, 0.49]);

  const bay = zone(-7);
  const beacon = (color: string, height: number, h: number, top: number, bottom: number) => {
    m.add(color, new T.CylinderGeometry(top, bottom, h, 12), [bay.x + 40.5, height + h * 0.5, bay.z - 26.8], [0, 0, 0]);
  };
  for (let i = 0; i < 5; i++) beacon(i % 2 ? cream : '#fa5154', i * 2, 2, 3.05 - 0.27 * i, 3.32 - 0.27 * i);
  beacon('#254c74', 10, 0.55, 2.52, 2.52);
  beacon('#ffe673', 10.55, 2, 1.6, 1.6);
  beacon('#f74b50', 12.55, 1.7, 0.1, 2.45);

  const dino = zone(-4),
    vx = dino.x + 30,
    vz = dino.z - 31;
  m.add('#986051', new T.CylinderGeometry(2.4, 6.36, 6.43, 12), [vx, 3.215, vz], [0, 0, 0]);
  m.oval('#ff8545', [vx, 6.36, vz], [2.56, 0.54, 2.56]);
  m.oval('#ffd266', [vx, 6.66, vz], [2.25, 0.285, 2.25]);

  const dream = zone(-2);
  m.box('#ffcaea', [dream.x - 34, 8, dream.z - 39], [12, 4, 8]);
  m.oval('#fff6ff', [dream.x - 34, 4.8, dream.z - 37], [10, 1.3, 10]);
  rainbow.forEach((color, i) =>
    m.box(color, [dream.x + ramp[0] + i - 2.5, ramp[1], dream.z + ramp[2]], [1, 0.32, 20], 0, [slope, 0, 0])
  );
  for (const [dx, dz, h] of towers) {
    m.add(cream, new T.CylinderGeometry(1.5, 1.8, h, 10), [dream.x + dx, 6 + h / 2, dream.z + dz], [0, 0, 0]);
    m.add('#9361dd', new T.ConeGeometry(2.15, 4, 10), [dream.x + dx, 8 + h, dream.z + dz], [0, 0, 0]);
    m.oval('#ffb842', [dream.x + dx, 10 + h, dream.z + dz], [0.45, 0.45, 0.45], undefined, 7);
  }
  return m.finish();
}

// View space is evaluated separately for each split-screen camera. Fade in
// silhouettes as local scenery disappears into fog, even for distant siblings.
const vertexShader = `
 uniform float horizon;
 uniform float night;
 varying vec3 tint;
 varying float opacity;
 void main(){
   vec4 p=modelViewMatrix*vec4(position,1.);
   float d=length(p.xyz);
   float light=.82+.18*dot(normal,normalize(vec3(-.6,.8,.4)));
   #ifdef LANDMARK
    opacity=smoothstep(horizon*.68,horizon,d);
    // Keep the silhouette just in front of its fog-coloured detailed twin.
    p.xyz*=1.-.065*opacity;
    float mist=.13+.46*smoothstep(46.,230.,d);
   #else
    opacity=1.;
    float mist=.12+.44*smoothstep(80.,390.,d)+.24*(1.-smoothstep(0.,15.,position.y));
   #endif
   tint=mix(color*light,vec3(.69,.88,1.),mist);
   tint=mix(tint,tint*vec3(.19,.16,.34),night);
   #ifndef LANDMARK
    // Let the moon appear above the far peaks. Keep nearer silhouettes
    // registered with their full-size counterparts in every camera.
    p.y-=.107*night*d*smoothstep(42.,105.,d);
   #endif
   gl_Position=projectionMatrix*p;
   // These two silhouettes are the only landscape beyond local fog.
   // Preserve depth order behind the mist. A constant clamped depth
   // made distant hills and their trees cut triangles out of each other.
   gl_Position.z=min(gl_Position.z,gl_Position.w-.028);
 }
`;
const fragmentShader = `
 varying vec3 tint;
 varying float opacity;
 void main(){
  if(opacity<.002) discard;
  gl_FragColor=vec4(tint,opacity);
  #include <colorspace_fragment>
 }
`;
const distant = { LANDMARK: 1 };
export function Panorama({ anchor }: { anchor: number }) {
  const origin = zone(anchor);
  const scenery = useMemo(ridges, []);
  const sights = useMemo(landmarks, []);
  const horizon = parkView[useSettings(effectiveQuality)].horizon;
  const uniforms = useMemo(() => ({ horizon: { value: horizon }, night: { value: 0 } }), [horizon]);
  useGameFrame(() => { uniforms.night.value = nightLight.level; });
  useEffect(
    () => () => {
      scenery.dispose();
      sights.dispose();
    },
    [scenery, sights]
  );
  return (
    <group position={[-origin.x, 0, -origin.z]}>
      <mesh frustumCulled={false} geometry={scenery}>
        <shaderMaterial uniforms={uniforms} vertexColors fog={false} vertexShader={vertexShader} fragmentShader={fragmentShader} />
      </mesh>
      <mesh frustumCulled={false} geometry={sights}>
        <shaderMaterial
          vertexColors
          fog={false}
          transparent
          defines={distant}
          uniforms={uniforms}
          vertexShader={vertexShader}
          fragmentShader={fragmentShader}
        />
      </mesh>
    </group>
  );
}
