import { useEffect, useRef, useState } from "react";
import { Music, VolumeX } from "lucide-react";
import { Button } from "@/components/ui/button";

// A soft music-box lullaby played by the browser itself; 0 is a rest.
const MELODY = [
  523.25, 659.25, 783.99, 659.25, 880, 783.99, 659.25, 0, 587.33, 698.46, 783.99, 698.46, 659.25,
  587.33, 523.25, 0, 440, 523.25, 659.25, 523.25, 587.33, 493.88, 392, 0, 440, 523.25, 587.33,
  659.25, 587.33, 523.25, 523.25, 0,
];

export function MusicToggle() {
  const [playing, setPlaying] = useState(false);
  const context = useRef<AudioContext | null>(null);
  const timer = useRef<number | null>(null);
  const step = useRef(0);

  const stop = () => {
    if (timer.current !== null) window.clearInterval(timer.current);
    timer.current = null;
    void context.current?.suspend();
  };

  const start = () => {
    const ctx = context.current ?? new AudioContext();
    context.current = ctx;
    void ctx.resume();
    const playNote = () => {
      const freq = MELODY[step.current % MELODY.length] ?? 0;
      step.current += 1;
      if (freq === 0) return;
      const now = ctx.currentTime;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.07, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.6);
      gain.connect(ctx.destination);
      for (const [multiple, type] of [
        [1, "sine"],
        [2, "triangle"],
      ] as const) {
        const osc = ctx.createOscillator();
        osc.type = type;
        osc.frequency.value = freq * multiple;
        const level = ctx.createGain();
        level.gain.value = multiple === 1 ? 1 : 0.25;
        osc.connect(level).connect(gain);
        osc.start(now);
        osc.stop(now + 1.7);
      }
    };
    playNote();
    timer.current = window.setInterval(playNote, 460);
  };

  useEffect(() => {
    return () => {
      if (timer.current !== null) window.clearInterval(timer.current);
      void context.current?.close();
    };
  }, []);

  const toggle = () => {
    if (playing) stop();
    else start();
    setPlaying(!playing);
  };

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      onClick={toggle}
      aria-pressed={playing}
      aria-label={playing ? "Apagar la música" : "Poner música suave"}
      title={playing ? "Apagar la música" : "Poner música suave"}
      className="rounded-full"
    >
      {playing ? <Music className="size-5" /> : <VolumeX className="size-5" />}
    </Button>
  );
}
