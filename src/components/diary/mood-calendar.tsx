import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MOODS, type EntryDTO } from "@/lib/diary-logic";
import { cn } from "@/lib/utils";

const WEEKDAYS = ["L", "M", "X", "J", "V", "S", "D"];

interface Props {
  entries: EntryDTO[];
  selected: string;
  today: string;
  onPick: (date: string) => void;
}

/** Month view where each day is painted with the mood she chose. */
export function MoodCalendar({ entries, selected, today, onPick }: Props) {
  const [month, setMonth] = useState(selected.slice(0, 7));
  const [followed, setFollowed] = useState(selected);
  if (followed !== selected) {
    setFollowed(selected);
    setMonth(selected.slice(0, 7));
  }

  const year = Number(month.slice(0, 4));
  const monthIndex = Number(month.slice(5, 7)) - 1;
  const first = new Date(Date.UTC(year, monthIndex, 1));
  const offset = (first.getUTCDay() + 6) % 7;
  const daysInMonth = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
  const byDate = new Map(entries.map((entry) => [entry.date, entry]));
  const title = new Intl.DateTimeFormat("es", { timeZone: "UTC", month: "long", year: "numeric" }).format(first);

  const shift = (delta: number) => {
    setMonth(new Date(Date.UTC(year, monthIndex + delta, 1)).toISOString().slice(0, 7));
  };

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <Button variant="ghost" size="icon" onClick={() => shift(-1)} aria-label="Mes anterior" className="rounded-full">
          <ChevronLeft className="size-4" />
        </Button>
        <p className="font-bold capitalize">{title}</p>
        <Button variant="ghost" size="icon" onClick={() => shift(1)} aria-label="Mes siguiente" className="rounded-full">
          <ChevronRight className="size-4" />
        </Button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-xs font-bold text-muted-foreground">
        {WEEKDAYS.map((day) => (
          <span key={day}>{day}</span>
        ))}
      </div>
      <div className="mt-1 grid grid-cols-7 gap-1">
        {Array.from({ length: offset }, (_, i) => (
          <span key={`vacio-${i}`} />
        ))}
        {Array.from({ length: daysInMonth }, (_, i) => {
          const date = `${month}-${String(i + 1).padStart(2, "0")}`;
          const entry = byDate.get(date);
          const mood = MOODS.find((m) => m.id === entry?.mood);
          return (
            <button
              key={date}
              type="button"
              onClick={() => onPick(date)}
              aria-label={`${i + 1}${mood ? `, ${mood.label}` : ""}`}
              aria-current={date === selected ? "date" : undefined}
              className={cn(
                "relative grid aspect-square place-items-center rounded-xl text-sm font-semibold transition hover:scale-105",
                !mood && "bg-muted",
                date === selected && "ring-2 ring-primary ring-offset-1 ring-offset-card",
                date === today && "underline decoration-primary decoration-2 underline-offset-2",
              )}
              style={mood ? { backgroundColor: `var(--mood-${mood.id})` } : undefined}
            >
              {mood ? <span aria-hidden>{mood.emoji}</span> : i + 1}
              {entry && entry.content.trim() !== "" && (
                <span className="absolute bottom-0.5 right-1 size-1.5 rounded-full bg-primary" aria-hidden />
              )}
            </button>
          );
        })}
      </div>
      <ul className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
        {MOODS.map((mood) => (
          <li key={mood.id} className="flex items-center gap-1">
            <span className="size-3 rounded-full" style={{ backgroundColor: `var(--mood-${mood.id})` }} />
            {mood.label}
          </li>
        ))}
      </ul>
    </div>
  );
}
