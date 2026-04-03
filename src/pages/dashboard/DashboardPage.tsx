import { useQuery } from "@tanstack/react-query";
import { CheckSquare, Bug, FolderKanban, Truck, Clock, Sparkles } from "lucide-react";
import api from "@/lib/api";
import { ENDPOINTS } from "@/constants/api";
import { QUERY_KEYS } from "@/lib/query";
import { useAuthStore } from "@/lib/auth";
import { StatCard } from "@/components/shared/StatCard";
import PageHeader from "@/components/shared/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn, formatDate, priorityColors, statusColors } from "@/lib/utils";
import type { PaginatedResponse, Task, Bug as BugType } from "@/types";

export default function DashboardPage() {
  const { user } = useAuthStore();

  const { data: tasks } = useQuery({
    queryKey: QUERY_KEYS.tasks({}),
    queryFn: () => api.get<PaginatedResponse<Task>>(ENDPOINTS.TASKS, { params: { page_size: 50 } }).then((r) => r.data),
  });

  const { data: bugs } = useQuery({
    queryKey: QUERY_KEYS.bugs({}),
    queryFn: () => api.get<PaginatedResponse<BugType>>(ENDPOINTS.BUGS, { params: { page_size: 50 } }).then((r) => r.data),
  });

  const { data: projects } = useQuery({
    queryKey: QUERY_KEYS.projects(),
    queryFn: () => api.get<PaginatedResponse<any>>(ENDPOINTS.PROJECTS, { params: { page_size: 50 } }).then((r) => r.data),
    enabled: user?.role !== "developer",
  });

  const { data: deliveries } = useQuery({
    queryKey: QUERY_KEYS.deliveries({}),
    queryFn: () => api.get<PaginatedResponse<any>>(ENDPOINTS.DELIVERIES, { params: { page_size: 50 } }).then((r) => r.data),
    enabled: user?.role !== "developer",
  });

  const taskList = tasks?.results || [];
  const bugList = bugs?.results || [];
  const openTasks = taskList.filter((t) => t.status !== "done").length;
  const openBugs = bugList.filter((b) => b.status === "open" || b.status === "in_progress").length;
  const projectCount = projects?.count || 0;
  const pendingDeliveries = (deliveries?.results || []).filter((d: any) => !d.client_acknowledged).length;

  const recentTasks = taskList.slice(0, 5);
  const recentBugs = bugList.slice(0, 5);

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome back, ${user?.full_name?.split(" ")[0]}`}
        description="Here's what's happening across your projects"
      />

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Open tasks" value={openTasks} icon={CheckSquare} />
        <StatCard label="Active bugs" value={openBugs} icon={Bug} />
        {user?.role !== "developer" && (
          <>
            <StatCard label="Projects" value={projectCount} icon={FolderKanban} />
            <StatCard label="Pending deliveries" value={pendingDeliveries} icon={Truck} />
          </>
        )}
      </div>

      {/* Recent items */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Recent tasks */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-medium flex items-center gap-2">
              <CheckSquare className="h-4 w-4 text-muted-foreground" />
              Recent tasks
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {recentTasks.length === 0 ? (
              <p className="text-sm text-muted-foreground py-4 text-center">No tasks yet</p>
            ) : (
              recentTasks.map((task) => (
                <div key={task.id} className="flex items-center justify-between rounded-md border px-3 py-2.5">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{task.title}</p>
                    <div className="flex items-center gap-2 mt-1">
                      {task.ai_created && <Sparkles className="h-3 w-3 text-amber-500" />}
                      <span className="text-xs text-muted-foreground">{formatDate(task.due_date)}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 ml-3">
                    <Badge className={cn("text-[10px]", priorityColors[task.priority])} variant="secondary">
                      {task.priority}
                    </Badge>
                    <Badge className={cn("text-[10px]", statusColors[task.status])} variant="secondary">
                      {task.status.replace("_", " ")}
                    </Badge>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {/* Recent bugs */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-medium flex items-center gap-2">
              <Bug className="h-4 w-4 text-muted-foreground" />
              Recent bugs
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {recentBugs.length === 0 ? (
              <p className="text-sm text-muted-foreground py-4 text-center">No bugs reported</p>
            ) : (
              recentBugs.map((bug) => (
                <div key={bug.id} className="flex items-center justify-between rounded-md border px-3 py-2.5">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{bug.title}</p>
                    <span className="text-xs text-muted-foreground">
                      {bug.is_uat ? `UAT — ${bug.client_name}` : bug.reporter_detail?.full_name || "Unknown"}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 ml-3">
                    <Badge className={cn("text-[10px]", priorityColors[bug.severity])} variant="secondary">
                      {bug.severity}
                    </Badge>
                    <Badge className={cn("text-[10px]", statusColors[bug.status])} variant="secondary">
                      {bug.status.replace("_", " ")}
                    </Badge>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
