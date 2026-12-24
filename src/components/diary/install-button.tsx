import { useState } from "react";
import { Download } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { askToInstall, detectPhone, useInstallState, type Phone } from "@/lib/install";

const STEPS: Record<Phone, { title: string; steps: string[] }> = {
  iphone: {
    title: "En iPhone",
    steps: [
      "Abre el diario en Safari.",
      "Toca el botón de compartir (el cuadrito con la flecha hacia arriba).",
      "Elige «Añadir a pantalla de inicio» y luego «Añadir».",
    ],
  },
  android: {
    title: "En Android",
    steps: [
      "Abre el diario en Chrome.",
      "Toca los tres puntitos de arriba a la derecha.",
      "Elige «Instalar app» o «Añadir a pantalla de inicio».",
    ],
  },
  otro: { title: "", steps: [] },
};

/** Installs the diary on the home screen, or explains how when the phone has no install dialog. */
export function InstallButton() {
  const state = useInstallState();
  const [phone, setPhone] = useState<Phone | null>(null);

  if (state === "instalado") return null;

  const install = async () => {
    if (state === "disponible") {
      if (await askToInstall()) toast.success("¡Listo! Tu diario ya está en tu teléfono 💗");
      return;
    }
    setPhone(detectPhone(navigator.userAgent));
  };

  const guides = phone === "otro" ? [STEPS.iphone, STEPS.android] : phone ? [STEPS[phone]] : [];

  return (
    <>
      <Button type="button" variant="secondary" onClick={() => void install()} className="rounded-full">
        <Download /> Descargar en el teléfono
      </Button>
      <Dialog open={phone !== null} onOpenChange={(next) => !next && setPhone(null)}>
        <DialogContent className="rounded-3xl">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl text-primary">Guarda tu diario en el teléfono 📱</DialogTitle>
            <DialogDescription>
              Queda en tu pantalla de inicio con su corazoncito y se abre como una app.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            {guides.map((guide) => (
              <div key={guide.title}>
                <p className="mb-1 font-bold">{guide.title}</p>
                <ol className="list-decimal space-y-1 pl-5 text-sm text-muted-foreground">
                  {guide.steps.map((step) => (
                    <li key={step}>{step}</li>
                  ))}
                </ol>
              </div>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
