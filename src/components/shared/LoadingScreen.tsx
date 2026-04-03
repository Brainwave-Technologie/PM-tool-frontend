import { Shield } from "lucide-react";

export default function LoadingScreen() {
  return (
    <div className="flex h-screen w-full items-center justify-center bg-background">
      <div className="flex flex-col items-center gap-4">
        <div className="flex items-center gap-2 animate-pulse">
          <Shield className="h-8 w-8 text-brand-600" />
          <span className="text-xl font-semibold tracking-tight text-foreground">Xenocipher</span>
        </div>
        <div className="h-1 w-32 overflow-hidden rounded-full bg-muted">
          <div className="h-full w-1/2 animate-[slide_1s_ease-in-out_infinite] rounded-full bg-brand-600" />
        </div>
      </div>
    </div>
  );
}
