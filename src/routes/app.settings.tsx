import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { resetAppState, useAppState } from "@/lib/storage";

export const Route = createFileRoute("/app/settings")({
  component: SettingsPage,
});

function SettingsPage() {
  const [state, update] = useAppState();
  const [name, setName] = useState(state.profile.name);
  const [roll, setRoll] = useState(state.profile.roll);
  const [course, setCourse] = useState(state.profile.course);
  const [totalSemesters, setTotalSemesters] = useState(state.profile.totalSemesters);
  const [target, setTarget] = useState(state.targetCGPA);
  const [saved, setSaved] = useState(false);

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <p className="text-sm text-muted-foreground">
        Profile and preferences are stored in your browser only.
      </p>

      <div className="rounded-xl border border-border bg-surface p-6 shadow-sm">
        <h3 className="mb-4 font-semibold text-foreground">Profile</h3>
        <div className="space-y-4">
          <Field label="Name" value={name} onChange={setName} />
          <Field label="Roll number" value={roll} onChange={setRoll} />
          <Field label="Course" value={course} onChange={setCourse} />
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium">Total semesters (program)</span>
            <input
              type="number"
              min={1}
              max={12}
              value={totalSemesters}
              onChange={(e) => setTotalSemesters(Number(e.target.value))}
              className="w-full rounded-lg border border-border px-3 py-2.5 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium">Target CGPA</span>
            <input
              type="number"
              step={0.01}
              min={0}
              max={10}
              value={target}
              onChange={(e) => setTarget(Number(e.target.value))}
              className="w-full rounded-lg border border-border px-3 py-2.5 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </label>
          <button
            type="button"
            onClick={() => {
              update((s) => ({
                ...s,
                profile: { name, roll, course, totalSemesters },
                targetCGPA: target,
              }));
              setSaved(true);
              setTimeout(() => setSaved(false), 2000);
            }}
            className="rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary/90"
          >
            Save
          </button>
          {saved && <span className="ml-2 text-sm text-green-600">Saved</span>}
        </div>
      </div>

      <div className="rounded-xl border border-border bg-surface p-6 shadow-sm">
        <h3 className="font-semibold text-foreground">Reset</h3>
        <p className="mt-1 text-sm text-muted-foreground">
          Clear all semesters, attendance, and profile data from this device.
        </p>
        <button
          type="button"
          onClick={() => {
            if (confirm("Reset all local data? This cannot be undone.")) {
              resetAppState();
              window.location.reload();
            }
          }}
          className="mt-4 rounded-lg border border-red-200 px-4 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50"
        >
          Reset everything
        </button>
      </div>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium">{label}</span>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-lg border border-border px-3 py-2.5 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
      />
    </label>
  );
}
