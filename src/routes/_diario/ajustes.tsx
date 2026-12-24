import { type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { PageTitle, Section } from "@/components/diary/bits";
import { celebrate } from "@/components/diary/hearts";
import { InstallButton } from "@/components/diary/install-button";
import { SettingsForm } from "@/components/diary/settings-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useDiaryActions, useDiaryData } from "@/hooks/use-diary";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/_diario/ajustes")({
  head: () => pageHead("Ajustes — Mi diario secreto", "Cambia los nombres, la fecha en que empezaron, el tema de color y tu clave."),
  component: AjustesPage,
});

function AjustesPage() {
  const diary = useDiaryData();
  const actions = useDiaryActions();

  const changePin = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formEl = event.currentTarget;
    const form = new FormData(formEl);
    const get = (name: string) => String(form.get(name) ?? "").trim();
    if (get("newPin").length < 4) {
      toast.error("Tu clave nueva necesita al menos 4 números o letras.");
      return;
    }
    actions.changePin.mutate(
      { currentPin: get("currentPin"), newPin: get("newPin"), question: get("question"), answer: get("answer") },
      {
        onSuccess: (result) => {
          if (!result.ok) {
            toast.error(result.error ?? "No se pudo cambiar la clave.");
            return;
          }
          formEl.reset();
          toast.success("Tu clave nueva quedó guardada 🔒");
        },
        onError: () => toast.error("No se pudo cambiar la clave."),
      },
    );
  };

  return (
    <div className="space-y-6">
      <PageTitle title="Ajustes ⚙️" subtitle="Cambia lo que quieras, cuando quieras." />
      <Section title="Nombres, fecha y colores">
        <SettingsForm
          settings={diary.settings}
          pending={actions.saveSettings.isPending}
          onSave={(values) =>
            actions.saveSettings.mutate(values, {
              onSuccess: () => {
                celebrate();
                toast.success("Cambios guardados 💗");
              },
              onError: () => toast.error("No se pudo guardar. Inténtalo otra vez."),
            })
          }
        />
      </Section>
      <Section title="Cambiar mi clave">
        <form onSubmit={changePin} className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1">
            <Label htmlFor="currentPin">Clave actual</Label>
            <Input id="currentPin" name="currentPin" type="password" autoComplete="current-password" className="h-11 rounded-full bg-card" />
          </div>
          <div className="space-y-1">
            <Label htmlFor="newPin">Clave nueva</Label>
            <Input id="newPin" name="newPin" type="password" autoComplete="new-password" className="h-11 rounded-full bg-card" />
          </div>
          <div className="space-y-1">
            <Label htmlFor="question">Nueva pregunta secreta (opcional)</Label>
            <Input id="question" name="question" placeholder={diary.settings.secretQuestion ?? ""} className="h-11 rounded-full bg-card" />
          </div>
          <div className="space-y-1">
            <Label htmlFor="answer">Respuesta (opcional)</Label>
            <Input id="answer" name="answer" className="h-11 rounded-full bg-card" />
          </div>
          <div>
            <Button type="submit" disabled={actions.changePin.isPending} className="rounded-full">
              Cambiar clave
            </Button>
          </div>
        </form>
      </Section>
      <Section title="Tener el diario en el teléfono">
        <p className="mb-4 text-muted-foreground">
          Guárdalo en la pantalla de inicio y ábrelo con su corazoncito, como cualquier otra app.
        </p>
        <InstallButton />
      </Section>
    </div>
  );
}
