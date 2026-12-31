import { ParkCampaign } from './campaign/ParkCampaign';
import { Festival as ParkFestival } from './festival/Festival';
import { Expansions } from './expansion/Expansions';
import {MarketSquare} from './play/MarketSquare';
import { ParkEventDirector } from './play/ParkEvents';
import { StoryQuests } from './quests/StoryQuests';
import { ParkWeather, parkSun } from './weather/ParkWeather';
import { NightPark } from './night/NightPark';
import { DrawingFriends } from './drawing/DrawingFriends';
import { closeStudio, routeStudioInput, useStudio } from './play/studio';
import { faceScreen, studioGroups } from './play/studio-views';
import { endCinemaSession } from './cinema/library';
import { nightLight } from './night/daylight';
import { skyFragment } from './night/sky';
import {Stunts} from './play/Stunts';
import {PlaySessions} from './play/PlaySessions';
import {hiddenKids} from './play/hidden';
import {Reactions} from './play/Reactions';
import {Gardens} from './play/Gardens';
import { Clubhouse } from './play/Clubhouse';
import { Daycare } from './play/Daycare';
import { CompanionActions } from './play/CompanionActions';
import {WorldItems,type Pockets} from './play/WorldItems';
import { ParkSecrets } from './lands/ParkSecrets';
import { WhisperPass } from './lands/WhisperPass';
import { Creek } from './lands/Creek';
import { Portals } from './lands/Portals';
import { approach, cuts } from './lands/portal-views';
import { parkView } from './settings';
import { Sprint } from './lands/Sprint';
import { WorldContext,district,location,zone,zones,distanceToZone,type Zone } from './worldspace';
import { Greenways } from './lands/Greenways';
import { Wildwood } from './lands/Wildwood';
import { Panorama } from './lands/Panorama';
import { BeaconQuest } from './quests/BeaconQuest';
import { ChickQuest } from './quests/ChickQuest';
import { Footpaths } from './lands/Footpaths';
import {useState} from 'react';
import {DistrictModels} from './DistrictModels';
import { takeFlip } from './village/stunt';
import {themeFor} from './lands/themes';
import {LandFrame} from './lands/LandFrame';
import {Yard} from './yard/Yard';
import { Powers } from './village/Powers';
import { Friends } from './village/Friends';
import { Festival } from './village/Festival';
import { FireTruck } from './village/FireTruck';
import { PortraitGarden } from './village/PortraitGarden';
import {Surprises} from './village/Surprises';
import {Dinoland} from './lands/Dinoland';
import {Farmland} from './lands/Farmland';
import {Beachland} from './lands/Beachland';
import {Winterland} from './lands/Winterland';
import {Fairland} from './lands/Fairland';
import { Souvenir } from './village/Souvenir';
import { useBook } from './village/book';
import { Streets } from './village/Streets';
import { House } from './village/House';
import { HomeFriends } from './village/home-play';
import { Market } from './village/Market';
import { Playtime } from './village/Playtime';
import { Talents } from './village/Talents';
import { Dreamland } from './village/Dreamland';
import { Station, WishGate, PostCat, PawTrail } from './village/Station';
import { PORTRAIT_LAYER } from './player/closeup';
import { inAdventure, VILLAGE, YARD, useJourney } from './islands/journey';
import { Island } from './islands/Island';
import { Birds } from './world/Birds';
import { Landmarks } from './world/Landmarks';
import { Sleds, TubeRide } from './world/Rides';
import { Zipline } from './world/Zipline';
import { Cats } from './world/Cats';
import { useThree } from '@react-three/fiber';
import { Physics, useRapier } from '@react-three/rapier';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { getAudioState, playShutter, updateListener } from './audio';
import { GRAVITY } from './config';
import { emit } from './fx';
import { gameClock, useGameFrame, useSafeFrame } from './clock';
import { Contained, GraphicsWatch } from './Contained';
import { FrameLoop } from './FrameLoop';
import { FxRenderer } from './FxRenderer';
import { ReturnGate } from './village/return';
import { albumPressed, albumSource, getInput, inputTime, isSourceConnected, padIdOf, photoPressed, pollInputs } from './input';
import { PHOTO_SIZE, usePhotos } from './photo';
import { startMusic } from './music';
import { Player } from './player/Player';
import { camera as camState, keepAwake, physics, players, vehicleOf, vehicleMotion, props as runtimeProps, type PlayerRuntime } from './runtime';
import { blendWindow, clearWindow, EASE_TIME, startOpening, type Opening } from './view-transition';
import { WalkerPairs, cameraGroups, hintLayer, cameraFoci, JOIN_AFTER, JOIN_AT, layoutRects, lightRig, renderViews, seeAllHelp, seeOwnHelp, SPLIT_AT, useViews, views, type View } from './views';
import { zipline } from './world/Zipline';
import { effectiveQuality, QUALITY, useSettings } from './settings';
import { isPartyTime, isPaused, useGame } from './store';
import { systemOff, systemOn, TEST_MODE } from './testMode';
import { Beach } from './world/Beach';
import { Secrets } from './world/Secrets';
import { Finale } from './world/Finale';
import { Carnival } from './world/Carnival';
import { SkyCourse } from './world/SkyCourse';
import { BumperCars } from './world/BumperCars';
import type { Family } from './world/dino-care';
import { BabyDinos } from './world/Critters';
import { DinoPark } from './world/DinoPark';
import { Farm } from './world/Farm';
import { Forest } from './world/Forest';
import { Hints } from './world/Hints';
import { HotAirBalloon } from './world/HotAirBalloon';
import { Hub } from './world/Hub';
import { BubbleMachine } from './world/BubbleMachine';
import { HamsterBalls } from './world/HamsterBalls';
import { Fishing } from './world/Fishing';
import { LaunchPad } from './world/Launchers';
import { Playground } from './world/Playground';
import { Sports } from './world/Sports';
import { GoldenStars } from './world/Stars';
import { Treasures } from './world/Treasures';
import { Sky, Terrain } from './world/Terrain';
import { Balloons } from './world/Toys';
import { Train } from './world/Train';
import { Food } from './world/Food';
import { Poops } from './world/Poop';
import { Trees } from './world/Trees';
import { Winter } from './world/Winter';
import { ParkEvents, weather } from './world/Events';
import { StickerGuide } from './world/Guide';
import { Buddy } from './world/Buddy';
import { LAUNCH_PADS } from './layout';
import { randomStream } from './rng';

const random = randomStream('scene');

function SkyDome() {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        uniforms: {
          top: { value: new THREE.Color('#4aa8ff') },
          bottom: { value: new THREE.Color('#d6f1ff') },
          darkness: { value: 0 },
          moon: { value: 0 },
          age: { value: 0 }
        },
        vertexShader: `varying vec3 vPos; void main(){ vPos = normalize(position); gl_Position = projectionMatrix * vec4(mat3(viewMatrix)*position,1.0); gl_Position.z=gl_Position.w; }`,
        fragmentShader: skyFragment
      }),
    []
  );
  const sky=useMemo(()=>['#4aa8ff','#d6f1ff','#8484f8','#ffceb2','#c2eaff','#ffd7c5','#47478f','#a587d6','#695d9c'].map(x=>new THREE.Color(x)),[]);
  useSafeFrame(({scene}) => {
    const { dusk, level, moon } = nightLight;
    material.uniforms.top.value.copy(sky[0]).lerp(sky[2],dusk).lerp(sky[6],level);
    material.uniforms.bottom.value.copy(sky[1]).lerp(sky[3],dusk).lerp(sky[7],level);
    material.uniforms.darkness.value = level;
    material.uniforms.moon.value = moon;
    material.uniforms.age.value = gameClock.time;
    if(scene.fog && (useJourney.getState().island??0)<0)scene.fog.color.copy(sky[4]).lerp(sky[5],dusk).lerp(sky[8],level);
  });
  return (
    <mesh material={material} renderOrder={-1} frustumCulled={false}>
      <sphereGeometry args={[300, 24, 12]} />
    </mesh>
  );
}

function Lighting() {
  const sun = useRef<THREE.DirectionalLight>(null);
  const hemi = useRef<THREE.HemisphereLight>(null);
  const { scene } = useThree();
  const partyColor = useMemo(() => new THREE.Color(), []);
  const daylight = useMemo(()=>['#fff4dc','#ffbf86','#c9bcff','#c6d9ff','#a9b5ff','#b599cf'].map(x=>new THREE.Color(x)),[]);
  const baseSky = useMemo(() => new THREE.Color('#e8f6ff'), []);

  useEffect(() => {
    if (sun.current) scene.add(sun.current.target);
    lightRig.sun = sun.current;
    return () => {
      lightRig.sun = null;
    };
  }, [scene]);

  // Graphics level: sharper shadows over a wider area on a strong graphics card.
  const quality = QUALITY[useSettings(effectiveQuality)];
  useEffect(() => {
    const light = sun.current;
    if (!light) return;
    const { shadow } = light;
    const cam = shadow.camera;
    cam.left = cam.bottom = -quality.shadowExtent;
    cam.right = cam.top = quality.shadowExtent;
    cam.far = 60 + quality.shadowExtent;
    cam.updateProjectionMatrix();
    if (shadow.mapSize.x !== quality.shadowMap) {
      shadow.mapSize.set(quality.shadowMap, quality.shadowMap);
      // three only makes a new shadow texture when there is none
      shadow.map?.dispose();
      shadow.map = null;
    }
  }, [quality]);

  useSafeFrame(() => {
    const { dusk, level } = nightLight;
    baseSky.set('#e8f6ff').lerp(daylight[2],dusk*.68).lerp(daylight[4],level);
    if(sun.current) sun.current.color.copy(daylight[0]).lerp(daylight[1],dusk*.8).lerp(daylight[3],level);
    const f = camState.focus;
    if (sun.current) {
      sun.current.position.set(f.x + 14, f.y + 28, f.z + 12);
      sun.current.target.position.set(f.x, f.y, f.z);
      sun.current.target.updateMatrixWorld();
    }
    // a rain shower makes everything a bit greyer
    if (sun.current) sun.current.intensity = inAdventure() ? Math.max(1.25, (2.15 - .76 * level) * parkSun.intensity) : 2.3 * (1 - 0.5 * weather.rain);
    if (hemi.current) {
      hemi.current.intensity = inAdventure() ? 1.85 - .24 * level : 1.6 * (1 - 0.25 * weather.rain);
      if (inAdventure()) hemi.current.groundColor.set('#ffddcf').lerp(daylight[5],level);
      else hemi.current.groundColor.set('#6fae4f');
      if (isPartyTime()) {
        partyColor.setHSL((gameClock.time * 0.6) % 1, 0.8, 0.75);
        hemi.current.color.lerp(partyColor, 0.2);
      } else hemi.current.color.lerp(baseSky, 0.05);
    }
  });

  return (
    <>
      <hemisphereLight onUpdate={l=>l.layers.enable(PORTRAIT_LAYER)} ref={hemi} args={['#e8f6ff', '#6fae4f', 1.6]} />
      <directionalLight
        onUpdate={l=>l.layers.enable(PORTRAIT_LAYER)}
        ref={sun}
        castShadow
        intensity={2.3}
        color="#fff4dc"
        shadow-mapSize={[2048, 2048]}
        shadow-camera-near={1}
        shadow-bias={-0.0005}
        shadow-normalBias={0.03}
      />
    </>
  );
}

// A big launch can outrun both camera springs. Look ahead only while
// rising fast enough to clear the top of the frame on the trampoline.
function jumpLead(p: PlayerRuntime) {
  return Math.min(3.4, Math.max(0, p.velocity.y - 7) * 0.25);
}

// A wider lens leaves a strip of sky without losing sight of nearby landings.
function setFieldOfView(camera: THREE.Camera, fov: number, walking: boolean) {
  // Skip objects beyond the end of the fog for this viewport. Keep enough
  // room for the family when the shared camera pulls back or flies upwards.
  const far = walking ? Math.max(parkView[effectiveQuality()].horizon + 6, camera.position.y + 35) : 700;
  if (camera instanceof THREE.PerspectiveCamera && (Math.abs(camera.fov - fov) > 0.01 || Math.abs(camera.far - far) > 0.5)) {
    camera.far = far;
    camera.fov = fov;
    camera.updateProjectionMatrix();
  }
}

function motion(p: PlayerRuntime) {
  const vehicle = vehicleOf.get(p);
  return (vehicle && vehicleMotion.get(vehicle)) || p.velocity;
}
function travelSpeed(p: PlayerRuntime) {
  const v = motion(p);
  return Math.hypot(v.x, v.z);
}

// Counteract the lag from the two camera springs. Give the player space
// in the direction of travel without swinging the camera on a quick turn.
function leadWalkers(target: THREE.Vector3, group: PlayerRuntime[]) {
  let x = 0, z = 0;
  for (const p of group) {
    const v = motion(p);
    x += v.x;
    z += v.z;
  }
  const scale = Math.min(1 / group.length, 10 / Math.max(1, Math.hypot(x, z)));
  // Extend the view on long, fast runs. The speed-dependent extra
  // distance eases to zero when approaching a narrow landing.
  const cruising = THREE.MathUtils.smoothstep(Math.hypot(x,z)*scale,4,10);
  target.x += x * scale * (0.56 + cruising*.095);
  target.z += z * scale * (z > 0 ? 0.72 + cruising*.11 : 0.45 + cruising*.1);
}

/**
 * One shared camera that frames every player; when the children wander too far apart for that,
 * a camera each in split screen (see views.ts), joining up again when they come back together.
 */
function CameraRig() {
  const focus = useMemo(() => new THREE.Vector3(0, 0, 4), []);
  const desiredFocus = useMemo(() => new THREE.Vector3(), []);
  const desiredPos = useMemo(() => new THREE.Vector3(), []);
  const lookAt = useMemo(() => new THREE.Vector3(0, 0, 4), []);
  const choosing = useRef(0);
  const forwardView = useRef(1.65);
  type Pane = View & { eye: THREE.Vector3; opening?: Opening };
  const viewOf = useMemo(() => new Map<number, Pane>(), []);
  const pairs = useMemo(() => new WalkerPairs(), []);
  const splitFor = useRef(0);
  const merging = useRef(0);
  /** How long (s) the children have been close enough to join up again, with nobody flying. */
  const joinFor = useRef(0);
  const cameraVisit = useRef(useJourney.getState().visitId);
  const tmp = useMemo(() => ({ kid: new THREE.Vector3(), pos: new THREE.Vector3() }), []);

  /** How far apart the children (not the buddy, not anyone napping) are, as the camera sees it. */
  const kidSpread = (kids: PlayerRuntime[]) => {
    tmp.kid.set(0, 0, 0);
    kids.forEach((p) => tmp.kid.add(p.position));
    tmp.kid.divideScalar(Math.max(1, kids.length));
    let spread = 0;
    kids.forEach((p) => {
      spread = Math.max(spread, Math.abs(p.position.x - tmp.kid.x) * 0.85, Math.abs(p.position.z - tmp.kid.z) * 1.35, Math.abs(p.position.y - tmp.kid.y) * 0.9);
    });
    return 13 + spread * 1.4;
  };

  /** Split (or keep split) with a view for each child, or join back up. */
  const updateSplit = (camera: THREE.Camera, width: number, height: number, dt: number) => {
    const kids = [...players.values()].filter((p) => !p.bot && !p.asleep && !hiddenKids.has(p)).sort((a, b) => a.slot - b.slot);
    const reach = kids.length >= 2 ? kidSpread(kids) : 0;
    const game = useGame.getState();
    const reader = kids.find(k => k.slot === game.mapSlot);
    const studio = useStudio.getState();
    const occupied = studio.editing.length || studio.watching.length;
    const apart = views.split ? reach > JOIN_AT : reach > SPLIT_AT;
    const passing = kids.some(p => (p.isLaunched() && !vehicleOf.has(p)) || zipline.riders().includes(p.slot));
    const ui = useViews.getState();
    // Give a short detour time to turn back. A portal or a long jump needs
    // its camera immediately, before the destination is out of sight.
    splitFor.current = apart && !views.split ? splitFor.current + dt : 0;
    joinFor.current = views.split && !reader && !occupied && !apart && !passing ? joinFor.current + dt : 0;
    const splitNow = reach > SPLIT_AT + 4 || splitFor.current >= .18 || (apart && cuts.size > 0);
    const want = useSettings.getState().split && kids.length >= 2 && !(TEST_MODE && camState.override) &&
      (views.split ? joinFor.current < JOIN_AFTER : splitNow);
    // A half-width view on a phone has far less room for two walkers.
    const maxSpan = Math.min(8, Math.max(0, 9 * width / Math.max(1, height) * useSettings.getState().zoom - 2));
    // Everyone travels together. Drop the old split immediately, even when
    // the usual delay for crossing paths on foot hasn't elapsed.
    const visit = useJourney.getState().visitId;
    const arrived = cameraVisit.current !== visit;
    cameraVisit.current = visit;
    const otherKids = occupied && kids.filter(k => !studio.editing.includes(k.slot) && !studio.watching.includes(k.slot));
    pairs.update(views.split && apart && !reader && !arrived && !occupied ? kids : [], maxSpan, dt);
    const groups = otherKids
      ? studioGroups(kids, studio, ui.groups, maxSpan, useSettings.getState().split && kidSpread(otherKids) > SPLIT_AT)
      : reader || (want && !arrived) ? cameraGroups(kids, ui.groups, maxSpan, pairs) : [];
    // A private map belongs to the reader alone, including in a shared ride.
    // Other players can keep playing even if they walk up to the reader.
    if (reader) {
      const row = groups.find(g => g.includes(reader));
      if (row && row.length > 1) {
        row.splice(row.indexOf(reader), 1);
        groups.push([reader]);
        groups.sort((a, b) => a[0].slot - b[0].slot);
      }
    }
    if (groups.length < 2) {
      const anchor = useJourney.getState().island;
      if (anchor !== null && anchor < 0 && groups.length && studio.watching.includes(groups[0][0].slot)) {
        faceScreen(camera, anchor, width / Math.max(1, height));
        setFieldOfView(camera, 45, true);
      }
      if (views.split) {
        merging.current = 0;
        views.split = false;
        views.list = [];
        viewOf.clear();
        useViews.setState({ split: false, slots: [], groups: [] });
      }
      return;
    }
    const changed = !views.split || !ui.split || groups.length !== ui.groups.length || groups.some((row, i) =>
      row.length !== ui.groups[i].length || row.some((k, j) => k.slot !== ui.groups[i][j]));
    const members = changed ? groups.map(g => g.map(k => k.slot)) : ui.groups;
    const rects = layoutRects(groups.length, members, views.list);
    const shared = camera as THREE.PerspectiveCamera;
    // Capture all parent windows before moving the first camera. Two children
    // splitting from one view must start from the same frame.
    const openings = changed && !occupied ? groups.map((group, i) => {
      const prior = views.list.find(v => v.members.includes(group[0].slot));
      const source = prior?.cam ?? shared;
      const parent = prior?.rect ?? layoutRects(1)[0];
      tmp.kid.set(0, 0, 0);
      for (const k of group) tmp.kid.add(k.position);
      return startOpening(source, parent, rects[i], tmp.kid.divideScalar(group.length));
    }) : undefined;
    // The final fraction of a reunion already shows the shared camera through
    // matching crops. If someone turns away, ease back into the separate views.
    const closing = THREE.MathUtils.smoothstep(joinFor.current, JOIN_AFTER - EASE_TIME, JOIN_AFTER);
    merging.current = changed || reader || occupied || cuts.size ? 0 : Math.max(closing, merging.current - dt / EASE_TIME);
    const zoom = useSettings.getState().zoom;
    const region = useJourney.getState().island;
    const local = region !== null && region < 0;
    views.list = groups.map((group, i) => {
      const p = group[0];
      let v = viewOf.get(p.slot);
      const fresh = !v;
      if (!v) {
        const cam = shared.clone();
        v = { slot: p.slot, members: [], cam, eye: cam.position.clone(), focus: focus.clone(), look: lookAt.clone(), rect: rects[i] };
        viewOf.set(p.slot, v);
      }
      if (changed) v.opening = openings?.[i];
      v.members = members[i];
      seeOwnHelp(v.cam, p.slot);
      for (const kid of group) v.cam.layers.enable(hintLayer(kid.slot));
      v.rect = rects[i];
      const aspect = Math.max(1, v.rect.w * width) / Math.max(1, v.rect.h * height);
      if (local && studio.watching.includes(p.slot)) {
        clearWindow(v.cam);
        v.focus.copy(p.position);
        v.look.copy(v.focus);
        faceScreen(v.cam, region, aspect);
        setFieldOfView(v.cam, 45, true);
        return v;
      }
      const portraitBoost = aspect < 1.3 ? Math.min(1.7, 1.3 / aspect) : 1;
      tmp.kid.set(0, 0, 0);
      let lead = 0;
      for (const kid of group) {
        tmp.kid.add(kid.position);
        if (local) lead = Math.max(lead, jumpLead(kid));
      }
      tmp.kid.divideScalar(group.length);
      if (local) leadWalkers(tmp.kid, group);
      const up = Math.max(0, tmp.kid.y - 0.5);
      tmp.kid.y = up * 0.5 + Math.max(0, up - 3) * 0.5 + lead;
      const cut = group.some(k => cuts.has(k.slot)) || v.focus.distanceToSquared(tmp.kid) > 30 * 30;
      if (cut) v.opening = undefined;
      const snap = cut || fresh || v.opening?.age === 0;
      if (snap) { v.focus.copy(tmp.kid); v.look.copy(tmp.kid); }
      v.focus.lerp(tmp.kid, 1 - Math.exp(-(5 + lead) * dt));
      const speed = group.reduce((max, k) => Math.max(max, travelSpeed(k)), 0);
      const base = local ? 11 + 1.65 * THREE.MathUtils.smoothstep(speed, 4, 11) : 13;
      const fit = group.length > 1 ? Math.max(base, kidSpread(group) - (local ? 2 : 0)) : base;
      const dist = ((fit + lead * .7) * portraitBoost + (isPartyTime() ? 2.5 : 0)) * zoom;
      tmp.pos.set(v.focus.x, v.focus.y + dist * (local ? .70 : .8), v.focus.z + dist * (local ? .93 : .78));
      if (snap) v.eye.copy(tmp.pos);
      v.eye.lerp(tmp.pos, 1 - Math.exp(-3.5 * dt));
      v.cam.position.copy(v.eye);
      if (camState.shake > 0 && dt > 0) {
        const s = camState.shake * camState.shake;
        v.cam.position.x += (random() - 0.5) * s;
        v.cam.position.y += (random() - 0.5) * s;
      }
      v.look.lerp(v.focus, 1 - Math.exp(-6 * dt));
      v.cam.lookAt(v.look.x, v.look.y + 0.6, v.look.z - (local ? dist * 0.28 : 0));
      setFieldOfView(v.cam, local ? 57 : 45, local);
      if (v.opening) {
        const frame = v.opening;
        frame.age += dt;
        blendWindow(v.cam, frame.source, frame.crop, aspect, 1 - THREE.MathUtils.smoothstep(frame.age, 0, EASE_TIME));
        if (frame.age >= EASE_TIME) v.opening = undefined;
      } else if (merging.current && !cut) {
        blendWindow(v.cam, shared, v.rect, aspect, merging.current);
      } else clearWindow(v.cam);
      return v;
    });
    [...viewOf.keys()].forEach((slot) => {
      if (!groups.some((g) => g[0].slot === slot)) viewOf.delete(slot);
    });
    views.split = true;
    if (changed) {
      useViews.setState({ split: true, slots: views.list.map((v) => v.slot), groups: members });
    }
  };

  useSafeFrame(({ camera, size, scene }, delta) => {
    const dt = Math.min(delta, 0.05);
    const game = useGame.getState();
    if (TEST_MODE && camState.override) {
      const { position, lookAt } = camState.override;
      camera.position.set(...position);
      camera.lookAt(...lookAt);
      scene.fog = null;
      return;
    }
    const island = useJourney.getState().island;
    const park = island !== null && island < 0 && game.phase !== 'title';
    if (park) seeAllHelp(camera);
    if (game.phase === 'title' || players.size === 0) {
      choosing.current = 0;
      desiredFocus.set(0, 0, 0);
      focus.lerp(desiredFocus, 1 - Math.exp(-1.5 * dt));
      desiredPos.set(-6, 18, 22);
    } else {
      desiredFocus.set(0, 0, 0);
      // A wandering computer buddy should never pull the camera off a child.
      const kids = [...players.values()].filter((p) => !p.asleep && !p.bot && !hiddenKids.has(p));
      const subjects = kids.length ? kids : [...players.values()];
      const preview = kids.length === 1 && game.players.find((p) => p.slot === kids[0].slot)?.picking;
      choosing.current = THREE.MathUtils.lerp(choosing.current, preview ? 1 : 0, 1 - Math.exp(-8 * dt));
      subjects.forEach((p) => desiredFocus.add(p.position));
      desiredFocus.divideScalar(subjects.length);
      let spread = 0;
      subjects.forEach((p) => {
        spread = Math.max(spread, Math.abs(p.position.x - desiredFocus.x) * 0.85, Math.abs(p.position.z - desiredFocus.z) * 1.35);
      });
      // a jump barely moves the camera; up the mountain (or the ferris wheel) it follows properly
      const up = Math.max(0, desiredFocus.y - 0.5);
      const region = location(useJourney.getState().island,desiredFocus).id;
      const local = region !== null && region < 0;
      let lead = 0;
      desiredFocus.y = up * 0.5 + Math.max(0, up - 3) * 0.5;
      subjects.forEach((p) => {
        spread = Math.max(spread, Math.abs(p.position.y - desiredFocus.y) * 0.9);
        if (local && !preview) lead = Math.max(lead, jumpLead(p));
      });
      if (local) desiredFocus.y += lead + Math.min(up, 3) * 0.2;
      if (local && !preview) leadWalkers(desiredFocus, subjects);
      const aspect = size.width / Math.max(1, size.height);
      const portraitBoost = aspect < 1.3 ? Math.min(1.7, 1.3 / aspect) : 1;
      // Keep apparent scale constant when crossing an invisible district boundary.
      const base = local ? 10.85 : inAdventure() ? 8.6 : 11.5;
      const speed=subjects.reduce((v,p)=>Math.max(v,travelSpeed(p)),0);
      const near = base + (local&&!preview ? 1.6*THREE.MathUtils.smoothstep(speed,4,11) : 0) + (local ? Math.min(4, up * 0.33 + lead * 0.92) : 0);
      const normal = (THREE.MathUtils.clamp(near + spread * 1.6, near, 50) * portraitBoost + (isPartyTime() ? 2.5 : 0)) * useSettings.getState().zoom;
      const dist = THREE.MathUtils.lerp(normal, 4.75 * portraitBoost * (kids[0]?.size ?? 1), choosing.current);
      camState.dist = dist;
      if (park && cuts.size) {focus.copy(desiredFocus);lookAt.copy(desiredFocus);}
      focus.lerp(desiredFocus, 1 - Math.exp(-(5 + lead) * dt));
      const adventure = inAdventure() ? 1 - choosing.current : 0;
      desiredPos.set(
        focus.x,
        focus.y + dist * (0.74 - 0.36 * choosing.current - (local ? 0.04 : 0.245) * adventure),
        focus.z + dist * (0.84 + 0.14 * choosing.current + (local ? 0.09 : 0.14) * adventure)
      );
    }
    if (park && cuts.size) camera.position.copy(desiredPos);
    camera.position.lerp(desiredPos, 1 - Math.exp(-5 * dt));
    camState.shake = Math.max(0, camState.shake - dt * 2.5);
    if (camState.shake > 0) {
      const s = camState.shake * camState.shake;
      camera.position.x += (random() - 0.5) * s;
      camera.position.y += (random() - 0.5) * s;
    }
    lookAt.lerp(focus, 1 - Math.exp(-6 * dt));
    setFieldOfView(camera, park ? 57 - 12 * choosing.current : 45, park);
    const ahead = park ? camState.dist * 0.28 : 3.25;
    forwardView.current = THREE.MathUtils.lerp(forwardView.current, ahead, 1 - Math.exp(-5 * dt));
    const lookAhead = inAdventure() ? forwardView.current * (1 - choosing.current) : 0;
    camera.lookAt(lookAt.x, lookAt.y + 0.6 + choosing.current * 0.052, lookAt.z - lookAhead);
    camState.focus.copy(focus);
    if (game.phase === 'play') updateSplit(camera, size.width, size.height, dt);
    else if (views.split) updateSplit(camera, size.width, size.height, 0);
  });
  return null;
}

/** Polls every controller/keyboard/touch source; any button press drops a new player in. */
function InputSystem() {
  const missingSince = useRef(new Map<number, number>());
  useGameFrame((_, dt) => routeStudioInput(dt), -9);
  useEffect(() => useGame.subscribe((next, prev) => {
    if (next.phase !== prev.phase && next.phase === 'title') {
      closeStudio();
      endCinemaSession();
    }
  }), []);
  useSafeFrame(() => {
    // A controller callback can close a menu during polling. Consume that press here.
    const wasPaused = isPaused();
    const pressed = pollInputs();
    let game = useGame.getState();
    if (wasPaused || isPaused(game)) return;
    if(game.phase==='play') {
      game.claimStart(pressed);
      game=useGame.getState();
    }
    if (game.phase === 'play' && photoPressed()) usePhotos.getState().request();
    if (game.phase === 'play' && !game.mapOpen && !game.albumOpen && albumPressed()) {
      const region=useJourney.getState().island;
      if(region!==null){
        useBook.setState({page:'photos'});
        game.setMapOpen(true,albumSource());
      }else game.setAlbumOpen(true,albumSource());
      return;
    }
    if (game.phase === 'title') {
      // Keyboard starts are handled by App (any key works there); here: controllers and touch.
      const source = pressed.find((s) => s !== 'kb1' && s !== 'kb2');
      if (source) {
        game.start(source, true, VILLAGE);
        for(const other of pressed) if(other!==source && other.startsWith('pad')) game.join(other,true);
      }
      return;
    }
    for (const source of pressed) {
      if (game.players.some((p) => p.source === source)) continue;
      // A controller that dropped out and came back (maybe on a new index) wakes its own animal.
      const padId = padIdOf(source);
      const napper = padId ? game.players.find((p) => p.asleep && p.padId === padId && !isSourceConnected(p.source)) : undefined;
      if (napper) game.reattach(napper.slot, source);
      else game.join(source, true);
    }
    // Hold Start = grown-ups menu, hold Select = leave the game.
    for (const p of game.players) {
      const frame = getInput(p.source);
      if (frame.travel && !game.mapOpen && !game.albumOpen) {
        useBook.setState({page:'places'});
        game.setMapOpen(true,p.source);
        return;
      }
      else if (frame.menu) game.setMenuOpen(true);
      if (frame.leave) game.leave(p.slot);
    }
    // Unplugged controllers: the animal naps (and leaves after a long while).
    const now = inputTime();
    game.players.forEach((p) => {
      if (isSourceConnected(p.source)) {
        missingSince.current.delete(p.slot);
        if (p.asleep) game.setAsleep(p.slot, false);
        return;
      }
      const since = missingSince.current.get(p.slot) ?? now;
      missingSince.current.set(p.slot, since);
      if (now - since > 1500 && !p.asleep) game.setAsleep(p.slot, true);
      if (now - since > 120000) {
        missingSince.current.delete(p.slot);
        game.leave(p.slot);
      }
    });
  }, -10);
  return null;
}

function AudioDirector() {
  useSafeFrame(() => {
    updateListener(camState.focus, views.split ? cameraFoci() : []);
    const game = useGame.getState();
    const audio = getAudioState();
    if (game.phase === 'play' && audio.running) startMusic();
  });
  return null;
}

/** Confetti rain + fireworks while the party meter celebration runs. */
function PartyDirector() {
  const confettiTimer = useRef(0);
  const fireworkTimer = useRef(0);
  useGameFrame((_, delta) => {
    if (!isPartyTime()) return;
    confettiTimer.current -= delta;
    fireworkTimer.current -= delta;
    // over every view in split screen (between the children, nobody would see it)
    const foci = cameraFoci();
    if (confettiTimer.current <= 0) {
      confettiTimer.current = 0.06;
      for (const f of foci) emit('confetti', [f.x + (random() - 0.5) * 30, f.y + 14, f.z + (random() - 0.5) * 20], { count: 6, speed: 1, up: 0, gravity: 3, life: 3.5 });
    }
    if (fireworkTimer.current <= 0) {
      fireworkTimer.current = 0.45;
      const colors = [['#ff4d5e', '#ffd23f'], ['#3b82f6', '#a855f7'], ['#22c55e', '#ffffff'], ['#ff8fd8', '#ffd23f']];
      for (const f of foci) {
        emit('star', [f.x + (random() - 0.5) * 24, f.y + 9 + random() * 5, f.z - 4 + (random() - 0.5) * 10], {
          count: 26,
          color: colors[Math.floor(random() * colors.length)],
          speed: 9,
          up: 2,
          gravity: 3,
          drag: 2,
          size: 0.18,
          life: 1.3
        });
      }
    }
  });
  return null;
}

/** The camera: runs the photo countdown and, on the shutter frame, keeps what's on screen. */
function PhotoDirector() {
  const get = useThree((s) => s.get);
  useSafeFrame(() => {
    const shutter=usePhotos.getState().tick();
    const flip=takeFlip();
    if (!shutter && !flip) return;
    const { gl, scene, camera } = get();
    // Draw now and copy straight away: the canvas is only readable until the browser shows it.
    renderViews(gl, scene, camera);
    const src = gl.domElement;
    const scale = Math.min(1, PHOTO_SIZE / Math.max(src.width, src.height));
    const out = document.createElement('canvas');
    out.width = Math.max(1, Math.round(src.width * scale));
    out.height = Math.max(1, Math.round(src.height * scale));
    const ctx = out.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(src, 0, 0, out.width, out.height);
    usePhotos.getState().add(out.toDataURL('image/jpeg', 0.85),!shutter);
    if(shutter)playShutter();
  });
  return null;
}

/**
 * Once the park has been built, compile every material's shaders in the background (while the
 * title screen is up), so the first time a child sees something new isn't a stutter.
 */
function Precompile() {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);
  useEffect(() => {
    if (TEST_MODE) return;
    let done = false;
    const timer = window.setInterval(() => {
      if (done) return;
      const island = useJourney.getState().island;
      const loaded = island !== null && island < 0
        ? scene.children.some(node => node.name.startsWith('World '))
        : runtimeProps.size >= (island === null ? 50 : 3);
      if (!loaded) return;
      done = true;
      window.clearInterval(timer);
      gl.compileAsync(scene, camera).catch(() => {});
    }, 250);
    return () => window.clearInterval(timer);
  }, [gl, scene, camera]);
  return null;
}

function DevHook() {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  useEffect(() => {
    if (!import.meta.env.DEV && !TEST_MODE) return;
    const w = window as unknown as { __silly?: Record<string, unknown> };
    if (w.__silly) Object.assign(w.__silly, { gl, scene });
  }, [gl, scene]);
  return null;
}

/** The physics world for code outside it (runtime.physics), and in dev/test for poking at colliders. */
function PhysicsHook() {
  const { world, rapier } = useRapier();
  useEffect(() => {
    physics.world = world;
    physics.rapier = rapier;
    if (!import.meta.env.DEV && !TEST_MODE) return;
    const w = window as unknown as { __silly?: Record<string, unknown> };
    if (w.__silly) Object.assign(w.__silly, { world, rapier });
  }, [world, rapier]);
  return null;
}

/**
 * Fixed bodies never move, but the physics library copies every awake body onto its picture each
 * frame, and Rapier counts fixed bodies as awake: a few hundred wasted copies a frame. Put them to
 * sleep (now and then, for ones that came along since); see runtime.keepAwake for the exceptions.
 */
function RestingStatics() {
  const { world } = useRapier();
  const frame = useRef(0);
  useSafeFrame(() => {
    frame.current += 1;
    if (frame.current % 30 !== 1) return;
    world.forEachRigidBody((b) => {
      if (b.isFixed() && !b.isSleeping() && !keepAwake.has(b.handle)) b.sleep();
    });
  });
  return null;
}

function Players() {
  const list = useGame((s) => s.players);
  return (
    <>
      {list.map((p) => (
        <Player key={`${p.slot}-${p.joinedAt}`} info={p} />
      ))}
    </>
  );
}

// Ground, bridges and fences are always present. Activities are mounted before
// they come into view. Each player keeps their own neighbourhood alive.
function Neighbourhood({anchor,b}:{anchor:number;b:Zone}){
  const area=useMemo(()=>district(anchor,b.id),[anchor,b]);
  const [present,setPresent]=useState(anchor===b.id);
  const loaded=useRef(present);
  useGameFrame(()=>{
    const a=zone(anchor);
    let distance=Infinity;
    for(const p of players.values()) distance=Math.min(distance,distanceToZone(p.position.x+a.x,p.position.z+a.z,b));
    // The camera sits roughly 9 m behind the player. Stream ahead in the
    // last part of the mist, and avoid reloading on a quick change of course.
    const show = approach.has(b.id) || distance < parkView[effectiveQuality()].load + (loaded.current ? 16 : 0);
    if(players.size && show!==loaded.current){loaded.current=show;setPresent(show)}
  });
  const theme=themeFor(b.id);
  const Toy=theme&&{Dinoland,Farmland,Beachland,Winterland,Fairland}[theme.scene];
  if(!present)return null;
  return <WorldContext.Provider value={area}>
    <DistrictModels x={area.x} z={area.z} name={'World '+b.name}>
      <Contained>
        {b.id===VILLAGE ? <>
          <Clubhouse/><Daycare/><Gardens/><Streets /><House /><Market /><Playtime /><Talents />
          <Station /><Surprises/><Friends/><FireTruck/><Festival/><PortraitGarden/><PostCat /><WishGate /><Souvenir />
        </> : theme&&Toy ? <><LandFrame/><Toy/></> :
          b.id===-9 ? <Wildwood/> : b.id===YARD ? <><Yard/><LandFrame/></> : <Dreamland/>}
        {b.id!==VILLAGE && b.id!==-9 && <Sprint id={b.id}/>}
        {(b.id===VILLAGE || b.id===-9) && <ParkSecrets id={b.id}/>}
        <MarketSquare area={b.id}/><PlaySessions area={b.id}/><Reactions area={b.id}/><Powers area={b.id}/><PawTrail/>
      </Contained>
    </DistrictModels>
  </WorldContext.Provider>
}
function WorldPark({anchor,family,pockets}:{anchor:number;family:Family;pockets:Pockets}){
 // Keep a single family across streamed districts, including when siblings play far apart.
 return <>
   <CompanionActions/><Stunts/><WorldItems anchor={anchor} pockets={pockets}/><BabyDinos family={family}/>
   <Contained><DrawingFriends anchor={anchor}/></Contained>
   <Contained><HomeFriends anchor={anchor}/></Contained>
   <Contained><HotAirBalloon anchor={anchor}/></Contained>
   <WhisperPass anchor={anchor}/><Creek anchor={anchor}/><Portals anchor={anchor}/>
   <Footpaths anchor={anchor}/><Greenways anchor={anchor}/><Panorama anchor={anchor}/>
   <StoryQuests anchor={anchor}/><ChickQuest anchor={anchor}/><BeaconQuest anchor={anchor}/>
   <Contained><ParkCampaign anchor={anchor}/></Contained>
   <Contained><ParkFestival anchor={anchor}/></Contained>
   <Contained><Expansions anchor={anchor}/></Contained>
   {zones.map(b=><Neighbourhood key={b.id} b={b} anchor={anchor}/>)}
 </>
}

export function Scene() {
  const island = useJourney(s => s.island);
  const visitId = useJourney(s=>s.visitId);

  const view = parkView[useSettings(effectiveQuality)];
  const reset = useGame(s => s.resetToken);
  const title = useGame(s => s.phase === 'title');
  const pockets=useMemo<Pockets>(()=>new Map(),[reset,title]);
  const family = useMemo<Family>(() => new Map(), [reset, title]);
  const gl = useThree(s => s.gl);
  useEffect(() => {
    gl.toneMapping = island === null ? THREE.ACESFilmicToneMapping : THREE.NoToneMapping;
  }, [gl, island]);
  const paused = useGame(isPaused);
  return (
    <>
      <FrameLoop />
      <GraphicsWatch />
      <Precompile />
      <DevHook />
      <SkyDome />
      <fog attach="fog" args={island === null ? ['#d6f1ff', 100, 260] : island < 0 ? ['#c2eaff', view.fog, view.horizon] : ['#aeeaff', 18, 46]} />
      <Lighting />
      <CameraRig />
      <InputSystem />
      {island!==null&&island<0&&<ReturnGate key={island}/>}
      <Buddy key={'buddy'+island} />
      <AudioDirector />
      <PartyDirector />
      <PhotoDirector />
      <Physics gravity={[0, GRAVITY, 0]} paused={paused}>
        <PhysicsHook />
        <RestingStatics />
        {island!==null&&island<0 ? (
          <ParkEventDirector key={reset} anchor={island} title={title}>
            <ParkWeather anchor={island}/>
            <Contained><NightPark anchor={island}/></Contained>
            <WorldPark pockets={pockets} family={family} key={'map'+Math.max(1,visitId)+'-'+island+'-'+reset} anchor={island}/>
          </ParkEventDirector>
        ) : island !== null ? (
          <Island key={island + '-' + reset} index={island} />
        ) : <Contained>
          <Terrain />
          <Trees />
          <Landmarks />
          <TubeRide />
          <Sleds />
          <Zipline />
          <Hub />
          <BubbleMachine />
          <HamsterBalls />
          <Fishing />
          <Carnival />
          <SkyCourse />
          <BumperCars />
          <Sports />
          <DinoPark />
          <Playground />
          <Beach />
          <Winter />
          <Farm />
          {!systemOff('cats') && <Cats />}
          {!systemOff('birds') && <Birds />}
          <Forest />
          <Train />
          <Food />
          {LAUNCH_PADS.slice(1).map((pad, i) => (
            <LaunchPad key={i} pad={pad} />
          ))}
          <Balloons />
          <GoldenStars />
          <Treasures />
          <ParkEvents />
          {systemOn('secrets') && <Secrets />}
        </Contained>}
        <Poops key={"poops-" + island} />
        <Finale />
        <Players key={"players-" + island + ":"+visitId + (island!==null && island<0 ? reset : '')} />
        {(island===null||island>=0)&&<><Powers key={"powers-"+island+"-"+reset} /><PawTrail /></>}
      </Physics>
      {island === null && <><Sky /><Hints /><StickerGuide /></>}
      <FxRenderer />
    </>
  );
}
