import { useState } from "react";
import type { Company } from "@kibla/shared";
import { Plus, Trash2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  useCompanies,
  useCreateCompany,
  useDeleteCompany,
  useUpdateCompany,
} from "@/lib/queries";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CompanyManager({ open, onOpenChange }: Props) {
  const { data: companies } = useCompanies();
  const create = useCreateCompany();
  const update = useUpdateCompany();
  const remove = useDeleteCompany();

  const [name, setName] = useState("");
  const [color, setColor] = useState("#53a7ff");

  const add = async () => {
    if (!name.trim()) return;
    await create.mutateAsync({ name: name.trim(), color });
    setName("");
    setColor("#53a7ff");
  };

  const del = async (c: Company) => {
    if (!confirm(`Удалить компанию «${c.name}»? Задачи останутся без компании.`)) return;
    await remove.mutateAsync(c.id);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Компании</DialogTitle>
          <DialogDescription>Цветовые метки для группировки задач</DialogDescription>
        </DialogHeader>

        <div className="flex items-center gap-2">
          <input
            type="color"
            value={color}
            onChange={(e) => setColor(e.target.value)}
            className="h-10 w-12 cursor-pointer rounded-md border border-input bg-background"
            aria-label="Цвет компании"
          />
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Название компании"
            onKeyDown={(e) => {
              if (e.key === "Enter") add();
            }}
          />
          <Button onClick={add} disabled={create.isPending || !name.trim()}>
            <Plus /> Добавить
          </Button>
        </div>

        <div className="max-h-[50vh] space-y-2 overflow-y-auto">
          {companies?.length === 0 && (
            <p className="py-6 text-center text-sm text-muted-foreground">Пока нет компаний</p>
          )}
          {companies?.map((c) => (
            <div
              key={c.id}
              className="flex items-center gap-2 rounded-md border border-border bg-background p-2"
            >
              <input
                type="color"
                value={c.color}
                onChange={(e) => update.mutate({ id: c.id, body: { color: e.target.value } })}
                className="h-8 w-10 cursor-pointer rounded border border-input bg-background"
                aria-label={`Цвет ${c.name}`}
              />
              <Input
                defaultValue={c.name}
                className="flex-1"
                onBlur={(e) => {
                  const v = e.target.value.trim();
                  if (v && v !== c.name) update.mutate({ id: c.id, body: { name: v } });
                }}
              />
              <Button variant="ghost" size="icon" title="Удалить" onClick={() => del(c)}>
                <Trash2 />
              </Button>
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
