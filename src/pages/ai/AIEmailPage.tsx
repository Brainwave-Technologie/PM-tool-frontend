import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Mail, Loader2, Copy } from "lucide-react";
import api from "@/lib/api";
import { ENDPOINTS } from "@/constants/api";
import { QUERY_KEYS } from "@/lib/query";
import { toast } from "@/hooks/use-toast";
import { formatDate } from "@/lib/utils";
import PageHeader from "@/components/shared/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { PaginatedResponse, Project, AIEmailLog } from "@/types";

export default function AIEmailPage() {
  const [projectId, setProjectId] = useState("");
  const [rangeStart, setRangeStart] = useState("");
  const [rangeEnd, setRangeEnd] = useState("");
  const [draft, setDraft] = useState<string | null>(null);

  const { data: projects } = useQuery({ queryKey: QUERY_KEYS.projects(), queryFn: () => api.get<PaginatedResponse<Project>>(ENDPOINTS.PROJECTS, { params: { page_size: 100 } }).then((r) => r.data) });
  const { data: logs } = useQuery({ queryKey: QUERY_KEYS.aiLogs(), queryFn: () => api.get<AIEmailLog[]>(ENDPOINTS.AI_EMAIL_LOGS).then((r) => r.data) });

  const draftMutation = useMutation({
    mutationFn: () => api.post(ENDPOINTS.AI_EMAIL_DRAFT, { project_id: projectId, range_start: rangeStart, range_end: rangeEnd }).then((r) => r.data),
    onSuccess: (data) => { setDraft(data.draft); toast({ title: "Draft generated" }); },
    onError: (err: any) => toast({ variant: "destructive", title: "Error", description: err?.response?.data?.detail || "Failed" }),
  });

  return (
    <div className="space-y-6">
      <PageHeader title="AI email drafts" description="Generate stakeholder update emails from project activity" />

      <Card>
        <CardContent className="pt-6 space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-2">
              <Label>Project</Label>
              <Select value={projectId} onValueChange={setProjectId}>
                <SelectTrigger><SelectValue placeholder="Select project" /></SelectTrigger>
                <SelectContent>{(projects?.results || []).map((p: any) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-2"><Label>From</Label><Input type="date" value={rangeStart} onChange={(e) => setRangeStart(e.target.value)} /></div>
            <div className="space-y-2"><Label>To</Label><Input type="date" value={rangeEnd} onChange={(e) => setRangeEnd(e.target.value)} /></div>
          </div>
          <Button onClick={() => draftMutation.mutate()} disabled={draftMutation.isPending || !projectId || !rangeStart || !rangeEnd}>
            {draftMutation.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Mail className="mr-2 h-4 w-4" />}
            Generate draft
          </Button>
        </CardContent>
      </Card>

      {draft && (
        <Card className="animate-fade-in">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-base">Generated draft</CardTitle>
              <Button size="sm" variant="outline" onClick={() => { navigator.clipboard.writeText(draft); toast({ title: "Copied!" }); }}>
                <Copy className="mr-2 h-3.5 w-3.5" />Copy
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="whitespace-pre-wrap rounded-md border bg-muted/30 p-4 text-sm leading-relaxed">{draft}</div>
          </CardContent>
        </Card>
      )}

      {(logs as any)?.length > 0 && (
        <Card>
          <CardHeader><CardTitle className="text-base">Previous drafts</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {(logs as AIEmailLog[])?.slice(0, 10).map((log) => (
              <div key={log.id} className="flex items-center justify-between rounded-md border px-3 py-2 cursor-pointer hover:bg-muted/50" onClick={() => setDraft(log.draft_content)}>
                <div>
                  <p className="text-sm font-medium">{formatDate(log.range_start)} → {formatDate(log.range_end)}</p>
                  <p className="text-xs text-muted-foreground">{formatDate(log.created_at)}</p>
                </div>
                <p className="text-xs text-muted-foreground">Click to view</p>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
