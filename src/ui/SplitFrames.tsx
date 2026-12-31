import { layoutRects, useViews } from '../game/views';

/** Thin dividers leave the scene clear. The matching portrait carries the seat colour and shape. */
export function SplitFrames() {
  const split = useViews((s) => s.split);
  const slots = useViews((s) => s.slots);
  const groups = useViews((s) => s.groups);
  if (!split || slots.length < 2) return null;
  const rects = layoutRects(slots.length, groups);
  return (
    <div className="pointer-events-none absolute inset-0 z-[5]" data-testid="split-frames" data-slots={slots.join(',')}>
      {slots.map((slot, i) => {
        const r = rects[i];
        const members = groups[i] ?? [slot];
        return (
          <div
            key={slot}
            data-members={members.join(',')}
            className="absolute"
            data-testid={`split-view-${slot}`}
            style={{
              left: `${r.x * 100}%`,
              top: `${r.y * 100}%`,
              width: `${r.w * 100}%`,
              height: `${r.h * 100}%`,
              boxShadow: 'inset 0 0 0 1.5px #fff, inset 0 0 0 2.5px #162d5133'
            }}
          />
        );
      })}
    </div>
  );
}
