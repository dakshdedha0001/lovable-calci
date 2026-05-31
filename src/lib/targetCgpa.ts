/** Target CGPA roadmap — ported from academic_pms.py */

import { GRADE_POINTS, computeCGPA, computeSGPA, type Grade, type Semester } from "./academic";
import { improvementScenariosForSubject } from "./improvement";

export type RoadmapStep = {
  step: number;
  sem: string;
  subject: string;
  code: string;
  credits: number;
  fromGrade: Grade;
  toGrade: Grade;
  newSgpa: number;
  newCgpa: number;
  cgpaGain: number;
};

export type TargetPlanResult = {
  currentCgpa: number;
  target: number;
  achievableCgpa: number;
  fullyAchievable: boolean;
  roadmap: RoadmapStep[];
};

export function buildTargetRoadmap(
  semesters: Semester[],
  target: number,
): TargetPlanResult {
  const filled = semesters.filter((s) => s.subjects.length > 0);
  const currentCgpa = computeCGPA(filled);
  const nSems = filled.length;

  if (target <= currentCgpa) {
    return {
      currentCgpa,
      target,
      achievableCgpa: currentCgpa,
      fullyAchievable: true,
      roadmap: [],
    };
  }

  const allScenarios = filled.flatMap((sem, si) =>
    sem.subjects.flatMap((_, sj) =>
      improvementScenariosForSubject(filled, si, sj),
    ),
  );
  allScenarios.sort((a, b) => -b.cgpaGain || -b.credits);

  const applied = new Map<string, Grade>();
  const simulatedSgpas: Record<string, number> = {};
  filled.forEach((s) => {
    simulatedSgpas[s.name] = computeSGPA(s.subjects);
  });

  let runningCgpa = currentCgpa;
  const roadmap: RoadmapStep[] = [];

  for (const sc of allScenarios) {
    const key = `${sc.semName}|${sc.code}`;
    const prev = applied.get(key);
    if (prev && GRADE_POINTS[prev] >= sc.newGp) continue;

    const baseGp = GRADE_POINTS[prev ?? sc.oldGrade];
    if (sc.newGp <= baseGp) continue;

    const semObj = filled.find((s) => s.name === sc.semName)!;
    const subObj = semObj.subjects.find((s) => s.code === sc.code)!;
    const currentGradeInSim = applied.get(key) ?? subObj.grade;
    const oldSimSgpa = simulatedSgpas[sc.semName];
    const oldWeighted = subObj.credits * GRADE_POINTS[currentGradeInSim];
    const newWeighted = subObj.credits * sc.newGp;
    const newSimSgpa =
      semObj.subjects.reduce((a, s) => a + s.credits, 0) > 0
        ? Math.round(
            ((oldSimSgpa * semObj.subjects.reduce((a, s) => a + s.credits, 0) -
              oldWeighted +
              newWeighted) /
              semObj.subjects.reduce((a, s) => a + s.credits, 0)) *
              10000,
          ) / 10000
        : 0;
    const newRunningCgpa =
      nSems > 0
        ? Math.round(((runningCgpa * nSems - oldSimSgpa + newSimSgpa) / nSems) * 10000) / 10000
        : 0;
    const cgpaGain = Math.round((newRunningCgpa - runningCgpa) * 10000) / 10000;

    roadmap.push({
      step: roadmap.length + 1,
      sem: sc.semName,
      subject: sc.subject,
      code: sc.code,
      credits: sc.credits,
      fromGrade: currentGradeInSim,
      toGrade: sc.newGrade,
      newSgpa: newSimSgpa,
      newCgpa: newRunningCgpa,
      cgpaGain,
    });

    applied.set(key, sc.newGrade);
    simulatedSgpas[sc.semName] = newSimSgpa;
    runningCgpa = newRunningCgpa;

    if (runningCgpa >= target) break;
  }

  return {
    currentCgpa,
    target,
    achievableCgpa: runningCgpa,
    fullyAchievable: runningCgpa >= target,
    roadmap,
  };
}

/** Required SGPA each remaining semester to hit target CGPA. */
export function requiredSgpaPerRemainingSemester(
  completedSgpas: number[],
  totalSemesters: number,
  targetCgpa: number,
): number | null {
  const remaining = totalSemesters - completedSgpas.length;
  if (remaining <= 0) return null;
  const sumExisting = completedSgpas.reduce((a, b) => a + b, 0);
  const needed = (targetCgpa * totalSemesters - sumExisting) / remaining;
  if (needed > 10) return null;
  return Math.round(needed * 10000) / 10000;
}
