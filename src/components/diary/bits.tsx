import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function PageTitle({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <header className="mb-6">
      <h1 className="font-display text-3xl text-primary sm:text-4xl">{title}</h1>
      {subtitle && <p className="mt-2 text-muted-foreground">{subtitle}</p>}
    </header>
  );
}

export function Section({
  title,
  children,
  className,
}: {
  title: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("soft-card p-5 sm:p-6", className)}>
      <h2 className="mb-4 font-display text-xl text-primary">{title}</h2>
      {children}
    </section>
  );
}

export function HeartLock({ open }: { open: boolean }) {
  const path = "M50 90C12 62 4 38 20 22c12-11 27-5 30 9 3-14 18-20 30-9 16 16 8 40-30 68z";
  return (
    <div className={cn("relative mx-auto h-40 w-40", open ? "heart-open" : "heartbeat")} aria-hidden>
      {(["left", "right"] as const).map((side) => (
        <svg
          key={side}
          viewBox="0 0 100 100"
          className={cn(
            "heart-half absolute inset-0 h-full w-full drop-shadow-lg",
            side === "left" ? "heart-left" : "heart-right",
          )}
          style={{ clipPath: side === "left" ? "inset(0 50% 0 0)" : "inset(0 0 0 50%)" }}
        >
          <path d={path} className="fill-primary" />
        </svg>
      ))}
      <svg
        viewBox="0 0 100 100"
        className={cn("absolute inset-0 h-full w-full transition-opacity duration-300", open && "opacity-0")}
      >
        <circle cx="50" cy="48" r="8" className="fill-primary-foreground" />
        <path d="M46 50h8l3 18H43z" className="fill-primary-foreground" />
      </svg>
      {open && <span className="pop-in absolute inset-0 grid place-items-center text-6xl">✨</span>}
    </div>
  );
}
