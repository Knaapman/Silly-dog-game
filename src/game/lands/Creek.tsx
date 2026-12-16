import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import * as T from 'three';
import { gameClock, useGameFrame } from '../clock';
import { effectiveQuality } from '../settings';
import { zone } from '../worldspace';
import { creek, riverZ } from './park-plan';

// Shared water ribbon. The direction, wave crests and current run along
// the actual bends of the river rather than across the screen.
function ribbon() {
  const g = new T.PlaneGeometry(408, 6.45, creek.length - 1, 1);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const [x, z] = creek[i % creek.length];
    pos.setXYZ(i, x, -0.018, z - pos.getY(i));
  }
  g.computeBoundingSphere();
  return g;
}
function water() {
  return new T.ShaderMaterial({
    uniforms: { clock: { value: 0 }, picture: { value: null }, shine: { value: 0 }, reflect: { value: new T.Matrix4() } },
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    vertexShader: `
    varying vec2 uv0;varying vec4 ref;
    uniform mat4 reflect;
    void main(){
       uv0=uv;
       vec4 w=modelMatrix*vec4(position,1.);
       ref=reflect*w;
       gl_Position=projectionMatrix*viewMatrix*w;
    }`,
    fragmentShader: `
   varying vec2 uv0;varying vec4 ref;
   uniform sampler2D picture;uniform float clock,shine;
   void main(){
     float x=uv0.x*408.,y=uv0.y;
     float rip=sin(y*35.+2.5*sin(x-clock)+clock*3.);
     float trail=sin(x*4.6-clock*3.1+y*11.);
     float edge=smoothstep(.35,.5,abs(y-.5));
     float flash=smoothstep(1.63,1.98,trail+rip);
     vec2 st=(ref.xy/max(ref.w,.001))*.5+.5+vec2(trail*.003,rip*.008);
     float show=shine*step(0.,ref.w)*step(.0,min(st.x,st.y))*step(max(st.x,st.y),1.);
     vec3 blue=mix(vec3(.035,.49,.66),vec3(.31,.9,.81),edge);
     vec3 c=mix(blue,texture2D(picture,clamp(st,0.,1.)).rgb,.61*show);
     c+=vec3(.72,.91,.88)*flash + vec3(.08,.16,.19)*(.56+.44*rip);
     gl_FragColor=vec4(c,(1.-edge)*(.32+.45*show+flash*.33));
     #include <colorspace_fragment>
   }`
  });
}
type Surface = {
  sheet: T.Mesh;
  mat: T.ShaderMaterial;
  ox: number;
  oz: number;
  cam: T.PerspectiveCamera;
  target?: T.WebGLRenderTarget;
  last: number;
};
let river: Surface | null = null;
const ray = new T.Vector3();

// A real reflected view on Ultra. Skip it in split-screen, during portal
// updates and far from the river. No recursive onBeforeRender hooks.
export function reflectRiver(gl: T.WebGLRenderer, scene: T.Scene, cam: T.Camera, canRender: boolean) {
  const r = river;
  if (!r) return;
  const u = r.mat.uniforms;
  const d = Math.abs(cam.position.z + r.oz - 11 - riverZ(cam.position.x + r.ox));
  if (!(cam instanceof T.PerspectiveCamera) || !canRender || effectiveQuality() !== 'ultra' || d > 22) {
    u.shine.value = 0;
    return;
  }
  if (gameClock.time - r.last < 0.09) return;
  const mirror = r.cam;
  cam.getWorldDirection(ray);
  ray.y *= -1;
  mirror.position.copy(cam.position);
  mirror.position.y *= -1;
  mirror.up.set(0, -1, 0);
  mirror.lookAt(ray.add(mirror.position));
  mirror.aspect = cam.aspect;
  mirror.fov = cam.fov;
  mirror.updateProjectionMatrix();
  mirror.updateMatrixWorld();
  if (!r.target) r.target = new T.WebGLRenderTarget(448, 256, { generateMipmaps: false });
  const old = gl.getRenderTarget(),
    shadows = gl.shadowMap.autoUpdate;
  try {
    r.sheet.visible = false;
    gl.shadowMap.autoUpdate = false;
    gl.setRenderTarget(r.target);
    gl.render(scene, mirror);
    u.reflect.value.multiplyMatrices(mirror.projectionMatrix, mirror.matrixWorldInverse);
    u.picture.value = r.target.texture;
    u.shine.value = 1 - T.MathUtils.smoothstep(d, 16, 22);
    r.last = gameClock.time;
  } finally {
    r.sheet.visible = true;
    gl.shadowMap.autoUpdate = shadows;
    gl.setRenderTarget(old);
  }
}
export function Creek({ anchor }: { anchor: number }) {
  const sheet = useRef<T.Mesh>(null),
    a = zone(anchor);
  const mat = useMemo(water, []),
    geo = useMemo(ribbon, []);
  useLayoutEffect(() => {
    const r: Surface = {
      sheet: sheet.current!,
      ox: a.x,
      oz: a.z,
      mat,
      cam: new T.PerspectiveCamera(57, 1.6, 0.15, 62),
      last: -Infinity
    };
    river = r;
    return () => {
      river = null;
      mat.uniforms.picture.value = null;
      r.target?.dispose();
    };
  }, [a, mat]);
  useEffect(
    () => () => {
      mat.dispose();
      geo.dispose();
    },
    [mat, geo]
  );
  useGameFrame(() => {
    mat.uniforms.clock.value = gameClock.time;
  });
  return <mesh ref={sheet} position={[-a.x, 0, -a.z]} geometry={geo} material={mat} />;
}
