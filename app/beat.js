import { useCallback, useEffect, useRef, useState } from "react";

export function useBeat(start, bpm, offset, volume) {
  const audio = useRef(null);
  const gain = useRef(null);
  const [running, setRunning] = useState(false);
  const [generation, reset] = useState(0);
  const skew = useRef(offset);
  const notify = useCallback((request = false) => {
    const ctx = audio.current;
    if (!ctx || ctx.state === "closed") return;
    // Short, soft chat pops use their own gain, independent of the beat.
    for (const delay of request ? [0, 0.13] : [0]) {
      const pop = ctx.createOscillator();
      const level = ctx.createGain();
      const t = ctx.currentTime + delay;
      pop.frequency.setValueAtTime(880, t);
      pop.frequency.exponentialRampToValueAtTime(1250, t + 0.045);
      level.gain.setValueAtTime(0, t);
      level.gain.linearRampToValueAtTime(0.095, t + 0.008);
      level.gain.exponentialRampToValueAtTime(0.0001, t + 0.115);
      pop.connect(level).connect(ctx.destination);
      pop.start(t);
      pop.stop(t + 0.12);
    }
  }, []);
  useEffect(() => {
    skew.current = offset;
  }, [offset]);

  function unlock() {
    if (!audio.current || audio.current.state === "closed") {
      const ctx = new AudioContext();
      audio.current = ctx;
      gain.current = ctx.createGain();
      gain.current.connect(ctx.destination);
      ctx.onstatechange = () => setRunning(ctx.state === "running");
    }
    const ctx = audio.current;
    setRunning(ctx.state === "running");
    ctx
      .resume()
      .then(() => setRunning(ctx.state === "running"))
      .catch(() => setRunning(false));
  }

  useEffect(() => {
    if (gain.current) gain.current.gain.value = volume / 300;
  }, [volume, start, running]);

  useEffect(() => {
    function resume() {
      if (document.hidden || !start || !audio.current) return;
      reset((n) => n + 1);
      if (audio.current.state !== "running") unlock();
    }
    document.addEventListener("visibilitychange", resume);
    return () => document.removeEventListener("visibilitychange", resume);
  }, [start]);

  useEffect(() => {
    if (!start || !running || !audio.current) return;
    const ctx = audio.current;
    // One full beat of audio, looped by Web Audio even if JS timers are throttled.
    const rate = ctx.sampleRate;
    const frames = Math.round((rate * 60) / bpm);
    const buffer = ctx.createBuffer(1, frames, rate);
    const samples = buffer.getChannelData(0);
    for (let i = 0; i < rate * 0.07; i++) {
      const t = i / rate;
      samples[i] = Math.sin(2 * Math.PI * 660 * t) * Math.exp(-120 * t);
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.connect(gain.current);
    const elapsed = (Date.now() + skew.current - Date.parse(start)) / 1000;
    source.start(
      ctx.currentTime + Math.max(0, -elapsed),
      Math.max(0, elapsed) % (60 / bpm),
    );
    return () => {
      source.stop();
      source.disconnect();
    };
  }, [start, bpm, running, generation]);

  useEffect(
    () => () => {
      if (audio.current) {
        audio.current.onstatechange = null;
        audio.current.close();
      }
    },
    [],
  );
  return { unlock, notify, suspended: !running };
}
