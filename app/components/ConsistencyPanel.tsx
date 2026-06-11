'use client';

import { Activity, Brain, Briefcase, Flame, TrendingUp } from 'lucide-react';
import { useGoalStore } from '@/lib/store/goalStore';
import { type ConsistencyArea, type ConsistencyMetrics } from '@/lib/db';
import clsx from 'clsx';

const AREA_CONFIG: Record<
  ConsistencyArea,
  { label: string; icon: typeof Activity; color: string }
> = {
  workout: {
    label: 'Workouts',
    icon: Activity,
    color: 'text-blue-600 dark:text-blue-400',
  },
  cat: {
    label: 'CAT Study',
    icon: Brain,
    color: 'text-purple-600 dark:text-purple-400',
  },
  placement: {
    label: 'Placement Study',
    icon: Briefcase,
    color: 'text-orange-600 dark:text-orange-400',
  },
};

function ConsistencyCard({
  area,
  metrics,
}: {
  area: ConsistencyArea;
  metrics: ConsistencyMetrics;
}) {
  const config = AREA_CONFIG[area];
  const Icon = config.icon;

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4 mb-4">
      <div className="flex items-center gap-2 mb-4">
        <Icon className={clsx('w-5 h-5', config.color)} />
        <h3 className="font-semibold text-gray-900 dark:text-white">{config.label}</h3>
      </div>

      <div className="grid grid-cols-2 gap-3 mb-4">
        <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-3">
          <div className="flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400 mb-1">
            <Flame className="w-3 h-3" />
            Current Streak
          </div>
          <div className="text-xl font-bold text-gray-900 dark:text-white">
            {metrics.currentStreak} day{metrics.currentStreak !== 1 ? 's' : ''}
          </div>
        </div>
        <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-3">
          <div className="flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400 mb-1">
            <TrendingUp className="w-3 h-3" />
            Longest Streak
          </div>
          <div className="text-xl font-bold text-gray-900 dark:text-white">
            {metrics.longestStreak} day{metrics.longestStreak !== 1 ? 's' : ''}
          </div>
        </div>
      </div>

      <div className="space-y-3">
        <div>
          <div className="flex justify-between text-sm mb-1">
            <span className="text-gray-600 dark:text-gray-400">Weekly Consistency</span>
            <span className="font-medium text-gray-900 dark:text-white">
              {metrics.weeklyConsistencyPercent}%
            </span>
          </div>
          <div className="w-full bg-gray-200 dark:bg-gray-600 rounded-full h-2">
            <div
              className="bg-green-600 dark:bg-green-400 h-2 rounded-full transition-all"
              style={{ width: `${metrics.weeklyConsistencyPercent}%` }}
            />
          </div>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            {metrics.weeklyActiveDays} active day{metrics.weeklyActiveDays !== 1 ? 's' : ''} this week
          </p>
        </div>

        <div>
          <div className="flex justify-between text-sm mb-1">
            <span className="text-gray-600 dark:text-gray-400">Monthly Consistency</span>
            <span className="font-medium text-gray-900 dark:text-white">
              {metrics.monthlyConsistencyPercent}%
            </span>
          </div>
          <div className="w-full bg-gray-200 dark:bg-gray-600 rounded-full h-2">
            <div
              className="bg-green-600 dark:bg-green-400 h-2 rounded-full transition-all"
              style={{ width: `${metrics.monthlyConsistencyPercent}%` }}
            />
          </div>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            {metrics.monthlyActiveDays} active day{metrics.monthlyActiveDays !== 1 ? 's' : ''} this month
          </p>
        </div>
      </div>

      <div className="mt-3 pt-3 border-t border-gray-100 dark:border-gray-700 text-sm text-gray-600 dark:text-gray-400">
        Total active days: <span className="font-medium text-gray-900 dark:text-white">{metrics.activeDaysCount}</span>
      </div>
    </div>
  );
}

export function ConsistencyPanel() {
  const consistency = useGoalStore((state) => state.consistency);
  const restDaysCount = useGoalStore((state) => state.restDaysCountForWorkoutConsistency);
  const setRestDaysCount = useGoalStore((state) => state.setRestDaysCountForWorkoutConsistency);

  return (
    <div>
      <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4 mb-4">
        <h3 className="font-semibold text-gray-900 dark:text-white mb-2">Workout Consistency Settings</h3>
        <label className="flex items-center gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={restDaysCount}
            onChange={(e) => setRestDaysCount(e.target.checked)}
            className="w-4 h-4 rounded border-gray-300 dark:border-gray-600"
          />
          <span className="text-sm text-gray-700 dark:text-gray-300">
            Count Rest Days toward workout consistency
          </span>
        </label>
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
          When enabled, scheduled rest days count as active days for workout streaks and consistency.
        </p>
      </div>

      {(['workout', 'cat', 'placement'] as ConsistencyArea[]).map((area) => {
        const metrics = consistency[area];
        if (!metrics) return null;
        return <ConsistencyCard key={area} area={area} metrics={metrics} />;
      })}
    </div>
  );
}
