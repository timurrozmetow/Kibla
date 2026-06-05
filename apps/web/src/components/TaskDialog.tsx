import { useEffect, useState } from "react";
import type {
  Company,
  CreateTaskRequest,
  TaskPriority,
  TaskStatus,
  TaskWithMeta,
} from "@kibla/shared";
import { Trash2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  useCreateTask,
  useDeleteTask,
  useUpdateTask,
} from "@/lib/queries";

const NONE = "__none__";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  task: TaskWithMeta | null;
  companies: Company[];
}

interface FormState {
  title: string;
  description: string;
  companyId: string;
  currentStep: string;
  progress: number;
  status: TaskStatus;
  priority: TaskPriority;
}

const empty: FormState = {
  title: "",
  description: "",
  companyId: NONE,
  currentStep: "",
  progress: 0,
  status: "active",
  priority: "medium",
};

export function TaskDialog({ open, onOpenChange, task, companies }: Props) {
  const [form, setForm] = useState<FormState>(empty);
  const [error, setError] = useState<string | null>(null);

  const createTask = useCreateTask();
  const updateTask = useUpdateTask();
  const deleteTask = useDeleteTask();

  useEffect(() => {
    if (!open) return;
    if (task) {
      setForm({
        title: task.title,
        description: task.description ?? "",
        companyId: task.companyId ? String(task.companyId) : NONE,
        currentStep: task.currentStep ?? "",
        progress: task.progress,
        status: task.status,
        priority: task.priority,
      });
    } else {
      setForm(empty);
    }
    setError(null);
  }, [open, task]);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const submit = async () => {
    if (!form.title.trim()) {
      setError("Введите название задачи");
      return;
    }
    const payload: CreateTaskRequest = {
      title: form.title.trim(),
      description: form.description.trim() || null,
      companyId: form.companyId === NONE ? null : Number(form.companyId),
      currentStep: form.currentStep.trim() || null,
      progress: form.progress,
      status: form.status,
      priority: form.priority,
    };
    try {
      if (task) await updateTask.mutateAsync({ id: task.id, body: payload });
      else await createTask.mutateAsync(payload);
      onOpenChange(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Ошибка сохранения");
    }
  };

  const remove = async () => {
    if (!task) return;
    if (!confirm(`Удалить задачу «${task.title}»? Вопросы тоже будут удалены.`)) return;
    try {
      await deleteTask.mutateAsync(task.id);
      onOpenChange(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Ошибка удаления");
    }
  };

  const saving = createTask.isPending || updateTask.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{task ? "Редактировать задачу" : "Новая задача"}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="title">Название</Label>
            <Input
              id="title"
              value={form.title}
              onChange={(e) => set("title", e.target.value)}
              placeholder="Что делаем"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="description">Описание</Label>
            <Textarea
              id="description"
              value={form.description}
              onChange={(e) => set("description", e.target.value)}
              placeholder="Подробности (необязательно)"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Компания</Label>
              <Select value={form.companyId} onValueChange={(v) => set("companyId", v)}>
                <SelectTrigger>
                  <SelectValue placeholder="Без компании" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE}>Без компании</SelectItem>
                  {companies.map((c) => (
                    <SelectItem key={c.id} value={String(c.id)}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="step">Текущий этап</Label>
              <Input
                id="step"
                value={form.currentStep}
                onChange={(e) => set("currentStep", e.target.value)}
                placeholder="На каком процессе"
              />
            </div>

            <div className="space-y-1.5">
              <Label>Статус</Label>
              <Select value={form.status} onValueChange={(v) => set("status", v as TaskStatus)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">Активна</SelectItem>
                  <SelectItem value="paused">Пауза</SelectItem>
                  <SelectItem value="done">Готово</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>Приоритет</Label>
              <Select value={form.priority} onValueChange={(v) => set("priority", v as TaskPriority)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">Низкий</SelectItem>
                  <SelectItem value="medium">Средний</SelectItem>
                  <SelectItem value="high">Высокий</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label>Прогресс</Label>
              <span className="text-sm font-semibold">{form.progress}%</span>
            </div>
            <Slider
              value={[form.progress]}
              min={0}
              max={100}
              step={1}
              onValueChange={(v) => set("progress", v[0] ?? 0)}
            />
          </div>

          {error && <p className="text-sm text-destructive">{error}</p>}
        </div>

        <DialogFooter className="sm:justify-between">
          {task ? (
            <Button variant="destructive" onClick={remove} disabled={deleteTask.isPending}>
              <Trash2 /> Удалить
            </Button>
          ) : (
            <span />
          )}
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Отмена
            </Button>
            <Button onClick={submit} disabled={saving}>
              {saving ? "Сохранение…" : "Сохранить"}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
