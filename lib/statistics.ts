import { db } from './db';
import { calculateGoalProgress } from './goalProgress';
import { calculateConsistencyMetrics } from './consistency';
import {
  parse,
  startOfWeek,
  endOfWeek,
  startOfMonth,
  endOfMonth,
  format,
  subWeeks,
  subMonths,
} from 'date-fns';

function parseDate(dateStr: string): Date {
  return parse(dateStr, 'yyyy-MM-dd', new Date());
}

// -------------------------------------------------------------
// WORKOUT ANALYTICS
// -------------------------------------------------------------
export interface ExerciseProgressPoint {
  date: string;
  weight: number;
  reps: number;
  sets: number;
}

export async function getWorkoutStats() {
  const sessions = await db.workoutSessions.toArray();
  const plans = await db.dailyWorkoutPlans.toArray();

  // Sort by date ascending
  sessions.sort((a, b) => a.date.localeCompare(b.date));

  // 1. Weekly workout frequency (last 8 weeks)
  const weeklyFreq: Record<string, number> = {};
  const today = new Date();
  for (let i = 7; i >= 0; i--) {
    const start = startOfWeek(subWeeks(today, i));
    const label = `Wk ${format(start, 'MM/dd')}`;
    weeklyFreq[label] = 0;
  }

  // 2. Monthly workout frequency (last 6 months)
  const monthlyFreq: Record<string, number> = {};
  for (let i = 5; i >= 0; i--) {
    const start = startOfMonth(subMonths(today, i));
    const label = format(start, 'MMM yyyy');
    monthlyFreq[label] = 0;
  }

  // Count workouts in weeks/months
  for (const session of sessions) {
    const hasCompleted = session.exercises.some((e) => e.completed);
    if (!hasCompleted) continue;

    const sDate = parseDate(session.date);

    // Update weekly
    for (let i = 7; i >= 0; i--) {
      const wStart = startOfWeek(subWeeks(today, i));
      const wEnd = endOfWeek(subWeeks(today, i));
      if (sDate >= wStart && sDate <= wEnd) {
        const label = `Wk ${format(wStart, 'MM/dd')}`;
        weeklyFreq[label]++;
        break;
      }
    }

    // Update monthly
    for (let i = 5; i >= 0; i--) {
      const mStart = startOfMonth(subMonths(today, i));
      const mEnd = endOfMonth(subMonths(today, i));
      if (sDate >= mStart && sDate <= mEnd) {
        const label = format(mStart, 'MMM yyyy');
        monthlyFreq[label]++;
        break;
      }
    }
  }

  // 3. Get list of unique completed exercise names
  const exerciseNamesSet = new Set<string>();
  for (const session of sessions) {
    for (const ex of session.exercises) {
      if (ex.completed) {
        exerciseNamesSet.add(ex.exerciseName);
      }
    }
  }
  const exerciseNames = Array.from(exerciseNamesSet).sort();

  return {
    weeklyFrequency: Object.entries(weeklyFreq).map(([week, count]) => ({ week, count })),
    monthlyFrequency: Object.entries(monthlyFreq).map(([month, count]) => ({ month, count })),
    exerciseNames,
  };
}

export async function getExerciseProgression(exerciseName: string): Promise<ExerciseProgressPoint[]> {
  const sessions = await db.workoutSessions.toArray();
  sessions.sort((a, b) => a.date.localeCompare(b.date));

  const progression: ExerciseProgressPoint[] = [];

  for (const session of sessions) {
    const exercisesOfName = session.exercises.filter(
      (e) => e.exerciseName === exerciseName && e.completed
    );

    if (exercisesOfName.length > 0) {
      // Find max weight, and sum of sets and average reps
      let maxWeight = 0;
      let totalReps = 0;
      let totalSets = 0;
      let count = 0;

      for (const ex of exercisesOfName) {
        const w = ex.weight || 0;
        const r = ex.reps || 0;
        const s = ex.sets || 0;

        if (w > maxWeight) maxWeight = w;
        totalReps += r * s;
        totalSets += s;
        count++;
      }

      const avgReps = totalSets > 0 ? Math.round((totalReps / totalSets) * 10) / 10 : 0;

      progression.push({
        date: session.date,
        weight: maxWeight,
        reps: avgReps,
        sets: totalSets,
      });
    }
  }

  return progression;
}

// -------------------------------------------------------------
// WEIGHT ANALYTICS
// -------------------------------------------------------------
export async function getWeightStats() {
  const entries = await db.bodyWeightEntries.toArray();
  entries.sort((a, b) => a.date.localeCompare(b.date));

  if (entries.length === 0) {
    return {
      trend: [],
      highest: 0,
      lowest: 0,
      totalChange: 0,
      weeklyAverages: [],
      monthlyAverages: [],
    };
  }

  const weights = entries.map((e) => e.weight);
  const highest = Math.max(...weights);
  const lowest = Math.min(...weights);
  const totalChange = entries.length > 1 ? weights[weights.length - 1] - weights[0] : 0;

  // Weekly averages (last 8 weeks)
  const today = new Date();
  const weeklyAverages: { week: string; average: number }[] = [];

  for (let i = 7; i >= 0; i--) {
    const wStart = startOfWeek(subWeeks(today, i));
    const wEnd = endOfWeek(subWeeks(today, i));
    const inWeek = entries.filter((e) => {
      const d = parseDate(e.date);
      return d >= wStart && d <= wEnd;
    });

    if (inWeek.length > 0) {
      const sum = inWeek.reduce((acc, curr) => acc + curr.weight, 0);
      weeklyAverages.push({
        week: `Wk ${format(wStart, 'MM/dd')}`,
        average: Math.round((sum / inWeek.length) * 10) / 10,
      });
    }
  }

  // Monthly averages (last 6 months)
  const monthlyAverages: { month: string; average: number }[] = [];

  for (let i = 5; i >= 0; i--) {
    const mStart = startOfMonth(subMonths(today, i));
    const mEnd = endOfMonth(subMonths(today, i));
    const inMonth = entries.filter((e) => {
      const d = parseDate(e.date);
      return d >= mStart && d <= mEnd;
    });

    if (inMonth.length > 0) {
      const sum = inMonth.reduce((acc, curr) => acc + curr.weight, 0);
      monthlyAverages.push({
        month: format(mStart, 'MMM yyyy'),
        average: Math.round((sum / inMonth.length) * 10) / 10,
      });
    }
  }

  return {
    trend: entries.map((e) => ({ date: e.date, weight: e.weight })),
    highest,
    lowest,
    totalChange: Math.round(totalChange * 100) / 100,
    weeklyAverages,
    monthlyAverages,
  };
}

// -------------------------------------------------------------
// STUDY ANALYTICS
// -------------------------------------------------------------
export interface ChapterAnalyticItem {
  category: string;
  subject: string;
  chapter: string;
  totalHours: number;
  totalSessions: number;
  avgDuration: number; // in hours
  firstStudied: string | null;
  lastStudied: string | null;
}

export async function getStudyStats() {
  const sessions = await db.studySessions.toArray();

  let totalHours = 0;
  let totalSessions = sessions.length;

  const hoursByCategory: Record<string, number> = {};
  const hoursBySubject: Record<string, number> = {};
  const hoursByChapter: Record<string, number> = {};
  const hoursByResourceType: Record<string, number> = {};

  const chapterMap = new Map<string, {
    category: string;
    subject: string;
    chapter: string;
    totalHours: number;
    totalSessions: number;
    dates: string[];
  }>();

  for (const s of sessions) {
    const hours = s.hoursStudied + s.minutesStudied / 60;
    totalHours += hours;

    // By Category
    hoursByCategory[s.category] = (hoursByCategory[s.category] || 0) + hours;

    // By Subject (Keyed by category|subject to avoid collision)
    const subKey = `${s.category} - ${s.subject}`;
    hoursBySubject[subKey] = (hoursBySubject[subKey] || 0) + hours;

    // By Chapter
    const chapKey = `${s.category} | ${s.subject} | ${s.chapter}`;
    hoursByChapter[chapKey] = (hoursByChapter[chapKey] || 0) + hours;

    // By Resource Type
    hoursByResourceType[s.resourceType] = (hoursByResourceType[s.resourceType] || 0) + hours;

    // Chapter detail map
    const mapKey = `${s.category}|${s.subject}|${s.chapter}`;
    const existing = chapterMap.get(mapKey);
    if (existing) {
      existing.totalHours += hours;
      existing.totalSessions += 1;
      existing.dates.push(s.date);
    } else {
      chapterMap.set(mapKey, {
        category: s.category,
        subject: s.subject,
        chapter: s.chapter,
        totalHours: hours,
        totalSessions: 1,
        dates: [s.date],
      });
    }
  }

  // Map Chapter Analytics
  const chapterAnalytics: ChapterAnalyticItem[] = [];
  chapterMap.forEach((val) => {
    val.dates.sort();
    const avgDuration = val.totalSessions > 0 ? val.totalHours / val.totalSessions : 0;
    chapterAnalytics.push({
      category: val.category,
      subject: val.subject,
      chapter: val.chapter,
      totalHours: Math.round(val.totalHours * 100) / 100,
      totalSessions: val.totalSessions,
      avgDuration: Math.round(avgDuration * 100) / 100,
      firstStudied: val.dates[0] || null,
      lastStudied: val.dates[val.dates.length - 1] || null,
    });
  });

  // Sort chapter analytics by total hours descending
  chapterAnalytics.sort((a, b) => b.totalHours - a.totalHours);

  return {
    totalHours: Math.round(totalHours * 100) / 100,
    totalSessions,
    byCategory: Object.entries(hoursByCategory).map(([name, value]) => ({ name, value: Math.round(value * 100) / 100 })),
    bySubject: Object.entries(hoursBySubject).map(([name, value]) => ({ name, value: Math.round(value * 100) / 100 })),
    byChapter: Object.entries(hoursByChapter).map(([name, value]) => ({ name, value: Math.round(value * 100) / 100 })),
    byResourceType: Object.entries(hoursByResourceType).map(([name, value]) => ({ name, value: Math.round(value * 100) / 100 })),
    chapterAnalytics,
  };
}

// -------------------------------------------------------------
// GOAL & RESOLUTION ANALYTICS
// -------------------------------------------------------------
export async function getGoalStats() {
  const rawGoals = await db.goals.toArray();
  const today = format(new Date(), 'yyyy-MM-dd');

  // Compute progress for all goals
  const withProgress = await Promise.all(rawGoals.map((g) => calculateGoalProgress(g, today)));

  // Count by status
  let completedCount = 0;
  let missedCount = 0;
  let inProgressCount = 0;
  let notStartedCount = 0;

  const resolvedGoals: typeof withProgress = [];

  for (const g of withProgress) {
    if (g.status === 'completed') {
      completedCount++;
      resolvedGoals.push(g);
    } else if (g.status === 'missed') {
      missedCount++;
      resolvedGoals.push(g);
    } else if (g.status === 'in_progress') {
      inProgressCount++;
    } else if (g.status === 'not_started') {
      notStartedCount++;
    }
  }

  const totalResolved = completedCount + missedCount;
  const completionRate = totalResolved > 0 ? Math.round((completedCount / totalResolved) * 100) : 0;

  return {
    completed: completedCount,
    missed: missedCount,
    inProgress: inProgressCount,
    notStarted: notStartedCount,
    completionRate,
    historicalPerformance: resolvedGoals.sort((a, b) => b.endDate.localeCompare(a.endDate)),
  };
}

// -------------------------------------------------------------
// CONSISTENCY ANALYTICS
// -------------------------------------------------------------
export async function getConsistencyStats() {
  const today = format(new Date(), 'yyyy-MM-dd');

  // Load basic consistency metrics
  const [workout, cat, placement] = await Promise.all([
    calculateConsistencyMetrics('workout', false, today),
    calculateConsistencyMetrics('cat', false, today),
    calculateConsistencyMetrics('placement', false, today),
  ]);

  // Load trends: Weekly consistency over the last 6 weeks
  const todayDate = new Date();
  const weeklyTrends: { week: string; workout: number; cat: number; placement: number }[] = [];

  for (let i = 5; i >= 0; i--) {
    const refDate = endOfWeek(subWeeks(todayDate, i));
    const refDateStr = i === 0 ? today : format(refDate, 'yyyy-MM-dd');
    const start = startOfWeek(subWeeks(todayDate, i));
    const label = `${format(start, 'MM/dd')}`;

    const [wMetrics, cMetrics, pMetrics] = await Promise.all([
      calculateConsistencyMetrics('workout', false, refDateStr),
      calculateConsistencyMetrics('cat', false, refDateStr),
      calculateConsistencyMetrics('placement', false, refDateStr),
    ]);

    weeklyTrends.push({
      week: label,
      workout: wMetrics.weeklyConsistencyPercent,
      cat: cMetrics.weeklyConsistencyPercent,
      placement: pMetrics.weeklyConsistencyPercent,
    });
  }

  return {
    streaks: {
      workout: { current: workout.currentStreak, longest: workout.longestStreak },
      cat: { current: cat.currentStreak, longest: cat.longestStreak },
      placement: { current: placement.currentStreak, longest: placement.longestStreak },
    },
    weeklyTrends,
  };
}
