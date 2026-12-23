import { createFileRoute } from "@tanstack/react-router";
import { PageTitle, Section } from "@/components/diary/bits";
import { CheckList } from "@/components/diary/check-list";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/_diario/suenos")({
  head: () => pageHead("Sueños y deseos — Mi diario secreto", "La lista de cosas para hacer juntos y tu lista de deseos y regalos."),
  component: SuenosPage,
});

function SuenosPage() {
  return (
    <div>
      <PageTitle title="Sueños y deseos ✨" subtitle="Táchalos cuando se cumplan." />
      <div className="grid gap-6 lg:grid-cols-2">
        <Section title="Cosas para hacer juntos">
          <CheckList kind="sueno" placeholder="Ver un amanecer en la playa…" empty="Escribe el primer sueño que quieres cumplir con él." />
        </Section>
        <Section title="Mi lista de deseos y regalos">
          <CheckList kind="deseo" placeholder="Algo que me encantaría…" empty="Anota aquí lo que te haría ilusión." />
        </Section>
      </div>
    </div>
  );
}
