import { useState } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSignedUrls } from "@/hooks/use-diary";
import type { LetterDTO } from "@/lib/diary-logic";
import { cn } from "@/lib/utils";

interface Props {
  letter: LetterDTO;
  hisName: string;
  startOpen?: boolean;
  onOpen: () => void;
  onClose: () => void;
}

/** A sealed envelope that opens with an animation and then shows the letter. */
export function EnvelopeLetter({ letter, hisName, startOpen = false, onOpen, onClose }: Props) {
  const [phase, setPhase] = useState<"sealed" | "opening" | "open">(startOpen ? "open" : "sealed");
  const urls = useSignedUrls(phase === "open" && letter.audioPath ? [letter.audioPath] : []);
  const audioUrl = letter.audioPath ? urls[letter.audioPath] : undefined;

  const open = () => {
    setPhase("opening");
    onOpen();
    window.setTimeout(() => setPhase("open"), 1300);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={letter.title}
      className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-foreground/45 p-4 backdrop-blur-sm"
    >
      {phase !== "open" ? (
        <div className="pop-in text-center">
          <p className="mb-16 font-display text-3xl text-primary-foreground drop-shadow">
            ¡Te llegó una carta!
          </p>
          <div
            className={cn(
              "envelope relative mx-auto h-48 w-72",
              phase === "opening" && "envelope-open",
            )}
          >
            <div className="envelope-paper absolute inset-x-4 top-3 bottom-3 rounded-lg bg-card p-4 shadow-md">
              <p className="font-hand text-xl text-primary">{letter.title}</p>
              <div className="mt-2 space-y-2">
                <div className="h-1 rounded bg-primary-soft" />
                <div className="h-1 w-4/5 rounded bg-primary-soft" />
                <div className="h-1 w-3/5 rounded bg-primary-soft" />
              </div>
            </div>
            <div className="absolute inset-x-0 bottom-0 h-3/5 rounded-b-xl bg-primary-soft shadow-lg" />
            <div className="absolute inset-0 rounded-xl border-2 border-primary/40" />
            <div className="envelope-flap absolute inset-x-0 top-0 h-3/5 rounded-t-xl bg-primary" />
            {phase === "sealed" && (
              <button
                type="button"
                onClick={open}
                className="heartbeat absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-5xl"
                aria-label="Abrir la carta"
              >
                💌
              </button>
            )}
          </div>
          <div className="mt-8 flex justify-center gap-3">
            {phase === "sealed" && (
              <>
                <Button onClick={open} className="rounded-full">
                  Abrir la carta
                </Button>
                <Button variant="secondary" onClick={onClose} className="rounded-full">
                  Después
                </Button>
              </>
            )}
          </div>
        </div>
      ) : (
        <article className="pop-in paper paper-corazones relative w-full max-w-lg rounded-3xl border border-border p-6 shadow-2xl sm:p-8">
          <Button
            variant="ghost"
            size="icon"
            onClick={onClose}
            aria-label="Cerrar la carta"
            className="absolute right-3 top-3 rounded-full"
          >
            <X className="size-5" />
          </Button>
          <h2 className="pr-10 font-display text-2xl text-primary">{letter.title}</h2>
          {letter.body && (
            <p className="ruled mt-4 whitespace-pre-wrap font-hand text-2xl text-foreground">
              {letter.body}
            </p>
          )}
          {letter.audioPath && (
            <div className="mt-5 rounded-2xl bg-secondary p-3">
              <p className="mb-2 text-sm font-bold text-secondary-foreground">
                🎧 Un mensaje de voz para ti
              </p>
              {audioUrl ? (
                <audio controls src={audioUrl} className="w-full">
                  <track kind="captions" />
                </audio>
              ) : (
                <p className="text-sm text-muted-foreground">Cargando el mensaje…</p>
              )}
            </div>
          )}
          <p className="mt-6 text-right font-script text-2xl text-primary">Con amor, {hisName} 💗</p>
        </article>
      )}
    </div>
  );
}
