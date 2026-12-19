import { useMemo } from 'react';
import { Vector4, type MeshLambertMaterial } from 'three';
import { useGameFrame } from '../clock';
import { players } from '../runtime';
import { useWorldOffset } from '../worldspace';

// Cut a small sightline only where a surface actually hides an animal.
// The current view matrix also works for split-screen and portal cameras.
// Keeping opaque depth writes avoids sorting the entire net through the deck.
export function useForestSight() {
  const offset = useWorldOffset();
  const eyes = useMemo(() => Array.from({ length: 4 }, () => new Vector4(0, 0, 0, 0)), []);
  useGameFrame(() => {
    let count = 0;
    for (const p of players.values()) {
      if (p.asleep || count === eyes.length) continue;
      const { x, y, z } = p.position;
      eyes[count++].set(x + offset.x, y + 0.18 * p.size, z + offset.z, Math.max(1.15, p.size * 1.15));
    }
    while (count < eyes.length) eyes[count++].w = 0;
  });
  return useMemo<MeshLambertMaterial['onBeforeCompile']>(() => shader => {
    shader.uniforms.forestPlayers = { value: eyes };
    shader.fragmentShader = 'uniform vec4 forestPlayers[4];\n' + shader.fragmentShader.replace(
      '#include <clipping_planes_fragment>',
      `#include <clipping_planes_fragment>
      for (int i = 0; i < 4; ++i) {
        vec4 pet = forestPlayers[i];
        if (pet.w <= 0.0) break;
        vec3 center = -(viewMatrix * vec4(pet.xyz, 1.0)).xyz;
        if (center.z <= vViewPosition.z + 0.55) continue;
        // Never cut away the floor supporting this animal.
        if (dot(center - vViewPosition, viewMatrix[1].xyz) < -0.35) continue;
        vec2 delta = vViewPosition.xy * (center.z / max(vViewPosition.z, 0.01)) - center.xy;
        float radius = length(delta) / pet.w;
        if (radius < 1.35) {
          float grain = fract(52.982 * fract(dot(gl_FragCoord.xy, vec2(0.06711, 0.00584))));
          if (grain >= smoothstep(0.92, 1.35, radius)) discard;
        }
      }`
    );
  }, [eyes]);
}
