'use client';

import { useEffect, useState } from 'react';
import { Activity, Brain, Briefcase, Flame, TrendingUp, Calendar, Info } from 'lucide-react';
import { useGoalStore } from '@/lib/store/goalStore';
import { useAppStore } from '@/lib/store/appStore';
import { type ConsistencyArea, type ConsistencyMetrics } from '@/lib/db';
import { calculateConsistencyMetrics, getWorkoutDayClassifications } from '@/lib/consistency';
import { subWeeks, subMonths, format, startOfWeek, endOfWeek, startOfMonth, endOfMonth, parse } from 'date-fns';
import clsx from 'clsx';

const AREA_CONFIG: Record<
  ConsistencyArea,
  { label: string; icon: typeof Activity; color: string; activeColor: string }
> = {
  workout: {
    label: 'Workouts',
    icon: Activity,
    color: 'text-blue-600 dark:text-blue-400',
    activeColor: 'bg-blue-600 dark:bg-blue-500',
  },
  cat: {
    label: 'CAT Study',
    icon: Brain,
    color: 'text-purple-600 dark:text-purple-400',
    activeColor: 'bg-purple-600 dark:bg-purple-500',
  },
  placement: {
    label: 'Placement Study',
    icon: Briefcase,
    color: 'text-orange-600 dark:text-orange-400',
    activeColor: 'bg-orange-600 dark:bg-orange-500',
  },
};

function ConsistencyCard({
  area,
  metrics,
  periodType,
  workoutClassifications,
}: {
  area: ConsistencyArea;
  metrics: ConsistencyMetrics;
  periodType: 'weekly' | 'monthly';
  workoutClassifications?: {
    completionCount: number;
    restCount: number;
    missedCount: number;
    unscheduledCount: number;
  } | null;
}) {
  const config = AREA_CONFIG[area];
  const Icon = config.icon;

  const currentPercent = periodType === 'weekly' ? metrics.weeklyConsistencyPercent : metrics.monthlyConsistencyPercent;
  const currentActiveDays = periodType === 'weekly' ? metrics.weeklyActiveDays : metrics.monthlyActiveDays;

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4 mb-4 shadow-sm">
      <div className="flex items-center gap-2 mb-4">
        <Icon className={clsx('w-5 h-5', config.color)} />
        <h3 className="font-semibold text-gray-900 dark:text-white">{config.label}</h3>
      </div>

      <div className="grid grid-cols-2 gap-3 mb-4">
        <div className="bg-gray-50 dark:bg-gray-750 rounded-lg p-3 border border-gray-100 dark:border-gray-700">
          <div className="flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400 mb-1">
            <Flame className="w-3.5 h-3.5 text-orange-500" />
            Current Streak
          </div>
          <div className="text-xl font-bold text-gray-900 dark:text-white">
            {metrics.currentStreak} day{metrics.currentStreak !== 1 ? 's' : ''}
          </div>
        </div>
        <div className="bg-gray-50 dark:bg-gray-750 rounded-lg p-3 border border-gray-100 dark:border-gray-700">
          <div className="flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400 mb-1">
            <TrendingUp className="w-3.5 h-3.5 text-green-500" />
            Longest Streak
          </div>
          <div className="text-xl font-bold text-gray-900 dark:text-white">
            {metrics.longestStreak} day{metrics.longestStreak !== 1 ? 's' : ''}
          </div>
        </div>
      </div>

      <div className="space-y-4">
        <div>
          <div className="flex justify-between text-sm mb-1">
            <span className="text-gray-700 dark:text-gray-300 font-medium">
              {periodType === 'weekly' ? 'Weekly' : 'Monthly'} Consistency
            </span>
            <span className="font-bold text-gray-900 dark:text-white">
              {currentPercent}%
            </span>
          </div>
          <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2.5 overflow-hidden">
            <div
              className={clsx('h-2.5 rounded-full transition-all duration-300', config.activeColor)}
              style={{ width: `${currentPercent}%` }}
            />
          </div>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            {currentActiveDays} active day{currentActiveDays !== 1 ? 's' : ''} in this period
          </p>
        </div>

        {/* Workout-specific day classification breakdown */}
        {area === 'workout' && workoutClassifications && (
          <div className="pt-3 border-t border-gray-100 dark:border-gray-700">
            <h4 className="text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wider mb-2">
              Workout Day Breakdown
            </h4>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="flex items-center justify-between p-2 rounded bg-green-50 dark:bg-green-900/20 border border-green-150 dark:border-green-800">
                <span className="text-green-700 dark:text-green-400 font-medium">Completion Days</span>
                <span className="font-bold text-green-800 dark:text-green-300">{workoutClassifications.completionCount}</span>
              </div>
              <div className="flex items-center justify-between p-2 rounded bg-blue-50 dark:bg-blue-900/20 border border-blue-150 dark:border-blue-800">
                <span className="text-blue-700 dark:text-blue-400 font-medium">Planned Rest Days</span>
                <span className="font-bold text-blue-800 dark:text-blue-300">{workoutClassifications.restCount}</span>
              </div>
              <div className="flex items-center justify-between p-2 rounded bg-red-50 dark:bg-red-900/20 border border-red-150 dark:border-red-800">
                <span className="text-red-700 dark:text-red-400 font-medium">Planned Missed</span>
                <span className="font-bold text-red-800 dark:text-red-300">{workoutClassifications.missedCount}</span>
              </div>
              <div className="flex items-center justify-between p-2 rounded bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700">
                <span className="text-gray-600 dark:text-gray-450 font-medium">Unscheduled Days</span>
                <span className="font-bold text-gray-800 dark:text-gray-300">{workoutClassifications.unscheduledCount}</span>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="mt-3 pt-3 border-t border-gray-100 dark:border-gray-700 text-xs text-gray-500 dark:text-gray-400 flex justify-between">
        <span>Total active days (all-time):</span>
        <span className="font-semibold text-gray-900 dark:text-white">{metrics.activeDaysCount} days</span>
      </div>
    </div>
  );
}

export function ConsistencyPanel() {
  const restDaysCount = useGoalStore((state) => state.restDaysCountForWorkoutConsistency);
  const setRestDaysCount = useGoalStore((state) => state.setRestDaysCountForWorkoutConsistency);
  const getTodayDate = useAppStore((state) => state.getTodayDate);

  const [periodType, setPeriodType] = useState<'weekly' | 'monthly'>('weekly');
  const [selectedRangeIdx, setSelectedRangeIdx] = useState(0);
  const [localMetrics, setLocalMetrics] = useState<Record<ConsistencyArea, ConsistencyMetrics | null>>({
    workout: null,
    cat: null,
    placement: null,
  });
  const [workoutClassifications, setWorkoutClassifications] = useState<{
    completionCount: number;
    restCount: number;
    missedCount: number;
    unscheduledCount: number;
  } | null>(null);
  const [loading, setLoading] = useState(true);

  // Generate Options
  const todayStr = getTodayDate();
  const todayDate = parse(todayStr, 'yyyy-MM-dd', new Date());

  // 4 Weeks Options
  const weeklyOptions = Array.from({ length: 4 }).map((_, i) => {
    const ref = subWeeks(todayDate, i);
    const start = startOfWeek(ref);
    const end = endOfWeek(ref);
    const label = i === 0 
      ? `This Week (${format(start, 'MMM d')} - ${format(end, 'MMM d')})`
      : i === 1
        ? `Last Week (${format(start, 'MMM d')} - ${format(end, 'MMM d')})`
        : `${i} Weeks Ago (${format(start, 'MMM d')} - ${format(end, 'MMM d')})`;
    
    const refDateStr = i === 0 ? todayStr : format(end, 'yyyy-MM-dd');
    return {
      label,
      startDate: format(start, 'yyyy-MM-dd'),
      endDate: format(end, 'yyyy-MM-dd'),
      refDate: refDateStr
    };
  });

  // 4 Months Options
  const monthlyOptions = Array.from({ length: 4 }).map((_, i) => {
    const ref = subMonths(todayDate, i);
    const start = startOfMonth(ref);
    const end = endOfMonth(ref);
    const label = i === 0
      ? `This Month (${format(start, 'MMMM yyyy')})`
      : i === 1
        ? `Last Month (${format(start, 'MMMM yyyy')})`
        : `${i} Months Ago (${format(start, 'MMMM yyyy')})`;
    
    const refDateStr = i === 0 ? todayStr : format(end, 'yyyy-MM-dd');
    return {
      label,
      startDate: format(start, 'yyyy-MM-dd'),
      endDate: format(end, 'yyyy-MM-dd'),
      refDate: refDateStr
    };
  });

  const activeOptions = periodType === 'weekly' ? weeklyOptions : monthlyOptions;
  const activeOption = activeOptions[selectedRangeIdx] || activeOptions[0];

  useEffect(() => {
    const fetchMetrics = async () => {
      if (!activeOption) return;
      setLoading(true);
      try {
        const [workout, cat, placement] = await Promise.all([
          calculateConsistencyMetrics('workout', restDaysCount, activeOption.refDate),
          calculateConsistencyMetrics('cat', false, activeOption.refDate),
          calculateConsistencyMetrics('placement', false, activeOption.refDate),
        ]);
        
        const wClass = await getWorkoutDayClassifications(activeOption.startDate, activeOption.endDate);

        setLocalMetrics({ workout, cat, placement });
        setWorkoutClassifications(wClass);
      } catch (e) {
        console.error("Error loading historical consistency", e);
      } finally {
        setLoading(false);
      }
    };
    fetchMetrics();
  }, [periodType, selectedRangeIdx, restDaysCount, todayStr]);

  return (
    <div className="space-y-4">
      {/* Period Selection Controls */}
      <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4 shadow-sm">
        <h3 className="font-semibold text-gray-900 dark:text-white mb-3 text-sm flex items-center gap-1.5">
          <Calendar className="w-4 h-4 text-green-600" />
          Select Historical Period
        </h3>
        
        <div className="grid grid-cols-2 gap-2 mb-3">
          <button
            onClick={() => {
              setPeriodType('weekly');
              setSelectedRangeIdx(0);
            }}
            className={clsx(
              'py-2 px-3 text-xs font-semibold rounded-lg border transition-colors',
              periodType === 'weekly'
                ? 'bg-green-600 text-white border-green-600'
                : 'bg-gray-50 text-gray-700 border-gray-200 dark:bg-gray-700 dark:text-gray-350 dark:border-gray-650'
            )}
          >
            Weekly View
          </button>
          <button
            onClick={() => {
              setPeriodType('monthly');
              setSelectedRangeIdx(0);
            }}
            className={clsx(
              'py-2 px-3 text-xs font-semibold rounded-lg border transition-colors',
              periodType === 'monthly'
                ? 'bg-green-600 text-white border-green-600'
                : 'bg-gray-50 text-gray-700 border-gray-200 dark:bg-gray-700 dark:text-gray-350 dark:border-gray-650'
            )}
          >
            Monthly View
          </button>
        </div>

        <select
          value={selectedRangeIdx}
          onChange={(e) => setSelectedRangeIdx(parseInt(e.target.value))}
          className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:ring-1 focus:ring-green-500 focus:outline-none"
        >
          {activeOptions.map((opt, idx) => (
            <option key={idx} value={idx}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      {/* Workout Consistency Settings */}
      <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4 shadow-sm">
        <h3 className="font-semibold text-gray-900 dark:text-white mb-2 text-sm">Workout Settings</h3>
        <label className="flex items-center gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={restDaysCount}
            onChange={(e) => setRestDaysCount(e.target.checked)}
            className="w-4 h-4 rounded border-gray-300 text-green-600 focus:ring-green-500 dark:border-gray-600 dark:bg-gray-700"
          />
          <span className="text-xs text-gray-700 dark:text-gray-300">
            Count Rest Days toward workout consistency
          </span>
        </label>
        <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-1.5 flex items-start gap-1">
          <Info className="w-3.5 h-3.5 shrink-0 text-blue-500 mt-0.5" />
          <span>When enabled, scheduled rest days count as active days for workout streaks and consistency calculations.</span>
        </p>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-12 space-y-2">
          <div className="w-8 h-8 border-4 border-green-600 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-xs text-gray-500">Recalculating consistency metrics...</p>
        </div>
      ) : (
        <div className="space-y-4">
          {(['workout', 'cat', 'placement'] as ConsistencyArea[]).map((area) => {
            const metrics = localMetrics[area];
            if (!metrics) return null;
            return (
              <ConsistencyCard
                key={area}
                area={area}
                metrics={metrics}
                periodType={periodType}
                workoutClassifications={area === 'workout' ? workoutClassifications : null}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}
