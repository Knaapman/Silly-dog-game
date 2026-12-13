import { rebuildGraphics } from './graphicsRecovery';
import { useThree } from '@react-three/fiber';
import { Children, Component, isValidElement, useEffect, type ReactNode } from 'react';
import { reportFault } from './faults';

// Keeping a failure small (see faults.ts). A part of the park that throws while it's being built
// or drawn is left out, instead of React taking the whole picture down with it.

/** One part on its own: if it throws while being built or drawn, it's left out (and `onFail` runs). */
export class Safe extends Component<{ name: string; onFail?: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: unknown) {
    reportFault(`${this.props.name} was left out`, error);
    this.props.onFail?.();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/** Each child on its own: one that fails is left out, and the rest of the park stays. */
export function Contained({ children }: { children: ReactNode }) {
  return (
    <>
      {Children.map(children, (child, i) => {
        if (!child) return child;
        const type = isValidElement(child) ? (child.type as { name?: string }) : undefined;
        return <Safe name={type?.name || `part ${i + 1}`}>{child}</Safe>;
      })}
    </>
  );
}

// Allow a transient GPU reset to recover in place. If that fails, replace
// only the 3D canvas, keeping the session, joined controllers and book.
export function GraphicsWatch() {
  const gl = useThree((s) => s.gl);
  useEffect(() => {
    const canvas = gl.domElement;
    let timer = 0;
    const lost = (event: Event) => {
      event.preventDefault();
      reportFault('graphics', new Error('the graphics card dropped out'), 'warn');
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        if (gl.getContext().isContextLost()) rebuildGraphics();
      }, 3000);
    };
    const restored = () => {
      window.clearTimeout(timer);
      gl.resetState();
      gl.setRenderTarget(null);
      gl.setScissorTest(false);
      gl.setViewport(0, 0, canvas.width / gl.getPixelRatio(), canvas.height / gl.getPixelRatio());
    };
    canvas.addEventListener('webglcontextlost', lost);
    canvas.addEventListener('webglcontextrestored', restored);
    return () => {
      window.clearTimeout(timer);
      canvas.removeEventListener('webglcontextlost', lost);
      canvas.removeEventListener('webglcontextrestored', restored);
    };
  }, [gl]);
  return null;
}
