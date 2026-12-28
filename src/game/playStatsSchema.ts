import { activities, label } from './campaign/catalog';
export const events = [
  'help',
  'start',
  'retry',
  'finish',
  'leave',
  'star1',
  'star2',
  'star3',
  'crown',
  'find',
  'checkpoint',
  'attempt',
  'success',
  'goal',
  'visit',
  'seconds',
  'clean',
  'short',
  'replay',
  'finishSeconds'
] as const;
export type Event = (typeof events)[number];
export type Activity = {
  key: string;
  counts: Partial<Record<Event, number>>;
  retries: number[];
  checkpoints: number[];
};
export const BUILD = 'silly-park-leeft';
export const STATS_PATH = '/__local/speeloverzicht';
export const parkEventNames = {
  chick: 'Het verdwenen kuiken',
  bear: 'Knuffel in nood',
  dino: 'Waar is mama?',
  hat: 'Opa’s hoed',
  bridge: 'De kapotte brug',
  ice: 'Het grote ijsfeest',
  penguin: 'Pinguïns op het ijs',
  crab: 'De krabbenband',
  balloons: 'Ballonnenfeest',
  lights: 'Vuurvliegjes',
  cloud: 'De regenboogwolk'
};
export const labels = new Set([
  ...activities.map(q=>label(q.id)),
  ...Object.values(parkEventNames).map((name) => 'Verrassing · ' + name),
  'Kraan',
  'Eendjes',
  'Surfen',
  'Uilenfamilie',
  'Schapen drijven',
  'Stampie',
  'Slee groen',
  'Slee blauw',
  'Slee zwart',
  'Achtbaan',
  'Reuzenrad',
  'Geheim · Koningsplons',
  'Geheim · Popcornregen',
  ...[
    'Wolkenzigzag',
    'Blokkensprint',
    'Vulkaansprong',
    'Vulkaansprong · Tweeling',
    'Hooibaalsprint',
    'Hooibaalsprint · Kuikens',
    'Sneeuwtopsprint',
    'Sneeuwtopsprint · Sneeuwbal',
    'Vuurtorensprint',
    'Vuurtorensprint · Golf',
    'Spokensprint'
  ].map((name) => 'Sprint · ' + name),
  ...['Boomtoppen', 'Getijdentempel', 'Appelspoor', 'Draaimolen'].flatMap((n) => [1, 2, 3].map((i) => n + ' ' + i)),
  ...[
    'De buurt',
    'Dromenland',
    'Bouwplaats',
    'Dinovallei',
    'Boerderij',
    'Sneeuwberg',
    'Spetterbaai',
    'Kermis',
    'Springbos',
    'Wolkenhaven'
  ].map((n) => 'Gebied · ' + n),
  ...[
    'Post voor jou!',
    'Opa is wakker!',
    'In de was!',
    'Mijn bed!',
    'Op het dak!',
    'Boodschappen!',
    'Meloenensoep!',
    'IJskoud!',
    'Samen op pad!',
    'Hoger en hoger!',
    'Eendenfamilie!',
    'Kletsnat!',
    'Oeps!',
    'Begraven schat!',
    'Toverkracht!',
    'Dubbele pret!',
    'Modderbad!',
    'Ik zweef!',
    'Op een walvis!',
    'Sterrenfeest!',
    'Kippenvel!',
    'Bosbel!',
    'Plons!',
    'Raak!',
    'Sneeuwpret!',
    'Aan de haak!',
    'Kiepwagen!',
    'Wolkenkrabber!',
    'Picknick!',
    'Knuffel van opa!',
    'IJspret!',
    'Poolvriendje!',
    'Sterrenstunt!',
    'Optocht!',
    'Wortelfeest!',
    'Bellenrit!',
    'Bloemensafari!',
    'Zandpaleis!',
    'Hoofdprijs!',
    'Nieuw maatje!',
    'Boomhut!',
    'Een springei!',
    'Goedemorgen!',
    'Brandweer!',
    'Bloemenfeest!',
    'Kampvuurfeest!',
    'Op de foto!',
    'Een baby!'
  ].map((n) => 'Foto · ' + n)
]);

export const syncStates = ['local', 'linked', 'pending', 'synced', 'paused', 'clearing', 'cleared', 'blocked', 'unknown'] as const;
export type SyncState = (typeof syncStates)[number];
