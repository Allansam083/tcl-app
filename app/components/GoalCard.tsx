'use client';

import { Pencil, Trash2 } from 'lucide-react';
import { type GoalWithProgress } from '@/lib/db';
import { getFormattedDate } from '@/lib/utils';
import clsx from 'clsx';

const STATUS_LABELS: Record<GoalWithProgress['status'], string> = {
  not_started: 'Not Started',
  in_progress: 'In Progress',
  completed: 'Completed',
  missed: 'Missed',
};

const STATUS_STYLES: Record<GoalWithProgress['status'], string> = {
  not_started: 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300',
  in_progress: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300',
  completed: 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300',
  missed: 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300',
};

interface GoalCardProps {
  goal: GoalWithProgress;
  onEdit: () => void;
  onDelete: () => void;
}

export function GoalCard({ goal, onEdit, onDelete }: GoalCardProps) {
  const isWeightTarget = goal.kind === 'target_body_weight';

  const progressLabel = isWeightTarget
    ? `${goal.progress > 0 ? goal.progress : '—'} / ${goal.target} ${goal.unit}`
    : `${goal.progress} / ${goal.target} ${goal.unit}`;

  const remainingLabel = isWeightTarget
    ? goal.progress > 0
      ? `${goal.remainingTarget} ${goal.unit} from target`
      : `Target: ${goal.target} ${goal.unit}`
    : `${goal.remainingTarget} ${goal.unit} remaining`;

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg border border-green-200 dark:border-green-700 p-4 mb-4">
      <div className="flex items-start justify-between gap-2 mb-3">
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-gray-900 dark:text-white truncate">{goal.name}</h3>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
            {goal.type === 'weekly' ? 'Weekly' : 'Monthly'} · {getFormattedDate(goal.startDate)} –{' '}
            {getFormattedDate(goal.endDate)}
          </p>
        </div>
        <span
          className={clsx(
            'text-xs font-medium px-2 py-1 rounded-full shrink-0',
            STATUS_STYLES[goal.status]
          )}
        >
          {STATUS_LABELS[goal.status]}
        </span>
      </div>

      <div className="mb-2">
        <div className="flex justify-between text-sm mb-1">
          <span className="text-gray-600 dark:text-gray-400">{progressLabel}</span>
          <span className="font-semibold text-green-600 dark:text-green-400">
            {goal.progressPercent}%
          </span>
        </div>
        <div className="w-full bg-gray-200 dark:bg-gray-600 rounded-full h-2.5">
          <div
            className={clsx(
              'h-2.5 rounded-full transition-all',
              goal.status === 'completed'
                ? 'bg-green-500'
                : goal.status === 'missed'
                  ? 'bg-red-500'
                  : 'bg-green-600 dark:bg-green-400'
            )}
            style={{ width: `${goal.progressPercent}%` }}
          />
        </div>
      </div>

      <div className="flex justify-between text-xs text-gray-500 dark:text-gray-400">
        <span>{remainingLabel}</span>
        <span>
          {goal.daysRemaining > 0
            ? `${goal.daysRemaining} day${goal.daysRemaining !== 1 ? 's' : ''} left`
            : 'Period ended'}
        </span>
      </div>

      <div className="flex gap-2 mt-3 pt-3 border-t border-gray-100 dark:border-gray-700">
        <button
          onClick={onEdit}
          className="flex items-center gap-1 text-sm text-gray-600 dark:text-gray-400 hover:text-green-600 dark:hover:text-green-400"
        >
          <Pencil className="w-4 h-4" />
          Edit
        </button>
        <button
          onClick={onDelete}
          className="flex items-center gap-1 text-sm text-gray-600 dark:text-gray-400 hover:text-red-600 dark:hover:text-red-400"
        >
          <Trash2 className="w-4 h-4" />
          Delete
        </button>
      </div>
    </div>
  );
}
