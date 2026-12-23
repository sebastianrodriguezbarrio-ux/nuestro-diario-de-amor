import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Lock, Mail, MailOpen } from "lucide-react";
import { PageTitle, Section } from "@/components/diary/bits";
import { EnvelopeLetter } from "@/components/diary/envelope";
import { celebrate } from "@/components/diary/hearts";
import { useDiaryActions, useDiaryData } from "@/hooks/use-diary";
import { dayNumber, formatFecha, type LetterDTO } from "@/lib/diary-logic";
import { pageHead } from "@/lib/head";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_diario/sorpresas")({
  head: () => pageHead("Sorpresas — Mi diario secreto", "Cartas escondidas para fechas especiales y cartas para abrir cuando lo necesites."),
  component: SorpresasPage,
});

function SorpresasPage() {
  const diary = useDiaryData();
  const actions = useDiaryActions();
  const [openId, setOpenId] = useState<string | null>(null);
  const [wasOpened, setWasOpened] = useState(false);

  const groups: { title: string; empty: string; letters: LetterDTO[] }[] = [
    {
      title: "Cartas para fechas especiales",
      empty: "Todavía no hay cartas escondidas. Quizás pronto aparezca una… 💌",
      letters: diary.letters.filter((letter) => letter.kind === "fecha"),
    },
    {
      title: "Ábrelo cuando…",
      empty: "Aquí aparecerán las cartas para cuando las necesites.",
      letters: diary.letters.filter((letter) => letter.kind === "cuando"),
    },
    {
      title: "Cartitas y mensajes de voz",
      empty: "Aquí llegarán sus mensajitos.",
      letters: diary.letters.filter((letter) => letter.kind === "ahora"),
    },
  ];
  const current = diary.letters.find((letter) => letter.id === openId);

  const describe = (letter: LetterDTO) => {
    if (letter.locked && letter.unlockDate) {
      const left = dayNumber(letter.unlockDate) - dayNumber(diary.today);
      return `Se abre el ${formatFecha(letter.unlockDate, "corta")} · ${left === 1 ? "falta 1 día" : `faltan ${left} días`}`;
    }
    if (letter.openedAt) return "Ya la leíste · tócala para leerla otra vez";
    return "Sin abrir · tócala para abrirla";
  };

  return (
    <div className="space-y-6">
      <PageTitle title="Sorpresas para ti 💌" subtitle={`Cartas que ${diary.settings.hisName} dejó escondidas en tu diario.`} />
      {groups.map((group) => (
        <Section key={group.title} title={group.title}>
          {group.letters.length === 0 ? (
            <p className="text-muted-foreground">{group.empty}</p>
          ) : (
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {group.letters.map((letter) => (
                <li key={letter.id}>
                  <button
                    type="button"
                    disabled={letter.locked}
                    onClick={() => {
                      setWasOpened(letter.openedAt !== null);
                      setOpenId(letter.id);
                    }}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-2xl border-2 border-border bg-card p-4 text-left transition",
                      letter.locked ? "opacity-70" : "hover:-translate-y-0.5 hover:border-primary",
                      !letter.locked && !letter.openedAt && "border-primary bg-secondary",
                    )}
                  >
                    <span className="grid size-12 shrink-0 place-items-center rounded-full bg-primary-soft text-primary">
                      {letter.locked ? <Lock className="size-5" /> : letter.openedAt ? <MailOpen className="size-5" /> : <Mail className="size-5" />}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate font-bold">
                        {letter.kind === "cuando" ? `Ábrelo cuando ${letter.title}` : letter.title}
                      </span>
                      <span className="block text-sm text-muted-foreground">{describe(letter)}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Section>
      ))}

      {current && !current.locked && (
        <EnvelopeLetter
          key={current.id}
          letter={current.kind === "cuando" ? { ...current, title: `Ábrelo cuando ${current.title}` } : current}
          hisName={diary.settings.hisName}
          startOpen={wasOpened}
          onOpen={() => {
            actions.openLetter.mutate(current.id);
            celebrate();
          }}
          onClose={() => setOpenId(null)}
        />
      )}
    </div>
  );
}
