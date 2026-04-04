import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Lightbulb, Loader2 } from "lucide-react";
import api from "@/lib/api";
import { ENDPOINTS } from "@/constants/api";
import { QUERY_KEYS } from "@/lib/query";
import { toast } from "@/hooks/use-toast";
import { cn, formatDate, statusColors, priorityColors } from "@/lib/utils";
import { notifyPMsFeatureSubmitted } from "@/lib/whatsapp";
import PageHeader from "@/components/shared/PageHeader";
import { EmptyState } from "@/components/shared/StatCard";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import type { PaginatedResponse, FeatureRequest, Project, User } from "@/types";

export default function FeaturesPage() {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState("all");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState("medium");
  const [status, setStatus] = useState("requested");
  const [projectId, setProjectId] = useState("");
  const [editId, setEditId] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: QUERY_KEYS.features({ statusFilter }),
    queryFn: () => {
      const params: any = { page_size: 100 };
      if (statusFilter !== "all") params.status = statusFilter;
      return api.get<PaginatedResponse<FeatureRequest>>(ENDPOINTS.FEATURES, { params }).then((r) => r.data);
    },
  });

  const { data: projects } = useQuery({
    queryKey: QUERY_KEYS.projects(),
    queryFn: () => api.get<PaginatedResponse<Project>>(ENDPOINTS.PROJECTS, { params: { page_size: 100 } }).then((r) => r.data),
  });

  const { data: members } = useQuery({
    queryKey: QUERY_KEYS.members(),
    queryFn: () => api.get<PaginatedResponse<User>>(ENDPOINTS.MEMBERS, { params: { page_size: 100 } }).then((r) => r.data),
  });

  const saveMutation = useMutation({
    mutationFn: (payload: any) =>
      editId
        ? api.patch(ENDPOINTS.FEATURE(editId), payload).then((r) => r.data)
        : api.post(ENDPOINTS.FEATURES, payload).then((r) => r.data),
    onSuccess: (savedFeature: FeatureRequest) => {
      qc.invalidateQueries({ queryKey: ["features"] });
      toast({ title: editId ? "Feature updated" : "Feature request created" });

      // ── WhatsApp notification to PMs (new requests only) ──
      if (!editId) {
        const pms = (members?.results || []).filter((m) => m.role === "pm" || m.role === "admin");
        const projectName = projects?.results.find((p) => p.id === savedFeature.project)?.name;
        notifyPMsFeatureSubmitted(pms, savedFeature, projectName);
      }
      // ──────────────────────────────────────────────────────

      resetForm();
    },
    onError: (err: any) => toast({ variant: "destructive", title: "Error", description: err?.response?.data?.detail || "Failed" }),
  });

  const resetForm = () => {
    setTitle(""); setDescription(""); setPriority("medium");
    setStatus("requested"); setProjectId(""); setEditId(null); setOpen(false);
  };

  const features = data?.results || [];
  const statuses = ["requested", "planned", "in_sprint", "shipped"];

  return (
    <div className="space-y-6">
      <PageHeader title="Feature requests" description={`${features.length} requests`}>
        <Button onClick={() => { resetForm(); setOpen(true); }}><Plus className="mr-2 h-4 w-4" />New request</Button>
      </PageHeader>

      <Select value={statusFilter} onValueChange={setStatusFilter}>
        <SelectTrigger className="w-40"><SelectValue placeholder="Status" /></SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All</SelectItem>
          {statuses.map((s) => <SelectItem key={s} value={s}>{s.replace("_", " ")}</SelectItem>)}
        </SelectContent>
      </Select>

      {features.length === 0 && !isLoading ? (
        <EmptyState icon={Lightbulb} title="No feature requests" description="Submit your first feature request" />
      ) : (
        <div className="space-y-2">
          {features.map((f) => (
            <div
              key={f.id}
              onClick={() => { setTitle(f.title); setDescription(f.description); setPriority(f.priority); setStatus(f.status); setProjectId(f.project); setEditId(f.id); setOpen(true); }}
              className="flex items-center justify-between rounded-lg border bg-card px-4 py-3 cursor-pointer hover:shadow-sm transition-shadow"
            >
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-medium truncate">{f.title}</p>
                  {f.is_client_request && <Badge variant="outline" className="text-[10px]">Client</Badge>}
                </div>
                <p className="mt-0.5 text-xs text-muted-foreground">{f.requested_by} · {formatDate(f.created_at)}</p>
              </div>
              <div className="flex items-center gap-2 ml-3">
                <Badge className={cn("text-[10px]", priorityColors[f.priority])} variant="secondary">{f.priority}</Badge>
                <Badge className={cn("text-[10px]", statusColors[f.status])} variant="secondary">{f.status.replace("_", " ")}</Badge>
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editId ? "Edit request" : "New feature request"}</DialogTitle><DialogDescription>Describe the feature</DialogDescription></DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2"><Label>Title</Label><Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Feature title" /></div>
            <div className="space-y-2"><Label>Description</Label><Textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} /></div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Priority</Label>
                <Select value={priority} onValueChange={setPriority}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{["low", "medium", "high"].map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Status</Label>
                <Select value={status} onValueChange={setStatus}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{statuses.map((s) => <SelectItem key={s} value={s}>{s.replace("_", " ")}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Project</Label>
              <Select value={projectId} onValueChange={setProjectId}>
                <SelectTrigger><SelectValue placeholder="Select..." /></SelectTrigger>
                <SelectContent>{(projects?.results || []).map((p: any) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={resetForm}>Cancel</Button>
            <Button disabled={saveMutation.isPending || !title || !projectId} onClick={() => saveMutation.mutate({ title, description, priority, status, project: projectId })}>
              {saveMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}{editId ? "Update" : "Create"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}