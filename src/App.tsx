import { Routes, Route, Navigate } from "react-router-dom";
import { useAuthStore } from "@/lib/auth";
import AppLayout from "@/components/layout/AppLayout";
import PortalLayout from "@/components/layout/PortalLayout";
import LoginPage from "@/pages/auth/LoginPage";
import DashboardPage from "@/pages/dashboard/DashboardPage";
import ProjectsPage from "@/pages/projects/ProjectsPage";
import ProjectDetailPage from "@/pages/projects/ProjectDetailPage";
import TasksPage from "@/pages/tasks/TasksPage";
import BugsPage from "@/pages/bugs/BugsPage";
import FeaturesPage from "@/pages/features/FeaturesPage";
import DeliveriesPage from "@/pages/deliveries/DeliveriesPage";
import MembersPage from "@/pages/members/MembersPage";
import SettingsPage from "@/pages/settings/SettingsPage";
import AITaskPage from "@/pages/ai/AITaskPage";
import AIEmailPage from "@/pages/ai/AIEmailPage";
import PortalPage from "@/pages/portal/PortalPage";
import LoadingScreen from "@/components/shared/LoadingScreen";

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuthStore();
  if (isLoading) return <LoadingScreen />;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

function RoleGate({
  allowed,
  children,
}: {
  allowed: string[];
  children: React.ReactNode;
}) {
  const { user } = useAuthStore();
  if (!user || !allowed.includes(user.role)) return <Navigate to="/" replace />;
  return <>{children}</>;
}

export default function App() {
  return (
    <Routes>
      {/* Public */}
      <Route path="/login" element={<LoginPage />} />

      {/* Client portal — separate layout, no JWT */}
      <Route path="/portal/:token" element={<PortalLayout />}>
        <Route index element={<PortalPage />} />
      </Route>

      {/* Protected app routes */}
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <AppLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<DashboardPage />} />
        <Route path="projects" element={<RoleGate allowed={["admin", "pm"]}><ProjectsPage /></RoleGate>} />
        <Route path="projects/:id" element={<RoleGate allowed={["admin", "pm"]}><ProjectDetailPage /></RoleGate>} />
        <Route path="tasks" element={<TasksPage />} />
        <Route path="bugs" element={<BugsPage />} />
        <Route path="features" element={<FeaturesPage />} />
        <Route path="deliveries" element={<RoleGate allowed={["admin", "pm"]}><DeliveriesPage /></RoleGate>} />
        <Route path="members" element={<RoleGate allowed={["admin", "pm"]}><MembersPage /></RoleGate>} />
        <Route path="settings" element={<RoleGate allowed={["admin"]}><SettingsPage /></RoleGate>} />
        <Route path="ai/tasks" element={<AITaskPage />} />
        <Route path="ai/emails" element={<AIEmailPage />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
