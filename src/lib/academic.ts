/** Grade points and SGPA/CGPA — ported from academic_pms.py */

export type Grade = "O" | "A+" | "A" | "B+" | "B" | "C" | "P";

export const GRADE_POINTS: Record<Grade, number> = {
  O: 10,
  "A+": 9,
  A: 8,
  "B+": 7,
  B: 6,
  C: 5,
  P: 4,
};

export const GRADE_OPTIONS: Grade[] = ["O", "A+", "A", "B+", "B", "C", "P"];
export const GRADE_ORDER: Grade[] = ["O", "A+", "A", "B+", "B", "C", "P"];

const STANDING: [number, string][] = [
  [9.0, "Outstanding"],
  [8.0, "Excellent"],
  [7.0, "Very Good"],
  [6.0, "Good"],
  [5.0, "Average"],
  [0.0, "Needs Improvement"],
];

export type Subject = {
  id: string;
  name: string;
  code: string;
  credits: number;
  grade: Grade;
};

export type Semester = {
  id: string;
  number: number;
  name: string;
  subjects: Subject[];
};

export function subjectWeighted(sub: Subject): number {
  return sub.credits * GRADE_POINTS[sub.grade];
}

export function computeSemesterTotals(subjects: Subject[]) {
  const totalCredits = subjects.reduce((a, s) => a + s.credits, 0);
  const totalWeighted = subjects.reduce((a, s) => a + subjectWeighted(s), 0);
  const sgpa = totalCredits ? Math.round((totalWeighted / totalCredits) * 10000) / 10000 : 0;
  return { totalCredits, totalWeighted, sgpa };
}

export function computeSGPA(subjects: Subject[]): number {
  return computeSemesterTotals(subjects).sgpa;
}

/** CGPA = average of semester SGPAs (matches Python). */
export function computeCGPA(semesters: Semester[]): number {
  const withSubjects = semesters.filter((s) => s.subjects.length > 0);
  if (!withSubjects.length) return 0;
  const sum = withSubjects.reduce((a, s) => a + computeSGPA(s.subjects), 0);
  return Math.round((sum / withSubjects.length) * 10000) / 10000;
}

export function getStanding(gpa: number): string {
  for (const [threshold, label] of STANDING) {
    if (gpa >= threshold) return label;
  }
  return "Needs Improvement";
}

export function equivalentPercent(cgpa: number): string {
  return `${(cgpa * 10).toFixed(2)}%`;
}
