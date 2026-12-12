import * as T from 'three';
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';

// The solo picker uses the real park as a soft backdrop. Render it small, then
// draw the chosen animal at full resolution. Multiplayer always keeps the normal view.
export const PORTRAIT_LAYER = 25;
export const closeup = { subject: null as T.Group | null };
const backdrop = new T.WebGLRenderTarget(1, 1);
const material = new T.ShaderMaterial({
  uniforms: { image: { value: backdrop.texture }, pixel: { value: new T.Vector2() } },
  depthTest: false,
  depthWrite: false,
  vertexShader: `
    varying vec2 coord;
    void main(){coord=uv; gl_Position=vec4(position.xy,0.,1.);}
  `,
  fragmentShader: `
    uniform sampler2D image;
    uniform vec2 pixel;
    varying vec2 coord;
    void main(){
      vec3 sum=vec3(0.);
      for(int x=-2;x<=2;x++) for(int y=-2;y<=2;y++){
        vec2 d=vec2(float(x),float(y));
        sum+=texture2D(image,coord+pixel*d*1.35).rgb*(3.-abs(d.x))*(3.-abs(d.y));
      }
      vec3 bg=sum/81.;
      float edge=smoothstep(.15,.71,length(coord-.5));
      gl_FragColor=vec4(mix(bg,vec3(.11,.35,.53),.08+edge*.28),1.);
      #include <colorspace_fragment>
    }
  `
});
const quad = new FullScreenQuad(material);
const size = new T.Vector2();

export function renderCloseup(gl: T.WebGLRenderer, scene: T.Scene, cam: T.Camera, subject: T.Group) {
  const mask = cam.layers.mask;
  const auto = gl.autoClear;
  const target = gl.getRenderTarget();
  gl.getSize(size);
  const factor = 200 / Math.max(1, size.y);
  backdrop.setSize(Math.max(1, Math.round(size.x * factor)), 200);
  material.uniforms.pixel.value.set(1 / backdrop.width, 1 / backdrop.height);
  try {
    gl.setRenderTarget(backdrop);
    subject.visible = false;
    gl.render(scene, cam);
    subject.visible = true;
    gl.setRenderTarget(target);
    quad.render(gl);
    gl.autoClear = false;
    cam.layers.set(PORTRAIT_LAYER);
    gl.render(scene, cam);
  } finally {
    subject.visible = true;
    gl.setRenderTarget(target);
    gl.autoClear = auto;
    cam.layers.mask = mask;
  }
}
