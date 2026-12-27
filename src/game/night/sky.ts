// The park camera looks down over a narrow strip of sky. Keep the moon
// near that horizon. Directions, not pixels, keep it round in each view.
export const skyFragment = `
  uniform vec3 top;
  uniform vec3 bottom;
  uniform float darkness;
  uniform float moon;
  uniform float age;
  varying vec3 vPos;
  float randomCell(vec2 p) {
    vec3 n = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
    n += dot(n, n.yzx + 33.33);
    return fract((n.x+n.y) * n.z);
  }
  void main() {
    vec3 ray = normalize(vPos);
    vec3 col = mix(bottom, top, clamp(ray.y * 1.6 + 0.1, 0., 1.));
    if (darkness > .001) {
      vec2 uv = vec2(atan(ray.x,-ray.z), ray.y);
      col = mix(col, top, darkness * smoothstep(-.17, .01, ray.y));
      vec2 tile = uv * 24.;
      vec2 cell = floor(tile);
      float n = randomCell(cell);
      vec2 v = abs(fract(tile) - .18 - .64 * vec2(n, randomCell(cell+3.1)));
      float blink = .8 + .2 * sin(age * 1.7 + n * 79.);
      float point = 1. - smoothstep(.016, .044 + n * .07, length(v));
      float glint = max(0., 1. - (min(v.x,v.y) * 22. + max(v.x,v.y)*4.));
      col += darkness * step(.26, n) * (point + step(.86,n)*glint) * blink * vec3(1.,.92,.76);
      vec2 m = uv - vec2(.65 * moon - .71, -.085 + .04 * sin(moon*3.14159));
      float r = length(m);
      col += darkness * exp(-r*22.) * vec3(.51,.28,.14);
      float crescent = (1. - smoothstep(.034, .037, r)) * smoothstep(.028,.031,length(m-vec2(.014,.012)));
      col = mix(col, vec3(1.,.94,.64), darkness * crescent);
    }
    gl_FragColor = vec4(col,1.);
  }
`;
