import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, FolderKanban, Loader2, Users, Calendar, ExternalLink } from "lucide-react";
import api from "@/lib/api";
import { ENDPOINTS } from "@/constants/api";
import { QUERY_KEYS } from "@/lib/query";
import { toast } from "@/hooks/use-toast";
import { formatDate } from "@/lib/utils";
import PageHeader from "@/components/shared/PageHeader";
import { EmptyState } from "@/components/shared/StatCard";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import type { PaginatedResponse, Project } from "@/types";

export default function ProjectsPage() {
  const nav = useNavigate();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [clientName, setClientName] = useState("");
  const [clientEmail, setClientEmail] = useState("");
  const [clientMobile, setClientMobile] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const { data, isLoading } = useQuery({
    queryKey: QUERY_KEYS.projects(),
    queryFn: () => api.get<PaginatedResponse<Project>>(ENDPOINTS.PROJECTS, { params: { page_size: 100 } }).then((r) => r.data),
  });

  const createMutation = useMutation({
    mutationFn: (payload: any) => api.post(ENDPOINTS.PROJECTS, payload).then((r) => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["projects"] });
      toast({ title: "Project created" });
      setOpen(false);
      setName(""); setClientName(""); setClientEmail(""); setClientMobile(""); setStartDate(""); setEndDate("");
    },
    onError: (err: any) => toast({ variant: "destructive", title: "Error", description: err?.response?.data?.detail || "Failed" }),
  });

  const projects = data?.results || [];

  return (
    <div className="space-y-6">
      <PageHeader title="Projects" description={`${projects.length} projects`}>
        <Button onClick={() => setOpen(true)}><Plus className="mr-2 h-4 w-4" /> New project</Button>
      </PageHeader>

      {projects.length === 0 && !isLoading ? (
        <EmptyState icon={FolderKanban} title="No projects yet" description="Create your first project to get started">
          <Button onClick={() => setOpen(true)}>Create project</Button>
        </EmptyState>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {projects.map((p) => (
            <Card key={p.id} className="cursor-pointer hover:shadow-md transition-shadow" onClick={() => nav(`/projects/${p.id}`)}>
              <CardContent className="p-5">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="font-medium">{p.name}</h3>
                    <p className="text-sm text-muted-foreground mt-0.5">{p.client_name}</p>
                  </div>
                  {p.magic_link?.is_active && (
                    <Badge variant="secondary" className="text-[10px]">
                      <ExternalLink className="mr-1 h-3 w-3" />Portal active
                    </Badge>
                  )}
                </div>
                <div className="mt-4 flex items-center gap-4 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1"><Calendar className="h-3 w-3" />{formatDate(p.start_date)}</span>
                  <span className="flex items-center gap-1"><Users className="h-3 w-3" />{p.members?.length || 0} members</span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>New project</DialogTitle>
            <DialogDescription>Create a new project and invite team members</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2"><Label>Project name</Label><Input value={name} onChange={(e) => setName(e.target.value)} placeholder="My project" /></div>
              <div className="space-y-2"><Label>Client name</Label><Input value={clientName} onChange={(e) => setClientName(e.target.value)} placeholder="Client Co." /></div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2"><Label>Client email</Label><Input type="email" value={clientEmail} onChange={(e) => setClientEmail(e.target.value)} /></div>
              <div className="space-y-2"><Label>Client mobile</Label><Input value={clientMobile} onChange={(e) => setClientMobile(e.target.value)} /></div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2"><Label>Start date</Label><Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} /></div>
              <div className="space-y-2"><Label>End date</Label><Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} /></div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button disabled={createMutation.isPending || !name || !clientName || !startDate} onClick={() => createMutation.mutate({ name, client_name: clientName, client_email: clientEmail || undefined, client_mobile: clientMobile || undefined, start_date: startDate, end_date: endDate || undefined })}>
              {createMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Create
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
