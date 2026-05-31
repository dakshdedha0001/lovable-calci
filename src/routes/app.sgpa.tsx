import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import {
  GRADE_OPTIONS,
  GRADE_POINTS,
  computeSGPA,
  getStanding,
  uid,
  useAppState,
  type Grade,
  type Semester,
} from "@/lib/storage";
import { subjectWeighted } from "@/lib/academic";

export const Route = createFileRoute("/app/sgpa")({
  component: SGPAPage,
});

function SGPAPage() {
  const [state, update] = useAppState();
  const [activeId, setActiveId] = useState(state.semesters[0]?.id ?? "");

  const semesters = state.semesters;
  const current = semesters.find((s) => s.id === activeId) ?? semesters[0];
  const sgpa = useMemo(() => (current ? computeSGPA(current.subjects) : 0), [current]);

  const updateSemester = (next: Semester) => {
    update((s) => ({
      ...s,
      semesters: s.semesters.map((x) => (x.id === next.id ? next : x)),
    }));
  };

  const addSemester = () => {
    const num = semesters.length + 1;
    const newSem: Semester = {
      id: uid(),
      number: num,
      name: `Semester ${num}`,
      subjects: [],
    };
    update((s) => ({ ...s, semesters: [...s.semesters, newSem] }));
    setActiveId(newSem.id);
  };

  const deleteSemester = (id: string) => {
    const next = semesters.filter((s) => s.id !== id);
    update((s) => ({ ...s, semesters: next }));
    setActiveId(next[0]?.id ?? "");
  };

  return (
    <div className="space-y-6">
      <p className="text-sm text-muted-foreground">
        Add semesters and subjects. SGPA updates automatically and saves locally.
      </p>

      <div className="flex flex-wrap items-center gap-2">
        {semesters.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => setActiveId(s.id)}
            className={`rounded-full px-4 py-1.5 text-sm transition-colors ${
              s.id === current?.id
                ? "bg-primary text-primary-foreground"
                : "bg-muted text-muted-foreground hover:text-foreground"
            }`}
          >
            {s.name}
          </button>
        ))}
        <button
          type="button"
          onClick={addSemester}
          className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-sm text-primary hover:bg-primary-soft"
        >
          <Plus className="h-4 w-4" /> Semester
        </button>
      </div>

      {current ? (
        <>
          <div className="rounded-xl border border-border bg-surface shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-4 sm:px-6">
              <h3 className="font-semibold text-foreground">{current.name}</h3>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() =>
                    updateSemester({
                      ...current,
                      subjects: [
                        ...current.subjects,
                        {
                          id: uid(),
                          name: "New subject",
                          code: `SUB${current.subjects.length + 1}`,
                          credits: 3,
                          grade: "A" as Grade,
                        },
                      ],
                    })
                  }
                  className="inline-flex items-center gap-1 rounded-lg border border-border px-3 py-1.5 text-sm hover:bg-muted"
                >
                  <Plus className="h-4 w-4" /> Subject
                </button>
                {semesters.length > 1 && (
                  <button
                    type="button"
                    onClick={() => {
                      if (confirm(`Delete ${current.name}?`)) deleteSemester(current.id);
                    }}
                    className="rounded-lg border border-border px-3 py-1.5 text-sm text-red-600 hover:bg-red-50"
                  >
                    Delete semester
                  </button>
                )}
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-sm">
                <thead className="bg-background text-xs uppercase text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3 text-left sm:px-6">Subject</th>
                    <th className="px-4 py-3 text-left">Code</th>
                    <th className="px-4 py-3 text-left">Cr</th>
                    <th className="px-4 py-3 text-left">Grade</th>
                    <th className="px-4 py-3 text-left">Weighted</th>
                    <th className="px-4 py-3" />
                  </tr>
                </thead>
                <tbody>
                  {current.subjects.map((sub) => (
                    <tr key={sub.id} className="border-t border-border">
                      <td className="px-4 py-2 sm:px-6">
                        <input
                          value={sub.name}
                          onChange={(e) =>
                            updateSemester({
                              ...current,
                              subjects: current.subjects.map((x) =>
                                x.id === sub.id ? { ...x, name: e.target.value } : x,
                              ),
                            })
                          }
                          className="w-full min-w-[100px] bg-transparent focus:outline-none"
                        />
                      </td>
                      <td className="px-4 py-2">
                        <input
                          value={sub.code}
                          onChange={(e) =>
                            updateSemester({
                              ...current,
                              subjects: current.subjects.map((x) =>
                                x.id === sub.id ? { ...x, code: e.target.value.toUpperCase() } : x,
                              ),
                            })
                          }
                          className="w-20 rounded-md border border-border px-2 py-1 uppercase"
                        />
                      </td>
                      <td className="px-4 py-2">
                        <input
                          type="number"
                          min={1}
                          max={6}
                          value={sub.credits}
                          onChange={(e) =>
                            updateSemester({
                              ...current,
                              subjects: current.subjects.map((x) =>
                                x.id === sub.id ? { ...x, credits: Number(e.target.value) } : x,
                              ),
                            })
                          }
                          className="w-14 rounded-md border border-border px-2 py-1"
                        />
                      </td>
                      <td className="px-4 py-2">
                        <select
                          value={sub.grade}
                          onChange={(e) =>
                            updateSemester({
                              ...current,
                              subjects: current.subjects.map((x) =>
                                x.id === sub.id ? { ...x, grade: e.target.value as Grade } : x,
                              ),
                            })
                          }
                          className="rounded-md border border-border px-2 py-1"
                        >
                          {GRADE_OPTIONS.map((g) => (
                            <option key={g} value={g}>
                              {g} ({GRADE_POINTS[g]})
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-4 py-2">{subjectWeighted(sub).toFixed(0)}</td>
                      <td className="px-4 py-2 text-right">
                        <button
                          type="button"
                          onClick={() =>
                            updateSemester({
                              ...current,
                              subjects: current.subjects.filter((x) => x.id !== sub.id),
                            })
                          }
                          className="rounded-md p-1.5 text-muted-foreground hover:text-red-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                  {current.subjects.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-6 py-10 text-center text-muted-foreground">
                        No subjects yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="flex flex-wrap items-end justify-between gap-4 rounded-xl border border-primary/20 bg-primary-soft p-5 sm:p-6">
            <div>
              <div className="text-xs font-medium uppercase tracking-wide text-primary">SGPA</div>
              <div className="font-serif text-5xl text-primary sm:text-6xl">{sgpa.toFixed(4)}</div>
              <div className="mt-1 text-sm text-muted-foreground">{getStanding(sgpa)}</div>
            </div>
            <p className="max-w-xs text-xs text-muted-foreground">
              Σ(credits × grade points) ÷ Σ(credits)
            </p>
          </div>
        </>
      ) : (
        <div className="rounded-xl border border-dashed border-border p-12 text-center">
          <p className="text-muted-foreground">No semesters yet.</p>
          <button
            type="button"
            onClick={addSemester}
            className="mt-4 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
          >
            Add first semester
          </button>
        </div>
      )}
    </div>
  );
}
