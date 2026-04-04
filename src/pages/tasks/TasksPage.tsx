import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, CheckSquare, Loader2, Sparkles } from "lucide-react";
import api from "@/lib/api";
import { ENDPOINTS } from "@/constants/api";
import { QUERY_KEYS } from "@/lib/query";
import { useAuthStore } from "@/lib/auth";
import { toast } from "@/hooks/use-toast";
import { cn, formatDate, priorityColors, statusColors } from "@/lib/utils";
import { notifyTaskAssigned, notifyTaskUpdated } from "@/lib/whatsapp";
import PageHeader from "@/components/shared/PageHeader";
import { EmptyState } from "@/components/shared/StatCard";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import type { PaginatedResponse, Task, TaskStatus, User, Project } from "@/types";

export default function TasksPage() {
  const qc = useQueryClient();
  const { user } = useAuthStore();
  const [open, setOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [search, setSearch] = useState("");

  const [title, setTitle] = useState("");
  const [priority, setPriority] = useState("medium");
  const [status, setStatus] = useState("todo");
  const [assignee, setAssignee] = useState("");
  const [project, setProject] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [editId, setEditId] = useState<string | null>(null);

  // ── Snapshot of task before editing (for change detection) ──
  const [prevTask, setPrevTask] = useState<Partial<Task> | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: QUERY_KEYS.tasks({ statusFilter, search }),
    queryFn: () => {
      const params: any = { page_size: 100 };
      if (statusFilter !== "all") params.status = statusFilter;
      if (search) params.search = search;
      return api.get<PaginatedResponse<Task>>(ENDPOINTS.TASKS, { params }).then((r) => r.data);
    },
  });

  const { data: members } = useQuery({
    queryKey: QUERY_KEYS.members(),
    queryFn: () =>
      api.get<PaginatedResponse<User>>(ENDPOINTS.MEMBERS, { params: { page_size: 100 } }).then((r) => r.data),
    enabled: user?.role !== "developer",
  });

  const { data: projects } = useQuery({
    queryKey: QUERY_KEYS.projects(),
    queryFn: () =>
      api.get<PaginatedResponse<Project>>(ENDPOINTS.PROJECTS, { params: { page_size: 100 } }).then((r) => r.data),
    enabled: user?.role !== "developer",
  });

  const saveMutation = useMutation({
    mutationFn: (payload: any) =>
      editId
        ? api.patch(ENDPOINTS.TASK(editId), payload).then((r) => r.data)
        : api.post(ENDPOINTS.TASKS, payload).then((r) => r.data),
    onSuccess: (savedTask: Task) => {
      qc.invalidateQueries({ queryKey: ["tasks"] });
      toast({ title: editId ? "Task updated" : "Task created" });

      // ── WhatsApp notification ──────────────────────────
      const assigneeDetail =
        savedTask.assignee_detail ??
        members?.results.find((m) => m.id === savedTask.assignee);
      const projectName = projects?.results.find((p) => p.id === savedTask.project)?.name;

      if (editId) {
        notifyTaskUpdated(assigneeDetail, savedTask, projectName, prevTask ?? undefined);
      } else {
        notifyTaskAssigned(assigneeDetail, savedTask, projectName);
      }
      // ──────────────────────────────────────────────────

      setPrevTask(null);
      resetForm();
    },
    onError: (err: any) =>
      toast({ variant: "destructive", title: "Error", description: err?.response?.data?.detail || "Failed" }),
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status, prevStatus }: { id: string; status: string; prevStatus: TaskStatus }) =>
      api.patch(ENDPOINTS.TASK(id), { status }).then((r) => r.data),
    onSuccess: (updatedTask: Task, variables) => {
      qc.invalidateQueries({ queryKey: ["tasks"] });

      // ── WhatsApp on status change — highlight old → new ──
      const assigneeDetail =
        updatedTask.assignee_detail ??
        members?.results.find((m) => m.id === updatedTask.assignee);
      const projectName = projects?.results.find((p) => p.id === updatedTask.project)?.name;
      notifyTaskUpdated(assigneeDetail, updatedTask, projectName, { status: variables.prevStatus });
      // ──────────────────────────────────────────────────
    },
  });

  const resetForm = () => {
    setTitle("");
    setPriority("medium");
    setStatus("todo");
    setAssignee("");
    setProject("");
    setDueDate("");
    setEditId(null);
    setPrevTask(null);
    setOpen(false);
  };

  // Capture full snapshot before opening edit dialog
  const openEdit = (t: Task) => {
    setPrevTask({
      title: t.title,
      status: t.status,
      priority: t.priority,
      assignee: t.assignee,
      due_date: t.due_date,
    });
    setTitle(t.title);
    setPriority(t.priority);
    setStatus(t.status);
    setAssignee(t.assignee || "");
    setProject(t.project || "");
    setDueDate(t.due_date || "");
    setEditId(t.id);
    setOpen(true);
  };

  const handleSave = () => {
    if (!title.trim()) return;
    const payload: any = { title, priority, status };
    if (assignee) payload.assignee = assignee;
    if (project) payload.project = project;
    if (dueDate) payload.due_date = dueDate;
    saveMutation.mutate(payload);
  };

  const tasks = data?.results || [];
  const statuses = ["todo", "in_progress", "review", "done"];

  return (
    <div className="space-y-6">
      <PageHeader title="Tasks" description="Manage and track all tasks across projects">
        <Button onClick={() => { resetForm(); setOpen(true); }}>
          <Plus className="mr-2 h-4 w-4" /> New task
        </Button>
      </PageHeader>

      <div className="flex flex-wrap items-center gap-3">
        <Input
          placeholder="Search tasks..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-64"
        />
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-40"><SelectValue placeholder="Status" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            {statuses.map((s) => (
              <SelectItem key={s} value={s}>{s.replace("_", " ")}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {statuses.map((col) => {
          const colTasks = tasks.filter((t) => t.status === col);
          return (
            <div key={col} className="rounded-lg border bg-muted/30 p-3">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-sm font-medium capitalize">{col.replace("_", " ")}</h3>
                <Badge variant="secondary" className="text-xs">{colTasks.length}</Badge>
              </div>
              <div className="space-y-2">
                {colTasks.map((task) => (
                  <div
                    key={task.id}
                    onClick={() => openEdit(task)}
                    className="cursor-pointer rounded-md border bg-card p-3 shadow-sm hover:shadow-md transition-shadow"
                  >
                    <p className="text-sm font-medium leading-snug">{task.title}</p>
                    <div className="mt-2 flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <Badge className={cn("text-[10px]", priorityColors[task.priority])} variant="secondary">
                          {task.priority}
                        </Badge>
                        {task.ai_created && <Sparkles className="h-3 w-3 text-amber-500" />}
                      </div>
                      {task.assignee_detail && (
                        <div className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 text-[10px] font-medium text-primary">
                          {task.assignee_detail.full_name.split(" ").map((n) => n[0]).join("")}
                        </div>
                      )}
                    </div>
                    {task.due_date && (
                      <p className="mt-1.5 text-xs text-muted-foreground">{formatDate(task.due_date)}</p>
                    )}
                  </div>
                ))}
                {colTasks.length === 0 && (
                  <p className="py-6 text-center text-xs text-muted-foreground">No tasks</p>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editId ? "Edit task" : "New task"}</DialogTitle>
            <DialogDescription>Fill in the task details below</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Title</Label>
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Task title"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Priority</Label>
                <Select value={priority} onValueChange={setPriority}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {["low", "medium", "high", "critical"].map((p) => (
                      <SelectItem key={p} value={p}>{p}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Status</Label>
                <Select value={status} onValueChange={setStatus}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {statuses.map((s) => (
                      <SelectItem key={s} value={s}>{s.replace("_", " ")}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            {user?.role !== "developer" && (
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Assignee</Label>
                  <Select value={assignee} onValueChange={setAssignee}>
                    <SelectTrigger><SelectValue placeholder="Select..." /></SelectTrigger>
                    <SelectContent>
                      {(members?.results || []).map((m) => (
                        <SelectItem key={m.id} value={m.id}>{m.full_name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Project</Label>
                  <Select value={project} onValueChange={setProject}>
                    <SelectTrigger><SelectValue placeholder="Select..." /></SelectTrigger>
                    <SelectContent>
                      {(projects?.results || []).map((p: any) => (
                        <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            )}
            <div className="space-y-2">
              <Label>Due date</Label>
              <Input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                onClick={(e) => (e.target as HTMLInputElement).showPicker?.()}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={resetForm}>Cancel</Button>
            <Button onClick={handleSave} disabled={saveMutation.isPending}>
              {saveMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {editId ? "Update" : "Create"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}