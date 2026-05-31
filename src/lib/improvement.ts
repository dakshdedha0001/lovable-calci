/** Improvement scenarios — ported from academic_pms.py */

import {
  GRADE_ORDER,
  GRADE_POINTS,
  computeCGPA,
  computeSemesterTotals,
  subjectWeighted,
  type Grade,
  type Semester,
  type Subject,
} from "./academic";

export type ImprovementScenario = {
  subject: string;
  code: string;
  credits: number;
  semName: string;
  oldGrade: Grade;
  oldGp: number;
  newGrade: Grade;
  newGp: number;
  oldSgpa: number;
  newSgpa: number;
  sgpaGain: number;
  oldCgpa: number;
  newCgpa: number;
  cgpaGain: number;
  pctImprove: number;
  impactScore: number;
};

export function impactLevel(score: number): string {
  if (score >= 1.0) return "Critical";
  if (score >= 0.5) return "High";
  if (score >= 0.2) return "Medium";
  return "Low";
}

export function improvementScenariosForSubject(
  semesters: Semester[],
  semIdx: number,
  subIdx: number,
): ImprovementScenario[] {
  const sem = semesters[semIdx];
  const sub = sem.subjects[subIdx];
  const currentGp = GRADE_POINTS[sub.grade];
  const upgrades = GRADE_ORDER.filter((g) => GRADE_POINTS[g] > currentGp);
  if (!upgrades.length) return [];

  const { sgpa: oldSgpa, totalCredits } = computeSemesterTotals(sem.subjects);
  const currentCgpa = computeCGPA(semesters);
  const nSems = semesters.filter((s) => s.subjects.length > 0).length;

  return upgrades.map((newGrade) => {
    const newGp = GRADE_POINTS[newGrade];
    const newWeighted =
      computeSemesterTotals(sem.subjects).totalWeighted -
      subjectWeighted(sub) +
      sub.credits * newGp;
    const newSgpa =
      totalCredits > 0
        ? Math.round((newWeighted / totalCredits) * 10000) / 10000
        : 0;
    const sgpaGain = Math.round((newSgpa - oldSgpa) * 10000) / 10000;
    const newCgpa =
      nSems > 0
        ? Math.round(((currentCgpa * nSems - oldSgpa + newSgpa) / nSems) * 10000) / 10000
        : 0;
    const cgpaGain = Math.round((newCgpa - currentCgpa) * 10000) / 10000;
    const pctImprove =
      currentCgpa > 0 ? Math.round((cgpaGain / currentCgpa) * 10000) / 100 : 0;
    const impactScore = Math.round(sub.credits * cgpaGain * 100 * 1000) / 1000;

    return {
      subject: sub.name,
      code: sub.code,
      credits: sub.credits,
      semName: sem.name,
      oldGrade: sub.grade,
      oldGp: currentGp,
      newGrade,
      newGp,
      oldSgpa,
      newSgpa,
      sgpaGain,
      oldCgpa: currentCgpa,
      newCgpa,
      cgpaGain,
      pctImprove,
      impactScore,
    };
  });
}

export function analyzeAllImprovements(semesters: Semester[]): ImprovementScenario[] {
  const all: ImprovementScenario[] = [];
  semesters.forEach((sem, si) => {
    sem.subjects.forEach((_, sj) => {
      all.push(...improvementScenariosForSubject(semesters, si, sj));
    });
  });
  return all.sort((a, b) => b.impactScore - a.impactScore);
}
