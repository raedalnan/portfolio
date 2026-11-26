import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';

export default function PerfSampler({ onSample }) {
  const info = useThree(state => state.gl.info);
  const sample = useRef({ time: 0, frames: 0, ready: false });

  useEffect(() => {
    const previous = info.autoReset;
    info.autoReset = false;
    info.reset();
    return () => {
      info.autoReset = previous;
      info.reset();
    };
  }, [info]);

  useFrame((_, delta) => {
    const window = sample.current;
    // Runs before the composer. The counters contain all passes from the previous frame.
    if (window.ready) {
      window.time += delta;
      window.frames++;
      if (window.time >= .5) {
        onSample({
          fps: Math.round(window.frames / window.time),
          frameMs: (1000 * window.time / window.frames).toFixed(1),
          calls: info.render.calls,
          triangles: info.render.triangles,
        });
        window.time = 0;
        window.frames = 0;
      }
    }
    window.ready = true;
    info.reset();
  });
  return null;
}
