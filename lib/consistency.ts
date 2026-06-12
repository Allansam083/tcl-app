import {
  parse,
  startOfWeek,
  endOfWeek,
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  format,
  min,
} from 'date-fns';
import { db, type ConsistencyMetrics, type ConsistencyArea } from '@/lib/db';
import { getTodayDate } from '@/lib/utils';

function parseDate(date: string): Date {
  return parse(date, 'yyyy-MM-dd', new Date());
}

function formatDateStr(date: Date): string {
  return format(date, 'yyyy-MM-dd');
}

async function getWorkoutActiveDates(restDaysCount: boolean): Promise<Set<string>> {
  const activeDates = new Set<string>();
  const sessions = await db.workoutSessions.toArray();
  const plans = await db.dailyWorkoutPlans.toArray();
  const restDates = new Set(
    plans.filter((p) => p.planType === 'rest').map((p) => p.date)
  );

  for (const session of sessions) {
    if (session.exercises.some((ex) => ex.completed)) {
      activeDates.add(session.date);
    }
  }

  if (restDaysCount) {
    for (const date of restDates) {
      activeDates.add(date);
    }
  }

  return activeDates;
}

async function getStudyActiveDates(category: string): Promise<Set<string>> {
  const sessions = await db.studySessions.where('category').equals(category).toArray();
  return new Set(sessions.map((s) => s.date));
}

async function getActiveDatesForArea(
  area: ConsistencyArea,
  restDaysCount: boolean
): Promise<Set<string>> {
  switch (area) {
    case 'workout':
      return getWorkoutActiveDates(restDaysCount);
    case 'cat':
      return getStudyActiveDates('CAT');
    case 'placement':
      return getStudyActiveDates('Placement');
  }
}

function calculateLongestStreak(sortedDates: string[]): number {
  if (sortedDates.length === 0) return 0;

  const unique = [...new Set(sortedDates)].sort();
  let longest = 1;
  let current = 1;

  for (let i = 1; i < unique.length; i++) {
    const prev = parseDate(unique[i - 1]);
    const curr = parseDate(unique[i]);
    const diff = Math.round((curr.getTime() - prev.getTime()) / (1000 * 60 * 60 * 24));

    if (diff === 1) {
      current++;
      longest = Math.max(longest, current);
    } else {
      current = 1;
    }
  }

  return longest;
}

function calculateCurrentStreak(activeDates: Set<string>, today: string): number {
  const sorted = [...activeDates].sort().reverse();
  if (sorted.length === 0) return 0;

  let streak = 0;
  let checkDate = parseDate(today);

  const todayStr = formatDateStr(checkDate);
  if (!activeDates.has(todayStr)) {
    checkDate.setDate(checkDate.getDate() - 1);
  }

  for (let i = 0; i < 365; i++) {
    const dateStr = formatDateStr(checkDate);
    if (activeDates.has(dateStr)) {
      streak++;
      checkDate.setDate(checkDate.getDate() - 1);
    } else {
      break;
    }
  }

  return streak;
}

function countActiveInRange(activeDates: Set<string>, start: Date, end: Date): number {
  const days = eachDayOfInterval({ start, end });
  return days.filter((d) => activeDates.has(formatDateStr(d))).length;
}

export interface WorkoutDayClassification {
  date: string;
  type: 'completion' | 'rest' | 'missed' | 'unscheduled';
}

export async function getWorkoutDayClassifications(
  startDateStr: string,
  endDateStr: string
): Promise<{
  completionCount: number;
  restCount: number;
  missedCount: number;
  unscheduledCount: number;
  details: WorkoutDayClassification[];
}> {
  const start = parseDate(startDateStr);
  const end = parseDate(endDateStr);
  const days = eachDayOfInterval({ start, end });

  const sessions = await db.workoutSessions.toArray();
  const plans = await db.dailyWorkoutPlans.toArray();

  const sessionsByDate = new Map<string, any>();
  for (const s of sessions) {
    sessionsByDate.set(s.date, s);
  }

  const plansByDate = new Map<string, any>();
  for (const p of plans) {
    plansByDate.set(p.date, p);
  }

  let completionCount = 0;
  let restCount = 0;
  let missedCount = 0;
  let unscheduledCount = 0;
  const details: WorkoutDayClassification[] = [];

  for (const day of days) {
    const dateStr = formatDateStr(day);
    const session = sessionsByDate.get(dateStr);
    const plan = plansByDate.get(dateStr);

    const isCompletion = session && session.exercises.some((ex: any) => ex.completed);

    if (isCompletion) {
      completionCount++;
      details.push({ date: dateStr, type: 'completion' });
    } else if (plan) {
      if (plan.planType === 'rest') {
        restCount++;
        details.push({ date: dateStr, type: 'rest' });
      } else if (plan.planType === 'template' || plan.planType === 'custom') {
        missedCount++;
        details.push({ date: dateStr, type: 'missed' });
      } else {
        unscheduledCount++;
        details.push({ date: dateStr, type: 'unscheduled' });
      }
    } else {
      unscheduledCount++;
      details.push({ date: dateStr, type: 'unscheduled' });
    }
  }

  return {
    completionCount,
    restCount,
    missedCount,
    unscheduledCount,
    details,
  };
}

export async function calculateConsistencyMetrics(
  area: ConsistencyArea,
  restDaysCountForWorkout: boolean = false,
  today: string = getTodayDate()
): Promise<ConsistencyMetrics> {
  const rawActiveDates = await getActiveDatesForArea(
    area,
    area === 'workout' ? restDaysCountForWorkout : false
  );
  
  // Filter active dates to only include those <= today for historical accuracy
  const activeDates = new Set([...rawActiveDates].filter((d) => d <= today));

  const ref = parseDate(today);
  const weekStart = startOfWeek(ref);
  const weekEnd = endOfWeek(ref);
  const monthStart = startOfMonth(ref);
  const monthEnd = endOfMonth(ref);

  const weekElapsedEnd = min([ref, weekEnd]);
  const monthElapsedEnd = min([ref, monthEnd]);

  const weekDaysElapsed = eachDayOfInterval({ start: weekStart, end: weekElapsedEnd }).length;
  const monthDaysElapsed = eachDayOfInterval({ start: monthStart, end: monthElapsedEnd }).length;

  const weeklyActiveDays = countActiveInRange(activeDates, weekStart, weekElapsedEnd);
  const monthlyActiveDays = countActiveInRange(activeDates, monthStart, monthElapsedEnd);

  const weeklyConsistencyPercent =
    weekDaysElapsed > 0 ? Math.round((weeklyActiveDays / weekDaysElapsed) * 100) : 0;
  const monthlyConsistencyPercent =
    monthDaysElapsed > 0 ? Math.round((monthlyActiveDays / monthDaysElapsed) * 100) : 0;

  const sortedActive = [...activeDates].sort();

  return {
    currentStreak: calculateCurrentStreak(activeDates, today),
    longestStreak: calculateLongestStreak(sortedActive),
    weeklyConsistencyPercent,
    monthlyConsistencyPercent,
    activeDaysCount: activeDates.size,
    weeklyActiveDays,
    monthlyActiveDays,
  };
}
