import { useEffect, useRef } from 'react';
import * as T from 'three';
import { useGameFrame } from '../clock';
import { hintLayer } from '../views';
import { Model } from '../village/market-models';
import type { Course } from './courses';
import { star } from './fair-art';
import { spottedDino, stripedChick } from './lost-animal-art';
import { finaleSeconds, type newRound } from './sprint-play';
import type { Toys } from './sprint-toys';

type Round = ReturnType<typeof newRound>;
type Props = {
  course: Course;
  slot: number;
  toys: Toys;
  show: () => { round: Round; elapsed: number } | null;
};
type Paint = (t: number, round: Round) => void;
type Mesh = (geometry: T.BufferGeometry, glowing?: boolean) => T.Mesh;
const tau = Math.PI * 2;
const ease = T.MathUtils.smoothstep;
const sides = [-1, 1];

function sculpt(draw: (m: Model) => void) {
  const m = new Model();
  draw(m);
  return m.finish();
}

// Each side has its own footlight. Match the singer that actually played
// the note, including two consecutive notes of the same colour.
function concert(mesh: Mesh): Paint {
  // The crossing is on a low ramp. Set the speakers on the ground
  // beside it and outside the row of eight performers.
  const stand = 4.52;
  const stage = sculpt(m => {
    for (const d of sides) {
      m.box('#4c366f', [d * stand, -.07, 0], [.98, .61, .95], .14);
      m.oval(d < 0 ? '#3be6ff' : '#ff79ae', [d * stand, .24, 0], [.46, .22, .46]);
    }
  });
  mesh(stage);
  const notes = sides.map(d => {
    const color = d < 0 ? '#28deff' : '#ff568b';
    const note = mesh(sculpt(m => {
      m.oval(color, [-.13, 0, 0], [.31, .2, .19], [0, 0, .28]);
      m.rod(color, [.1, 0, 0], [.1, .95, 0], .074);
      m.oval(color, [.27, .79, 0], [.26, .12, .09], [0, 0, -.62]);
      m.oval('#fffdea', [-.22, .06, .16], [.09, .04, .035]);
    }), true);
    const light = mesh(sculpt(m => {
      for (let i = 0; i < 4; i++) m.oval(i === 3 ? '#fffdeb' : color, [0, .26 * i, 0], [.1, .1, .1]);
    }), true);
    return { d, note, light };
  });
  let beat = 0, since = 0;
  return (t, round) => {
    if (beat !== round.replay) {
      beat = round.replay;
      since = t;
    }
    notes.forEach(({ d, note, light }, i) => {
      const singing = beat && round.picks[beat - 1] === i;
      const rise = singing ? 1 - ease(t - since, 0, .55) : 0;
      note.position.set(d * (stand + .25 * Math.sin(t * 3)), 1.87 + .67 * rise + .16 * Math.sin(t * 4 + d), 0);
      note.rotation.z = d * .28 * Math.sin(t * 5);
      note.scale.setScalar(.85 + rise * .57);
      light.position.set(d * stand, .49, 0);
      light.rotation.z = .24 * Math.sin(t * 3);
      light.scale.setScalar(.88 + rise * .48);
    });
  };
}

function family(mesh: Mesh, farm: boolean): Paint {
  const animal = farm ? stripedChick(true) : spottedDino();
  const heart = sculpt(m => {
    for (const d of sides) m.oval('#ff477c', [d * .12, 0, 0], [.19, .32, .14], [0, 0, -d * .63]);
    m.oval('#fff6de', [-.19, .13, .12], [.063, .038, .034]);
  });
  if (farm) {
    const nest = mesh(sculpt(m => {
      m.oval('#ffc453', [0, .13, 0], [1.32, .16, 1.12]);
      for (let i = 0; i < 16; i++) {
        const a = i * tau / 16;
        m.oval(i % 2 ? '#f1943e' : '#ce672b', [1.12 * Math.sin(a), .22, .97 * Math.cos(a)], [.44, .14, .14], [0, a, .19]);
      }
    }));
    nest.position.set(2.4, 0, -1);
  }
  const dancers = (farm ? [1] : sides).map(d => ({ d, pet: mesh(animal), love: mesh(heart, true) }));
  return t => dancers.forEach(({ d, pet, love }) => {
    const x = farm ? 2.4 : 1.87 * d;
    const y = farm ? .22 : .02;
    const phase = t * 5 + d;
    pet.position.set(x, y + .44 * Math.max(0, Math.sin(phase)), farm ? -1 : .1);
    pet.scale.setScalar(farm ? 1.24 : .93);
    pet.rotation.set(0, -.49 * d + .21 * Math.sin(phase), .14 * Math.sin(phase));
    const u = (t * .74 + .15 * d + 1) % 1;
    love.position.set(x + .31 * Math.sin(phase), 2.23 + u * 1.55, 0);
    love.scale.setScalar(1.46 * Math.sin(u * Math.PI));
  });
}

function charge(mesh: Mesh): Paint {
  // The robot built from the player's own blocks lands on this charger.
  const dock = mesh(sculpt(m => {
    m.add('#514278', new T.CylinderGeometry(1.21, 1.33, .11, 24), [0, .05, 0], [0, 0, 0]);
    for (let i = 0; i < 12; i++) {
      const a = i * tau / 12;
      m.box(i % 2 ? '#ffda49' : '#44ffeb', [1.14 * Math.sin(a), .13, 1.14 * Math.cos(a)], [.39, .07, .13], 0, [0, a, 0]);
    }
  }));
  dock.position.x = 2;
  const bolt = sculpt(m => {
    m.rod('#ffdc3b', [.22, .51, 0], [-.17, 0, 0], .1);
    m.rod('#fff290', [-.17, 0, 0], [.12, 0, 0], .1);
    m.rod('#ffdc3b', [.12, 0, 0], [-.17, -.51, 0], .1);
  });
  const sparks = sides.map(() => mesh(bolt, true));
  return t => {
    dock.rotation.y = t * 2;
    sparks.forEach((s, i) => {
      const u = (t * .83 + i * .5) % 1;
      s.position.set(2 + sides[i] * 1.31 * Math.sin(u * Math.PI), .27 + 3.36 * u, -.25);
      s.scale.setScalar(1.15 * Math.sin(Math.PI * u));
      s.rotation.z = sides[i] * .32;
    });
  };
}

function strike(mesh: Mesh, toys: Toys): Paint {
  // A miniature ice lane on the near side of the chairlift. Keep the
  // rolling ball in front of the poles so the whole strike is visible.
  const lane = mesh(sculpt(m => {
    m.box('#63d4ff', [0, -.2, 0], [7, .4, 1.57], .15);
    for (const d of sides) m.box('#f3feff', [0, -.02, d * .72], [7, .14, .16], .07);
  }));
  lane.position.set(3.1, -.51, 2.56);
  const pins = Array.from({ length: 4 }, () => mesh(toys.target));
  const ball = mesh(toys.extra);
  return t => {
    const time = t % (finaleSeconds / 2);
    const roll = ease(time, .2, 1.65);
    ball.position.set(.1 + roll * 6, .08, 2.7);
    ball.rotation.z = -roll * 10;
    ball.scale.setScalar(.59 * ease(time, 0, .22) * (1 - ease(time, 1.49, 1.72)));
    pins.forEach((pin, i) => {
      const x = 3.1 + (i - 1.5) * 1.09;
      const u = T.MathUtils.clamp((time - .46 - .19 * i) / .86, 0, 1);
      const fly = Math.sin(Math.PI * u);
      pin.position.set(x + .53 * fly, -.51 + fly * (1.66 + (i % 2) * .69), 2.52);
      pin.scale.setScalar(.81);
      pin.rotation.z = -tau * u + .15 * Math.sin(7 * t + i);
    });
  };
}

function rainbow(mesh: Mesh, toys: Toys): Paint {
  // The real lamp sweeps above the balcony. Two shells raise a rainbow
  // behind the child, where it stays visible even on the close camera.
  const arc = mesh(sculpt(m => {
    ['#fa5881', '#ffac35', '#fff56b', '#44f2c8', '#4bbaff', '#ad83ff'].forEach((color, i) =>
      m.add(color, new T.TorusGeometry(3.47 - i * .145, .087, 6, 32, Math.PI), [0, 0, 0], [0, 0, 0]));
  }), true);
  arc.position.set(0, .46, -.88);
  const shells = sides.map(() => mesh(toys.target));
  return t => {
    arc.scale.y = ease(t, .14, 1.18) * (.93 + .04 * Math.sin(t * 3));
    shells.forEach((shell, i) => {
      shell.position.set(sides[i] * 3.1, .17 + .32 * Math.abs(Math.sin(t * 4)), -.88);
      shell.rotation.z = .27 * Math.sin(t * 4 + i);
    });
  };
}

function constellation(mesh: Mesh): Paint {
  const points = [[-3.45, 1.43], [-2.46, 2.58], [-1.52, 1.97], [0, 3.24], [1.52, 1.97], [2.46, 2.58], [3.45, 1.43]];
  const twinkle = sculpt(m => star(m, 0, 0, 0, .41));
  const stars = points.map(() => mesh(twinkle, true));
  const joins = mesh(sculpt(m => {
    points.slice(1).forEach(([x, y], i) => m.rod('#fff2ae', [points[i][0], points[i][1], 0], [x, y, 0], .046));
  }), true);
  joins.position.z = -1.19;
  return (t, round) => {
    joins.visible = t > 1.58;
    stars.forEach((s, i) => {
      const [x, y] = points[i];
      s.position.set(x, y, -1.11);
      s.rotation.z = .3 * Math.sin(t * 3 + i);
      const size = round.picks.includes(i + 1) ? 1.36 : .82;
      s.scale.setScalar(ease(t - i * .21, 0, .32) * size * (1 + .14 * Math.sin(t * 5 + i)));
    });
  };
}

function prepare(group: T.Group, { course, slot, toys }: Props) {
  const lit = new T.MeshLambertMaterial({ vertexColors: true });
  const glow = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  const owned = new Set<T.BufferGeometry>();
  const mesh: Mesh = (geometry, glowing) => {
    if (geometry !== toys.target && geometry !== toys.extra) owned.add(geometry);
    const part = new T.Mesh(geometry, glowing ? glow : lit);
    part.layers.set(hintLayer(slot));
    group.add(part);
    return part;
  };
  function build(): Paint {
    switch (course.game) {
      case 'choir': return concert(mesh);
      case 'flock': return family(mesh, true);
      case 'hatch': return family(mesh, false);
      case 'robot': return charge(mesh);
      case 'bowling': return strike(mesh, toys);
      case 'tide': return rainbow(mesh, toys);
      case 'comets': return constellation(mesh);
    }
  }
  return {
    paint: build(),
    dispose() {
      group.clear();
      owned.forEach(g => g.dispose());
      lit.dispose();
      glow.dispose();
    }
  };
}

export function SprintFinale(props: Props) {
  const { course, slot, toys, show } = props;
  const [x, y, z] = course.points[course.points.length - 1];
  const root = useRef<T.Group>(null);
  const stage = useRef<ReturnType<typeof prepare> | null>(null);
  useEffect(() => () => {
    stage.current?.dispose();
    stage.current = null;
  }, [course, slot, toys]);
  useGameFrame(() => {
    const group = root.current;
    if (!group) return;
    const state = show();
    group.visible = !!state;
    if (!state) return;
    // No geometry or materials until this player actually finishes.
    const scene = stage.current ??= prepare(group, props);
    scene.paint(state.elapsed, state.round);
    group.scale.setScalar(ease(state.elapsed, 0, .32) * (1 - ease(state.elapsed, finaleSeconds - .54, finaleSeconds)));
  });
  return <group name={'Sprint finale ' + slot} ref={root} position={[x, y - .65, z]} visible={false} />;
}
