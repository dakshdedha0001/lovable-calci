import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Trash2, Plus } from "lucide-react";
import {
  attendanceStatus,
  calculateBunkBudget,
  calculateCurrentAttendance,
} from "@/lib/attendance";
import { uid, useAppState, type AttendanceRecord } from "@/lib/storage";

export const Route = createFileRoute("/app/attendance")({
  component: AttendancePage,
});

function AttendancePage() {
  const [state, update] = useAppState();
  const [totalSemester, setTotalSemester] = useState<number | "">(40);
  const [held, setHeld] = useState<number | "">(30);
  const [attended, setAttended] = useState<number | "">(24);
  const [target, setTarget] = useState(75);
  const [calculated, setCalculated] = useState(false);

  const total = Number(totalSemester) || 0;
  const h = Number(held) || 0;
  const a = Number(attended) || 0;
  const pct = calculateCurrentAttendance(a, h);

  const result = useMemo(
    () => (total > 0 && h <= total ? calculateBunkBudget(a, h, total, target) : null),
    [a, h, total, target],
  );

  const status = attendanceStatus(pct, target);
  const statusStyle =
    status === "safe"
      ? { label: "Safe", badge: "bg-green-50 text-green-800", num: "#16a34a" }
      : status === "warning"
        ? { label: "At risk", badge: "bg-amber-50 text-amber-900", num: "#d97706" }
        : { label: "Critical", badge: "bg-red-50 text-red-900", num: "#dc2626" };

  return (
    <div className="space-y-8">
      <p className="text-sm text-muted-foreground">
        Semester-end attendance planner: see how many classes you can miss and still hit your target.
      </p>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card title="Calculator">
          <div className="space-y-4">
            <NumberField label="Total classes this semester" value={totalSemester} onChange={setTotalSemester} />
            <NumberField label="Classes held so far" value={held} onChange={setHeld} />
            <NumberField label="Classes attended so far" value={attended} onChange={setAttended} />
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium">Target %</span>
              <input
                type="number"
                min={1}
                max={100}
                value={target}
                onChange={(e) => setTarget(Number(e.target.value) || 75)}
                className="w-full rounded-lg border border-border bg-surface px-3 py-2.5 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </label>
          </div>
          <button
            type="button"
            onClick={() => setCalculated(true)}
            className="mt-5 w-full rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary/90"
          >
            Calculate
          </button>
        </Card>

        {calculated && result && (
          <Card title="Result">
            <div className="flex flex-wrap items-baseline gap-3">
              <div className="font-serif text-5xl" style={{ color: statusStyle.num }}>
                {pct.toFixed(1)}%
              </div>
              <span className={`rounded-full px-3 py-1 text-xs font-medium ${statusStyle.badge}`}>
                {statusStyle.label}
              </span>
            </div>
            <p className="mt-2 text-sm text-muted-foreground">
              Missed so far: {h - a} · Remaining classes: {result.remaining}
            </p>
            <div className="mt-5 space-y-3">
              {result.bunkable > 0 && (
                <Verdict ok>
                  You can bunk <strong>{result.bunkable}</strong> more class
                  {result.bunkable === 1 ? "" : "es"} and still reach {target}% (
                  {result.finalPercentage.toFixed(1)}% projected).
                </Verdict>
              )}
              {result.bunkable === 0 && result.mustAttend > 0 && (
                <Verdict warn>
                  Attend all <strong>{result.remaining}</strong> remaining classes to reach {target}%.
                </Verdict>
              )}
              {result.bunkable < 0 && (
                <Verdict bad>
                  Target not reachable even if you attend all remaining classes (best case:{" "}
                  {result.bestCasePct.toFixed(1)}%). Attend at least {result.mustAttend} of the{" "}
                  {result.remaining} left.
                </Verdict>
              )}
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
              <MiniStat label="Best case (attend all)" value={`${result.bestCasePct.toFixed(1)}%`} />
              <MiniStat label="Worst case (attend none)" value={`${result.worstCasePct.toFixed(1)}%`} />
            </div>
          </Card>
        )}
      </div>

      <SubjectTracker
        subjects={state.attendance}
        onChange={(next) => update((s) => ({ ...s, attendance: next }))}
      />
    </div>
  );
}

function Verdict({ children, ok, warn, bad }: { children: React.ReactNode; ok?: boolean; warn?: boolean; bad?: boolean }) {
  const cls = ok
    ? "border-green-200 bg-green-50 text-green-900"
    : warn
      ? "border-amber-200 bg-amber-50 text-amber-900"
      : "border-red-200 bg-red-50 text-red-900";
  return <div className={`rounded-lg border px-4 py-3 text-sm ${cls}`}>{children}</div>;
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-border bg-surface p-5 shadow-sm sm:p-6">
      <h3 className="mb-4 text-base font-semibold text-foreground">{title}</h3>
      {children}
    </div>
  );
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-border bg-background p-3">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="mt-0.5 font-medium text-foreground">{value}</div>
    </div>
  );
}

function NumberField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number | "";
  onChange: (v: number | "") => void;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-foreground">{label}</span>
      <input
        type="number"
        min={0}
        value={value}
        onChange={(e) => onChange(e.target.value === "" ? "" : Number(e.target.value))}
        className="w-full rounded-lg border border-border bg-surface px-3 py-2.5 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
      />
    </label>
  );
}

function SubjectTracker({
  subjects,
  onChange,
}: {
  subjects: AttendanceRecord[];
  onChange: (next: AttendanceRecord[]) => void;
}) {
  return (
    <div className="rounded-xl border border-border bg-surface shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-4 sm:px-6">
        <div>
          <h3 className="text-base font-semibold text-foreground">Saved subjects</h3>
          <p className="text-xs text-muted-foreground">Auto-saved to your browser</p>
        </div>
        <button
          type="button"
          onClick={() =>
            onChange([
              ...subjects,
              { id: uid(), name: "New subject", totalSemester: 40, held: 0, attended: 0 },
            ])
          }
          className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-sm font-medium hover:bg-muted"
        >
          <Plus className="h-4 w-4" /> Add
        </button>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-sm">
          <thead className="bg-background text-xs uppercase text-muted-foreground">
            <tr>
              <th className="px-4 py-3 text-left font-medium sm:px-6">Subject</th>
              <th className="px-4 py-3 text-left font-medium">Semester total</th>
              <th className="px-4 py-3 text-left font-medium">Held</th>
              <th className="px-4 py-3 text-left font-medium">Attended</th>
              <th className="px-4 py-3 text-left font-medium">Current %</th>
              <th className="px-4 py-3 text-left font-medium">Bunk left</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody>
            {subjects.map((s) => {
              const pct = calculateCurrentAttendance(s.attended, s.held);
              const budget =
                s.totalSemester > 0 && s.held <= s.totalSemester
                  ? calculateBunkBudget(s.attended, s.held, s.totalSemester)
                  : null;
              const color = pct >= 75 ? "text-green-600" : pct >= 65 ? "text-amber-600" : "text-red-600";
              return (
                <tr key={s.id} className="border-t border-border">
                  <td className="px-4 py-2 sm:px-6">
                    <input
                      value={s.name}
                      onChange={(e) =>
                        onChange(subjects.map((x) => (x.id === s.id ? { ...x, name: e.target.value } : x)))
                      }
                      className="w-full min-w-[120px] bg-transparent focus:outline-none"
                    />
                  </td>
                  {(["totalSemester", "held", "attended"] as const).map((field) => (
                    <td key={field} className="px-4 py-2">
                      <input
                        type="number"
                        min={0}
                        value={s[field]}
                        onChange={(e) =>
                          onChange(
                            subjects.map((x) =>
                              x.id === s.id ? { ...x, [field]: Number(e.target.value) } : x,
                            ),
                          )
                        }
                        className="w-16 rounded-md border border-border px-2 py-1"
                      />
                    </td>
                  ))}
                  <td className={`px-4 py-2 font-medium ${color}`}>{pct.toFixed(1)}%</td>
                  <td className="px-4 py-2 text-muted-foreground">
                    {budget ? (budget.bunkable > 0 ? budget.bunkable : budget.mustAttend > 0 ? `Need ${budget.mustAttend}` : "0") : "—"}
                  </td>
                  <td className="px-4 py-2 text-right">
                    <button
                      type="button"
                      onClick={() => onChange(subjects.filter((x) => x.id !== s.id))}
                      className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              );
            })}
            {subjects.length === 0 && (
              <tr>
                <td colSpan={7} className="px-6 py-12 text-center text-muted-foreground">
                  No subjects yet. Add one to track per-course attendance.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
