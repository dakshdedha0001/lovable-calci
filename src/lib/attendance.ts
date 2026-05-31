/** Attendance calculations — ported from attendance_calculator.py */

export type BunkBudgetResult = {
  remaining: number;
  bunkable: number;
  mustAttend: number;
  minTotalNeeded: number;
  finalAttended: number;
  finalPercentage: number;
  bestCasePct: number;
  worstCasePct: number;
  target: number;
};

export function calculateCurrentAttendance(attended: number, held: number): number {
  if (held <= 0) return 0;
  return (attended / held) * 100;
}

export function calculateBunkBudget(
  attended: number,
  held: number,
  totalSemester: number,
  target = 75,
): BunkBudgetResult {
  const remaining = totalSemester - held;
  const targetFraction = target / 100;
  const minTotalNeeded = Math.ceil(targetFraction * totalSemester);
  const additionalNeeded = minTotalNeeded - attended;

  let mustAttend: number;
  let bunkable: number;

  if (additionalNeeded <= 0) {
    bunkable = remaining;
    mustAttend = 0;
  } else {
    mustAttend = additionalNeeded;
    bunkable = remaining - mustAttend;
  }

  const finalAttended = attended + mustAttend;
  const finalPercentage =
    totalSemester > 0 ? (finalAttended / totalSemester) * 100 : 0;
  const bestCasePct =
    totalSemester > 0 ? ((attended + remaining) / totalSemester) * 100 : 0;
  const worstCasePct = totalSemester > 0 ? (attended / totalSemester) * 100 : 0;

  return {
    remaining,
    bunkable,
    mustAttend,
    minTotalNeeded,
    finalAttended,
    finalPercentage,
    bestCasePct,
    worstCasePct,
    target,
  };
}

export type AttendanceStatus = "safe" | "warning" | "danger";

export function attendanceStatus(pct: number, target = 75): AttendanceStatus {
  if (pct >= target) return "safe";
  if (pct >= target - 10) return "warning";
  return "danger";
}
