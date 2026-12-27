# Development

[Download and play](../README.md) · [Game reference](park-reference.md) · [Lokaal installeren](lokaal.md)

```bash
npm install
npm run play       # build and open the fast, installable version at http://localhost:4321
npm run dev        # development server at http://localhost:3000
npm run lint       # type-check (also flags unused code)
npm test           # unit tests (vitest): input, clock, settings, progress, adaptive graphics, the park layout
npm run test:e2e   # browser tests (Playwright, starts its own servers; two at a time, PW_WORKERS=1 for one)
npm run check      # lint + unit tests + build
npm run ci         # everything GitHub Actions runs: check + browser tests
npm run build
npm run portable   # bundle the production build as build/Silly-Park.html
```

### Offline download

Run `npm ci` with Node.js 22 or later, then `npm run portable`. Open **build/Silly-Park.html** directly in Chrome or Edge. It contains the game, artwork, fonts and third-party notices. The file needs neither a local server nor a service worker. Keep the normal `dist/` build for web hosting and app installation.

`npx playwright test e2e/offline.spec.ts` checks both ways of starting offline. The portable test opens a file from a path with spaces in a new browser context, chooses an animal and reopens the game without network access.

After every successful push to `main`, CI publishes the single HTML file from the tested build as a GitHub Release. The download link always points to the latest release.

### Playing at home without a terminal

On Windows, `play.bat` (double-click) installs what's needed and runs `npm run play`; `update.bat` pulls the current branch first. The full guide for parents is [INSTALL.md](../INSTALL.md).

Run `npm run play` once and open the game in Chrome or Edge. The built game keeps all its files (a service worker,
generated at build time by `sw-plugin.ts`), so it works offline, and the browser's install button (or *Put it on the
desktop* in the grown-ups menu) gives it a desktop icon that opens full screen without the server running. After
changing the game, run `npm run play` again and open it once: the new version replaces the old one.

### Tests and the test mode

Opening the game with `?test=<seed>` (for example `http://localhost:3000/?test=7`) switches to **test mode**: nothing
moves until `window.__silly.step(frames)` is called, every step is exactly 1/60 s, randomness is seeded, React finishes
all its work between steps, and only the last step of a batch is drawn. Nothing is read from or saved to the browser's
storage. The same seed and the same presses therefore play out identically, down to the last bit, on any machine
(`e2e/determinism.spec.ts` checks exactly that, with keyboard and controller players). In test mode controllers
are read once per simulated frame instead of on a real-time timer, so a test's button presses always land on the
same frame. Each part of the park draws its random numbers from a stream of its own (`rng.ts`), seeded from the
test's seed and the part's name, so a change in one part (a new particle effect, a cat that turns once more) no longer
shifts what every other part does. A test can also leave out the roaming animals it doesn't need with
`game.open(seed, { off: ['cats', 'birds', 'chickens'] })` (`?test=1&off=cats,birds`); `e2e/streams.spec.ts` checks
that the cats roam exactly the same with or without the birds and chickens. The browser tests in `e2e/` drive the game this way through the
helpers in `e2e/game.ts` (teleport, press keys or fake controller buttons, step, inspect). A few tests run the normal
game instead: the real-time loop and automatic graphics, remembering settings/stars/stickers/photos across a reload,
and the built game starting offline (and a broken save: junk in every saved key still starts a fresh park). Those
watch the real clock, so `npm run test:e2e` (`scripts/e2e.mjs`) runs them first, on their own, and then the test-mode
tests two at a time (they give the same results however busy the machine is). GitHub Actions (`.github/workflows/ci.yml`) runs the type-check, unit tests and
build, then the browser tests; `npm run ci` runs the same locally. Two "chaos" tests play the game with robot
players mashing random buttons (four players for three minutes, popping over to a random attraction every 20 s,
and one child with the buddy) and fail on any error, broken position, animal leaving the world, anything stuck under
the ground or beyond the park's walls, or a ride, tongue or piggyback still holding a player who isn't there; `CHAOS_SEEDS=1,2,3 npx playwright test e2e/chaos.spec.ts` runs more (and `SOLO_SEEDS=1,2,3` more solo runs).
The **soak test** plays for much longer, with four robots and a surprise every 40 s, hopping round the park: once a
minute it collects the garbage and counts memory, three.js geometries and textures, objects in the scene, physics
bodies and the registries, and fails if any of them keeps growing after the first few minutes (a leak would make an
hour of play slowly stutter). It is too long for every run: `SOAK_MINUTES=20 npx playwright test e2e/soak.spec.ts`.
`e2e/stars.spec.ts` gets every golden star the way a child would (the launcher, the ride, the stairs and the walk up
the brontosaurus's neck), so moving a landmark can't quietly leave a star out of reach. Likewise every sticker is
earned by playing in some test (most in their attraction's own test, the rest in `e2e/stickers-play.spec.ts`).
`e2e/traps.spec.ts` looks at every collider in the park for a gap narrower than an animal between two things that
stand (a counter with a board behind it, a slide's rail beside a tree trunk): an animal knocked down into one is held
on both sides, with no ground under it to jump from. There must be none.

Built with React 19, [react-three-fiber](https://github.com/pmndrs/react-three-fiber),
[Rapier](https://rapier.rs/) physics (`@react-three/rapier`) and Zustand. All models, textures, sounds and music are
generated in code, so there are no assets to download and it runs offline.

```
src/
  App.tsx               canvas + overlay UI, audio unlock, title-screen keyboard start
  game/
    config.ts           tuning: speeds, party points, players, species, hats
    layout.ts           where everything in the park lives
    terrain.ts          the lie of the land: groundHeight(x, z); the mountain, the river, the sea, and flats under everything that must stand level
    course.ts           a smooth line through points, measured along its length (the river tubes' course)
    track.ts            the railway: where the track runs (trackAt), how high (up onto its bridges), nearest point
    input.ts            keyboard (2 players), up to 4 gamepads, touch; drop-in join detection, press counts
    clock.ts            the game clock (pauses with the menu), after() timers, useGameFrame
    FrameLoop.tsx       drives the frame loop: real time (never more than 1/20 s per frame) or test mode
    testMode.ts         ?test=<seed>, and &off= to leave out roaming animals
    rng.ts              random streams: one per part of the park (seeded per part in test mode)
    store.ts            reactive state for UI: players, party meter, stars, menu
    hunt.ts             the treasure hunt: rounds, where they hide (seeded, one per area; every other round one up high), found, the chest
    skycourse.ts        how far up the sky course anyone has got (the flags)
    sledding.ts         the furthest sled flight (the golden flag)
    coop.ts             the chicken round-up: which chickens are in the coop
    snowman.ts          the snowman being built: its pieces, how big a snowball has to be, where they go
    swing.ts            a swing as a pendulum: pumping, pushes, slowing down, and the flight when you jump off
    animals.ts          each player number's animal (and coat on each animal), remembered for next time
    coats.ts            the five coats (colours) of every animal
    settings.ts         grown-ups settings and graphics quality
    progress.ts         stars found ever and the hats they unlock
    photo.ts            the camera: countdown, photos kept on this device
    stickers.ts         the sticker album, and which animals it has unlocked
    chase.ts            the chase: park cats and bird flocks register here; the cat tally
    storage.ts, idb.ts  forgiving localStorage / IndexedDB wrappers (off in test mode)
    perf.ts, adaptive.ts  frame-rate measurement and automatic graphics
    faults.ts, Contained.tsx  one broken part never stops the park: errors kept inside it, graphics drop-outs
    playlog.ts          the play log: a record of each session on this computer, saved from the grown-ups menu
    install.ts          offline play and installing as an app
    runtime.ts          non-reactive per-frame registry (players, props, food, statics, surfaces, hints, camera)
    collision.ts        collision groups (animals walk through poops and climb into hamster balls)
    audio.ts, music.ts  synthesised sound effects and background music (Web Audio)
    fx.ts, FxRenderer   pooled particles (instanced) and shockwave rings
    Scene.tsx           lights, sky, shared camera (and a camera per child in split screen), input loop, party director
    views.ts            split screen: when to split and join, the screen layouts, drawing each view
    player/             one animal: Player.tsx runs these steps in order every frame:
      body.ts           size, ground probe, timers, water & mud, flop, being bumped/tugged/launched, landing
      actions.ts        the animal picker, tongue (props, food, friends), noise, poop, hat, headbutt
      tricks.ts         every animal's own trick (sniff, mighty headbutt, fart jump, bouncy wool, climbing, glide, shockwave moo, rainbow jump)
      rescue.ts         "I'm stuck": hold all four shoulder buttons (or push and get nowhere), pop out next to a friend
      piggyback.ts, movement.ts, animate.ts
      frame.ts, state.ts, constants.ts, physics.ts
      AnimalModel.tsx, Hat.tsx
    world/
      Terrain.tsx       ground, paths, hedges, flowers, signposts, sky
      Water.tsx         the sea, the river's flow and the falls, the buoys, splashes, things that float
      Landmarks.tsx     the mesa with the train tunnel, the footbridges, the river crossings, boulders, the summit flag
      Rides.tsx         river tubing (rings on a course down the river), the sleds down the mountain, their star hoops and landing field
      SkyCourse.tsx     the sky course: stumps, platforms, spinning disc, slider, bouncy cloud, planks, flags, bell, pads
      Tractor.tsx       the farm tractor and its trailer (driven with the stick; checks it never ends up inside anything)
      Zipline.tsx       the zipline from the mountain top to the lagoon
      BumperCars.tsx    the bumper cars at the carnival
      Chickens.tsx      the farm's chickens, and the coop they get rounded up into
      Xylophone.tsx     the giant xylophone and the songbird with its tunes (tune.ts: the tunes, and checking a copy)
      GiantCarrot.tsx   the giant carrot to pull out with your tongues
      WaterSlide.tsx    the water slide at the beach (two slides along a curve, ridden like the sleds)
      PaintBuckets.tsx  the paint buckets, their puddles and the paw prints (paint.ts: who's painted what colour)
      SnowballFight.tsx the snow piles and little snowballs to throw (a hit: a splat and a dusting of snow)
      BubbleMachine.tsx the bubble machine and its bubbles (a big one carries you off; jump to pop it)
      BallPit.tsx       the ball pit: a sea of little balls on springs that part and splash, and big real ones
      Swings.tsx        the swings: sit, hold the stick to swing higher, jump to fly off; friends push; the buddy swings beside you
      Dominoes.tsx      the giant dominoes: bump one and the chain runs along the row to the bell; they stand back up
      HotAirBalloon.tsx the hot air balloon: climb in, up, round a loop over the park, down; jump out on the way
      HamsterBalls.tsx  hamster balls: climb in, roll with the stick, bump; they float, and pop home when left
      Fishing.tsx       fishing: lick the water and a fish leaps out onto the bank, flops, swims off, slaps friends
      PenguinShy.tsx    the penguin shy: knock the penguins off their counter with snowballs (from a few steps away)
      Moles.tsx         whack-a-mole: moles pop up while a child is near; bonk ten and a golden one comes up
      Blocks.tsx        giant building blocks: carry with your tongue, lick to put one on the tower, headbutt it down
      PhotoWall.tsx     the photo wall: the last five photos in frames on the mesa's south face
      Roundabout.tsx    the roundabout: push it round, ride it, fly off when it whizzes
      Kites.tsx         kites: carry a spool and run, the kite climbs; up high, a jump floats
      Hub, Carnival, Sports, DinoPark, Playground, Beach, Winter, Farm, Forest, Train
                        one file per area
      Launchers.tsx     launch pads, geysers, cannon (ballistic launches that land on a target)
      Food.tsx          lickable food spots that grow back (bowls, picnic, carrots, ice cream)
      Poop.tsx          poops: flies, slipping, splats, and the flowers they turn into
      Toilet.tsx        the flushing toilet on the plaza
      HatRack.tsx       the hat rack (unlocked hats to wear, locked ones as shadows)
      Events.tsx        surprises: golden chicken, present balloon, rain and puddles
      Secrets.tsx       the secrets: the whale, the frog, the summit fireworks, the nap and its butterfly
      Finale.tsx        the grand finale's show at the fountain (finale.ts: its phases; ui/FinaleOverlay.tsx: sky and night screen)
      Treasures.tsx     the treasure hunt: hidden gems, the "ting" that gets faster, the chest by the plaza
      Cats.tsx          the park cats: nap, flee, get tagged, up a tree, barked down
      Birds.tsx         bird flocks: peck, scatter, fly to a new spot, peck at poops
      Buddy.tsx         the computer buddy for a child playing alone (its "brain" makes controller input)
      Guide.tsx         the sticker guide's arrows and beams
      Stars, Hints, Toys, Trees, Critters, Breakable, Prop
      common.tsx        shared building blocks (boxes, ramps, slide towers, hedges)
      surface.ts        tags a collider as bouncy / slippery / slide / snow / moving platform
  ui/                   HUD, split-screen frames, animal picker, title screen, touch controls, sticker album, controller tester, grown-ups menu
                        (icons for kids, words for grown-ups)
tests/unit/             vitest unit tests (fake gamepads, fake storage)
e2e/                    Playwright browser tests in test mode
```

### Design rules

1. **No reading required.** The UI uses icons, colours and animation. Controller hints show the button position
   (bottom, right, left, top) and colour, which matches Xbox, PlayStation and Switch-style pads. Hints show only to
   the children who need them (not to one already holding the spool, not to the one on the swing), and help meant for
   one child is drawn on that child's layer: in split screen only their own view shows it (`Hints.tsx`, `helpPaws.ts`).
   Every attraction follows the same few rules (walk into it to get on, jump to get off, the stick steers, a bubble
   where you get on): see **[docs/attractions.md](attractions.md)**, a table of how each one is played.
2. **Every button always does something visible and audible**, even when nothing is in range (the tongue still
   comes out, the headbutt still dashes).
3. **No failure states.** Nothing is timed and nothing is lost. If you fall out of the world you pop back in, and an
   animal that's stuck anywhere pops out with a five-second hold of the shoulder buttons.
4. **Co-op first.** Drop-in with any button, one shared camera (splitting into a view each when friends wander far
   apart, or with a gentle pull that keeps them together if split screen is off), and shared
   goals (stars, party meter) with nothing competitive.
5. **Performance on tablets.** Per-frame state lives in `runtime.ts`, not in React state. Particles, trees, flowers,
   fences and track are instanced, and materials are shared Lambert materials.
6. **Physics you can feel, exaggerated where it matters.** Rides are real kinematic bodies that carry you, and see-saws
   are real hinges. Where honest physics would be too subtle for a 5-year-old (a see-saw only lifts a friend by half a
   metre), the game boosts the effect.
7. **One broken part never stops the park** (`faults.ts`). Each part's per-frame code runs on its own: if it throws,
   the rest of the frame still runs, and one that throws 30 frames in a row rests for about 5 s, then tries again. A
   part that fails while it's being built or drawn is left out (an error boundary per attraction and per piece of
   the screen, `Contained.tsx`); a broken grown-ups menu or sticker album closes, so the game isn't left paused behind
   it. If the graphics card drops out (a driver reset, waking from sleep) the picture comes back by itself, or the
   page reloads after 3 s (at most once every two minutes); stickers, stars and settings are saved. Each kind of fault
   is reported once, to the console and the play log.

## Interpreting play counts

The eleven World Park encounters use the shared label prefix `Verrassing · `. Count one start for the first participating action and one result for the whole group. Unanswered invitations do not count. A map trip or a visit to a different district keeps the same round. Turning off surprises, resetting the park or returning to the title ends unfinished rounds. The `silly-park-leeft` export retains earlier totals. Clearing or pausing statistics during a round excludes its outcome.

For repeatable browser tests, use `?test=1&on=parkEvents` for the regular schedule. Append `&invite=chick`, replacing `chick` with any key from `parkEventNames` to offer just that encounter when a player enters the appropriate district. These overrides only work in test mode. The game clock stops in the menu. Progress belongs to the current play session and is independent of the photo album, garden, pets and saved buildings.

The atlas reads unfinished rounds when the map opens. A parked round keeps its picture and progress even if two other areas are active. Selecting the picture asks for a trail for the map opener. It does not enroll anyone or record another start. Scenes with standalone props use `useVisibleParkEvent` to avoid mounting idle models.

When asked to review actual play, use the connected GitHub account to read `speeloverzicht.json` on `main` in the user's private `Silly-Park-Playstats` repository if [sync is enabled](../INSTALL.md#het-speeloverzicht-op-github-bewaren-optioneel). Check the file's last commit and report how current the data is. Each snapshot replaces the previous totals. Never sum snapshots. A commit time shows when GitHub received the file and cannot establish when someone played.

By default, counts stay local. On the connected game computer, `npm run play` on localhost writes `Silly-Park/speeloverzicht.json` under `%LOCALAPPDATA%` (Windows) or `~/.local/share` (macOS and Linux). Without a running local server, use the browser's manual export. The technical Play log is separate. A missing or stale snapshot may reflect offline play, paused counting or a pending sync.

- Use the fixed activity list in `src/game/playStatsSchema.ts` to distinguish unseen content from played content. Omitted counts are zero. Unopened levels and unseen activities give no evidence about difficulty.
- `visit` and `seconds` are per player. Two players together for one minute add 120 seconds. A visible, unpaused idle player can add time. `find` is an album discovery or a secret trigger, not time spent playing.
- For levels, compare `finish` with `start`, `clean` (no retries) and `short` (under 15 seconds) with `finish`, and `finishSeconds / finish` for average game time including retries. Check stars and the three entries of `retries` and `checkpoints` in course order. A quick one-star run may skip the difficult side path. A `crown` is a three-star finish without a retry. The counter includes repeat wins, while the map counts distinct crowned levels.
- For each `Sprint ·` course, `goal` is a gold finish. Compare it to `finish` and use `finishSeconds / finish` for the approximate average, rounded to whole seconds per finish. Level and sprint outcomes spanning a reset or opt-out are excluded from the new counts. The `wolkenhaven-kronen` export keeps existing totals. Earlier builds recorded neither sprints nor crowns.
- `replay` is a start after a previously counted completion on this browser. Shared rides count once. `leave` includes interrupted activity, and closing a tab can leave a start without an outcome. No count establishes the identity or intention of a returning player.
- On rides, `finish` means riding to the end. `goal` means all gates or bells, five ducks or a five-block launch. Compare `attempt` and `success` within each activity. A sled attempt is a bell opportunity on a steered descent, a crane attempt is a timed release, and a coaster attempt is a horn press.
- Report actual counts and sample sizes. Look for repeated patterns before proposing changes. Replays, time and progress are clues to enjoyment. Ask players before concluding why they kept playing or stopped.
