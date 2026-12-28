import { useCampaign, resumeClassic, startQuest, trackParticipants } from './game/campaign/state';
import { activities } from './game/campaign/catalog';
import * as playStats from './game/playStats';
import {useSky} from './game/sky/state';
import { useBook } from './game/village/book';
import { useJourney, VILLAGE } from './game/islands/journey';
import { useClub } from './game/play/club-rewards';
import { useStudio } from './game/play/studio';
import { useGallery } from './game/drawing/gallery';
import { useGardens } from './game/play/Companions';
import { useCinema } from './game/cinema/library';
import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import * as clock from './game/clock';
import { seededRandom } from './game/clock';
import * as input from './game/input';
import { setupInstall } from './game/install';
import * as playlog from './game/playlog';
import { faults } from './game/faults';
import * as audio from './game/audio';
import { TEST_MODE, TEST_SEED } from './game/testMode';
import * as runtime from './game/runtime';
import * as chase from './game/chase';
import * as terrain from './game/terrain';
import * as layout from './game/layout';
import { usePhotos } from './game/photo';
import { perf } from './game/perf';
import { useProgress } from './game/progress';
import { useSettings } from './game/settings';
import { useStickers } from './game/stickers';
import { useHunt } from './game/hunt';
import { useSkyCourse } from './game/skycourse';
import { useSledding } from './game/sledding';
import { useCoop } from './game/coop';
import { useSnowman } from './game/snowman';
import * as events from './game/world/Events';
import * as guide from './game/guide';
import { buddyControl } from './game/world/Buddy';
import { useGame } from './game/store';
import * as views from './game/views';
import * as finale from './game/finale';
import * as stickers from './game/stickers';

if (TEST_MODE) Math.random = seededRandom(TEST_SEED);
trackParticipants(slot=>useGame.getState().players.some(child=>child.slot===slot&&!child.bot&&!child.asleep&&!child.picking));
resumeClassic();

if (import.meta.env.DEV || TEST_MODE) {
  // Handy for poking at the game from the browser console / automated checks.
  const w = window as unknown as { __silly?: Record<string, unknown> };
  w.__silly = { ...w.__silly, useCampaign, startQuest, activities };
  w.__silly = { ...w.__silly, runtime, chase, terrain, layout, useBook, useClub, useStudio, useGallery, useGardens, useCinema, useJourney, useGame, useSettings, useProgress, usePhotos, useStickers, useHunt, useSkyCourse, useSledding, useCoop, useSnowman, events, guide, buddyControl, perf, input, clock, views, playlog, playStats, useSky, faults, audio, finale, stickers };
}

// Preload the starting neighbourhood in the installed game. The dev harness
// deliberately opens on the large park, where the physics test suite starts.
if (import.meta.env.PROD && !TEST_MODE) useJourney.getState().visit(VILLAGE);
setupInstall();
playlog.startPlayLog(TEST_MODE);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
