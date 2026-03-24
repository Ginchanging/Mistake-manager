import { NavLink, Outlet } from "react-router-dom";
import {
  BarChart3,
  BookOpenCheck,
  Brain,
  Home,
  ListFilter,
  MoonStar,
  Settings,
  Sun,
  SunMoon,
} from "lucide-react";
import { APP_NAME, APP_VERSION } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useSettingsStore } from "@/store/settings-store";

const menus = [
  { to: "/", label: "仪表盘", icon: Home },
  { to: "/problems", label: "错题列表", icon: ListFilter },
  { to: "/problems/new", label: "新增错题", icon: BookOpenCheck },
  { to: "/stats", label: "统计分析", icon: BarChart3 },
  { to: "/settings", label: "设置", icon: Settings },
];

export function AppShell() {
  const theme = useSettingsStore((state) => state.settings.theme);
  const setTheme = useSettingsStore((state) => state.setTheme);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="pointer-events-none fixed inset-0 bg-tech-grid opacity-30" />
      <div className="pointer-events-none fixed -left-32 top-0 h-[480px] w-[480px] rounded-full bg-cyan-500/10 blur-3xl" />
      <div className="pointer-events-none fixed -right-48 bottom-0 h-[500px] w-[500px] rounded-full bg-emerald-500/10 blur-3xl" />

      <div className="relative mx-auto flex min-h-screen w-full max-w-[1600px]">
        <aside className="hidden w-[250px] shrink-0 border-r border-border/60 bg-card/50 p-4 backdrop-blur md:block">
          <div className="mb-6 rounded-xl border border-cyan-500/25 bg-cyan-500/10 p-4">
            <h1 className="text-lg font-semibold leading-tight">{APP_NAME}</h1>
            <p className="mt-1 text-xs text-muted-foreground">{APP_VERSION}</p>
          </div>
          <nav className="space-y-1">
            {menus.map((menu) => (
              <NavLink
                key={menu.to}
                to={menu.to}
                end={menu.to === "/"}
                className={({ isActive }) =>
                  cn(
                    "flex items-center gap-2 rounded-md px-3 py-2 text-sm transition",
                    isActive ? "bg-primary/20 text-primary-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground",
                  )
                }
              >
                <menu.icon className="h-4 w-4" />
                {menu.label}
              </NavLink>
            ))}
          </nav>
        </aside>

        <div className="flex flex-1 flex-col">
          <header className="sticky top-0 z-20 border-b border-border/60 bg-background/70 px-4 py-3 backdrop-blur">
            <div className="flex items-center justify-between">
              <div className="inline-flex items-center gap-2 text-sm text-muted-foreground">
                <Brain className="h-4 w-4 text-cyan-300" />
                Local-first / SQLite / AI 助手
              </div>
              <div className="inline-flex items-center gap-2">
                <Button variant={theme === "light" ? "default" : "outline"} size="icon" onClick={() => void setTheme("light")}>
                  <Sun className="h-4 w-4" />
                </Button>
                <Button variant={theme === "dark" ? "default" : "outline"} size="icon" onClick={() => void setTheme("dark")}>
                  <MoonStar className="h-4 w-4" />
                </Button>
                <Button variant={theme === "system" ? "default" : "outline"} size="icon" onClick={() => void setTheme("system")}>
                  <SunMoon className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </header>

          <main className="flex-1 px-4 py-4 md:px-6 md:py-6">
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  );
}

