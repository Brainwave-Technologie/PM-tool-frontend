import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Bug as BugIcon, Loader2 } from "lucide-react";
import api from "@/lib/api";
import { ENDPOINTS } from "@/constants/api";
import { QUERY_KEYS } from "@/lib/query";
import { useAuthStore } from "@/lib/auth";
import { toast } from "@/hooks/use-toast";
import { cn, formatDate, severityColors, statusColors } from "@/lib/utils";
import { notifyBugAssigned } from "@/lib/whatsapp";
import PageHeader from "@/components/shared/PageHeader";
import { EmptyState } from "@/components/shared/StatCard";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import type { PaginatedResponse, Bug, User, Project } from "@/types";

export default function BugsPage() {
  const qc = useQueryClient();
  const { user } = useAuthStore();
  const [open, setOpen] = useState(false);
  const [severityFilter, setSeverityFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [severity, setSeverity] = useState("minor");
  const [status, setStatus] = useState("open");
  const [assigneeId, setAssigneeId] = useState("");
  const [projectId, setProjectId] = useState("");
  const [editId, setEditId] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: QUERY_KEYS.bugs({ severityFilter, statusFilter }),
    queryFn: () => {
      const params: any = { page_size: 100 };
      if (severityFilter !== "all") params.severity = severityFilter;
      if (statusFilter !== "all") params.status = statusFilter;
      return api.get<PaginatedResponse<Bug>>(ENDPOINTS.BUGS, { params }).then((r) => r.data);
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
        ? api.patch(ENDPOINTS.BUG(editId), payload).then((r) => r.data)
        : api.post(ENDPOINTS.BUGS, payload).then((r) => r.data),
    onSuccess: (savedBug: Bug) => {
      qc.invalidateQueries({ queryKey: ["bugs"] });
      toast({ title: editId ? "Bug updated" : "Bug reported" });

      // ── WhatsApp notification ──────────────────────────
      const assigneeDetail =
        savedBug.assignee_detail ??
        members?.results.find((m) => m.id === savedBug.assignee);
      const projectName = projects?.results.find((p) => p.id === savedBug.project)?.name;
      notifyBugAssigned(assigneeDetail, savedBug, projectName);
      // ──────────────────────────────────────────────────

      resetForm();
    },
    onError: (err: any) =>
      toast({ variant: "destructive", title: "Error", description: err?.response?.data?.detail || "Failed" }),
  });

  const resetForm = () => {
    setTitle("");
    setDescription("");
    setSeverity("minor");
    setStatus("open");
    setAssigneeId("");
    setProjectId("");
    setEditId(null);
    setOpen(false);
  };

  const openEdit = (b: Bug) => {
    setTitle(b.title);
    setDescription(b.description);
    setSeverity(b.severity);
    setStatus(b.status);
    setAssigneeId(b.assignee || "");
    setProjectId(b.project || "");
    setEditId(b.id);
    setOpen(true);
  };

  const bugs = data?.results || [];

  return (
    <div className="space-y-6">
      <PageHeader title="Bugs" description={`${bugs.length} bugs tracked`}>
        <Button onClick={() => { resetForm(); setOpen(true); }}>
          <Plus className="mr-2 h-4 w-4" />Report bug
        </Button>
      </PageHeader>

      <div className="flex flex-wrap items-center gap-3">
        <Select value={severityFilter} onValueChange={setSeverityFilter}>
          <SelectTrigger className="w-36"><SelectValue placeholder="Severity" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All severity</SelectItem>
            {["critical", "major", "minor"].map((s) => (
              <SelectItem key={s} value={s}>{s}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-36"><SelectValue placeholder="Status" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All status</SelectItem>
            {["open", "in_progress", "resolved", "closed"].map((s) => (
              <SelectItem key={s} value={s}>{s.replace("_", " ")}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {bugs.length === 0 && !isLoading ? (
        <EmptyState icon={BugIcon} title="No bugs found" description="Great news! No bugs matching your filters." />
      ) : (
        <div className="space-y-2">
          {bugs.map((bug) => (
            <div
              key={bug.id}
              onClick={() => openEdit(bug)}
              className="flex items-center justify-between rounded-lg border bg-card px-4 py-3 cursor-pointer hover:shadow-sm transition-shadow"
            >
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-medium truncate">{bug.title}</p>
                  {bug.is_uat && <Badge variant="outline" className="text-[10px]">UAT</Badge>}
                </div>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {bug.reporter_detail?.full_name || bug.client_name || "Unknown"} · {formatDate(bug.created_at)}
                </p>
              </div>
              <div className="flex items-center gap-2 ml-3">
                <Badge className={cn("text-[10px]", severityColors[bug.severity])} variant="secondary">
                  {bug.severity}
                </Badge>
                <Badge className={cn("text-[10px]", statusColors[bug.status])} variant="secondary">
                  {bug.status.replace("_", " ")}
                </Badge>
                {bug.assignee_detail && (
                  <div className="h-6 w-6 rounded-full bg-primary/10 text-[10px] font-medium text-primary flex items-center justify-center">
                    {bug.assignee_detail.full_name.split(" ").map((n) => n[0]).join("")}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editId ? "Edit bug" : "Report bug"}</DialogTitle>
            <DialogDescription>Provide bug details</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Title</Label>
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Bug title"
              />
            </div>
            <div className="space-y-2">
              <Label>Description</Label>
              <Textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Steps to reproduce..."
                rows={3}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Severity</Label>
                <Select value={severity} onValueChange={setSeverity}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {["critical", "major", "minor"].map((s) => (
                      <SelectItem key={s} value={s}>{s}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Status</Label>
                <Select value={status} onValueChange={setStatus}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {["open", "in_progress", "resolved", "closed"].map((s) => (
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
                  <Select value={assigneeId} onValueChange={setAssigneeId}>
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
                  <Select value={projectId} onValueChange={setProjectId}>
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
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={resetForm}>Cancel</Button>
            <Button
              disabled={saveMutation.isPending || !title}
              onClick={() =>
                saveMutation.mutate({
                  title,
                  description,
                  severity,
                  status,
                  assignee: assigneeId || undefined,
                  project: projectId || undefined,
                })
              }
            >
              {saveMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {editId ? "Update" : "Report"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}