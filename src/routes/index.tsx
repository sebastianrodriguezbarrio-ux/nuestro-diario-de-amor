import { useEffect, useRef, useState, type FormEvent } from "react";
import { queryOptions, useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { HeartLock } from "@/components/diary/bits";
import { InstallButton } from "@/components/diary/install-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getStatus, login, recoverPin, setupHer, setupOwner } from "@/lib/diary.functions";
import type { AuthResult } from "@/lib/diary-logic";
import { pageHead } from "@/lib/head";
import { setSession, useMounted, useSession } from "@/lib/session";
import { cn } from "@/lib/utils";

const statusQuery = queryOptions({ queryKey: ["estado"], queryFn: () => getStatus() });

export const Route = createFileRoute("/")({
  loader: ({ context }) => context.queryClient.ensureQueryData(statusQuery),
  head: () =>
    pageHead(
      "Mi diario secreto 💗 — entra con tu clave",
      "Un diario rosado con candado de corazón, stickers, fotos y cartas sorpresa hechas con amor.",
    ),
  component: LockScreen,
  errorComponent: () => (
    <main className="grid min-h-screen place-items-center p-6 text-center">
      <p>El diario no pudo abrirse. Recarga la página para intentarlo otra vez.</p>
    </main>
  ),
  notFoundComponent: () => null,
});

type Mode = "ella" | "olvide" | "el";

function LockScreen() {
  const { data: status } = useSuspenseQuery(statusQuery);
  const session = useSession();
  const mounted = useMounted();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const opening = useRef(false);
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<Mode>("ella");
  const [error, setError] = useState<string | null>(null);

  const loginFn = useServerFn(login);
  const setupOwnerFn = useServerFn(setupOwner);
  const setupHerFn = useServerFn(setupHer);
  const recoverFn = useServerFn(recoverPin);

  useEffect(() => {
    document.documentElement.dataset["theme"] = status.theme;
  }, [status.theme]);

  useEffect(() => {
    if (mounted && session && !opening.current) {
      void navigate({ to: session.role === "ella" ? "/hoy" : "/cartero" });
    }
  }, [mounted, session, navigate]);

  const auth = useMutation({
    mutationFn: (run: () => Promise<AuthResult>) => run(),
    onSuccess: (result) => {
      if (!result.ok) {
        setError(result.error);
        return;
      }
      opening.current = true;
      setOpen(true);
      setSession({ token: result.token, role: result.role });
      void queryClient.invalidateQueries({ queryKey: ["estado"] });
      window.setTimeout(() => {
        void navigate({ to: result.role === "ella" ? "/hoy" : "/cartero" });
      }, 1100);
    },
    onError: () => setError("Algo salió mal. Inténtalo otra vez."),
  });

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    const form = new FormData(event.currentTarget);
    const get = (name: string) => String(form.get(name) ?? "").trim();

    if (!status.ownerReady) {
      if (get("password").length < 6) return setError("Tu contraseña necesita al menos 6 caracteres.");
      if (get("password") !== get("password2")) return setError("Las contraseñas no coinciden.");
      return auth.mutate(() =>
        setupOwnerFn({
          data: {
            password: get("password"),
            hisName: get("hisName"),
            herName: get("herName"),
            startDate: get("startDate") || null,
          },
        }),
      );
    }
    if (mode === "el") {
      if (!get("password")) return setError("Escribe tu contraseña.");
      return auth.mutate(() => loginFn({ data: { role: "el", secret: get("password") } }));
    }
    if (!status.herReady) {
      if (get("pin").length < 4) return setError("Tu clave necesita al menos 4 números o letras.");
      if (get("pin") !== get("pin2")) return setError("Las dos claves no coinciden.");
      if (get("question").length < 3 || !get("answer")) {
        return setError("Escribe tu pregunta secreta y su respuesta.");
      }
      return auth.mutate(() =>
        setupHerFn({ data: { pin: get("pin"), question: get("question"), answer: get("answer") } }),
      );
    }
    if (mode === "olvide") {
      if (!get("answer")) return setError("Escribe tu respuesta secreta.");
      if (get("pin").length < 4) return setError("Tu clave nueva necesita al menos 4 números o letras.");
      return auth.mutate(() => recoverFn({ data: { answer: get("answer"), newPin: get("pin") } }));
    }
    if (!get("pin")) return setError("Escribe tu clave.");
    return auth.mutate(() => loginFn({ data: { role: "ella", secret: get("pin") } }));
  };

  const switchMode = (next: Mode) => {
    setMode(next);
    setError(null);
  };

  let title = `Hola, ${status.herName} 💗`;
  let hint = "Escribe tu clave para abrir tu diario.";
  if (!status.ownerReady) {
    title = "Prepara el diario 🎁";
    hint = "Solo tú verás este paso. Crea tu contraseña para dejarle cartas y sorpresas.";
  } else if (mode === "el") {
    title = "Buzón del cartero 💌";
    hint = "Entra con tu contraseña para dejarle cartas y sorpresas.";
  } else if (!status.herReady) {
    title = "Este diario es para ti 💗";
    hint = "Elige una clave secreta que solo tú sepas.";
  } else if (mode === "olvide") {
    title = "¿Olvidaste tu clave?";
    hint = "Responde tu pregunta secreta y elige una clave nueva.";
  }

  const field = "h-12 rounded-full bg-card text-center text-lg";

  return (
    <main className="relative grid min-h-screen place-items-center overflow-hidden px-4 py-10">
      <div className="pointer-events-none absolute inset-0" aria-hidden>
        {["8% 12%", "86% 18%", "14% 78%", "90% 72%", "50% 6%", "70% 90%"].map((position, i) => (
          <span
            key={position}
            className="twinkle absolute text-2xl"
            style={{
              left: position.split(" ")[0],
              top: position.split(" ")[1],
              animationDelay: `${i * 0.4}s`,
            }}
          >
            {i % 2 === 0 ? "✨" : "💕"}
          </span>
        ))}
      </div>

      <div className="relative w-full max-w-sm text-center">
        <p className="font-display text-2xl text-primary">Mi diario secreto</p>
        <div className="my-6">
          <HeartLock open={open} />
        </div>
        <h1 className="font-display text-3xl text-foreground">{open ? "¡Abierto! ✨" : title}</h1>
        {!open && <p className="mt-2 text-muted-foreground">{hint}</p>}

        {!open && (
          <form
            key={`${mode}-${status.ownerReady}-${status.herReady}`}
            onSubmit={submit}
            className={cn("mt-6 space-y-3", error && "shake")}
            noValidate
          >
            {!status.ownerReady ? (
              <>
                <div className="space-y-1 text-left">
                  <Label htmlFor="hisName">Tu nombre o apodo</Label>
                  <Input id="hisName" name="hisName" placeholder="Como firmas tus cartas" className={field} />
                </div>
                <div className="space-y-1 text-left">
                  <Label htmlFor="herName">Cómo le dices a ella (puedes dejarlo para después)</Label>
                  <Input id="herName" name="herName" placeholder="mi princesa" className={field} />
                </div>
                <div className="space-y-1 text-left">
                  <Label htmlFor="startDate">Fecha en que empezaron (opcional)</Label>
                  <Input id="startDate" name="startDate" type="date" className={field} />
                </div>
                <div className="space-y-1 text-left">
                  <Label htmlFor="password">Tu contraseña</Label>
                  <Input id="password" name="password" type="password" autoComplete="new-password" className={field} />
                </div>
                <div className="space-y-1 text-left">
                  <Label htmlFor="password2">Repite tu contraseña</Label>
                  <Input id="password2" name="password2" type="password" autoComplete="new-password" className={field} />
                </div>
              </>
            ) : mode === "el" ? (
              <div className="space-y-1 text-left">
                <Label htmlFor="password">Tu contraseña</Label>
                <Input id="password" name="password" type="password" autoComplete="current-password" autoFocus className={field} />
              </div>
            ) : !status.herReady ? (
              <>
                <div className="space-y-1 text-left">
                  <Label htmlFor="pin">Tu clave secreta</Label>
                  <Input id="pin" name="pin" type="password" autoComplete="new-password" placeholder="Mínimo 4 números o letras" className={field} />
                </div>
                <div className="space-y-1 text-left">
                  <Label htmlFor="pin2">Repite tu clave</Label>
                  <Input id="pin2" name="pin2" type="password" autoComplete="new-password" className={field} />
                </div>
                <div className="space-y-1 text-left">
                  <Label htmlFor="question">Pregunta secreta (por si olvidas tu clave)</Label>
                  <Input id="question" name="question" placeholder="¿Dónde fue nuestra primera cita?" className={field} />
                </div>
                <div className="space-y-1 text-left">
                  <Label htmlFor="answer">Respuesta</Label>
                  <Input id="answer" name="answer" className={field} />
                </div>
              </>
            ) : mode === "olvide" ? (
              <>
                <p className="rounded-2xl bg-secondary p-3 font-hand text-xl text-secondary-foreground">
                  {status.secretQuestion ?? "No guardaste una pregunta secreta."}
                </p>
                <div className="space-y-1 text-left">
                  <Label htmlFor="answer">Tu respuesta</Label>
                  <Input id="answer" name="answer" autoFocus className={field} />
                </div>
                <div className="space-y-1 text-left">
                  <Label htmlFor="pin">Tu clave nueva</Label>
                  <Input id="pin" name="pin" type="password" autoComplete="new-password" className={field} />
                </div>
              </>
            ) : (
              <div className="space-y-1">
                <Label htmlFor="pin" className="sr-only">
                  Tu clave
                </Label>
                <Input id="pin" name="pin" type="password" autoComplete="current-password" autoFocus placeholder="Tu clave" className={field} />
              </div>
            )}

            {error && (
              <p role="alert" className="text-sm font-bold text-destructive">
                {error}
              </p>
            )}

            <Button type="submit" size="lg" disabled={auth.isPending} className="h-12 w-full rounded-full text-base">
              {auth.isPending
                ? "Abriendo…"
                : !status.ownerReady
                  ? "Preparar el diario"
                  : mode === "ella" && !status.herReady
                    ? "Guardar mi clave y entrar"
                    : mode === "olvide"
                      ? "Cambiar mi clave y entrar"
                      : "Abrir 💗"}
            </Button>
          </form>
        )}

        {!open && status.ownerReady && (
          <div className="mt-5 flex flex-col items-center gap-1 text-sm">
            {mode === "ella" && status.herReady && (
              <button type="button" onClick={() => switchMode("olvide")} className="font-semibold text-primary underline-offset-4 hover:underline">
                Olvidé mi clave
              </button>
            )}
            {mode !== "ella" && (
              <button type="button" onClick={() => switchMode("ella")} className="font-semibold text-primary underline-offset-4 hover:underline">
                Volver al candado
              </button>
            )}
            {mode !== "el" && (
              <button type="button" onClick={() => switchMode("el")} className="text-muted-foreground underline-offset-4 hover:underline">
                Soy quien regaló este diario
              </button>
            )}
          </div>
        )}

        {!open && (
          <div className="mt-6">
            <InstallButton />
          </div>
        )}
      </div>
    </main>
  );
}
