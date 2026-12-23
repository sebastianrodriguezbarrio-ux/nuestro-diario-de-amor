import { useRef, useState, type ChangeEvent, type PointerEvent as ReactPointerEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight, ImagePlus, Minus, Plus, RotateCw, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { PageTitle, Section } from "@/components/diary/bits";
import { celebrate } from "@/components/diary/hearts";
import { MoodCalendar } from "@/components/diary/mood-calendar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { shrinkImage, useDiaryActions, useDiaryData, useSignedUrls, useUpload } from "@/hooks/use-diary";
import {
  FONTS,
  FRAMES,
  MOODS,
  PAPERS,
  STICKERS,
  WASHI,
  addDays,
  blankEntry,
  formatFecha,
  type EntryDTO,
  type Sticker,
} from "@/lib/diary-logic";
import { pageHead } from "@/lib/head";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_diario/diario")({
  head: () => pageHead("Diario — Mi diario secreto", "Tus páginas con renglones, stickers, fotos tipo polaroid y tu estado de ánimo de cada día."),
  component: DiarioPage,
});

function DiarioPage() {
  const diary = useDiaryData();
  const [date, setDate] = useState(diary.today);
  const entry = diary.entries.find((item) => item.date === date) ?? blankEntry(date);

  return (
    <div>
      <PageTitle title="Mi diario 📔" subtitle="Escribe, pega stickers y guarda tu día." />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div>
          <div className="mb-3 flex items-center justify-between gap-2">
            <Button variant="secondary" onClick={() => setDate(addDays(date, -1))} className="rounded-full">
              <ChevronLeft /> Página anterior
            </Button>
            {date !== diary.today && (
              <Button variant="ghost" onClick={() => setDate(diary.today)} className="rounded-full">
                Ir a hoy
              </Button>
            )}
            <Button variant="secondary" onClick={() => setDate(addDays(date, 1))} className="rounded-full">
              Página siguiente <ChevronRight />
            </Button>
          </div>
          <PageEditor key={date} initial={entry} />
        </div>
        <aside>
          <Section title="Calendario de ánimo">
            <MoodCalendar entries={diary.entries} selected={date} today={diary.today} onPick={setDate} />
          </Section>
        </aside>
      </div>
    </div>
  );
}

function PageEditor({ initial }: { initial: EntryDTO }) {
  const actions = useDiaryActions();
  const upload = useUpload();
  const [draft, setDraft] = useState(initial);
  const [dirty, setDirty] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const pageRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: string; dx: number; dy: number } | null>(null);
  const urls = useSignedUrls(draft.photos.map((photo) => photo.path));
  const font = FONTS.find((item) => item.id === draft.font) ?? FONTS[0];

  const change = (patch: Partial<EntryDTO>) => {
    setDraft((current) => ({ ...current, ...patch }));
    setDirty(true);
  };
  const changeSticker = (id: string, patch: Partial<Sticker>) => {
    change({ stickers: draft.stickers.map((s) => (s.id === id ? { ...s, ...patch } : s)) });
  };

  const addSticker = (kind: Sticker["kind"], value: string) => {
    const id = `${Date.now()}-${Math.round(Math.random() * 1e6)}`;
    const sticker: Sticker = {
      id,
      kind,
      value,
      x: 15 + Math.random() * 60,
      y: 8 + Math.random() * 30,
      rot: Math.round(Math.random() * 24 - 12),
      size: 44,
    };
    change({ stickers: [...draft.stickers, sticker] });
    setSelected(id);
  };

  const onPointerDown = (event: ReactPointerEvent<HTMLElement>, sticker: Sticker) => {
    const rect = pageRef.current?.getBoundingClientRect();
    if (!rect) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    setSelected(sticker.id);
    drag.current = {
      id: sticker.id,
      dx: event.clientX - rect.left - (sticker.x / 100) * rect.width,
      dy: event.clientY - rect.top - (sticker.y / 100) * rect.height,
    };
  };
  const onPointerMove = (event: ReactPointerEvent<HTMLElement>) => {
    const rect = pageRef.current?.getBoundingClientRect();
    const current = drag.current;
    if (!rect || !current) return;
    const x = Math.min(96, Math.max(0, ((event.clientX - rect.left - current.dx) / rect.width) * 100));
    const y = Math.min(97, Math.max(0, ((event.clientY - rect.top - current.dy) / rect.height) * 100));
    setDraft((d) => ({
      ...d,
      stickers: d.stickers.map((s) => (s.id === current.id ? { ...s, x, y } : s)),
    }));
    setDirty(true);
  };

  const addPhoto = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setUploading(true);
    try {
      const path = await upload(await shrinkImage(file), "jpg");
      change({ photos: [...draft.photos, { path, caption: "", frame: "polaroid" }] });
    } catch {
      toast.error("No se pudo subir la foto. Inténtalo otra vez.");
    } finally {
      setUploading(false);
    }
  };

  const save = () => {
    actions.saveEntry.mutate(draft, {
      onSuccess: () => {
        setDirty(false);
        celebrate();
        toast.success("Página guardada 💗");
      },
      onError: () => toast.error("No se pudo guardar. Inténtalo otra vez."),
    });
  };

  const active = draft.stickers.find((sticker) => sticker.id === selected);

  return (
    <div className="space-y-4">
      <div
        ref={pageRef}
        onPointerDown={(event) => {
          if (event.target === event.currentTarget) setSelected(null);
        }}
        className={cn(
          "animate-page-flip paper relative overflow-hidden rounded-3xl border border-border shadow-xl",
          draft.paper !== "rosa" && `paper-${draft.paper}`,
        )}
      >
        <div className="page-margin ml-8 min-h-[34rem] px-4 pb-6 pt-5 sm:ml-12 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-display text-xl capitalize text-primary">{formatFecha(draft.date)}</p>
            <div className="flex gap-1" role="group" aria-label="Estado de ánimo del día">
              {MOODS.map((mood) => (
                <button
                  key={mood.id}
                  type="button"
                  title={mood.label}
                  aria-label={mood.label}
                  aria-pressed={draft.mood === mood.id}
                  onClick={() => change({ mood: draft.mood === mood.id ? null : mood.id })}
                  className={cn(
                    "grid size-9 place-items-center rounded-full text-xl transition hover:scale-110",
                    draft.mood === mood.id ? "ring-2 ring-primary" : "opacity-60",
                  )}
                  style={draft.mood === mood.id ? { backgroundColor: `var(--mood-${mood.id})` } : undefined}
                >
                  {mood.emoji}
                </button>
              ))}
            </div>
          </div>

          <textarea
            value={draft.content}
            onChange={(event) => change({ content: event.target.value })}
            aria-label="Lo que quieres escribir hoy"
            placeholder="Querido diario…"
            rows={12}
            className={cn(
              "ruled mt-3 w-full resize-none bg-transparent text-foreground outline-hidden placeholder:text-muted-foreground/70",
              font.className,
            )}
            style={{ lineHeight: "2rem", minHeight: "24rem" }}
          />

          {draft.photos.length > 0 && (
            <ul className="mt-4 flex flex-wrap gap-5">
              {draft.photos.map((photo, index) => (
                <li
                  key={photo.path}
                  className={cn("polaroid w-40", photo.frame !== "polaroid" && `polaroid-${photo.frame}`)}
                  style={{ transform: `rotate(${index % 2 === 0 ? -3 : 2.5}deg)` }}
                >
                  {urls[photo.path] ? (
                    <img src={urls[photo.path]} alt={photo.caption || "Foto del día"} loading="lazy" className="aspect-square w-full object-cover" />
                  ) : (
                    <div className="aspect-square w-full animate-pulse bg-muted" />
                  )}
                  <input
                    value={photo.caption}
                    onChange={(event) =>
                      change({ photos: draft.photos.map((p) => (p.path === photo.path ? { ...p, caption: event.target.value } : p)) })
                    }
                    placeholder="Escribe algo…"
                    aria-label="Texto de la foto"
                    maxLength={120}
                    className="mt-1 w-full bg-transparent text-center font-hand text-lg text-foreground outline-hidden"
                  />
                  <div className="flex items-center justify-between">
                    <button
                      type="button"
                      className="text-xs font-bold text-primary"
                      onClick={() => {
                        const next = FRAMES[(FRAMES.indexOf(photo.frame as (typeof FRAMES)[number]) + 1) % FRAMES.length] ?? "polaroid";
                        change({ photos: draft.photos.map((p) => (p.path === photo.path ? { ...p, frame: next } : p)) });
                      }}
                    >
                      Cambiar marco
                    </button>
                    <button
                      type="button"
                      aria-label="Quitar foto"
                      className="text-muted-foreground hover:text-destructive"
                      onClick={() => change({ photos: draft.photos.filter((p) => p.path !== photo.path) })}
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {draft.stickers.map((sticker) => (
          <span
            key={sticker.id}
            role="button"
            tabIndex={0}
            aria-label={`Sticker ${sticker.value}`}
            onPointerDown={(event) => onPointerDown(event, sticker)}
            onPointerMove={onPointerMove}
            onPointerUp={() => (drag.current = null)}
            onPointerCancel={() => (drag.current = null)}
            onFocus={() => setSelected(sticker.id)}
            className={cn(
              "sticker absolute",
              sticker.kind === "washi" && `washi washi-${sticker.value}`,
              selected === sticker.id && "outline-2 outline-dashed outline-primary outline-offset-4",
            )}
            style={{
              left: `${sticker.x}%`,
              top: `${sticker.y}%`,
              transform: `rotate(${sticker.rot}deg)${sticker.kind === "washi" ? ` scale(${sticker.size / 44})` : ""}`,
              ...(sticker.kind === "emoji" ? { fontSize: sticker.size } : {}),
            }}
          >
            {sticker.kind === "emoji" ? sticker.value : null}
          </span>
        ))}
      </div>

      {active && (
        <div className="soft-card flex flex-wrap items-center gap-2 p-3">
          <span className="text-sm font-bold">Sticker elegido:</span>
          <Button size="sm" variant="secondary" className="rounded-full" onClick={() => changeSticker(active.id, { size: Math.min(160, active.size + 10) })}>
            <Plus /> Más grande
          </Button>
          <Button size="sm" variant="secondary" className="rounded-full" onClick={() => changeSticker(active.id, { size: Math.max(16, active.size - 10) })}>
            <Minus /> Más chico
          </Button>
          <Button size="sm" variant="secondary" className="rounded-full" onClick={() => changeSticker(active.id, { rot: (active.rot + 15) % 360 })}>
            <RotateCw /> Girar
          </Button>
          <Button
            size="sm"
            variant="ghost"
            className="rounded-full text-destructive"
            onClick={() => {
              change({ stickers: draft.stickers.filter((s) => s.id !== active.id) });
              setSelected(null);
            }}
          >
            <Trash2 /> Quitar
          </Button>
        </div>
      )}

      <div className="soft-card space-y-4 p-4">
        <div>
          <p className="mb-2 text-sm font-bold">Stickers (tócalos y luego arrástralos por la página)</p>
          <div className="flex flex-wrap gap-1.5">
            {STICKERS.map((emoji) => (
              <button key={emoji} type="button" onClick={() => addSticker("emoji", emoji)} aria-label={`Pegar sticker ${emoji}`} className="grid size-10 place-items-center rounded-xl bg-muted text-2xl transition hover:scale-110 hover:bg-secondary">
                {emoji}
              </button>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-sm font-bold">Washi tape</span>
          {WASHI.map((tape) => (
            <button key={tape} type="button" onClick={() => addSticker("washi", tape)} aria-label={`Pegar washi tape ${tape}`} className={cn("washi", `washi-${tape}`, "!w-20 transition hover:scale-105")} />
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-bold">Papel</span>
          {PAPERS.map((paper) => (
            <Button key={paper.id} size="sm" variant={draft.paper === paper.id ? "default" : "secondary"} className="rounded-full" aria-pressed={draft.paper === paper.id} onClick={() => change({ paper: paper.id })}>
              {paper.label}
            </Button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-bold">Letra</span>
          {FONTS.map((item) => (
            <Button key={item.id} size="sm" variant={draft.font === item.id ? "default" : "secondary"} className="rounded-full" aria-pressed={draft.font === item.id} onClick={() => change({ font: item.id })}>
              {item.label}
            </Button>
          ))}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button asChild variant="secondary" className="rounded-full">
            <label>
              <ImagePlus /> {uploading ? "Subiendo foto…" : "Pegar una foto"}
              <Input type="file" accept="image/*" className="sr-only" onChange={addPhoto} disabled={uploading} />
            </label>
          </Button>
          <Button onClick={save} disabled={actions.saveEntry.isPending} size="lg" className="rounded-full">
            {actions.saveEntry.isPending ? "Guardando…" : dirty ? "Guardar página 💗" : "Página guardada ✓"}
          </Button>
        </div>
      </div>
    </div>
  );
}
