import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Users, Loader2, Pencil } from "lucide-react";
import api from "@/lib/api";
import { ENDPOINTS } from "@/constants/api";
import { QUERY_KEYS } from "@/lib/query";
import { toast } from "@/hooks/use-toast";
import { getInitials } from "@/lib/utils";
import { notifyMemberWelcome } from "@/lib/whatsapp";
import PageHeader from "@/components/shared/PageHeader";
import { EmptyState } from "@/components/shared/StatCard";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import type { PaginatedResponse, User } from "@/types";

export default function MembersPage() {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [mobile, setMobile] = useState("");
  const [role, setRole] = useState("developer");
  const [password, setPassword] = useState("");

  const [editOpen, setEditOpen] = useState(false);
  const [editMember, setEditMember] = useState<User | null>(null);
  const [editFullName, setEditFullName] = useState("");
  const [editEmail, setEditEmail] = useState("");
  const [editMobile, setEditMobile] = useState("");
  const [editRole, setEditRole] = useState("developer");

  const { data, isLoading } = useQuery({
    queryKey: QUERY_KEYS.members(),
    queryFn: () =>
      api.get<PaginatedResponse<User>>(ENDPOINTS.MEMBERS, { params: { page_size: 100 } }).then((r) => r.data),
  });

  const createMutation = useMutation({
    mutationFn: (payload: any) =>
      api.post(ENDPOINTS.MEMBERS, payload).then((r) => r.data),
    onSuccess: (newMember: User) => {
      qc.invalidateQueries({ queryKey: ["members"] });
      toast({ title: "Member added" });

      // ── WhatsApp welcome message ───────────────────────
      if (newMember.mobile) {
        notifyMemberWelcome(newMember);
      }
      // ──────────────────────────────────────────────────

      setOpen(false);
      setFullName("");
      setEmail("");
      setMobile("");
      setRole("developer");
      setPassword("");
    },
    onError: (err: any) =>
      toast({ variant: "destructive", title: "Error", description: JSON.stringify(err?.response?.data) || "Failed" }),
  });

  const editMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: any }) =>
      api.patch(ENDPOINTS.MEMBER(id), payload).then((r) => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["members"] });
      toast({ title: "Member updated" });
      setEditOpen(false);
      setEditMember(null);
    },
    onError: (err: any) =>
      toast({ variant: "destructive", title: "Error", description: JSON.stringify(err?.response?.data) || "Failed" }),
  });

  const members = data?.results || [];

  const roleColor: Record<string, string> = {
    admin: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
    pm: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
    developer: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Members" description={`${members.length} team members`}>
        <Button onClick={() => setOpen(true)}>
          <Plus className="mr-2 h-4 w-4" />Add member
        </Button>
      </PageHeader>

      {members.length === 0 && !isLoading ? (
        <EmptyState icon={Users} title="No members" description="Add your first team member" />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {members.map((m) => (
            <div key={m.id} className="flex items-center justify-between rounded-lg border bg-card px-4 py-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-sm font-medium text-primary">
                  {getInitials(m.full_name)}
                </div>
                <div>
                  <p className="text-sm font-medium">{m.full_name}</p>
                  <p className="text-xs text-muted-foreground">{m.email}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Badge className={roleColor[m.role]} variant="secondary">{m.role}</Badge>
                {!m.is_active && <Badge variant="outline" className="text-[10px]">Inactive</Badge>}
                <Button
                  size="icon"
                  variant="ghost"
                  className="h-7 w-7"
                  onClick={() => {
                    setEditMember(m);
                    setEditFullName(m.full_name);
                    setEditEmail(m.email);
                    setEditMobile(m.mobile || "");
                    setEditRole(m.role);
                    setEditOpen(true);
                  }}
                >
                  <Pencil className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ── Add Member Dialog ─────────────────────────────── */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add member</DialogTitle>
            <DialogDescription>Create a new team member account</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Full name</Label>
              <Input value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="John Doe" />
            </div>
            <div className="space-y-2">
              <Label>Email</Label>
              <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="john@company.com" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Mobile</Label>
                <Input value={mobile} onChange={(e) => setMobile(e.target.value)} placeholder="919876543210" />
              </div>
              <div className="space-y-2">
                <Label>Role</Label>
                <Select value={role} onValueChange={setRole}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {["admin", "pm", "developer"].map((r) => (
                      <SelectItem key={r} value={r}>{r}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Password</Label>
              <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Min 8 characters" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button
              disabled={createMutation.isPending || !fullName || !email || !mobile || !password}
              onClick={() => createMutation.mutate({ full_name: fullName, email, mobile, role, password })}
            >
              {createMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Add member
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Edit Member Dialog ────────────────────────────── */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit member</DialogTitle>
            <DialogDescription>Update member details</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Full name</Label>
              <Input value={editFullName} onChange={(e) => setEditFullName(e.target.value)} placeholder="John Doe" />
            </div>
            <div className="space-y-2">
              <Label>Email</Label>
              <Input type="email" value={editEmail} onChange={(e) => setEditEmail(e.target.value)} placeholder="john@company.com" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Mobile</Label>
                <Input value={editMobile} onChange={(e) => setEditMobile(e.target.value)} placeholder="919876543210" />
              </div>
              <div className="space-y-2">
                <Label>Role</Label>
                <Select value={editRole} onValueChange={setEditRole}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {["admin", "pm", "developer"].map((r) => (
                      <SelectItem key={r} value={r}>{r}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditOpen(false)}>Cancel</Button>
            <Button
              disabled={editMutation.isPending || !editFullName || !editEmail}
              onClick={() =>
                editMember &&
                editMutation.mutate({
                  id: editMember.id,
                  payload: { full_name: editFullName, email: editEmail, mobile: editMobile, role: editRole },
                })
              }
            >
              {editMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Save changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}