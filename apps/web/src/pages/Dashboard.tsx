import { useMemo, useState } from "react";
import type { TaskStatus, TaskWithMeta } from "@kibla/shared";
import { Building2, LogOut, Plus, ListChecks, HelpCircle, Activity } from "lucide-react";
import { useAuth } from "@/auth/AuthContext";
import { useCompanies, useTasks } from "@/lib/queries";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { TaskCard } from "@/components/TaskCard";
import { TaskDialog } from "@/components/TaskDialog";
import { QuestionsPanel } from "@/components/QuestionsPanel";
import { CompanyManager } from "@/components/CompanyManager";

const ALL = "__all__";

function Stat({ icon, label, value }: { icon: React.ReactNode; label: string; value: string | number }) {
  return (
    <Card>
      <CardContent className="flex items-center gap-3 p-4">
        <div className="rounded-lg bg-secondary p-2 text-primary">{icon}</div>
        <div>
          <div className="text-2xl font-bold leading-none">{value}</div>
          <div className="text-xs text-muted-foreground">{label}</div>
        </div>
      </CardContent>
    </Card>
  );
}

export function Dashboard() {
  const { user, logout } = useAuth();
  const { data: companies } = useCompanies();

  const [companyFilter, setCompanyFilter] = useState<string>(ALL);
  const [statusFilter, setStatusFilter] = useState<string>(ALL);

  const filters = useMemo(
    () => ({
      companyId: companyFilter === ALL ? undefined : Number(companyFilter),
      status: statusFilter === ALL ? undefined : (statusFilter as TaskStatus),
    }),
    [companyFilter, statusFilter]
  );

  const { data: tasks, isLoading } = useTasks(filters);

  const [editing, setEditing] = useState<TaskWithMeta | null>(null);
  const [taskDialogOpen, setTaskDialogOpen] = useState(false);
  const [questionsTask, setQuestionsTask] = useState<TaskWithMeta | null>(null);
  const [questionsOpen, setQuestionsOpen] = useState(false);
  const [companyOpen, setCompanyOpen] = useState(false);

  const openNew = () => {
    setEditing(null);
    setTaskDialogOpen(true);
  };
  const openEdit = (t: TaskWithMeta) => {
    setEditing(t);
    setTaskDialogOpen(true);
  };
  const openQuestions = (t: TaskWithMeta) => {
    setQuestionsTask(t);
    setQuestionsOpen(true);
  };

  const stats = useMemo(() => {
    const list = tasks ?? [];
    const active = list.filter((t) => t.status === "active");
    const avg =
      active.length === 0
        ? 0
        : Math.round(active.reduce((s, t) => s + t.progress, 0) / active.length);
    const open = list.reduce((s, t) => s + t.openQuestions, 0);
    return { total: list.length, active: active.length, avg, open };
  }, [tasks]);

  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-30 border-b border-border bg-background/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-2">
            <ListChecks className="h-6 w-6 text-primary" />
            <div>
              <h1 className="text-lg font-bold leading-none">Kibla</h1>
              <p className="text-xs text-muted-foreground">{user?.email}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => setCompanyOpen(true)}>
              <Building2 /> Компании
            </Button>
            <Button size="sm" onClick={openNew}>
              <Plus /> Задача
            </Button>
            <Button variant="ghost" size="icon" title="Выйти" onClick={logout}>
              <LogOut />
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-5 px-4 py-5">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Stat icon={<ListChecks className="h-5 w-5" />} label="Всего задач" value={stats.total} />
          <Stat icon={<Activity className="h-5 w-5" />} label="Активных" value={stats.active} />
          <Stat icon={<Activity className="h-5 w-5" />} label="Средний %" value={`${stats.avg}%`} />
          <Stat icon={<HelpCircle className="h-5 w-5" />} label="Открытых вопросов" value={stats.open} />
        </div>

        <div className="flex flex-wrap gap-3">
          <div className="w-full sm:w-48">
            <Select value={companyFilter} onValueChange={setCompanyFilter}>
              <SelectTrigger>
                <SelectValue placeholder="Компания" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>Все компании</SelectItem>
                {companies?.map((c) => (
                  <SelectItem key={c.id} value={String(c.id)}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="w-full sm:w-48">
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger>
                <SelectValue placeholder="Статус" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>Все статусы</SelectItem>
                <SelectItem value="active">Активные</SelectItem>
                <SelectItem value="paused">На паузе</SelectItem>
                <SelectItem value="done">Готовые</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {isLoading ? (
          <p className="py-12 text-center text-muted-foreground">Загрузка задач…</p>
        ) : tasks && tasks.length > 0 ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {tasks.map((t) => (
              <TaskCard
                key={t.id}
                task={t}
                onEdit={openEdit}
                onOpenQuestions={openQuestions}
              />
            ))}
          </div>
        ) : (
          <Card>
            <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
              <ListChecks className="h-10 w-10 text-muted-foreground" />
              <p className="text-muted-foreground">Задач пока нет</p>
              <Button onClick={openNew}>
                <Plus /> Создать первую задачу
              </Button>
            </CardContent>
          </Card>
        )}
      </main>

      <TaskDialog
        open={taskDialogOpen}
        onOpenChange={setTaskDialogOpen}
        task={editing}
        companies={companies ?? []}
      />
      <QuestionsPanel open={questionsOpen} onOpenChange={setQuestionsOpen} task={questionsTask} />
      <CompanyManager open={companyOpen} onOpenChange={setCompanyOpen} />
    </div>
  );
}
