import {useRef, useLayoutEffect, type ReactNode} from 'react';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';

// Models passed as geometry props aren't owned by the renderer. Release their
// GPU buffers before React detaches the descendants. A second player's region
// or a player model may still be using a shared geometry.
export function DistrictModels({ children, name, x, z }: { children: ReactNode; name: string; x: number; z: number }) {
  const group = useRef<THREE.Group>(null);
  const scene = useThree(s => s.scene);
  useLayoutEffect(() => {
    const root = group.current!;
    return () => {
      const owned = new Set<THREE.BufferGeometry>();
      root.traverse(node => {
        if (node instanceof THREE.Mesh) owned.add(node.geometry);
      });
      const preserve = (node: THREE.Object3D) => {
        if (node === root) return;
        if (node instanceof THREE.Mesh) owned.delete(node.geometry);
        for (const child of node.children) preserve(child);
      };
      preserve(scene);
      for (const geometry of owned) geometry.dispose();
    };
  }, [scene]);
  return <group ref={group} position={[x, 0, z]} name={name}>{children}</group>;
}
