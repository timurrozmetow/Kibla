import type { TaskWithMeta } from "@kibla/shared";
import { MessageCircleQuestion, Pencil, GitBranch } from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";

const STATUS_LABEL: Record<TaskWithMeta["status"], string> = {
  active: "Активна",
  paused: "Пауза",
  done: "Готово",
};

const STATUS_VARIANT: Record<TaskWithMeta["status"], "success" | "warning" | "secondary"> = {
  active: "success",
  paused: "warning",
  done: "secondary",
};

const PRIORITY_LABEL: Record<TaskWithMeta["priority"], string> = {
  low: "Низкий",
  medium: "Средний",
  high: "Высокий",
};

interface Props {
  task: TaskWithMeta;
  onEdit: (task: TaskWithMeta) => void;
  onOpenQuestions: (task: TaskWithMeta) => void;
}

export function TaskCard({ task, onEdit, onOpenQuestions }: Props) {
  const color = task.company?.color ?? "hsl(var(--primary))";
  return (
    <Card className="flex flex-col overflow-hidden">
      <div className="h-1.5 w-full" style={{ backgroundColor: color }} />
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              {task.company && (
                <span
                  className="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium"
                  style={{ backgroundColor: `${task.company.color}22`, color: task.company.color }}
                >
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: task.company.color }} />
                  {task.company.name}
                </span>
              )}
              <Badge variant={STATUS_VARIANT[task.status]}>{STATUS_LABEL[task.status]}</Badge>
              <Badge variant="outline">{PRIORITY_LABEL[task.priority]}</Badge>
            </div>
            <h3 className="mt-2 truncate text-base font-semibold">{task.title}</h3>
          </div>
          <Button variant="ghost" size="icon" onClick={() => onEdit(task)} aria-label="Редактировать">
            <Pencil />
          </Button>
        </div>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col gap-3">
        {task.description && (
          <p className="line-clamp-2 text-sm text-muted-foreground">{task.description}</p>
        )}
        {task.currentStep && (
          <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
            <GitBranch className="h-4 w-4 shrink-0" />
            <span className="truncate">{task.currentStep}</span>
          </div>
        )}
        <div className="mt-auto space-y-1.5">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Прогресс</span>
            <span className="font-semibold">{task.progress}%</span>
          </div>
          <Progress value={task.progress} indicatorColor={task.company?.color} />
        </div>
        <Button
          variant="secondary"
          size="sm"
          className="justify-between"
          onClick={() => onOpenQuestions(task)}
        >
          <span className="flex items-center gap-2">
            <MessageCircleQuestion className="h-4 w-4" />
            Открытые вопросы
          </span>
          <Badge variant={task.openQuestions > 0 ? "warning" : "secondary"}>
            {task.openQuestions}
          </Badge>
        </Button>
      </CardContent>
    </Card>
  );
}
