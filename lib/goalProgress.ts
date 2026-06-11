import {
  parse,
  differenceInCalendarDays,
  isWithinInterval,
  startOfDay,
} from 'date-fns';
import {
  db,
  GOAL_KIND_LABELS,
  type Goal,
  type GoalWithProgress,
  type GoalStatus,
  type GoalKind,
} from '@/lib/db';
import { getTodayDate } from '@/lib/utils';

function parseDate(date: string): Date {
  return parse(date, 'yyyy-MM-dd', new Date());
}

function isDateInRange(date: string, startDate: string, endDate: string): boolean {
  const d = parseDate(date);
  return isWithinInterval(d, {
    start: startOfDay(parseDate(startDate)),
    end: startOfDay(parseDate(endDate)),
  });
}

function studyHoursInRange(category: string, startDate: string, endDate: string): Promise<number> {
  return db.studySessions
    .where('category')
    .equals(category)
    .toArray()
    .then((sessions) =>
      sessions
        .filter((s) => isDateInRange(s.date, startDate, endDate))
        .reduce((sum, s) => sum + s.hoursStudied + s.minutesStudied / 60, 0)
    );
}

async function workoutCountInRange(startDate: string, endDate: string): Promise<number> {
  const sessions = await db.workoutSessions.toArray();
  const activeDates = new Set<string>();

  for (const session of sessions) {
    if (!isDateInRange(session.date, startDate, endDate)) continue;
    const hasCompleted = session.exercises.some((ex) => ex.completed);
    if (hasCompleted) activeDates.add(session.date);
  }

  return activeDates.size;
}

async function chaptersCompletedInRange(startDate: string, endDate: string): Promise<number> {
  const sessions = await db.studySessions.toArray();
  const chapters = new Set<string>();

  for (const session of sessions) {
    if (!isDateInRange(session.date, startDate, endDate)) continue;
    chapters.add(`${session.category}|${session.subject}|${session.chapter}`);
  }

  return chapters.size;
}

async function getWeightOnOrBefore(date: string): Promise<number | null> {
  const entries = await db.bodyWeightEntries.orderBy('date').toArray();
  const target = parseDate(date);
  let latest: number | null = null;

  for (const entry of entries) {
    const entryDate = parseDate(entry.date);
    if (entryDate <= target) latest = entry.weight;
    else break;
  }

  return latest;
}

async function getLatestWeightInRange(startDate: string, endDate: string): Promise<number | null> {
  const entries = await db.bodyWeightEntries.toArray();
  const inRange = entries
    .filter((e) => isDateInRange(e.date, startDate, endDate))
    .sort((a, b) => a.date.localeCompare(b.date));

  return inRange.length > 0 ? inRange[inRange.length - 1].weight : null;
}

function computeStatus(
  progress: number,
  target: number,
  startDate: string,
  endDate: string,
  today: string
): GoalStatus {
  if (progress >= target) return 'completed';
  if (today > endDate) return 'missed';
  if (today < startDate || progress === 0) return 'not_started';
  return 'in_progress';
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export async function calculateGoalProgress(goal: Goal, today: string = getTodayDate()): Promise<GoalWithProgress> {
  let progress = 0;

  switch (goal.kind) {
    case 'cat_study_hours':
      progress = await studyHoursInRange('CAT', goal.startDate, goal.endDate);
      break;
    case 'placement_study_hours':
      progress = await studyHoursInRange('Placement', goal.startDate, goal.endDate);
      break;
    case 'workout_count':
      progress = await workoutCountInRange(goal.startDate, goal.endDate);
      break;
    case 'chapters_completed':
      progress = await chaptersCompletedInRange(goal.startDate, goal.endDate);
      break;
    case 'target_body_weight': {
      const current = await getLatestWeightInRange(goal.startDate, goal.endDate);
      progress = current ?? 0;
      break;
    }
    case 'weight_gain_target': {
      const baseline =
        goal.baselineValue ?? (await getWeightOnOrBefore(goal.startDate)) ?? 0;
      const current =
        (await getLatestWeightInRange(goal.startDate, goal.endDate)) ?? baseline;
      progress = Math.max(0, current - baseline);
      break;
    }
    case 'custom':
      progress = goal.manualProgress ?? 0;
      break;
  }

  progress = round2(progress);

  let progressPercent = 0;
  let remainingTarget = 0;

  if (goal.kind === 'target_body_weight') {
    const target = goal.target;
    if (target > 0 && progress > 0) {
      progressPercent = Math.min(100, round2((progress / target) * 100));
      remainingTarget = round2(Math.abs(target - progress));
    } else if (target > 0) {
      remainingTarget = target;
    }
  } else {
    progressPercent = goal.target > 0 ? Math.min(100, round2((progress / goal.target) * 100)) : 0;
    remainingTarget = round2(Math.max(0, goal.target - progress));
  }

  const daysRemaining = Math.max(0, differenceInCalendarDays(parseDate(goal.endDate), parseDate(today)));

  const status =
    goal.kind === 'target_body_weight'
      ? computeWeightTargetStatus(progress, goal.target, goal.startDate, goal.endDate, today)
      : computeStatus(progress, goal.target, goal.startDate, goal.endDate, today);

  return {
    ...goal,
    progress,
    progressPercent,
    status,
    daysRemaining,
    remainingTarget,
  };
}

function computeWeightTargetStatus(
  currentWeight: number,
  targetWeight: number,
  startDate: string,
  endDate: string,
  today: string
): GoalStatus {
  if (currentWeight > 0 && Math.abs(currentWeight - targetWeight) < 0.1) return 'completed';
  if (today > endDate) {
    return currentWeight > 0 && Math.abs(currentWeight - targetWeight) < 0.5 ? 'completed' : 'missed';
  }
  if (today < startDate || currentWeight === 0) return 'not_started';
  return 'in_progress';
}

export async function calculateAllGoalsProgress(
  goals: Goal[],
  today: string = getTodayDate()
): Promise<GoalWithProgress[]> {
  return Promise.all(goals.map((goal) => calculateGoalProgress(goal, today)));
}

export function getDefaultGoalDates(type: Goal['type'], referenceDate: string = getTodayDate()): {
  startDate: string;
  endDate: string;
} {
  const ref = parseDate(referenceDate);

  if (type === 'weekly') {
    const day = ref.getDay();
    const start = new Date(ref);
    start.setDate(ref.getDate() - day);
    const end = new Date(start);
    end.setDate(start.getDate() + 6);
    return {
      startDate: start.toISOString().split('T')[0],
      endDate: end.toISOString().split('T')[0],
    };
  }

  const start = new Date(ref.getFullYear(), ref.getMonth(), 1);
  const end = new Date(ref.getFullYear(), ref.getMonth() + 1, 0);
  return {
    startDate: start.toISOString().split('T')[0],
    endDate: end.toISOString().split('T')[0],
  };
}

export function getDefaultGoalName(kind: GoalKind, type: Goal['type']): string {
  const label = GOAL_KIND_LABELS[kind];
  return kind === 'custom' ? '' : `${label} (${type === 'weekly' ? 'Weekly' : 'Monthly'})`;
}
