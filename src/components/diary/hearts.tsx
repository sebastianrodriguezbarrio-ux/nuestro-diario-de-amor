import { useEffect, useState } from "react";

interface Heart {
  id: number;
  left: number;
  delay: number;
  size: number;
  emoji: string;
}

const listeners = new Set<() => void>();

/** Sends little hearts floating up the screen. */
export function celebrate() {
  listeners.forEach((listener) => listener());
}

export function HeartBurst() {
  const [hearts, setHearts] = useState<Heart[]>([]);

  useEffect(() => {
    const emojis = ["💗", "💖", "💕", "🩷", "✨"];
    const listener = () => {
      const base = Date.now();
      const batch: Heart[] = Array.from({ length: 16 }, (_, i) => ({
        id: base + i,
        left: 5 + Math.random() * 90,
        delay: Math.random() * 0.6,
        size: 18 + Math.random() * 22,
        emoji: emojis[i % emojis.length] ?? "💗",
      }));
      setHearts((current) => [...current, ...batch]);
      window.setTimeout(() => {
        setHearts((current) => current.filter((h) => h.id < base || h.id >= base + 16));
      }, 3000);
    };
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }, []);

  return (
    <div className="pointer-events-none fixed inset-0 z-[60] overflow-hidden" aria-hidden>
      {hearts.map((heart) => (
        <span
          key={heart.id}
          className="heart-float absolute bottom-0 opacity-0"
          style={{
            left: `${heart.left}%`,
            fontSize: heart.size,
            animationDelay: `${heart.delay}s`,
          }}
        >
          {heart.emoji}
        </span>
      ))}
    </div>
  );
}
