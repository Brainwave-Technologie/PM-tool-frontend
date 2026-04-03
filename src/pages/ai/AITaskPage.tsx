import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Sparkles, Loader2, Check, AlertTriangle } from "lucide-react";
import api from "@/lib/api";
import { ENDPOINTS } from "@/constants/api";
import { toast } from "@/hooks/use-toast";
import { cn, priorityColors } from "@/lib/utils";
import PageHeader from "@/components/shared/PageHeader";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import type { AITaskDraft } from "@/types";

export default function AITaskPage() {
  const qc = useQueryClient();
  const [prompt, setPrompt] = useState("");
  const [draft, setDraft] = useState<AITaskDraft | null>(null);
  const [overrides, setOverrides] = useState<Record<string, any>>({});

  const createMutation = useMutation({
    mutationFn: (prompt: string) => api.post<AITaskDraft>(ENDPOINTS.AI_TASK_CREATE, { prompt }).then((r) => r.data),
    onSuccess: (data) => { setDraft(data); setOverrides({}); },
    onError: (err: any) => toast({ variant: "destructive", title: "AI error", description: err?.response?.data?.detail || "Failed to process" }),
  });

  const confirmMutation = useMutation({
    mutationFn: () => api.post(ENDPOINTS.AI_TASK_CONFIRM(draft!.log_id), overrides),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["tasks"] });
      toast({ title: "Task created!" });
      setDraft(null);
      setPrompt("");
    },
    onError: (err: any) => toast({ variant: "destructive", title: "Error", description: err?.response?.data?.detail || "Failed" }),
  });

  return (
    <div className="space-y-6">
      <PageHeader title="AI task creator" description="Describe a task in natural language and let AI create it for you" />

      <Card>
        <CardContent className="pt-6">
          <div className="space-y-4">
            <Textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder='Try: "Tell Ravi to fix the login bug on Golf app by Friday, high priority"'
              rows={4}
              className="text-base"
            />
            <Button onClick={() => createMutation.mutate(prompt)} disabled={createMutation.isPending || !prompt.trim()}>
              {createMutation.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Sparkles className="mr-2 h-4 w-4" />}
              Generate task
            </Button>
          </div>
        </CardContent>
      </Card>

      {draft && (
        <Card className="animate-fade-in">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-amber-500" /> AI draft — review and confirm
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="rounded-md border p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Title</p>
                  <p className="font-medium">{draft.draft.title}</p>
                </div>
                <Badge className={cn(priorityColors[draft.draft.priority])} variant="secondary">{draft.draft.priority}</Badge>
              </div>

              {draft.draft.assignee_name_matched && (
                <div><p className="text-sm text-muted-foreground">Assignee</p><p className="text-sm">{draft.draft.assignee_name_matched}</p></div>
              )}

              {draft.draft.project_name_matched && (
                <div><p className="text-sm text-muted-foreground">Project</p><p className="text-sm">{draft.draft.project_name_matched}</p></div>
              )}

              {draft.draft.due_date && (
                <div><p className="text-sm text-muted-foreground">Due date</p><p className="text-sm">{draft.draft.due_date}</p></div>
              )}
            </div>

            {draft.ambiguous.length > 0 && (
              <div className="rounded-md border border-amber-200 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/30 p-4 space-y-3">
                <div className="flex items-center gap-2 text-amber-700 dark:text-amber-400">
                  <AlertTriangle className="h-4 w-4" />
                  <p className="text-sm font-medium">Ambiguous matches — please select</p>
                </div>
                {draft.ambiguous.map((a, i) => (
                  <div key={i} className="space-y-2">
                    <Label className="capitalize">{a.field} (searched: "{a.query}")</Label>
                    <Select onValueChange={(v) => setOverrides((o) => ({ ...o, [`${a.field}_id`]: v }))}>
                      <SelectTrigger><SelectValue placeholder="Select..." /></SelectTrigger>
                      <SelectContent>
                        {a.matches.map((m) => <SelectItem key={m.id} value={m.id}>{m.name}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                ))}
              </div>
            )}

            <div className="flex gap-2">
              <Button onClick={() => confirmMutation.mutate()} disabled={confirmMutation.isPending}>
                {confirmMutation.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Check className="mr-2 h-4 w-4" />}
                Confirm and create
              </Button>
              <Button variant="outline" onClick={() => setDraft(null)}>Discard</Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
