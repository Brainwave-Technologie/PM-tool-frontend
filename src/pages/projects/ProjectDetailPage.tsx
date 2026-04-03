import { useParams, useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Users, Copy, RefreshCw, Loader2 } from "lucide-react";
import api from "@/lib/api";
import { ENDPOINTS } from "@/constants/api";
import { QUERY_KEYS } from "@/lib/query";
import { toast } from "@/hooks/use-toast";
import { formatDate } from "@/lib/utils";
import PageHeader from "@/components/shared/PageHeader";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import type { Project } from "@/types";

export default function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const nav = useNavigate();
  const qc = useQueryClient();

  const { data: project, isLoading } = useQuery({
    queryKey: QUERY_KEYS.project(id!),
    queryFn: () => api.get<Project>(ENDPOINTS.PROJECT(id!)).then((r) => r.data),
    enabled: !!id,
  });

  const revokeMutation = useMutation({
    mutationFn: () => api.post(ENDPOINTS.MAGIC_LINK_REVOKE(id!)),
    onSuccess: () => { qc.invalidateQueries({ queryKey: QUERY_KEYS.project(id!) }); toast({ title: "Magic link regenerated" }); },
  });

  if (isLoading || !project) return <div className="flex justify-center py-20"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>;

  const portalUrl = `${window.location.origin}/portal/${project.magic_link?.token}`;

  return (
    <div className="space-y-6">
      <PageHeader title={project.name} description={`Client: ${project.client_name}`}>
        <Button variant="outline" onClick={() => nav("/projects")}><ArrowLeft className="mr-2 h-4 w-4" />Back</Button>
      </PageHeader>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle className="text-base">Project details</CardTitle></CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex justify-between"><span className="text-muted-foreground">Client email</span><span>{project.client_email || "—"}</span></div>
            <Separator />
            <div className="flex justify-between"><span className="text-muted-foreground">Client mobile</span><span>{project.client_mobile || "—"}</span></div>
            <Separator />
            <div className="flex justify-between"><span className="text-muted-foreground">Start date</span><span>{formatDate(project.start_date)}</span></div>
            <Separator />
            <div className="flex justify-between"><span className="text-muted-foreground">End date</span><span>{formatDate(project.end_date)}</span></div>
            <Separator />
            <div className="flex justify-between"><span className="text-muted-foreground">WhatsApp</span><Badge variant="secondary">{project.whatsapp_enabled ? "Enabled" : "Disabled"}</Badge></div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">Client portal link</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            {project.magic_link ? (
              <>
                <div className="flex items-center gap-2">
                  <code className="flex-1 rounded bg-muted px-3 py-2 text-xs font-mono truncate">{portalUrl}</code>
                  <Button size="sm" variant="outline" onClick={() => { navigator.clipboard.writeText(portalUrl); toast({ title: "Copied!" }); }}>
                    <Copy className="h-3.5 w-3.5" />
                  </Button>
                </div>
                <Button size="sm" variant="outline" onClick={() => revokeMutation.mutate()} disabled={revokeMutation.isPending}>
                  <RefreshCw className="mr-2 h-3.5 w-3.5" />Regenerate link
                </Button>
              </>
            ) : (
              <p className="text-sm text-muted-foreground">No magic link generated</p>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><CardTitle className="text-base flex items-center gap-2"><Users className="h-4 w-4" />Team members ({project.members?.length || 0})</CardTitle></CardHeader>
        <CardContent>
          {project.members?.length > 0 ? (
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {project.members.map((m) => (
                <div key={m.id} className="flex items-center gap-3 rounded-md border px-3 py-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-xs font-medium text-primary">
                    {m.full_name.split(" ").map((n) => n[0]).join("")}
                  </div>
                  <div>
                    <p className="text-sm font-medium">{m.full_name}</p>
                    <p className="text-xs text-muted-foreground capitalize">{m.role}</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">No members assigned</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
