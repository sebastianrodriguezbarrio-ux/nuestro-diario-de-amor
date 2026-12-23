import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { THEMES, type SettingsDTO } from "@/lib/diary-logic";
import { cn } from "@/lib/utils";

type Theme = (typeof THEMES)[number]["id"];
export interface SettingsValues {
  herName: string;
  hisName: string;
  startDate: string | null;
  theme: Theme;
}

/** Names, start date and colour theme: the things that are easy to change later. */
export function SettingsForm({
  settings,
  pending,
  onSave,
}: {
  settings: SettingsDTO;
  pending: boolean;
  onSave: (values: SettingsValues) => void;
}) {
  const [theme, setTheme] = useState<Theme>(THEMES.find((t) => t.id === settings.theme)?.id ?? "rosa");

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    onSave({
      herName: String(form.get("herName") ?? ""),
      hisName: String(form.get("hisName") ?? ""),
      startDate: String(form.get("startDate") ?? "") || null,
      theme,
    });
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="space-y-1">
          <Label htmlFor="herName">Nombre o apodo de ella</Label>
          <Input id="herName" name="herName" defaultValue={settings.herName} maxLength={60} className="h-11 rounded-full bg-card" />
        </div>
        <div className="space-y-1">
          <Label htmlFor="hisName">Nombre o apodo de él</Label>
          <Input id="hisName" name="hisName" defaultValue={settings.hisName} maxLength={60} className="h-11 rounded-full bg-card" />
        </div>
        <div className="space-y-1">
          <Label htmlFor="startDate">Fecha en que empezaron</Label>
          <Input id="startDate" name="startDate" type="date" defaultValue={settings.startDate ?? ""} className="h-11 rounded-full bg-card" />
        </div>
      </div>
      <div>
        <p className="mb-2 text-sm font-medium">Tema de color</p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {THEMES.map((item) => (
            <button
              key={item.id}
              type="button"
              data-theme={item.id}
              aria-pressed={theme === item.id}
              onClick={() => {
                setTheme(item.id);
                document.documentElement.dataset["theme"] = item.id;
              }}
              className={cn("bg-dreamy rounded-2xl border-2 p-3 text-left text-sm font-bold text-foreground transition", theme === item.id ? "border-primary shadow-md" : "border-transparent")}
            >
              <span className="mb-2 flex gap-1">
                <span className="size-5 rounded-full bg-primary" />
                <span className="size-5 rounded-full bg-primary-soft" />
                <span className="size-5 rounded-full bg-accent" />
              </span>
              {item.label}
            </button>
          ))}
        </div>
      </div>
      <Button type="submit" disabled={pending} className="rounded-full">
        {pending ? "Guardando…" : "Guardar cambios"}
      </Button>
    </form>
  );
}
