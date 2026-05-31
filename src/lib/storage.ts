import { useEffect, useState } from "react";
import type { Grade, Semester, Subject } from "./academic";
import { computeSGPA } from "./academic";

export type { Grade, Semester, Subject };
export { GRADE_OPTIONS, GRADE_POINTS, computeSGPA, computeCGPA, getStanding } from "./academic";

export type AttendanceRecord = {
  id: string;
  name: string;
  totalSemester: number;
  held: number;
  attended: number;
};

export type StudentProfile = {
  name: string;
  roll: string;
  course: string;
  totalSemesters: number;
};

export type AppState = {
  profile: StudentProfile;
  semesters: Semester[];
  attendance: AttendanceRecord[];
  targetCGPA: number;
};

const STORAGE_KEY = "uc-app-state-v2";

export const defaultState: AppState = {
  profile: {
    name: "Student",
    roll: "",
    course: "",
    totalSemesters: 8,
  },
  semesters: [],
  attendance: [],
  targetCGPA: 8.0,
};

let memory: AppState | null = null;
const listeners = new Set<() => void>();

function migrate(raw: Record<string, unknown>): AppState {
  const base = { ...defaultState, ...raw } as AppState & {
    user?: { name: string };
    attendance?: Array<Record<string, unknown>>;
  };

  if (base.user && !base.profile?.name) {
    base.profile = { ...defaultState.profile, name: base.user.name };
  }

  if (Array.isArray(base.attendance)) {
    base.attendance = base.attendance.map((a) => {
      const row = a as Record<string, number | string>;
      const legacyTotal = Number(row.total ?? 0);
      return {
        id: String(row.id ?? uid()),
        name: String(row.name ?? "Subject"),
        totalSemester: Number(row.totalSemester ?? (legacyTotal || 40)),
        held: Number(row.held ?? legacyTotal ?? 0),
        attended: Number(row.attended ?? 0),
      };
    });
  }

  if (Array.isArray(base.semesters)) {
    base.semesters = base.semesters.map((s, i) => {
      const sem = s as Semester & { subjects: Array<Subject & { grade?: string }> };
      return {
        id: sem.id ?? uid(),
        number: sem.number ?? i + 1,
        name: sem.name ?? `Semester ${i + 1}`,
        subjects: (sem.subjects ?? []).map((sub) => ({
          id: sub.id ?? uid(),
          name: sub.name ?? "Subject",
          code: sub.code ?? sub.name?.slice(0, 6).toUpperCase() ?? "SUB",
          credits: sub.credits ?? 3,
          grade: (String(sub.grade) === "F" ? "P" : (sub.grade ?? "A")) as Grade,
        })),
      };
    });
  }

  return base as AppState;
}

function load(): AppState {
  if (memory) return memory;
  if (typeof window === "undefined") return defaultState;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      memory = migrate(JSON.parse(raw));
    } else {
      const legacy = window.localStorage.getItem("uc-app-state-v1");
      memory = legacy ? migrate(JSON.parse(legacy)) : structuredClone(defaultState);
    }
  } catch {
    memory = structuredClone(defaultState);
  }
  return memory!;
}

function save(s: AppState) {
  memory = s;
  if (typeof window !== "undefined") {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
  }
  listeners.forEach((l) => l());
}

export function useAppState(): [
  AppState,
  (updater: (s: AppState) => AppState) => void,
] {
  const [state, setState] = useState<AppState>(() => load());
  useEffect(() => {
    const l = () => setState(load());
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  }, []);
  const update = (updater: (s: AppState) => AppState) => save(updater(load()));
  return [state, update];
}

export function resetAppState() {
  memory = structuredClone(defaultState);
  if (typeof window !== "undefined") {
    window.localStorage.removeItem(STORAGE_KEY);
    window.localStorage.removeItem("uc-app-state-v1");
  }
  listeners.forEach((l) => l());
}

export function uid() {
  return Math.random().toString(36).slice(2, 10);
}
