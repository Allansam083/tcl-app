'use client';

import { useEffect, useState } from 'react';
import { Navigation } from './components/Navigation';
import { DatePicker } from './components/DatePicker';
import { useAppStore } from '@/lib/store/appStore';
import { db, type BodyWeightEntry } from '@/lib/db';
import { calculateConsistencyMetrics } from '@/lib/consistency';
import { calculateAllGoalsProgress } from '@/lib/goalProgress';
import { getFormattedDate } from '@/lib/utils';
import {
  Activity,
  Dumbbell,
  Brain,
  Zap,
  Briefcase,
  Target,
  Scale,
  Plus,
  Flame,
  CheckCircle2
} from 'lucide-react';
import clsx from 'clsx';

export default function Dashboard() {
  const selectedDate = useAppStore((state) => state.selectedDate);
  const getTodayDate = useAppStore((state) => state.getTodayDate);

  // Streaks
  const [workoutStreak, setWorkoutStreak] = useState(0);
  const [catStreak, setCatStreak] = useState(0);
  const [placementStreak, setPlacementStreak] = useState(0);

  // Today's Statuses
  const [workoutStatus, setWorkoutStatus] = useState({
    label: 'Unscheduled Day',
    color: 'text-gray-500 bg-gray-100 dark:bg-gray-800 dark:text-gray-400',
    percent: 0
  });
  const [todayCatHours, setTodayCatHours] = useState(0);
  const [todayPlacementHours, setTodayPlacementHours] = useState(0);
  const [latestWeight, setLatestWeight] = useState<BodyWeightEntry | null>(null);

  // Goal Summaries
  const [weeklyGoalSummary, setWeeklyGoalSummary] = useState({ completed: 0, total: 0 });
  const [monthlyGoalSummary, setMonthlyGoalSummary] = useState({ completed: 0, total: 0 });

  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadDashboardData = async () => {
      setLoading(true);
      const today = getTodayDate();

      try {
        // 1. Load streaks from consistency calculator
        const settings = await db.settings.toCollection().first();
        const restDaysCount = settings?.restDaysCountForWorkoutConsistency ?? false;

        const [wCons, cCons, pCons] = await Promise.all([
          calculateConsistencyMetrics('workout', restDaysCount, today),
          calculateConsistencyMetrics('cat', false, today),
          calculateConsistencyMetrics('placement', false, today)
        ]);

        setWorkoutStreak(wCons.currentStreak);
        setCatStreak(cCons.currentStreak);
        setPlacementStreak(pCons.currentStreak);

        // 2. Load today's workout completion status
        const todayPlan = await db.dailyWorkoutPlans.where('date').equals(today).first();
        const todaySessions = await db.workoutSessions.where('date').equals(today).toArray();
        const todaySession = todaySessions[0] || null;

        let workoutLabel = 'Unscheduled Day';
        let workoutColor = 'text-gray-500 bg-gray-100 dark:bg-gray-800 dark:text-gray-400';
        let workoutPercent = 0;

        if (todaySession && todaySession.exercises.length > 0) {
          const totalEx = todaySession.exercises.length;
          const completedEx = todaySession.exercises.filter((ex) => ex.completed).length;
          workoutPercent = Math.round((completedEx / totalEx) * 100);

          if (completedEx === totalEx && totalEx > 0) {
            workoutLabel = 'Workout Completed';
            workoutColor = 'text-green-700 bg-green-50 dark:bg-green-950/30 dark:text-green-400';
          } else if (completedEx > 0) {
            workoutLabel = `In Progress (${completedEx}/${totalEx})`;
            workoutColor = 'text-blue-700 bg-blue-50 dark:bg-blue-950/30 dark:text-blue-400';
          } else {
            workoutLabel = 'Planned (Not Started)';
            workoutColor = 'text-yellow-700 bg-yellow-50 dark:bg-yellow-950/30 dark:text-yellow-400';
          }
        } else if (todayPlan) {
          if (todayPlan.planType === 'rest') {
            workoutLabel = 'Planned Rest Day';
            workoutColor = 'text-blue-700 bg-blue-50 dark:bg-blue-950/30 dark:text-blue-400';
          } else if (todayPlan.planType === 'template' || todayPlan.planType === 'custom') {
            workoutLabel = 'Planned Workout Missed';
            workoutColor = 'text-red-700 bg-red-50 dark:bg-red-950/30 dark:text-red-400';
          }
        }

        setWorkoutStatus({
          label: workoutLabel,
          color: workoutColor,
          percent: workoutPercent
        });

        // 3. Load latest body weight entry (all-time)
        const lastWeight = await db.bodyWeightEntries.orderBy('date').reverse().first();
        setLatestWeight(lastWeight || null);

        // 4. Load today's study hours by category
        const todayStudySessions = await db.studySessions.where('date').equals(today).toArray();
        let catHrs = 0;
        let placementHrs = 0;

        for (const s of todayStudySessions) {
          const hrs = s.hoursStudied + s.minutesStudied / 60;
          if (s.category === 'CAT') catHrs += hrs;
          else if (s.category === 'Placement') placementHrs += hrs;
        }

        setTodayCatHours(catHrs);
        setTodayPlacementHours(placementHrs);

        // 5. Load weekly & monthly goals progress
        const rawGoals = await db.goals.toArray();
        const withProgress = await calculateAllGoalsProgress(rawGoals, today);

        const activeWeekly = withProgress.filter(
          (g) => g.type === 'weekly' && g.startDate <= today && today <= g.endDate
        );
        const activeMonthly = withProgress.filter(
          (g) => g.type === 'monthly' && g.startDate <= today && today <= g.endDate
        );

        const completedWeekly = activeWeekly.filter((g) => g.status === 'completed').length;
        const completedMonthly = activeMonthly.filter((g) => g.status === 'completed').length;

        setWeeklyGoalSummary({ completed: completedWeekly, total: activeWeekly.length });
        setMonthlyGoalSummary({ completed: completedMonthly, total: activeMonthly.length });

      } catch (err) {
        console.error('Error loading dashboard stats:', err);
      } finally {
        setLoading(false);
      }
    };

    loadDashboardData();
  }, [getTodayDate, selectedDate]);

  const isToday = selectedDate === getTodayDate();

  const weeklyGoalPercent = weeklyGoalSummary.total > 0
    ? Math.round((weeklyGoalSummary.completed / weeklyGoalSummary.total) * 100)
    : 0;

  const monthlyGoalPercent = monthlyGoalSummary.total > 0
    ? Math.round((monthlyGoalSummary.completed / monthlyGoalSummary.total) * 100)
    : 0;

  return (
    <div className="flex flex-col h-screen bg-white dark:bg-gray-900">
      <DatePicker />

      <div className="flex-1 overflow-y-auto pb-24 px-4">
        <div className="max-w-2xl mx-auto py-6 space-y-6">
          {/* Header */}
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-1">Dashboard</h1>
            {isToday && <p className="text-xs text-gray-500 dark:text-gray-400">Track your progress and consistency</p>}
          </div>

          {loading ? (
            <div className="flex flex-col items-center justify-center py-12 space-y-2">
              <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
              <p className="text-xs text-gray-500">Updating dashboard metrics...</p>
            </div>
          ) : (
            <>
              {/* Streaks Panel (Separated Streaks) */}
              <div className="grid grid-cols-3 gap-2.5">
                {/* Workout Streak */}
                <div className="bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-950 dark:to-blue-900/40 rounded-xl p-3 border border-blue-200 dark:border-blue-800 flex flex-col items-center text-center shadow-xs">
                  <div className="p-1.5 bg-blue-500/10 rounded-lg text-blue-600 dark:text-blue-400 mb-2">
                    <Activity className="w-4 h-4" />
                  </div>
                  <span className="text-[10px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Workout</span>
                  <div className="flex items-center gap-0.5 mt-1 text-gray-900 dark:text-white">
                    <Flame className="w-4 h-4 text-orange-500 fill-orange-500 animate-pulse" />
                    <span className="text-lg font-extrabold">{workoutStreak}d</span>
                  </div>
                </div>

                {/* CAT Streak */}
                <div className="bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-950 dark:to-purple-900/40 rounded-xl p-3 border border-purple-200 dark:border-purple-800 flex flex-col items-center text-center shadow-xs">
                  <div className="p-1.5 bg-purple-500/10 rounded-lg text-purple-600 dark:text-purple-400 mb-2">
                    <Brain className="w-4 h-4" />
                  </div>
                  <span className="text-[10px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">CAT</span>
                  <div className="flex items-center gap-0.5 mt-1 text-gray-900 dark:text-white">
                    <Flame className="w-4 h-4 text-orange-500 fill-orange-500 animate-pulse" />
                    <span className="text-lg font-extrabold">{catStreak}d</span>
                  </div>
                </div>

                {/* Placement Streak */}
                <div className="bg-gradient-to-br from-orange-50 to-orange-100 dark:from-orange-950 dark:to-orange-900/40 rounded-xl p-3 border border-orange-200 dark:border-orange-800 flex flex-col items-center text-center shadow-xs">
                  <div className="p-1.5 bg-orange-500/10 rounded-lg text-orange-600 dark:text-orange-400 mb-2">
                    <Briefcase className="w-4 h-4" />
                  </div>
                  <span className="text-[10px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Placement</span>
                  <div className="flex items-center gap-0.5 mt-1 text-gray-900 dark:text-white">
                    <Flame className="w-4 h-4 text-orange-500 fill-orange-500 animate-pulse" />
                    <span className="text-lg font-extrabold">{placementStreak}d</span>
                  </div>
                </div>
              </div>

              {/* Today's Tracker Summary */}
              <div className="space-y-3">
                <h2 className="text-sm font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wider">Today's Logs</h2>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {/* Workout Card */}
                  <div className="bg-white dark:bg-gray-800 rounded-xl p-4 border border-gray-200 dark:border-gray-700 shadow-xs flex items-center justify-between">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-gray-500 dark:text-gray-400">
                        <Dumbbell className="w-4 h-4 text-blue-500" />
                        <span>Workout Status</span>
                      </div>
                      <span className={clsx(
                        'inline-block px-2 py-0.5 rounded-full text-[10px] font-bold mt-2',
                        workoutStatus.color
                      )}>
                        {workoutStatus.label}
                      </span>
                    </div>
                    {workoutStatus.percent > 0 && (
                      <div className="w-11 h-11 rounded-full border-4 border-blue-500 flex items-center justify-center text-[10px] font-bold text-gray-900 dark:text-white shrink-0">
                        {workoutStatus.percent}%
                      </div>
                    )}
                  </div>

                  {/* Body Weight Card */}
                  <div className="bg-white dark:bg-gray-800 rounded-xl p-4 border border-gray-200 dark:border-gray-700 shadow-xs flex items-center justify-between">
                    <div>
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-gray-500 dark:text-gray-400">
                        <Scale className="w-4 h-4 text-emerald-500" />
                        <span>Latest Weight</span>
                      </div>
                      <div className="text-lg font-bold text-gray-900 dark:text-white mt-1">
                        {latestWeight ? `${latestWeight.weight} kg` : 'Not recorded'}
                      </div>
                      {latestWeight && (
                        <span className="text-[9px] text-gray-400 dark:text-gray-500 block mt-0.5">
                          Logged: {getFormattedDate(latestWeight.date)}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Study Hours Card */}
                  <div className="bg-white dark:bg-gray-800 rounded-xl p-4 border border-gray-200 dark:border-gray-700 shadow-xs col-span-1 md:col-span-2 space-y-3">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-gray-500 dark:text-gray-400">
                      <Brain className="w-4 h-4 text-purple-500" />
                      <span>Today's Study Hours</span>
                    </div>

                    <div className="grid grid-cols-2 gap-3 pt-1">
                      <div className="bg-gray-50 dark:bg-gray-750 p-2.5 rounded-lg border border-gray-100 dark:border-gray-700">
                        <span className="text-[10px] text-gray-500 font-bold block uppercase">CAT</span>
                        <strong className="text-base text-purple-700 dark:text-purple-400 font-extrabold">{todayCatHours.toFixed(1)}h</strong>
                      </div>
                      <div className="bg-gray-50 dark:bg-gray-750 p-2.5 rounded-lg border border-gray-100 dark:border-gray-700">
                        <span className="text-[10px] text-gray-500 font-bold block uppercase">Placement</span>
                        <strong className="text-base text-orange-700 dark:text-orange-400 font-extrabold">{todayPlacementHours.toFixed(1)}h</strong>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Goal Progress Summaries */}
              <div className="space-y-3">
                <h2 className="text-sm font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wider">Active Goals</h2>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {/* Weekly Goals Progress */}
                  <div className="bg-white dark:bg-gray-800 rounded-xl p-4 border border-gray-200 dark:border-gray-700 shadow-xs space-y-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-gray-600 dark:text-gray-400 flex items-center gap-1.5">
                        <Target className="w-4 h-4 text-green-500" />
                        Weekly Goals
                      </span>
                      <span className="font-bold text-gray-900 dark:text-white">
                        {weeklyGoalSummary.completed}/{weeklyGoalSummary.total} ({weeklyGoalPercent}%)
                      </span>
                    </div>
                    <div className="w-full bg-gray-150 dark:bg-gray-700 rounded-full h-2 overflow-hidden">
                      <div className="bg-green-500 h-full transition-all duration-300" style={{ width: `${weeklyGoalPercent}%` }}></div>
                    </div>
                  </div>

                  {/* Monthly Goals Progress */}
                  <div className="bg-white dark:bg-gray-800 rounded-xl p-4 border border-gray-200 dark:border-gray-700 shadow-xs space-y-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-gray-600 dark:text-gray-400 flex items-center gap-1.5">
                        <Target className="w-4 h-4 text-purple-500" />
                        Monthly Goals
                      </span>
                      <span className="font-bold text-gray-900 dark:text-white">
                        {monthlyGoalSummary.completed}/{monthlyGoalSummary.total} ({monthlyGoalPercent}%)
                      </span>
                    </div>
                    <div className="w-full bg-gray-150 dark:bg-gray-700 rounded-full h-2 overflow-hidden">
                      <div className="bg-purple-500 h-full transition-all duration-300" style={{ width: `${monthlyGoalPercent}%` }}></div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Quick Actions */}
              <div className="bg-gray-50 dark:bg-gray-800 rounded-xl p-4 border border-gray-200 dark:border-gray-700">
                <h2 className="text-sm font-semibold text-gray-900 dark:text-white mb-3">
                  Quick Log Actions
                </h2>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <a
                    href="/workout"
                    className="bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2.5 px-4 rounded-lg transition-colors text-center shadow-xs"
                  >
                    Log Workout
                  </a>
                  <a
                    href="/study"
                    className="bg-purple-600 hover:bg-purple-700 text-white font-semibold py-2.5 px-4 rounded-lg transition-colors text-center shadow-xs"
                  >
                    Log Study Hours
                  </a>
                  <a
                    href="/goals"
                    className="bg-green-600 hover:bg-green-700 text-white font-semibold py-2.5 px-4 rounded-lg transition-colors text-center shadow-xs"
                  >
                    Manage Goals
                  </a>
                  <a
                    href="/statistics"
                    className="bg-orange-600 hover:bg-orange-700 text-white font-semibold py-2.5 px-4 rounded-lg transition-colors text-center shadow-xs"
                  >
                    View Analytics
                  </a>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      <Navigation />
    </div>
  );
}
