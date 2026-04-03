import { Outlet, useParams } from "react-router-dom";
import { Shield } from "lucide-react";

export default function PortalLayout() {
  const { token } = useParams();

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4">
          <div className="flex items-center gap-2.5">
            <Shield className="h-6 w-6 text-brand-600" />
            <div>
              <span className="text-lg font-semibold tracking-tight">Xenocipher</span>
              <span className="ml-2 text-xs text-muted-foreground">Client portal</span>
            </div>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-6">
        <Outlet context={{ token }} />
      </main>
      <footer className="border-t py-4 text-center text-xs text-muted-foreground">
        Xenocipher Private Limited — Shield | Signal | Survive
      </footer>
    </div>
  );
}
