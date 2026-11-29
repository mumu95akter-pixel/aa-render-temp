import { useMemo } from 'react';
import { gsap } from 'gsap';

// GSAP normally animates in real time. Remotion renders frames out of order
// and in parallel, so instead we build a paused timeline once and seek it to
// the current frame's time on every render - fully deterministic.
//
//   const s = useGsap((tl, s) => {
//     tl.fromTo(s, { opacity: 0 }, { opacity: 1, duration: 0.5 });
//   }, frame / fps, [deps]);
//
// Use fromTo for the first tween of each property and `to` afterwards, so
// later tweens don't overwrite the starting values.
export const useGsap = (build, time, deps = []) => {
  const anim = useMemo(() => {
    const state = {};
    const tl = gsap.timeline({ paused: true, defaults: { lazy: false } });
    build(tl, state);
    return { tl, state };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  anim.tl.seek(Math.max(0, time), true);
  return { ...anim.state };
};
