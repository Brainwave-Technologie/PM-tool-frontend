import { NavLink, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  FolderKanban,
  CheckSquare,
  Bug,
  Lightbulb,
  Truck,
  Users,
  Sparkles,
  Mail,
  Shield,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";

interface SidebarProps {
  open: boolean;
  onClose: () => void;
}

const mainNav = [
  { to: "/", icon: LayoutDashboard, label: "Dashboard", roles: ["admin", "pm", "developer"] },
  { to: "/projects", icon: FolderKanban, label: "Projects", roles: ["admin", "pm"] },
  { to: "/tasks", icon: CheckSquare, label: "Tasks", roles: ["admin", "pm", "developer"] },
  { to: "/bugs", icon: Bug, label: "Bugs", roles: ["admin", "pm", "developer"] },
  { to: "/features", icon: Lightbulb, label: "Features", roles: ["admin", "pm", "developer"] },
  { to: "/deliveries", icon: Truck, label: "Deliveries", roles: ["admin", "pm"] },
];

const manageNav = [
  { to: "/members", icon: Users, label: "Members", roles: ["admin", "pm"] },
];

const aiNav = [
  { to: "/ai/tasks", icon: Sparkles, label: "AI task creator", roles: ["admin", "pm", "developer"] },
  { to: "/ai/emails", icon: Mail, label: "AI email drafts", roles: ["admin", "pm", "developer"] },
];

export default function Sidebar({ open, onClose }: SidebarProps) {
  const { user } = useAuthStore();
  const location = useLocation();

  const renderLinks = (items: typeof mainNav) =>
    items
      .filter((item) => user && item.roles.includes(user.role))
      .map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.to === "/"}
          onClick={onClose}
          className={({ isActive }) =>
            cn(
              "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
              isActive
                ? "bg-primary/10 text-primary"
                : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
            )
          }
        >
          <item.icon className="h-4 w-4" />
          {item.label}
        </NavLink>
      ));

  const sidebarContent = (
    <div className="flex h-full flex-col">
      {/* Logo */}
      <div className="flex h-16 items-center justify-between px-4 border-b">
        <div className="flex items-center gap-2.5">
          <Shield className="h-6 w-6 text-brand-600" />
          <span className="text-lg font-semibold tracking-tight">Xenocipher</span>
        </div>
        <Button variant="ghost" size="icon" className="lg:hidden" onClick={onClose}>
          <X className="h-4 w-4" />
        </Button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
        <div className="space-y-1">{renderLinks(mainNav)}</div>

        {manageNav.filter((i) => user && i.roles.includes(user.role)).length > 0 && (
          <div>
            <p className="mb-2 px-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Manage</p>
            <div className="space-y-1">{renderLinks(manageNav)}</div>
          </div>
        )}

        <div>
          <p className="mb-2 px-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">AI tools</p>
          <div className="space-y-1">{renderLinks(aiNav)}</div>
        </div>
      </nav>

      {/* User footer */}
      <Separator />
      <div className="p-4">
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-xs font-medium text-primary-foreground">
            {user?.full_name?.split(" ").map((n) => n[0]).join("").slice(0, 2)}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium truncate">{user?.full_name}</p>
            <p className="text-xs text-muted-foreground capitalize">{user?.role}</p>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile overlay */}
      {open && (
        <div className="fixed inset-0 z-40 bg-black/50 lg:hidden" onClick={onClose} />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 w-64 border-r bg-card transition-transform duration-200 lg:static lg:translate-x-0",
          open ? "translate-x-0" : "-translate-x-full"
        )}
      >
        {sidebarContent}
      </aside>
    </>
  );
}