import { useEffect, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Lock, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { PageTitle, Section } from "@/components/diary/bits";
import { SettingsForm } from "@/components/diary/settings-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useUpload, type UploadExt } from "@/hooks/use-diary";
import { deleteItem, deleteLetter, getCartero, resetHerPin, saveItem, saveLetter, saveSettings } from "@/lib/diary.functions";
import { EMPTY_ITEM_DATA, OPEN_WHEN, SPECIAL_DATES, formatFecha, type LetterKind } from "@/lib/diary-logic";
import { pageHead } from "@/lib/head";
import { setSession, useMounted, useSession } from "@/lib/session";

export const Route = createFileRoute("/cartero")({
  head: () => pageHead("Buzón del cartero — Mi diario secreto", "Deja cartas, frases de amor y mensajes de voz para que ella los encuentre en su diario."),
  component: CarteroPage,
});

const AUDIO_EXT: UploadExt[] = ["webm", "mp4", "ogg", "mp3", "m4a", "wav"];

function CarteroPage() {
  const session = useSession();
  const mounted = useMounted();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const upload = useUpload();
  const allowed = session?.role === "el";
  const token = allowed ? session.token : "";
  const [kind, setKind] = useState<LetterKind>("fecha");
  const [title, setTitle] = useState("");
  const [busy, setBusy] = useState(false);

  const fetchFn = useServerFn(getCartero);
  const saveLetterFn = useServerFn(saveLetter);
  const deleteLetterFn = useServerFn(deleteLetter);
  const saveItemFn = useServerFn(saveItem);
  const deleteItemFn = useServerFn(deleteItem);
  const saveSettingsFn = useServerFn(saveSettings);
  const resetFn = useServerFn(resetHerPin);

  const query = useQuery({
    queryKey: ["cartero", token],
    queryFn: () => fetchFn({ data: { token } }),
    enabled: token !== "",
    retry: false,
  });
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["cartero"] });
  const fail = () => toast.error("No se pudo guardar. Inténtalo otra vez.");
  const run = useMutation({ mutationFn: (job: () => Promise<unknown>) => job(), onSuccess: refresh, onError: fail });

  useEffect(() => {
    if (mounted && !allowed) void navigate({ to: "/" });
  }, [mounted, allowed, navigate]);
  useEffect(() => {
    if (query.isError) setSession(null);
  }, [query.isError]);
  const theme = query.data?.settings.theme;
  useEffect(() => {
    if (theme) document.documentElement.dataset["theme"] = theme;
  }, [theme]);

  if (!mounted || !allowed || !query.data) {
    return <p className="py-24 text-center font-hand text-3xl text-primary">Abriendo el buzón… 💌</p>;
  }
  const data = query.data;

  const sendLetter = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formEl = event.currentTarget;
    const form = new FormData(formEl);
    const unlockDate = String(form.get("unlockDate") ?? "") || null;
    if (!title.trim()) return void toast.error("Ponle un título a la carta.");
    if (kind === "fecha" && !unlockDate) return void toast.error("Elige el día en que se abrirá.");
    setBusy(true);
    try {
      let audioPath: string | null = null;
      const file = form.get("voz");
      if (file instanceof File && file.size > 0) {
        const guess = file.name.split(".").pop()?.toLowerCase() ?? "";
        const ext = AUDIO_EXT.find((e) => e === guess) ?? "m4a";
        audioPath = await upload(file, ext);
      }
      await saveLetterFn({
        data: { token, letter: { id: null, kind, title: title.trim(), body: String(form.get("body") ?? ""), unlockDate, audioPath } },
      });
      formEl.reset();
      setTitle("");
      await refresh();
      toast.success("Carta guardada en su diario 💌");
    } catch {
      fail();
    } finally {
      setBusy(false);
    }
  };

  const addPhrase = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formEl = event.currentTarget;
    const text = String(new FormData(formEl).get("frase") ?? "").trim();
    if (!text) return;
    run.mutate(() =>
      saveItemFn({ data: { token, item: { id: null, kind: "frase", text, done: false, itemDate: null, data: EMPTY_ITEM_DATA } } }),
    );
    formEl.reset();
  };

  const suggestions = kind === "cuando" ? OPEN_WHEN : kind === "fecha" ? SPECIAL_DATES : [];
  const kinds: { id: LetterKind; label: string }[] = [
    { id: "fecha", label: "Para una fecha especial" },
    { id: "cuando", label: "Ábrelo cuando…" },
    { id: "ahora", label: "Para que la vea ya" },
  ];

  return (
    <main className="mx-auto max-w-4xl space-y-6 px-4 py-6">
      <div className="flex items-start justify-between gap-3">
        <PageTitle title="Buzón del cartero 💌" subtitle="Lo que dejes aquí aparece en su diario. Sus páginas son privadas: solo ella las ve." />
        <Button
          variant="secondary"
          className="shrink-0 rounded-full"
          onClick={() => {
            setSession(null);
            void navigate({ to: "/" });
          }}
        >
          <Lock /> Salir
        </Button>
      </div>

      <Section title="Escribir una carta">
        <form onSubmit={sendLetter} className="space-y-3">
          <div className="flex flex-wrap gap-2">
            {kinds.map((item) => (
              <Button key={item.id} type="button" size="sm" variant={kind === item.id ? "default" : "secondary"} aria-pressed={kind === item.id} className="rounded-full" onClick={() => setKind(item.id)}>
                {item.label}
              </Button>
            ))}
          </div>
          <div className="space-y-1">
            <Label htmlFor="title">{kind === "cuando" ? "Ábrelo cuando…" : "Título"}</Label>
            <Input id="title" value={title} onChange={(event) => setTitle(event.target.value)} maxLength={120} placeholder={kind === "cuando" ? "estés triste" : "Para ti"} className="h-11 rounded-full bg-card" />
            <div className="flex flex-wrap gap-1.5 pt-1">
              {suggestions.map((suggestion) => (
                <button key={suggestion} type="button" onClick={() => setTitle(suggestion)} className="rounded-full bg-muted px-3 py-1 text-xs font-bold text-muted-foreground hover:bg-secondary">
                  {suggestion}
                </button>
              ))}
            </div>
          </div>
          {kind === "fecha" && (
            <div className="space-y-1">
              <Label htmlFor="unlockDate">Se abre el día</Label>
              <Input id="unlockDate" name="unlockDate" type="date" className="h-11 rounded-full bg-card sm:w-60" />
            </div>
          )}
          <div className="space-y-1">
            <Label htmlFor="body">Tu carta</Label>
            <Textarea id="body" name="body" rows={6} maxLength={10000} placeholder="Mi amor…" className="rounded-2xl bg-card font-hand text-xl" />
          </div>
          <div className="space-y-1">
            <Label htmlFor="voz">Mensaje de voz (opcional): graba o elige un audio</Label>
            <Input id="voz" name="voz" type="file" accept="audio/*" className="h-11 rounded-full bg-card" />
          </div>
          <Button type="submit" disabled={busy} className="rounded-full">
            {busy ? "Guardando…" : "Dejar la carta en su diario"}
          </Button>
        </form>
      </Section>

      <Section title="Cartas que le has dejado">
        {data.letters.length === 0 ? (
          <p className="text-muted-foreground">Todavía no le has dejado ninguna carta.</p>
        ) : (
          <ul className="space-y-2">
            {data.letters.map((letter) => (
              <li key={letter.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-2xl bg-muted px-4 py-2">
                <div className="min-w-0">
                  <p className="truncate font-bold">{letter.kind === "cuando" ? `Ábrelo cuando ${letter.title}` : letter.title}</p>
                  <p className="text-sm text-muted-foreground">
                    {letter.unlockDate ? `Se abre el ${formatFecha(letter.unlockDate, "corta")} · ` : ""}
                    {letter.audioPath ? "con mensaje de voz · " : ""}
                    {letter.openedAt ? "ya la abrió 💗" : "sin abrir"}
                  </p>
                </div>
                <Button variant="ghost" size="icon-sm" aria-label={`Borrar ${letter.title}`} className="rounded-full text-muted-foreground" onClick={() => run.mutate(() => deleteLetterFn({ data: { token, id: letter.id } }))}>
                  <Trash2 />
                </Button>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title="Tus frases de amor del día">
        <p className="mb-3 text-sm text-muted-foreground">Cada día ve una frase distinta. Las tuyas se mezclan con las que ya trae el diario.</p>
        <form onSubmit={addPhrase} className="flex gap-2">
          <Input name="frase" aria-label="Nueva frase de amor" placeholder="Escribe una frase tuya…" maxLength={300} className="h-11 rounded-full bg-card" />
          <Button type="submit" className="h-11 shrink-0 rounded-full">
            Añadir
          </Button>
        </form>
        <ul className="mt-3 space-y-2">
          {data.frases.map((frase) => (
            <li key={frase.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-2xl bg-muted px-4 py-2">
              <span className="min-w-0 font-hand text-xl">{frase.text}</span>
              <Button variant="ghost" size="icon-sm" aria-label="Borrar frase" className="rounded-full text-muted-foreground" onClick={() => run.mutate(() => deleteItemFn({ data: { token, id: frase.id } }))}>
                <Trash2 />
              </Button>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Nombres, fecha y colores">
        <SettingsForm
          settings={data.settings}
          pending={run.isPending}
          onSave={(values) =>
            run.mutate(async () => {
              await saveSettingsFn({ data: { token, ...values } });
              toast.success("Cambios guardados 💗");
            })
          }
        />
      </Section>

      <Section title="Si ella olvidó su clave y su respuesta">
        <p className="mb-3 text-sm text-muted-foreground">
          {data.herReady ? "Esto borra su clave para que elija una nueva al entrar. Su diario no se pierde." : "Ella todavía no ha elegido su clave: la elegirá la primera vez que entre."}
        </p>
        {data.herReady && (
          <Button
            variant="outline"
            className="rounded-full"
            onClick={() => {
              if (window.confirm("¿Borrar su clave para que elija una nueva?")) {
                run.mutate(async () => {
                  await resetFn({ data: { token } });
                  toast.success("Listo: elegirá una clave nueva al entrar.");
                });
              }
            }}
          >
            Borrar su clave
          </Button>
        )}
      </Section>
    </main>
  );
}
