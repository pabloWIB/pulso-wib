import { useEffect, useRef } from "react";
export function useBeat(start, bpm, offset, volume) {
  const audio = useRef(null);
  const previous = useRef(-Infinity);
  function unlock() {
    audio.current ??= new AudioContext();
    audio.current.resume();
  }
  useEffect(() => {
    if (!start || !audio.current || !volume) return;
    const ctx = audio.current,
      period = 60000 / bpm;
    let last = -1;
    function tick() {
      const elapsed = Date.now() + offset - Date.parse(start);
      const n = Math.floor(elapsed / period);
      if (
        n < 0 ||
        n <= last ||
        elapsed % period > 100 ||
        performance.now() - previous.current < 180
      )
        return;
      last = n;
      previous.current = performance.now();
      const o = ctx.createOscillator(),
        g = ctx.createGain(),
        t = ctx.currentTime;
      o.frequency.value = 660;
      g.gain.setValueAtTime(volume / 300, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
      o.connect(g).connect(ctx.destination);
      o.start();
      o.stop(t + 0.08);
    }
    const timer = setInterval(tick, 15);
    return () => clearInterval(timer);
  }, [start, bpm, offset, volume]);
  useEffect(
    () => () => {
      audio.current?.close();
    },
    [],
  );
  return unlock;
}
