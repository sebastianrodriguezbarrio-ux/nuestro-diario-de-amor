import { useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { BookHeart, BookOpen, Camera, Flower2, Mail, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { PageTitle, Section } from "@/components/diary/bits";
import { EnvelopeLetter } from "@/components/diary/envelope";
import { celebrate } from "@/components/diary/hearts";
import { useDiaryActions, useDiaryData } from "@/hooks/use-diary";
import {
  CUENTOS_URL,
  MOODS,
  blankEntry,
  daysTogether,
  formatFecha,
  greetingFor,
  phraseOfDay,
} from "@/lib/diary-logic";
import { pageHead } from "@/lib/head";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_diario/hoy")({
  head: () => pageHead("Hoy — Mi diario secreto", "Tu saludo, la frase de amor del día y los días que llevan juntos."),
  component: HoyPage,
});

const SHORTCUTS = [
  { to: "/diario", label: "Escribir en mi diario", icon: BookHeart },
  { to: "/sorpresas", label: "Mis cartas y sorpresas", icon: Mail },
  { to: "/suenos", label: "Sueños y deseos", icon: Sparkles },
  { to: "/gratitud", label: "Gratitud y metas", icon: Flower2 },
  { to: "/recuerdos", label: "Rincón de recuerdos", icon: Camera },
] as const;

function HoyPage() {
  const diary = useDiaryData();
  const actions = useDiaryActions();
  const [seed] = useState(() => Math.random());
  const [dismissed, setDismissed] = useState<string[]>([]);
  const [showing, setShowing] = useState<string | null>(null);

  const { settings, today } = diary;
  const todayEntry = diary.entries.find((entry) => entry.date === today);
  const days = daysTogether(settings.startDate, today);
  const phrase = phraseOfDay(
    today,
    diary.items.filter((item) => item.kind === "frase").map((item) => item.text),
  );
  const arrived = diary.letters.find(
    (letter) =>
      (letter.id === showing ||
        (!letter.locked && !letter.openedAt && letter.kind !== "cuando")) &&
      !dismissed.includes(letter.id),
  );

  const pickMood = (mood: string) => {
    actions.saveEntry.mutate(
      { ...(todayEntry ?? blankEntry(today)), mood },
      {
        onSuccess: () => {
          celebrate();
          toast.success("Guardé cómo te sientes hoy 💗");
        },
        onError: () => toast.error("No se pudo guardar. Inténtalo otra vez."),
      },
    );
  };

  return (
    <div className="space-y-6">
      <PageTitle title={greetingFor(settings.herName, seed)} subtitle={formatFecha(today)} />

      <div className="grid gap-6 md:grid-cols-3">
        <section className="bg-primary-gradient rounded-3xl p-6 text-primary-foreground shadow-lg md:col-span-2">
          <p className="text-sm font-bold uppercase tracking-widest opacity-90">Frase de amor de hoy</p>
          <p className="mt-3 font-script text-3xl leading-snug sm:text-4xl">“{phrase}”</p>
          <p className="mt-4 text-right font-hand text-xl">— {settings.hisName}</p>
        </section>

        <section className="soft-card flex flex-col items-center justify-center p-6 text-center">
          {days === null ? (
            <>
              <p className="text-4xl">🗓️</p>
              <p className="mt-2 font-bold">Falta la fecha en que empezaron</p>
              <Link to="/ajustes" className="mt-2 text-sm font-bold text-primary underline underline-offset-4">
                Ponerla en Ajustes
              </Link>
            </>
          ) : (
            <>
              <p className="font-display text-6xl text-primary">{days}</p>
              <p className="mt-1 font-bold">{days === 1 ? "día juntos" : "días juntos"} 💕</p>
            </>
          )}
        </section>
      </div>

      <Section title="¿Cómo te sientes hoy?">
        <div className="flex flex-wrap gap-2">
          {MOODS.map((mood) => (
            <button
              key={mood.id}
              type="button"
              onClick={() => pickMood(mood.id)}
              aria-pressed={todayEntry?.mood === mood.id}
              className={cn(
                "flex flex-col items-center gap-1 rounded-2xl border-2 border-transparent px-3 py-2 text-sm font-bold transition hover:scale-105",
                todayEntry?.mood === mood.id && "border-primary shadow-md",
              )}
              style={{ backgroundColor: `var(--mood-${mood.id})` }}
            >
              <span className="text-3xl" aria-hidden>
                {mood.emoji}
              </span>
              {mood.label}
            </button>
          ))}
        </div>
      </Section>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {SHORTCUTS.map(({ to, label, icon: Icon }) => (
          <Link key={to} to={to} className="soft-card flex items-center gap-3 p-4 font-bold transition hover:-translate-y-0.5">
            <span className="grid size-11 shrink-0 place-items-center rounded-full bg-secondary text-primary">
              <Icon className="size-5" />
            </span>
            {label}
          </Link>
        ))}
        <a href={CUENTOS_URL} target="_blank" rel="noreferrer" className="soft-card flex items-center gap-3 p-4 font-bold transition hover:-translate-y-0.5">
          <span className="grid size-11 shrink-0 place-items-center rounded-full bg-secondary text-primary">
            <BookOpen className="size-5" />
          </span>
          Nuestro libro de cuentos 📖
        </a>
      </div>

      {arrived && (
        <EnvelopeLetter
          key={arrived.id}
          letter={arrived}
          hisName={settings.hisName}
          onOpen={() => {
            setShowing(arrived.id);
            actions.openLetter.mutate(arrived.id);
            celebrate();
          }}
          onClose={() => {
            setDismissed((current) => [...current, arrived.id]);
            setShowing(null);
          }}
        />
      )}
    </div>
  );
}
