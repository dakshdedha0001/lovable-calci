import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo } from "react";
import {
  BarChart,
  Bar,
  ResponsiveContainer,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { Calculator, CalendarCheck, Target, ArrowRight } from "lucide-react";
import { computeCGPA, computeSGPA, useAppState } from "@/lib/storage";
import { calculateCurrentAttendance } from "@/lib/attendance";

export const Route = createFileRoute("/app/dashboard")({
  component: DashboardHome,
});

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 18) return "Good afternoon";
  return "Good evening";
}

function DashboardHome() {
  const [state] = useAppState();

  const sgpaData = useMemo(
    () =>
      state.semesters.map((s) => ({
        name: `S${s.number}`,
        sgpa: Number(computeSGPA(s.subjects).toFixed(2)),
      })),
    [state.semesters],
  );

  const cgpa = computeCGPA(state.semesters);
  const bestSgpa = sgpaData.length ? Math.max(...sgpaData.map((d) => d.sgpa)) : 0;

  const overallAttendance = useMemo(() => {
    if (!state.attendance.length) return 0;
    let held = 0;
    let attended = 0;
    state.attendance.forEach((a) => {
      held += a.held;
      attended += a.attended;
    });
    return calculateCurrentAttendance(attended, held);
  }, [state.attendance]);

  const firstName = state.profile.name.split(" ")[0] || "Student";

  return (
    <div className="space-y-8">
      <div>
        <h2 className="font-serif text-3xl text-foreground sm:text-4xl">
          {greeting()}, {firstName}
        </h2>
        <p className="mt-1 text-muted-foreground">Your academic snapshot for today.</p>
      </div>

      <section className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Stat label="CGPA" value={cgpa.toFixed(2)} />
        <Stat
          label="Attendance"
          value={state.attendance.length ? `${overallAttendance.toFixed(1)}%` : "—"}
        />
        <Stat label="Best SGPA" value={bestSgpa > 0 ? bestSgpa.toFixed(2) : "—"} />
        <Stat label="Target CGPA" value={state.targetCGPA.toFixed(2)} />
      </section>

      {sgpaData.length > 0 && (
        <section className="rounded-xl border border-border bg-surface p-5 shadow-sm sm:p-6">
          <h3 className="text-base font-semibold text-foreground">Semester overview</h3>
          <p className="text-sm text-muted-foreground">SGPA by semester</p>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={sgpaData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
                <XAxis dataKey="name" stroke="#6b7280" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis domain={[0, 10]} stroke="#6b7280" fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip
                  cursor={{ fill: "#eef3ff" }}
                  contentStyle={{ border: "1px solid #e5e7eb", borderRadius: 8, fontSize: 12 }}
                />
                <Bar dataKey="sgpa" fill="#3b6eea" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      )}

      {state.attendance.length > 0 && (
        <section>
          <h3 className="mb-3 text-base font-semibold text-foreground">Attendance</h3>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {state.attendance.map((a) => {
              const pct = calculateCurrentAttendance(a.attended, a.held);
              return <RingCard key={a.id} name={a.name} pct={pct} />;
            })}
          </div>
        </section>
      )}

      <section>
        <h3 className="mb-3 text-base font-semibold text-foreground">Quick actions</h3>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <QuickAction to="/app/sgpa" icon={Calculator} title="Manage semesters" desc="Add subjects and grades" />
          <QuickAction to="/app/attendance" icon={CalendarCheck} title="Track attendance" desc="Bunk budget & projections" />
          <QuickAction to="/app/improvement" icon={Target} title="Plan improvements" desc="Reach your target CGPA" />
        </div>
      </section>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-border bg-surface p-4 shadow-sm sm:p-5">
      <div className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">{label}</div>
      <div className="mt-1 font-serif text-4xl text-foreground sm:text-5xl">{value}</div>
    </div>
  );
}

function RingCard({ name, pct }: { name: string; pct: number }) {
  const color = pct >= 75 ? "#16a34a" : pct >= 65 ? "#d97706" : "#dc2626";
  const r = 28;
  const c = 2 * Math.PI * r;
  const offset = c - (Math.min(100, pct) / 100) * c;
  return (
    <div className="flex items-center gap-4 rounded-xl border border-border bg-surface p-4">
      <svg width="68" height="68" viewBox="0 0 68 68">
        <circle cx="34" cy="34" r={r} fill="none" stroke="#f3f4f6" strokeWidth="5" />
        <circle
          cx="34"
          cy="34"
          r={r}
          fill="none"
          stroke={color}
          strokeWidth="5"
          strokeDasharray={c}
          strokeDashoffset={offset}
          strokeLinecap="round"
          transform="rotate(-90 34 34)"
        />
        <text x="34" y="38" textAnchor="middle" fontSize="13" fill="#111827" fontWeight={600}>
          {pct.toFixed(0)}%
        </text>
      </svg>
      <div className="min-w-0">
        <div className="truncate text-sm font-medium text-foreground">{name}</div>
        <div className="text-xs text-muted-foreground">
          {pct >= 75 ? "On track" : pct >= 65 ? "Below 75%" : "Critical"}
        </div>
      </div>
    </div>
  );
}

function QuickAction({
  to,
  icon: Icon,
  title,
  desc,
}: {
  to: string;
  icon: typeof Calculator;
  title: string;
  desc: string;
}) {
  return (
    <Link
      to={to}
      className="group flex items-center justify-between rounded-xl border border-border bg-surface p-4 transition-shadow hover:shadow-md"
    >
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary-soft text-primary">
          <Icon className="h-5 w-5" />
        </div>
        <div>
          <div className="text-sm font-semibold text-foreground">{title}</div>
          <div className="text-xs text-muted-foreground">{desc}</div>
        </div>
      </div>
      <ArrowRight className="h-4 w-4 text-muted-foreground group-hover:text-primary" />
    </Link>
  );
}
