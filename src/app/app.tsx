import { RouterProvider } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { router } from "./router";
import { useAppBootstrap } from "@/hooks/use-app-bootstrap";
import { AppToaster } from "@/components/ui/toaster";

export function App() {
  const { ready, error } = useAppBootstrap();

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background p-6 text-foreground">
        <div className="max-w-lg rounded-xl border border-rose-500/40 bg-rose-500/10 p-6">
          <h1 className="mb-2 text-lg font-semibold">应用初始化失败</h1>
          <p className="text-sm text-muted-foreground">{error}</p>
        </div>
      </div>
    );
  }

  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background text-foreground">
        <div className="inline-flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" />
          正在初始化本地数据库与配置...
        </div>
      </div>
    );
  }

  return (
    <>
      <RouterProvider router={router} />
      <AppToaster />
    </>
  );
}

