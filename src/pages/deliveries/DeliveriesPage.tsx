import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Truck, Loader2, CheckCircle2 } from "lucide-react";
import api from "@/lib/api";
import { ENDPOINTS } from "@/constants/api";
import { QUERY_KEYS } from "@/lib/query";
import { toast } from "@/hooks/use-toast";
import { formatDate } from "@/lib/utils";
import { notifyDeliveryLogged } from "@/lib/whatsapp";
import PageHeader from "@/components/shared/PageHeader";
import { EmptyState } from "@/components/shared/StatCard";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import type { PaginatedResponse, Delivery, Project } from "@/types";

export default function DeliveriesPage() {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [version, setVersion] = useState("");
  const [deliveryDate, setDeliveryDate] = useState("");
  const [changelog, setChangelog] = useState("");
  const [projectId, setProjectId] = useState("");

  const { data, isLoading } = useQuery({
    queryKey: QUERY_KEYS.deliveries({}),
    queryFn: () => api.get<PaginatedResponse<Delivery>>(ENDPOINTS.DELIVERIES, { params: { page_size: 100 } }).then((r) => r.data),
  });

  const { data: projects } = useQuery({
    queryKey: QUERY_KEYS.projects(),
    queryFn: () => api.get<PaginatedResponse<Project>>(ENDPOINTS.PROJECTS, { params: { page_size: 100 } }).then((r) => r.data),
  });

  const createMutation = useMutation({
    mutationFn: (payload: any) => api.post(ENDPOINTS.DELIVERIES, payload).then((r) => r.data),
    onSuccess: (savedDelivery: Delivery) => {
      qc.invalidateQueries({ queryKey: ["deliveries"] });
      toast({ title: "Delivery logged" });

      // ── WhatsApp notification to client ───────────────
      const proj = projects?.results.find((p) => p.id === savedDelivery.project);
      if (proj) {
        notifyDeliveryLogged(proj, savedDelivery);
      }
      // ──────────────────────────────────────────────────

      setOpen(false); setVersion(""); setDeliveryDate(""); setChangelog(""); setProjectId("");
    },
    onError: (err: any) => toast({ variant: "destructive", title: "Error", description: err?.response?.data?.detail || "Failed" }),
  });

  const deliveries = data?.results || [];

  return (
    <div className="space-y-6">
      <PageHeader title="Deliveries" description={`${deliveries.length} deliveries logged`}>
        <Button onClick={() => setOpen(true)}><Plus className="mr-2 h-4 w-4" />Log delivery</Button>
      </PageHeader>

      {deliveries.length === 0 && !isLoading ? (
        <EmptyState icon={Truck} title="No deliveries" description="Log your first delivery" />
      ) : (
        <div className="space-y-2">
          {deliveries.map((d) => (
            <div key={d.id} className="flex items-center justify-between rounded-lg border bg-card px-4 py-3">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-semibold">{d.version}</p>
                  {d.client_acknowledged && <CheckCircle2 className="h-4 w-4 text-green-500" />}
                </div>
                <p className="mt-0.5 text-xs text-muted-foreground">{formatDate(d.delivery_date)} · {d.logged_by_detail?.full_name || "Unknown"}</p>
                <p className="mt-1 text-xs text-muted-foreground line-clamp-2">{d.changelog}</p>
              </div>
              <Badge variant="secondary" className="text-[10px] ml-3">{d.client_acknowledged ? "Acknowledged" : "Pending"}</Badge>
            </div>
          ))}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Log delivery</DialogTitle><DialogDescription>Record a new delivery for a project</DialogDescription></DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Project</Label>
              <Select value={projectId} onValueChange={setProjectId}>
                <SelectTrigger><SelectValue placeholder="Select project" /></SelectTrigger>
                <SelectContent>{(projects?.results || []).map((p: any) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2"><Label>Version</Label><Input value={version} onChange={(e) => setVersion(e.target.value)} placeholder="v1.0.0" /></div>
              <div className="space-y-2"><Label>Delivery date</Label><Input type="date" value={deliveryDate} onChange={(e) => setDeliveryDate(e.target.value)} /></div>
            </div>
            <div className="space-y-2"><Label>Changelog</Label><Textarea value={changelog} onChange={(e) => setChangelog(e.target.value)} rows={4} placeholder="What changed in this delivery..." /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button
              disabled={createMutation.isPending || !projectId || !version || !deliveryDate || !changelog}
              onClick={() => createMutation.mutate({ project: projectId, version, delivery_date: deliveryDate, changelog })}
            >
              {createMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Log delivery
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}