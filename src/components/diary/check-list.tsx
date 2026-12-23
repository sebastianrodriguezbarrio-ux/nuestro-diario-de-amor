import { useState, type FormEvent } from "react";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { celebrate } from "@/components/diary/hearts";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { useDiaryActions, useDiaryData } from "@/hooks/use-diary";
import { EMPTY_ITEM_DATA, type ItemKind } from "@/lib/diary-logic";
import { cn } from "@/lib/utils";

/** A list of things to tick off: dreams together or wishes. */
export function CheckList({ kind, placeholder, empty }: { kind: ItemKind; placeholder: string; empty: string }) {
  const diary = useDiaryData();
  const actions = useDiaryActions();
  const [text, setText] = useState("");
  const items = diary.items.filter((item) => item.kind === kind);
  const fail = () => toast.error("No se pudo guardar. Inténtalo otra vez.");

  const add = (event: FormEvent) => {
    event.preventDefault();
    const value = text.trim();
    if (!value) return;
    actions.saveItem.mutate(
      { id: null, kind, text: value, done: false, itemDate: null, data: EMPTY_ITEM_DATA },
      { onSuccess: () => setText(""), onError: fail },
    );
  };

  return (
    <div>
      <form onSubmit={add} className="flex gap-2">
        <Input value={text} onChange={(event) => setText(event.target.value)} placeholder={placeholder} aria-label={placeholder} maxLength={300} className="h-11 rounded-full bg-card" />
        <Button type="submit" disabled={actions.saveItem.isPending} className="h-11 shrink-0 rounded-full">
          <Plus /> Añadir
        </Button>
      </form>
      {items.length === 0 ? (
        <p className="mt-4 text-muted-foreground">{empty}</p>
      ) : (
        <ul className="mt-4 space-y-2">
          {items.map((item) => (
            <li key={item.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-2xl bg-muted px-3 py-2">
              <Checkbox
                id={item.id}
                checked={item.done}
                onCheckedChange={(checked) => {
                  const done = checked === true;
                  actions.saveItem.mutate(
                    { id: item.id, kind, text: item.text, done, itemDate: item.itemDate, data: item.data },
                    { onSuccess: () => done && celebrate(), onError: fail },
                  );
                }}
                className="size-5 rounded-full"
              />
              <label htmlFor={item.id} className={cn("min-w-0 font-hand text-2xl", item.done && "text-muted-foreground line-through")}>
                {item.text}
              </label>
              <Button variant="ghost" size="icon-sm" aria-label={`Borrar ${item.text}`} onClick={() => actions.deleteItem.mutate(item.id, { onError: fail })} className="rounded-full text-muted-foreground">
                <Trash2 />
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
