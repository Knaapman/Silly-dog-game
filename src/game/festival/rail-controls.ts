import { interval, railPoint, route, stations, terminus } from './rail';

export type Direction = 'left' | 'up' | 'down' | 'right';
export type Exit = { direction: Direction; to: number };

export function direction(x:number,z:number): Direction | null {
  const ax = Math.abs(x), az = Math.abs(z);
  if (Math.max(ax,az) < .55 || Math.abs(ax-az)<.12) return null;
  return ax > az ? (x<0 ? 'left' : 'right') : z<0 ? 'up' : 'down';
}

// Match the arrow to the track leaving the platform on screen. The far end
// of a curved section may actually be in another compass direction.
export function exitsFor(rail:number) {
  const exits: Exit[][] = stations.map(()=>[]);
  function connect(from:number,to:number) {
    const s = stations[from], ahead = railPoint(from,to,4 / interval(from,to));
    const turn = direction((ahead.x-s.x)/4,(ahead.z-s.z)/4);
    if (!turn) throw new Error('Onduidelijke richting bij '+s.name);
    exits[from].push({direction:turn,to});
  }
  for(let i=0;i<Math.min(stations.length,rail);i++) {
    connect(i,terminus(i));
    connect(terminus(i),i);
  }
  const order = ['left','up','down','right'];
  for (const choices of exits) choices.sort((a,b)=>order.indexOf(a.direction)-order.indexOf(b.direction));
  return exits;
}

export function railService(rail:number) {
  const order = route(rail), exits=exitsFor(rail);
  function automatic(from:number, arrivedFrom = -1) {
    const n = order.length;
    const i = order.findIndex((s,j) => s===from && (arrivedFrom<0 || order[(j+n-1)%n]===arrivedFrom));
    if (i>=0) return order[(i+1)%n];
    // After a deliberate reversal continue round the other way.
    const options = exits[from];
    return options.find(e=>e.to!==arrivedFrom && e.to!==0)?.to ??
      options.find(e=>e.to!==arrivedFrom)?.to ?? options[0]?.to ?? from;
  }
  return {automatic, exits};
}

// One nudge is enough. An unchanged throttle must not make a U-turn when
// the train reaches the next platform. A side held into the T is intentional.
export function chooseExit(exits:Exit[], previous:Direction|null, input:Direction|null, opening:boolean) {
  if (!input || (input===previous && !(opening && exits.length===3 && (input==='left'||input==='right')))) return;
  return exits.find(e=>e.direction===input)?.to;
}
