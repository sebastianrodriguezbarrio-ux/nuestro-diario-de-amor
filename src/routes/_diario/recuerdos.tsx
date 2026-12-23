import { useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { PageTitle, Section } from "@/components/diary/bits";
import { celebrate } from "@/components/diary/hearts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { shrinkImage, useDiaryActions, useDiaryData, useSignedUrls, useUpload } from "@/hooks/use-diary";
import { EMPTY_ITEM_DATA, formatFecha } from "@/lib/diary-logic";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/_diario/recuerdos")({
  head: () => pageHead("Recuerdos — Mi diario secreto", "El rincón de recuerdos: fotos con su fecha y una frase para no olvidar."),
  component: RecuerdosPage,
});

function RecuerdosPage() {
  const diary = useDiaryData();
  const actions = useDiaryActions();
  const upload = useUpload();
  const [busy, setBusy] = useState(false);
  const memories = diary.items
    .filter((item) => item.kind === "recuerdo")
    .sort((a, b) => (b.itemDate ?? "").localeCompare(a.itemDate ?? ""));
  const urls = useSignedUrls(memories.flatMap((item) => (item.data.path ? [item.data.path] : [])));

  const add = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formEl = event.currentTarget;
    const form = new FormData(formEl);
    const file = form.get("foto");
    if (!(file instanceof File) || file.size === 0) {
      toast.error("Elige una foto para el recuerdo.");
      return;
    }
    setBusy(true);
    try {
      const path = await upload(await shrinkImage(file), "jpg");
      await actions.saveItem.mutateAsync({
        id: null,
        kind: "recuerdo",
        text: String(form.get("frase") ?? "").trim(),
        done: false,
        itemDate: String(form.get("fecha") ?? "") || diary.today,
        data: { ...EMPTY_ITEM_DATA, path },
      });
      formEl.reset();
      celebrate();
      toast.success("Recuerdo guardado 📸");
    } catch {
      toast.error("No se pudo guardar el recuerdo. Inténtalo otra vez.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageTitle title="Rincón de recuerdos 📸" subtitle="Fotos con su fecha y una frase para no olvidar." />
      <Section title="Guardar un recuerdo">
        <form onSubmit={add} className="grid gap-3 sm:grid-cols-[1fr_auto_1.4fr_auto] sm:items-end">
          <div className="space-y-1">
            <Label htmlFor="foto">Foto</Label>
            <Input id="foto" name="foto" type="file" accept="image/*" className="h-11 rounded-full bg-card" />
          </div>
          <div className="space-y-1">
            <Label htmlFor="fecha">Fecha</Label>
            <Input id="fecha" name="fecha" type="date" defaultValue={diary.today} className="h-11 rounded-full bg-card" />
          </div>
          <div className="space-y-1">
            <Label htmlFor="frase">Frase</Label>
            <Input id="frase" name="frase" placeholder="Ese día fuimos tan felices…" maxLength={300} className="h-11 rounded-full bg-card" />
          </div>
          <Button type="submit" disabled={busy} className="h-11 rounded-full">
            {busy ? "Guardando…" : "Guardar"}
          </Button>
        </form>
      </Section>

      {memories.length === 0 ? (
        <p className="py-10 text-center font-hand text-2xl text-muted-foreground">Aquí vivirán sus momentos más bonitos.</p>
      ) : (
        <ul className="flex flex-wrap justify-center gap-8 pt-2">
          {memories.map((item, index) => (
            <li key={item.id} className="polaroid relative w-56" style={{ transform: `rotate(${(index % 3) * 2.5 - 2.5}deg)` }}>
              <span className="washi washi-rayas absolute -top-3 left-1/2 !w-24 -translate-x-1/2 -rotate-3" aria-hidden />
              {item.data.path && urls[item.data.path] ? (
                <img src={urls[item.data.path]} alt={item.text || "Recuerdo"} loading="lazy" className="aspect-square w-full object-cover" />
              ) : (
                <div className="aspect-square w-full animate-pulse bg-muted" />
              )}
              <p className="mt-2 text-center font-hand text-xl leading-tight text-foreground">{item.text}</p>
              <div className="mt-1 flex items-center justify-between text-xs text-muted-foreground">
                <span>{item.itemDate ? formatFecha(item.itemDate, "corta") : ""}</span>
                <button type="button" aria-label="Borrar recuerdo" onClick={() => actions.deleteItem.mutate(item.id)} className="hover:text-destructive">
                  <Trash2 className="size-4" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
