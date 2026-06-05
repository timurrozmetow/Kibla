import { useState } from "react";
import type { TaskWithMeta } from "@kibla/shared";
import { Check, RotateCcw, Trash2, Plus } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  useCreateQuestion,
  useDeleteQuestion,
  useQuestions,
  useUpdateQuestion,
} from "@/lib/queries";
import { cn } from "@/lib/utils";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  task: TaskWithMeta | null;
}

export function QuestionsPanel({ open, onOpenChange, task }: Props) {
  const taskId = task?.id ?? null;
  const { data: questions, isLoading } = useQuestions(open ? taskId : null);
  const create = useCreateQuestion(taskId ?? 0);
  const update = useUpdateQuestion(taskId ?? 0);
  const remove = useDeleteQuestion(taskId ?? 0);
  const [text, setText] = useState("");

  const add = async () => {
    const value = text.trim();
    if (!value) return;
    await create.mutateAsync({ text: value });
    setText("");
  };

  const openCount = questions?.filter((q) => q.status === "open").length ?? 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Вопросы</DialogTitle>
          <DialogDescription>
            {task?.title} · открытых: {openCount}
          </DialogDescription>
        </DialogHeader>

        <div className="flex gap-2">
          <Input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Новый вопрос…"
            onKeyDown={(e) => {
              if (e.key === "Enter") add();
            }}
          />
          <Button onClick={add} disabled={create.isPending || !text.trim()}>
            <Plus /> Добавить
          </Button>
        </div>

        <div className="max-h-[50vh] space-y-2 overflow-y-auto">
          {isLoading && <p className="text-sm text-muted-foreground">Загрузка…</p>}
          {!isLoading && questions?.length === 0 && (
            <p className="py-6 text-center text-sm text-muted-foreground">
              Пока нет вопросов
            </p>
          )}
          {questions?.map((q) => {
            const resolved = q.status === "resolved";
            return (
              <div
                key={q.id}
                className="flex items-center gap-2 rounded-md border border-border bg-background p-2.5"
              >
                <Badge variant={resolved ? "success" : "warning"} className="shrink-0">
                  {resolved ? "решён" : "открыт"}
                </Badge>
                <span className={cn("flex-1 text-sm", resolved && "text-muted-foreground line-through")}>
                  {q.text}
                </span>
                <Button
                  variant="ghost"
                  size="icon"
                  title={resolved ? "Вернуть в открытые" : "Отметить решённым"}
                  onClick={() =>
                    update.mutate({ qid: q.id, body: { status: resolved ? "open" : "resolved" } })
                  }
                >
                  {resolved ? <RotateCcw /> : <Check />}
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  title="Удалить"
                  onClick={() => remove.mutate(q.id)}
                >
                  <Trash2 />
                </Button>
              </div>
            );
          })}
        </div>
      </DialogContent>
    </Dialog>
  );
}
