import { createFileRoute } from "@tanstack/react-router";
import { useMemo } from "react";
import {
  LineChart,
  Line,
  ResponsiveContainer,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { TrendingUp } from "lucide-react";
import { equivalentPercent } from "@/lib/academic";
import { computeCGPA, computeSGPA, getStanding, useAppState } from "@/lib/storage";

export const Route = createFileRoute("/app/cgpa")({
  component: CGPAPage,
});

function CGPAPage() {
  const [state] = useAppState();

  const rows = useMemo(
    () =>
      state.semesters
        .filter((s) => s.subjects.length > 0)
        .map((s) => ({
          name: s.name,
          sgpa: computeSGPA(s.subjects),
          credits: s.subjects.reduce((a, b) => a + b.credits, 0),
        })),
    [state.semesters],
  );

  const cgpa = computeCGPA(state.semesters);
  const best = rows.reduce(
    (a, b) => (b.sgpa > (a?.sgpa ?? 0) ? b : a),
    rows[0] as (typeof rows)[0] | undefined,
  );
  const worst = rows.reduce(
    (a, b) => (b.sgpa < (a?.sgpa ?? 10) ? b : a),
    rows[0] as (typeof rows)[0] | undefined,
  );

  const trend =
    rows.length >= 2
      ? rows[rows.length - 1].sgpa >= rows[rows.length - 2].sgpa
        ? "improving"
        : "declining"
      : "stable";

  return (
    <div className="space-y-8">
      <p className="text-sm text-muted-foreground">
        CGPA is the average of your semester SGPAs (same as the Python academic engine).
      </p>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="rounded-xl border border-border bg-surface p-6 shadow-sm">
          <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Current CGPA
          </div>
          <div className="mt-2 font-serif text-6xl text-foreground">{cgpa.toFixed(4)}</div>
          <div className="mt-2 text-sm text-muted-foreground">{getStanding(cgpa)}</div>
          <div className="mt-1 text-sm text-muted-foreground">≈ {equivalentPercent(cgpa)}</div>
        </div>
        <div className="rounded-xl border border-border bg-surface p-6 shadow-sm lg:col-span-2">
          <h3 className="font-semibold text-foreground">SGPA trend</h3>
          {rows.length > 0 ? (
            <div className="mt-4 h-52">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={rows.map((r) => ({ ...r, sgpa: Number(r.sgpa.toFixed(2)) }))}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
                  <XAxis dataKey="name" stroke="#6b7280" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis domain={[0, 10]} stroke="#6b7280" fontSize={11} tickLine={false} axisLine={false} />
                  <Tooltip contentStyle={{ borderRadius: 8, fontSize: 12 }} />
                  <Line type="monotone" dataKey="sgpa" stroke="#3b6eea" strokeWidth={2} dot={{ r: 4 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="mt-8 text-sm text-muted-foreground">Add semester data in SGPA tab.</p>
          )}
        </div>
      </div>

      {rows.length > 0 && (
        <div className="overflow-hidden rounded-xl border border-border bg-surface shadow-sm">
          <table className="w-full text-sm">
            <thead className="bg-background text-xs uppercase text-muted-foreground">
              <tr>
                <th className="px-6 py-3 text-left">Semester</th>
                <th className="px-6 py-3 text-left">SGPA</th>
                <th className="px-6 py-3 text-left">Credits</th>
                <th className="px-6 py-3 text-left">Standing</th>
                <th className="px-6 py-3 text-left">Trend</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => {
                const prev = i > 0 ? rows[i - 1].sgpa : null;
                const diff = prev !== null ? r.sgpa - prev : null;
                return (
                  <tr key={r.name} className="border-t border-border">
                    <td className="px-6 py-3 font-medium">{r.name}</td>
                    <td className="px-6 py-3 font-serif text-lg">{r.sgpa.toFixed(4)}</td>
                    <td className="px-6 py-3 text-muted-foreground">{r.credits}</td>
                    <td className="px-6 py-3">{getStanding(r.sgpa)}</td>
                    <td className="px-6 py-3 text-muted-foreground">
                      {diff === null
                        ? "—"
                        : diff > 0
                          ? `▲ +${diff.toFixed(4)}`
                          : diff < 0
                            ? `▼ ${diff.toFixed(4)}`
                            : "—"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {rows.length > 0 && (
        <div className="rounded-xl border border-border bg-surface p-6 shadow-sm">
          <h3 className="flex items-center gap-2 font-semibold text-foreground">
            <TrendingUp className="h-4 w-4 text-primary" /> Insights
          </h3>
          <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
            {best && (
              <li>
                Best: <span className="text-foreground">{best.name}</span> ({best.sgpa.toFixed(4)})
              </li>
            )}
            {worst && rows.length > 1 && (
              <li>
                Needs attention: <span className="text-foreground">{worst.name}</span> (
                {worst.sgpa.toFixed(4)})
              </li>
            )}
            <li>Overall trend: {trend}</li>
            <li>
              Target CGPA: <span className="font-medium text-foreground">{state.targetCGPA.toFixed(2)}</span>
            </li>
          </ul>
        </div>
      )}
    </div>
  );
}
