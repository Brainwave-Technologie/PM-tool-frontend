import { useState } from "react";
import { useParams } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Truck, Bug, Lightbulb, CheckCircle2, Loader2, Plus } from "lucide-react";
import axios from "axios";
import { BASE_URL } from "@/constants/api";
import { ENDPOINTS } from "@/constants/api";
import { QUERY_KEYS } from "@/lib/query";
import { toast } from "@/hooks/use-toast";
import { cn, formatDate, severityColors, statusColors } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";

function portalApi(token: string) {
  return axios.create({ baseURL: BASE_URL, headers: { Authorization: `Token ${token}` }, timeout: 15000 });
}

export default function PortalPage() {
  const { token } = useParams<{ token: string }>();
  const qc = useQueryClient();
  const api = portalApi(token!);

  const [bugOpen, setBugOpen] = useState(false);
  const [featureOpen, setFeatureOpen] = useState(false);
  const [bugTitle, setBugTitle] = useState("");
  const [bugDesc, setBugDesc] = useState("");
  const [bugSeverity, setBugSeverity] = useState("minor");
  const [featureTitle, setFeatureTitle] = useState("");
  const [featureDesc, setFeatureDesc] = useState("");
  const [featurePriority, setFeaturePriority] = useState("medium");

  const { data: project } = useQuery({ queryKey: QUERY_KEYS.portalProject(), queryFn: () => api.get(ENDPOINTS.PORTAL_PROJECT).then((r) => r.data) });
  const { data: deliveries } = useQuery({ queryKey: QUERY_KEYS.portalDeliveries(), queryFn: () => api.get(ENDPOINTS.PORTAL_DELIVERIES).then((r) => r.data) });
  const { data: bugs } = useQuery({ queryKey: QUERY_KEYS.portalBugs(), queryFn: () => api.get(ENDPOINTS.PORTAL_BUGS).then((r) => r.data) });
  const { data: features } = useQuery({ queryKey: QUERY_KEYS.portalFeatures(), queryFn: () => api.get(ENDPOINTS.PORTAL_FEATURES).then((r) => r.data) });

  const ackMutation = useMutation({
    mutationFn: (id: string) => api.post(ENDPOINTS.PORTAL_ACKNOWLEDGE(id)),
    onSuccess: () => { qc.invalidateQueries({ queryKey: QUERY_KEYS.portalDeliveries() }); toast({ title: "Delivery acknowledged" }); },
  });

  const bugMutation = useMutation({
    mutationFn: () => api.post(ENDPOINTS.PORTAL_BUGS, { title: bugTitle, description: bugDesc, severity: bugSeverity }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: QUERY_KEYS.portalBugs() }); toast({ title: "Bug submitted" }); setBugOpen(false); setBugTitle(""); setBugDesc(""); },
  });

  const featureMutation = useMutation({
    mutationFn: () => api.post(ENDPOINTS.PORTAL_FEATURES, { title: featureTitle, description: featureDesc, priority: featurePriority }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: QUERY_KEYS.portalFeatures() }); toast({ title: "Feature request submitted" }); setFeatureOpen(false); setFeatureTitle(""); setFeatureDesc(""); },
  });

  return (
    <div className="space-y-6 animate-fade-in">
      {project && (
        <div>
          <h1 className="text-2xl font-semibold">{project.name}</h1>
          <p className="text-sm text-muted-foreground">Client: {project.client_name} · Started {formatDate(project.start_date)}</p>
        </div>
      )}

      <Tabs defaultValue="deliveries">
        <TabsList>
          <TabsTrigger value="deliveries"><Truck className="mr-1.5 h-3.5 w-3.5" />Deliveries</TabsTrigger>
          <TabsTrigger value="bugs"><Bug className="mr-1.5 h-3.5 w-3.5" />UAT bugs</TabsTrigger>
          <TabsTrigger value="features"><Lightbulb className="mr-1.5 h-3.5 w-3.5" />Features</TabsTrigger>
        </TabsList>

        <TabsContent value="deliveries" className="space-y-3 mt-4">
          {(deliveries as any[])?.length === 0 ? (
            <p className="text-sm text-muted-foreground py-8 text-center">No deliveries yet</p>
          ) : (
            (deliveries as any[])?.map((d: any) => (
              <Card key={d.id}>
                <CardContent className="p-4">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="font-medium">{d.version}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">{formatDate(d.delivery_date)}</p>
                      <p className="mt-2 text-sm text-muted-foreground whitespace-pre-wrap">{d.changelog}</p>
                    </div>
                    <div>
                      {d.client_acknowledged ? (
                        <Badge className="bg-green-100 text-green-700"><CheckCircle2 className="mr-1 h-3 w-3" />Acknowledged</Badge>
                      ) : (
                        <Button size="sm" onClick={() => ackMutation.mutate(d.id)} disabled={ackMutation.isPending}>
                          {ackMutation.isPending ? <Loader2 className="mr-1 h-3 w-3 animate-spin" /> : <CheckCircle2 className="mr-1 h-3 w-3" />}Acknowledge
                        </Button>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>

        <TabsContent value="bugs" className="space-y-3 mt-4">
          <div className="flex justify-end">
            <Button size="sm" onClick={() => setBugOpen(true)}><Plus className="mr-1.5 h-3.5 w-3.5" />Report bug</Button>
          </div>
          {(bugs as any[])?.map((b: any) => (
            <div key={b.id} className="flex items-center justify-between rounded-lg border px-4 py-3">
              <div><p className="text-sm font-medium">{b.title}</p><p className="text-xs text-muted-foreground mt-0.5">{formatDate(b.created_at)}</p></div>
              <div className="flex gap-2">
                <Badge className={cn("text-[10px]", severityColors[b.severity])} variant="secondary">{b.severity}</Badge>
                <Badge className={cn("text-[10px]", statusColors[b.status])} variant="secondary">{b.status}</Badge>
              </div>
            </div>
          ))}
          {(bugs as any[])?.length === 0 && <p className="text-sm text-muted-foreground py-8 text-center">No bugs submitted</p>}
        </TabsContent>

        <TabsContent value="features" className="space-y-3 mt-4">
          <div className="flex justify-end">
            <Button size="sm" onClick={() => setFeatureOpen(true)}><Plus className="mr-1.5 h-3.5 w-3.5" />Request feature</Button>
          </div>
          {(features as any[])?.map((f: any) => (
            <div key={f.id} className="flex items-center justify-between rounded-lg border px-4 py-3">
              <div><p className="text-sm font-medium">{f.title}</p><p className="text-xs text-muted-foreground mt-0.5">{formatDate(f.created_at)}</p></div>
              <Badge className={cn("text-[10px]", statusColors[f.status])} variant="secondary">{f.status}</Badge>
            </div>
          ))}
          {(features as any[])?.length === 0 && <p className="text-sm text-muted-foreground py-8 text-center">No feature requests</p>}
        </TabsContent>
      </Tabs>

      {/* Bug submit dialog */}
      <Dialog open={bugOpen} onOpenChange={setBugOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Report a bug</DialogTitle><DialogDescription>Describe the issue you encountered</DialogDescription></DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2"><Label>Title</Label><Input value={bugTitle} onChange={(e) => setBugTitle(e.target.value)} /></div>
            <div className="space-y-2"><Label>Description</Label><Textarea value={bugDesc} onChange={(e) => setBugDesc(e.target.value)} rows={3} /></div>
            <div className="space-y-2"><Label>Severity</Label><Select value={bugSeverity} onValueChange={setBugSeverity}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{["critical", "major", "minor"].map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent></Select></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setBugOpen(false)}>Cancel</Button>
            <Button disabled={bugMutation.isPending || !bugTitle} onClick={() => bugMutation.mutate()}>
              {bugMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Submit
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Feature request dialog */}
      <Dialog open={featureOpen} onOpenChange={setFeatureOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Request a feature</DialogTitle><DialogDescription>Describe the feature you'd like</DialogDescription></DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2"><Label>Title</Label><Input value={featureTitle} onChange={(e) => setFeatureTitle(e.target.value)} /></div>
            <div className="space-y-2"><Label>Description</Label><Textarea value={featureDesc} onChange={(e) => setFeatureDesc(e.target.value)} rows={3} /></div>
            <div className="space-y-2"><Label>Priority</Label><Select value={featurePriority} onValueChange={setFeaturePriority}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{["low", "medium", "high"].map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent></Select></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setFeatureOpen(false)}>Cancel</Button>
            <Button disabled={featureMutation.isPending || !featureTitle} onClick={() => featureMutation.mutate()}>
              {featureMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Submit
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
