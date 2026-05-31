import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { analyzeAllImprovements, impactLevel } from "@/lib/improvement";
import { buildTargetRoadmap } from "@/lib/targetCgpa";
import { useAppState } from "@/lib/storage";

export const Route = createFileRoute("/app/improvement")({
  component: ImprovementPage,
});

function ImprovementPage() {
  const [state, update] = useAppState();
  const [targetInput, setTargetInput] = useState(state.targetCGPA);
  const [tab, setTab] = useState<"analyzer" | "planner">("analyzer");

  const scenarios = useMemo(
    () => analyzeAllImprovements(state.semesters.filter((s) => s.subjects.length > 0)),
    [state.semesters],
  );

  const plan = useMemo(
    () =>
      buildTargetRoadmap(
        state.semesters.filter((s) => s.subjects.length > 0),
        Number(targetInput) || state.targetCGPA,
      ),
    [state.semesters, targetInput, state.targetCGPA],
  );

  const top = scenarios.slice(0, 8);

  return (
    <div className="space-y-6">
      <p className="text-sm text-muted-foreground">
        See which grade upgrades help most, and get a step-by-step plan to reach your target CGPA.
      </p>

      <div className="flex gap-2 rounded-lg border border-border bg-surface p-1">
        {(["analyzer", "planner"] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`flex-1 rounded-md px-4 py-2 text-sm font-medium transition-colors ${
              tab === t ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted"
            }`}
          >
            {t === "analyzer" ? "Improvement analyzer" : "Target CGPA planner"}
          </button>
        ))}
      </div>

      {tab === "analyzer" && (
        <>
          {scenarios.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border p-10 text-center text-muted-foreground">
              Add semesters and subjects in SGPA, or all grades are already O.
            </div>
          ) : (
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">
                {scenarios.length} improvement opportunities · sorted by impact
              </p>
              {top.map((sc, i) => (
                <div key={`${sc.code}-${sc.newGrade}`} className="rounded-xl border border-border bg-surface p-5 shadow-sm">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <span className="text-xs font-medium text-primary">#{i + 1}</span>
                      <h3 className="font-semibold text-foreground">{sc.subject}</h3>
                      <p className="text-xs text-muted-foreground">
                        {sc.semName} · {sc.code} · {sc.credits} credits
                      </p>
                    </div>
                    <span className="rounded-full bg-muted px-2.5 py-1 text-xs font-medium">
                      {impactLevel(sc.impactScore)}
                    </span>
                  </div>
                  <div className="mt-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
                    <Cell label="Grade" value={`${sc.oldGrade} → ${sc.newGrade}`} />
                    <Cell label="SGPA" value={`+${sc.sgpaGain.toFixed(4)}`} />
                    <Cell label="CGPA" value={`+${sc.cgpaGain.toFixed(4)}`} />
                    <Cell label="New CGPA" value={sc.newCgpa.toFixed(4)} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {tab === "planner" && (
        <div className="space-y-6">
          <div className="rounded-xl border border-border bg-surface p-5 shadow-sm">
            <label className="block max-w-xs">
              <span className="text-sm font-medium">Target CGPA</span>
              <input
                type="number"
                step={0.01}
                min={0}
                max={10}
                value={targetInput}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setTargetInput(v);
                  update((s) => ({ ...s, targetCGPA: v }));
                }}
                className="mt-1.5 w-full rounded-lg border border-border px-3 py-2.5 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </label>
            <div className="mt-4 grid grid-cols-2 gap-4 text-sm sm:grid-cols-3">
              <Cell label="Current" value={plan.currentCgpa.toFixed(4)} />
              <Cell label="Target" value={plan.target.toFixed(4)} />
              <Cell label="Achievable" value={plan.achievableCgpa.toFixed(4)} />
            </div>
            <p
              className={`mt-4 rounded-lg px-4 py-3 text-sm ${
                plan.fullyAchievable
                  ? "bg-green-50 text-green-900"
                  : "bg-amber-50 text-amber-900"
              }`}
            >
              {plan.fullyAchievable
                ? `Target ${plan.target.toFixed(2)} is achievable in ${plan.roadmap.length} step(s).`
                : `Best achievable CGPA with grade upgrades: ${plan.achievableCgpa.toFixed(4)}.`}
            </p>
          </div>

          {plan.roadmap.length > 0 && (
            <ol className="space-y-3">
              {plan.roadmap.map((step) => (
                <li
                  key={step.step}
                  className="rounded-xl border border-border bg-surface p-4 shadow-sm"
                >
                  <div className="text-xs font-medium text-primary">Step {step.step}</div>
                  <div className="font-medium text-foreground">
                    {step.subject}{" "}
                    <span className="text-muted-foreground">({step.sem})</span>
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {step.fromGrade} → {step.toGrade} · CGPA +{step.cgpaGain.toFixed(4)} →{" "}
                    {step.newCgpa.toFixed(4)}
                  </p>
                </li>
              ))}
            </ol>
          )}
        </div>
      )}
    </div>
  );
}

function Cell({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="font-medium text-foreground">{value}</div>
    </div>
  );
}
