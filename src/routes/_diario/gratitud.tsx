import { useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Plus, Star, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { PageTitle, Section } from "@/components/diary/bits";
import { celebrate } from "@/components/diary/hearts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useDiaryActions, useDiaryData } from "@/hooks/use-diary";
import { EMPTY_ITEM_DATA, addDays, formatFecha } from "@/lib/diary-logic";
import { pageHead } from "@/lib/head";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_diario/gratitud")({
  head: () => pageHead("Gratitud y metas — Mi diario secreto", "Tres cosas bonitas de cada día y tus metas y hábitos con estrellitas."),
  component: GratitudPage,
});

const WEEK_LETTERS = ["D", "L", "M", "X", "J", "V", "S"];

function GratitudPage() {
  const diary = useDiaryData();
  const actions = useDiaryActions();
  const { today } = diary;
  const fail = () => toast.error("No se pudo guardar. Inténtalo otra vez.");

  const gratitudes = diary.items.filter((item) => item.kind === "gratitud");
  const todays = gratitudes.find((item) => item.itemDate === today);
  const [cosas, setCosas] = useState<string[]>(() => [0, 1, 2].map((i) => todays?.data.cosas[i] ?? ""));
  const [goal, setGoal] = useState("");
  const goals = diary.items.filter((item) => item.kind === "meta");
  const week = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6));

  const saveGratitude = (event: FormEvent) => {
    event.preventDefault();
    actions.saveItem.mutate(
      { id: todays?.id ?? null, kind: "gratitud", text: "", done: false, itemDate: today, data: { ...EMPTY_ITEM_DATA, cosas } },
      {
        onSuccess: () => {
          celebrate();
          toast.success("Guardé tus tres cosas bonitas 🌸");
        },
        onError: fail,
      },
    );
  };

  const addGoal = (event: FormEvent) => {
    event.preventDefault();
    const value = goal.trim();
    if (!value) return;
    actions.saveItem.mutate(
      { id: null, kind: "meta", text: value, done: false, itemDate: null, data: EMPTY_ITEM_DATA },
      { onSuccess: () => setGoal(""), onError: fail },
    );
  };

  return (
    <div>
      <PageTitle title="Gratitud y metas 🌸" subtitle="Lo bonito de hoy y lo que quieres lograr." />
      <div className="grid gap-6 lg:grid-cols-2">
        <Section title="Tres cosas bonitas de hoy">
          <form onSubmit={saveGratitude} className="space-y-2">
            {cosas.map((value, index) => (
              <div key={index} className="flex items-center gap-2">
                <span className="font-display text-xl text-primary">{index + 1}.</span>
                <Input
                  value={value}
                  onChange={(event) => setCosas(cosas.map((c, i) => (i === index ? event.target.value : c)))}
                  aria-label={`Cosa bonita ${index + 1}`}
                  placeholder="Hoy agradezco…"
                  maxLength={300}
                  className="h-11 rounded-full bg-card"
                />
              </div>
            ))}
            <Button type="submit" disabled={actions.saveItem.isPending} className="rounded-full">
              Guardar gratitud 💗
            </Button>
          </form>
          {gratitudes.filter((item) => item.itemDate !== today).length > 0 && (
            <ul className="mt-5 space-y-3">
              {gratitudes
                .filter((item) => item.itemDate !== today)
                .sort((a, b) => (b.itemDate ?? "").localeCompare(a.itemDate ?? ""))
                .slice(0, 30)
                .map((item) => (
                  <li key={item.id} className="rounded-2xl bg-muted p-3">
                    <p className="text-xs font-bold capitalize text-muted-foreground">{item.itemDate ? formatFecha(item.itemDate) : ""}</p>
                    <ul className="font-hand text-xl">
                      {item.data.cosas.filter((c) => c.trim() !== "").map((c, i) => (
                        <li key={i}>🌷 {c}</li>
                      ))}
                    </ul>
                  </li>
                ))}
            </ul>
          )}
        </Section>

        <Section title="Metas y hábitos con estrellitas">
          <form onSubmit={addGoal} className="flex gap-2">
            <Input value={goal} onChange={(event) => setGoal(event.target.value)} placeholder="Tomar más agua, leer 10 páginas…" aria-label="Nueva meta o hábito" maxLength={300} className="h-11 rounded-full bg-card" />
            <Button type="submit" className="h-11 shrink-0 rounded-full">
              <Plus /> Añadir
            </Button>
          </form>
          {goals.length === 0 ? (
            <p className="mt-4 text-muted-foreground">Añade una meta y gana una estrellita cada día que la cumplas.</p>
          ) : (
            <ul className="mt-4 space-y-3">
              {goals.map((item) => (
                <li key={item.id} className="rounded-2xl bg-muted p-3">
                  <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
                    <p className="min-w-0 font-bold">{item.text}</p>
                    <div className="flex items-center gap-1">
                      <span className="text-sm font-bold text-muted-foreground">{item.data.estrellas.length} ⭐</span>
                      <Button variant="ghost" size="icon-sm" aria-label={`Borrar ${item.text}`} onClick={() => actions.deleteItem.mutate(item.id, { onError: fail })} className="rounded-full text-muted-foreground">
                        <Trash2 />
                      </Button>
                    </div>
                  </div>
                  <div className="mt-2 flex gap-1.5">
                    {week.map((day) => {
                      const earned = item.data.estrellas.includes(day);
                      const letter = WEEK_LETTERS[new Date(`${day}T00:00:00Z`).getUTCDay()];
                      return (
                        <button
                          key={day}
                          type="button"
                          aria-pressed={earned}
                          aria-label={`${formatFecha(day)}: ${earned ? "quitar estrellita" : "poner estrellita"}`}
                          onClick={() => {
                            const estrellas = earned ? item.data.estrellas.filter((d) => d !== day) : [...item.data.estrellas, day];
                            actions.saveItem.mutate(
                              { id: item.id, kind: "meta", text: item.text, done: false, itemDate: null, data: { ...item.data, estrellas } },
                              { onSuccess: () => !earned && celebrate(), onError: fail },
                            );
                          }}
                          className={cn("flex flex-1 flex-col items-center rounded-xl py-1 text-xs font-bold transition hover:scale-105", day === today ? "bg-secondary" : "bg-card")}
                        >
                          {letter}
                          <Star className={cn("size-5", earned ? "fill-gold text-gold" : "text-border")} />
                        </button>
                      );
                    })}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Section>
      </div>
    </div>
  );
}
