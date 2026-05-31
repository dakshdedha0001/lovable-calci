import { Link, Outlet, useLocation } from "@tanstack/react-router";
import {
  LayoutDashboard,
  CalendarCheck,
  Calculator,
  LineChart,
  Target,
  Settings,
} from "lucide-react";
import { useAppState } from "@/lib/storage";

const nav = [
  { to: "/app/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/app/attendance", label: "Attendance", icon: CalendarCheck },
  { to: "/app/sgpa", label: "SGPA", icon: Calculator },
  { to: "/app/cgpa", label: "CGPA", icon: LineChart },
  { to: "/app/improvement", label: "Improvement", icon: Target },
  { to: "/app/settings", label: "Settings", icon: Settings },
] as const;

const titles: Record<string, string> = {
  "/app/dashboard": "Dashboard",
  "/app/attendance": "Attendance",
  "/app/sgpa": "SGPA Calculator",
  "/app/cgpa": "CGPA",
  "/app/improvement": "Improvement & Targets",
  "/app/settings": "Settings",
};

export function AppShell() {
  const [state] = useAppState();
  const loc = useLocation();
  const title = titles[loc.pathname] || "Dashboard";
  const initials = state.profile.name
    .split(" ")
    .map((p) => p[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <div className="min-h-screen bg-background pb-20 lg:pb-0">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-56 flex-col border-r border-border bg-surface lg:flex">
        <div className="px-5 py-5">
          <Link to="/" className="inline-flex items-baseline gap-1">
            <span className="font-serif text-xl text-foreground">University</span>
            <span className="font-serif text-xl italic text-primary">Calci</span>
          </Link>
        </div>
        <nav className="flex-1 px-2 py-2">
          {nav.map((item) => {
            const active = loc.pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`mb-0.5 flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors ${
                  active
                    ? "bg-primary-soft font-medium text-primary"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                <item.icon className="h-4 w-4 shrink-0" />
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="m-3 rounded-lg border border-border bg-background p-3">
          <div className="truncate text-sm font-medium text-foreground">{state.profile.name}</div>
          <div className="truncate text-xs text-muted-foreground">
            {state.profile.course || "Student"}
          </div>
        </div>
      </aside>

      <div className="lg:pl-56">
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-border bg-surface/95 px-4 backdrop-blur sm:px-6">
          <h1 className="font-serif text-xl text-foreground sm:text-2xl">{title}</h1>
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-xs font-medium text-primary-foreground">
            {initials || "S"}
          </div>
        </header>
        <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
          <Outlet />
        </main>
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-30 flex border-t border-border bg-surface lg:hidden">
        {nav.map((item) => {
          const active = loc.pathname === item.to;
          return (
            <Link
              key={item.to}
              to={item.to}
              className={`flex flex-1 flex-col items-center gap-0.5 py-2 text-[10px] ${
                active ? "text-primary" : "text-muted-foreground"
              }`}
            >
              <item.icon className="h-5 w-5" />
              <span>{item.label.split(" ")[0]}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
