import { useMemo, useEffect } from 'react';
import { CanvasTexture, SRGBColorSpace } from 'three';

// A flush return tile at the actual hold-to-go-home position. Crossing it
// on the coast path must not take the player through a miniature building.
function homeTile() {
  const tile = document.createElement('canvas');
  tile.width = tile.height = 384;
  const c = tile.getContext('2d')!;
  c.translate(192, 192);
  const circle = (x: number, y: number, r: number, color: string) => {
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fillStyle = color;
    c.fill();
  };
  const navy = '#265363',
    cream = '#fff3c9';
  circle(0, 0, 191, navy);
  circle(0, 0, 184, cream);
  circle(0, 0, 172, '#1ca3aa');
  circle(0, 0, 151, '#27c4c0');
  for (let i = 0; i < 16; i++) {
    const a = (2 * Math.PI * i) / 16;
    circle(161 * Math.cos(a), 161 * Math.sin(a), 5, cream);
  }
  c.lineJoin = c.lineCap = 'round';
  c.beginPath();
  c.moveTo(-81, -25);
  c.lineTo(0, -95);
  c.lineTo(81, -25);
  c.lineTo(81, 88);
  c.lineTo(-81, 88);
  c.closePath();
  c.strokeStyle = navy;
  c.lineWidth = 16;
  c.stroke();
  c.fillStyle = cream;
  c.fill();
  c.beginPath();
  c.moveTo(-106, -10);
  c.lineTo(0, -106);
  c.lineTo(106, -10);
  c.lineWidth = 44;
  c.stroke();
  c.strokeStyle = '#ff5948';
  c.lineWidth = 28;
  c.stroke();
  c.beginPath();
  c.arc(0, 40, 36, Math.PI, 0);
  c.lineTo(36, 93);
  c.lineTo(-36, 93);
  c.fillStyle = navy;
  c.fill();
  circle(18, 58, 7, '#ffcb46');
  circle(0, -37, 14, '#ff7755');
  const map = new CanvasTexture(tile);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

export function LandFrame() {
  const map = useMemo(homeTile, []);
  useEffect(() => () => map.dispose(), [map]);
  return (
    <mesh rotation-x={-Math.PI / 2} position={[0, 0.034, 16]} receiveShadow>
      <planeGeometry args={[4.2, 4.2]} />
      <meshLambertMaterial map={map} alphaTest={0.5} />
    </mesh>
  );
}
