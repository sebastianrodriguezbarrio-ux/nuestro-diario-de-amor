import { useEffect } from "react";
import { Link, Outlet, createFileRoute, useNavigate } from "@tanstack/react-router";
import { BookHeart, Camera, Flower2, Home, Lock, Mail, Settings, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { HeartBurst } from "@/components/diary/hearts";
import { MusicToggle } from "@/components/diary/music";
import { Button } from "@/components/ui/button";
import { DiaryContext, useDiaryQuery } from "@/hooks/use-diary";
import { setSession, useMounted, useSession } from "@/lib/session";

export const Route = createFileRoute("/_diario")({
  component: DiaryLayout,
});

const NAV = [
  { to: "/hoy", label: "Hoy", icon: Home },
  { to: "/diario", label: "Diario", icon: BookHeart },
  { to: "/sorpresas", label: "Sorpresas", icon: Mail },
  { to: "/suenos", label: "Sueños", icon: Sparkles },
  { to: "/gratitud", label: "Gratitud", icon: Flower2 },
  { to: "/recuerdos", label: "Recuerdos", icon: Camera },
  { to: "/ajustes", label: "Ajustes", icon: Settings },
] as const;

function DiaryLayout() {
  const session = useSession();
  const mounted = useMounted();
  const navigate = useNavigate();
  const diary = useDiaryQuery();
  const allowed = session?.role === "ella";
  const theme = diary.data?.settings.theme;

  useEffect(() => {
    if (mounted && !allowed) void navigate({ to: "/" });
  }, [mounted, allowed, navigate]);

  useEffect(() => {
    if (theme) document.documentElement.dataset["theme"] = theme;
  }, [theme]);

  useEffect(() => {
    if (diary.isError) {
      setSession(null);
      toast("Tu diario se cerró. Entra otra vez con tu clave 💗");
    }
  }, [diary.isError]);

  const lock = () => {
    setSession(null);
    void navigate({ to: "/" });
  };

  return (
    <div className="min-h-screen pb-24 md:pb-10">
      <header className="sticky top-0 z-30 border-b border-border bg-card/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-2">
          <Link to="/hoy" className="font-display text-2xl text-primary">
            Mi diario 💗
          </Link>
          <nav aria-label="Secciones" className="ml-4 hidden flex-1 items-center gap-1 md:flex">
            {NAV.map(({ to, label, icon: Icon }) => (
              <Link
                key={to}
                to={to}
                className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-bold text-muted-foreground transition hover:bg-secondary"
                activeProps={{ className: "bg-primary text-primary-foreground hover:bg-primary" }}
              >
                <Icon className="size-4" />
                {label}
              </Link>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-1">
            <MusicToggle />
            <Button variant="ghost" size="icon" onClick={lock} aria-label="Cerrar el diario con candado" title="Cerrar con candado" className="rounded-full">
              <Lock className="size-5" />
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6">
        {mounted && allowed && diary.data ? (
          <DiaryContext.Provider value={diary.data}>
            <Outlet />
          </DiaryContext.Provider>
        ) : (
          <p className="py-24 text-center font-hand text-3xl text-primary">Abriendo tu diario… 💗</p>
        )}
      </main>

      <nav aria-label="Secciones" className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-card/95 backdrop-blur-md md:hidden">
        <div className="flex justify-between overflow-x-auto px-1 py-1.5">
          {NAV.map(({ to, label, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              className="flex min-w-[3.4rem] flex-col items-center gap-0.5 rounded-2xl px-1.5 py-1 text-[0.65rem] font-bold text-muted-foreground"
              activeProps={{ className: "bg-secondary text-primary" }}
            >
              <Icon className="size-5" />
              {label}
            </Link>
          ))}
        </div>
      </nav>
      <HeartBurst />
    </div>
  );
}
