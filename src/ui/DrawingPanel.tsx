import { useLayoutEffect, useReducer, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { playTap, playTwinkle, playXylo } from '../game/audio';
import { PLAYER_COLORS, PLAYER_SHAPES } from '../game/config';
import { Desk } from '../game/drawing/desk';
import { album, bringToLife, chooseDrawing, places, saveDraft, useGallery } from '../game/drawing/gallery';
import { hasPaint, paints, paper, size, widthOf, type Sketch } from '../game/drawing/sketch';
import { leaveStudio, studioLabels, useStudioControls } from '../game/play/studio';
import { setPetMode } from '../game/play/companion-state';
import { PlayerShapeIcon } from './PlayerShapeIcon';
import { DrawingIcon, menu, titles } from './DrawingIcons';
import './Drawing.css';

type Mode = 'paper' | 'tools' | 'gallery' | 'friend' | 'replace' | 'confirm' | 'birth';
function makeSession(slot: number) {
  return {
    desk: new Desk(album(slot).draft, slot), mode: 'paper' as Mode, focus: 0, selected: 0,
    direction: 0, repeat: 0, edge: 0, pointer: -1, birth: 0, dirty: false, awaitCentre: false
  };
}
function paint(canvas: HTMLCanvasElement, picture: Sketch) {
  const c = canvas.getContext('2d');
  if (!c) return;
  c.clearRect(0, 0, size, size);
  for (let n = 0; n < picture.pixels.length; n++) {
    const color = picture.pixels[n];
    if (!color) continue;
    c.fillStyle = picture.colors[color];
    c.fillRect(n % size, Math.floor(n / size), 1, 1);
  }
}
function Portrait({ sketch }: { sketch: Sketch }) {
  const canvas = useRef<HTMLCanvasElement>(null!);
  // The family reset may empty the book just before the seat unmounts.
  useLayoutEffect(() => { if (sketch) paint(canvas.current, sketch); }, [sketch]);
  return <canvas ref={canvas} width={size} height={size} />;
}

export function DrawingPanel({ slot }: { slot: number }) {
  const [s] = useState(() => makeSession(slot));
  const { desk } = s;
  const [, refresh] = useReducer(n => n + 1, 0);
  const canvas = useRef<HTMLCanvasElement>(null);
  const cursor = useRef<HTMLDivElement>(null);
  const tray = useRef<HTMLDivElement>(null);
  const book = useGallery(state => state.albums[slot]);
  const [confirm, back, undo, tools] = studioLabels(slot);
  const color = PLAYER_COLORS[slot];
  const onPaper = s.mode === 'paper' || s.mode === 'tools' || s.mode === 'birth';
  const browsing = s.mode === 'gallery' || s.mode === 'replace';

  function renderSheet(changed: boolean) {
    if (canvas.current && changed) paint(canvas.current, desk.sheet);
    if (!cursor.current) return;
    cursor.current.style.left = (desk.cursor.x + .5) / size * 100 + '%';
    cursor.current.style.top = (desk.cursor.y + .5) / size * 100 + '%';
  }
  useLayoutEffect(() => { renderSheet(true); });
  useLayoutEffect(() => {
    let original = album(slot);
    const keep = () => {
      if (s.dirty && album(slot) === original) {
        saveDraft(slot, s.desk.sheet);
        original = album(slot);
      }
    };
    window.addEventListener('pagehide', keep);
    return () => {
      // Leaving for the map or losing a controller keeps the unfinished
      // drawing. A family reset has already replaced the whole album.
      window.removeEventListener('pagehide', keep);
      keep();
    };
  }, [s, slot]);
  function show(mode: Mode, focus = 0) {
    desk.down = false;
    s.pointer = -1;
    s.mode = mode;
    s.focus = focus;
    s.edge = 0;
    s.repeat = .23;
    refresh();
  }
  function close() {
    if (s.dirty) saveDraft(slot, desk.sheet);
    s.dirty = false;
    leaveStudio(slot);
  }
  function cancel() {
    if (s.mode === 'friend' || s.mode === 'confirm') return show(s.mode === 'friend' ? 'gallery' : 'replace', s.selected);
    if (s.mode === 'paper' && !desk.down) return close();
    show('paper');
  }
  function history(redo = false) {
    desk.undo(redo);
    s.dirty = true;
    playTap();
    show('paper');
  }
  function startBirth(index: number) {
    s.selected = index;
    s.birth = .64;
    playTwinkle();
    show('birth');
  }
  function select(index: number) {
    if (s.mode === 'birth') return;
    if (s.mode === 'gallery' || s.mode === 'replace') {
      if (index >= places) {
        if (index === places) return show('paper');
        if (index === places + 1 && s.mode === 'gallery') {
          chooseDrawing(slot, -1);
          return close();
        }
        return close();
      }
      if (!book.drawings[index]) return show('paper');
      s.selected = index;
      return s.mode === 'replace' ? show('confirm', 2) : show('friend');
    }
    if (s.mode === 'friend' || s.mode === 'confirm') {
      if (index === 2) return cancel();
      if (s.mode === 'confirm') return index === 0 ? startBirth(s.selected) : show('paper');
      if (index === 0) {
        chooseDrawing(slot, s.selected);
        setPetMode(slot, 'follow');
        return close();
      }
      desk.replace(book.drawings[s.selected]);
      s.dirty = true;
      return show('paper');
    }
    const key = menu[index];
    if (index < 8) {
      desk.brush.color = index + 1;
      if (desk.brush.tool === 'eraser') desk.setTool('brush');
      playXylo(index, undefined, .36);
    } else switch (key) {
      case 'brush': case 'fill': case 'eraser': case 'body': case 'heart':
      case 'eye': case 'ear': case 'leg': case 'wing': case 'tail':
        desk.setTool(key);
        break;
      case 'size': desk.brush.width = (desk.brush.width + 1) % 3; break;
      case 'mirror': desk.brush.mirror = !desk.brush.mirror; break;
      case 'undo': return history();
      case 'redo': return history(true);
      case 'blank': desk.replace(paper()); s.dirty = true; break;
      case 'exit': return close();
      case 'magic':
        desk.surprise(book.drawings);
        desk.move(39, 6);
        s.dirty = true;
        playTwinkle();
        break;
      case 'gallery': return show('gallery', Math.max(0, book.active));
      case 'life':
        if (!hasPaint(desk.sheet)) return show('tools', menu.indexOf('magic'));
        if (book.drawings.length === places) return show('replace');
        return startBirth(book.drawings.length);
    }
    show('paper');
  }
  function toolbox() {
    show('tools', menu.indexOf(hasPaint(desk.sheet) ? 'life' : 'magic'));
  }
  function mark() {
    desk.tap();
    s.dirty = true;
    refresh();
  }
  useStudioControls(slot, (f, dt) => {
    if (s.mode === 'birth') {
      s.birth -= dt;
      if (s.birth <= 0 && bringToLife(slot, desk.sheet, s.selected)) {
        s.dirty = false;
        leaveStudio(slot);
      }
      return;
    }
    if (f.pressed.bonk) return cancel();
    if (f.pressed.noise) return s.mode === 'paper' ? toolbox() : show('paper');
    if (f.pressed.lick && (s.mode === 'paper' || s.mode === 'tools')) return history();
    if (s.pointer !== -1) return;
    if (!f.x && !f.z) s.awaitCentre = false;
    if (s.awaitCentre && !f.pressed.jump) return;
    if (s.mode === 'paper') {
      if (f.pressed.jump) mark();
      if (!f.x && !f.z) { s.edge = 0; return; }
      const x = desk.cursor.x + f.x * 32 * dt, y = desk.cursor.y + f.z * 32 * dt;
      desk.move(x, y);
      renderSheet(desk.down);
      // Push past the edge with the brush lifted to reach every button
      // using only the stick and confirm, including Back and the gallery.
      s.edge = !desk.down && (x < 0 || y < 0 || x > size - 1 || y > size - 1) ? s.edge + dt : 0;
      if (s.edge > .22) {
        s.awaitCentre = true;
        toolbox();
      }
      return;
    }
    if (f.pressed.jump) return select(s.focus);
    const direction = Math.abs(f.x) > Math.abs(f.z) ? Math.sign(f.x) : Math.sign(f.z) * 2;
    if (!direction || Math.max(Math.abs(f.x), Math.abs(f.z)) < .4) {
      s.direction = 0;
      return;
    }
    s.repeat -= dt;
    if (s.direction === direction && s.repeat > 0) return;
    s.repeat = s.direction === direction ? .165 : .35;
    s.direction = direction;
    const n = s.mode === 'tools' ? menu.length : s.mode === 'gallery' || s.mode === 'replace' ? 9 : 3;
    const columns = s.mode === 'tools' && tray.current ? Number(getComputedStyle(tray.current).getPropertyValue('--cols')) : 3;
    const change = Math.abs(direction) === 2 ? Math.sign(direction) * columns : direction;
    s.focus = (s.focus + change + n) % n;
    refresh();
  });

  function drag(e: PointerEvent<HTMLCanvasElement>) {
    if (s.pointer !== e.pointerId) return;
    const rect = e.currentTarget.getBoundingClientRect();
    desk.move((e.clientX - rect.x) * size / rect.width - .5, (e.clientY - rect.y) * size / rect.height - .5);
    renderSheet(desk.down);
  }
  function lift(e: PointerEvent<HTMLCanvasElement>) {
    if (s.pointer !== e.pointerId) return;
    s.pointer = -1;
    desk.down = false;
    refresh();
  }
  const tool = desk.brush;
  const title = onPaper ? 'Teken een vriendje' : s.mode === 'replace' ? 'Wie mag je vervangen?' :
    s.mode === 'confirm' ? 'Dit vriendje vervangen?' : 'Mijn vriendjes';
  return (
    <div className="drawing-panel" data-mode={s.mode} style={{ '--kid': color } as CSSProperties}>
      <div className="drawing-desk">
        <header><PlayerShapeIcon shape={PLAYER_SHAPES[slot]} color={color} size={28} /><b>{title}</b>
          <button aria-label="Terug" onClick={cancel}>×</button>
        </header>
        {onPaper ? <div className="drawing-work">
          <div className="drawing-sheet">
            <canvas width={size} height={size} ref={canvas} aria-label="Tekenpapier"
              onPointerDown={e => {
                if (s.pointer !== -1 || s.mode === 'birth') return;
                show('paper');
                e.currentTarget.setPointerCapture(e.pointerId);
                s.pointer = e.pointerId;
                drag(e);
                mark();
              }} onPointerMove={drag} onPointerUp={lift} onPointerCancel={lift} onLostPointerCapture={lift} />
            <div className="drawing-nib" ref={cursor} data-down={desk.down} style={{
              background: tool.tool === 'eraser' ? '#fff' : paints[tool.color],
              width: (widthOf(tool) * 2 + 1) / size * 100 + '%'
            }} />
          </div>
          <div className="drawing-tools" ref={tray}>
            {menu.map((id, i) => <button key={id} title={titles[id]} aria-label={titles[id]} data-tool={id}
              data-picked={i === tool.color - 1 || tool.tool === id || (id === 'mirror' && tool.mirror)}
              data-cursor={s.mode === 'tools' && i === s.focus} onClick={() => select(i)}>
              <DrawingIcon id={id} color={tool.color} width={tool.width} />
            </button>)}
          </div>
        </div> : <div className="drawing-book">
          {browsing ? Array.from({ length: places }, (_, i) =>
            <button key={i} onClick={() => select(i)} data-picture={i} aria-label={'Vriendje ' + (i + 1)}
              data-cursor={s.focus === i} data-picked={book.active === i}>
              {book.drawings[i] ? <Portrait sketch={book.drawings[i]} /> : <DrawingIcon id="blank" />}
            </button>
          ) : <div className="drawing-detail"><Portrait sketch={book.drawings[s.selected]} /></div>}
          {(browsing ? ['Verder tekenen', s.mode === 'gallery' ? 'Thuisblijven' : 'Bewaar voor later', 'Stoppen'] :
            [s.mode === 'friend' ? 'Kom mee!' : 'Vervangen', 'Tekenen', 'Terug']).map((label, i) => {
              const index = browsing ? places + i : i;
              return <button key={i} onClick={() => select(index)} data-cursor={s.focus === index}>
                <DrawingIcon id={browsing ? (['brush', 'gallery', 'exit'] as const)[i] : (['life', 'brush', 'undo'] as const)[i]} />
                <b>{label}</b>
              </button>;
            })}
        </div>}
        <footer>
          <span><kbd>{confirm}</kbd>{s.mode === 'paper' ? desk.down ? 'Pen op' : 'Tekenen' : 'Kies'}</span>
          {onPaper && <><span><kbd>{tools}</kbd>Spullen</span><span><kbd>{undo}</kbd>Herstel</span></>}
          <span><kbd>{back}</kbd>Terug</span>
        </footer>
      </div>
    </div>
  );
}
