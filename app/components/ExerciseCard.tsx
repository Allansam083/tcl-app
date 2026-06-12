'use client';

import { useState } from 'react';
import { Trash2, ChevronDown, ChevronUp } from 'lucide-react';
import { type ExercisePerformance } from '@/lib/db';
import clsx from 'clsx';

interface ExerciseCardProps {
  exercise: ExercisePerformance;
  onUpdate: (updates: Partial<ExercisePerformance>) => void;
  onDelete: () => void;
  previousPerformance?: {
    date: string;
    weight?: number;
    sets?: number;
    reps?: number;
    notes?: string;
  }[];
}

export function ExerciseCard({
  exercise,
  onUpdate,
  onDelete,
  previousPerformance,
}: ExerciseCardProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const hasVariants = exercise.exerciseName.includes(' / ');
  const variantOptions = hasVariants ? exercise.exerciseName.split(' / ') : [];

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden mb-4">
      {/* Exercise Header */}
      <div className="p-4 flex items-start gap-3">
        <input
          type="checkbox"
          checked={exercise.completed}
          onChange={(e) => onUpdate({ completed: e.target.checked })}
          className="w-5 h-5 mt-1 rounded border-gray-300 dark:border-gray-600 cursor-pointer"
        />

        <div className="flex-1 min-w-0">
          <h3
            className={clsx(
              'font-semibold text-gray-900 dark:text-white',
              exercise.completed && 'line-through text-gray-500 dark:text-gray-400'
            )}
          >
            {exercise.selectedVariant || exercise.exerciseName.split(' / ')[0]}
          </h3>

          {/* Input Fields */}
          <div className="grid grid-cols-3 gap-2 mt-3">
            <div>
              <label className="text-xs text-gray-500 dark:text-gray-400">Weight (kg)</label>
              <input
                type="number"
                value={exercise.weight || ''}
                onChange={(e) => onUpdate({ weight: e.target.value ? parseFloat(e.target.value) : undefined })}
                placeholder="--"
                className="w-full px-2 py-1 text-sm border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded"
              />
            </div>
            <div>
              <label className="text-xs text-gray-500 dark:text-gray-400">Sets</label>
              <input
                type="number"
                value={exercise.sets || ''}
                onChange={(e) => onUpdate({ sets: e.target.value ? parseInt(e.target.value) : undefined })}
                placeholder="--"
                className="w-full px-2 py-1 text-sm border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded"
              />
            </div>
            <div>
              <label className="text-xs text-gray-500 dark:text-gray-400">Reps</label>
              <input
                type="number"
                value={exercise.reps || ''}
                onChange={(e) => onUpdate({ reps: e.target.value ? parseInt(e.target.value) : undefined })}
                placeholder="--"
                className="w-full px-2 py-1 text-sm border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded"
              />
            </div>
          </div>

          {/* Notes */}
          <textarea
            value={exercise.notes || ''}
            onChange={(e) => onUpdate({ notes: e.target.value })}
            placeholder="Add notes..."
            rows={2}
            className="w-full mt-3 px-2 py-1 text-sm border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded resize-none"
          />
        </div>

        {/* Delete Button */}
        <button
          onClick={onDelete}
          className="p-2 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded transition-colors"
          title="Delete exercise"
        >
          <Trash2 className="w-5 h-5" />
        </button>
      </div>

      {/* Variant Selection & History */}
      {(hasVariants || previousPerformance?.length) && (
        <>
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="w-full px-4 py-2 text-sm font-medium text-blue-600 dark:text-blue-400 hover:bg-gray-50 dark:hover:bg-gray-700 border-t border-gray-200 dark:border-gray-700 flex items-center justify-between transition-colors"
          >
            {hasVariants ? 'Variants & History' : 'Performance History'}
            {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>

          {isExpanded && (
            <div className="px-4 py-3 bg-gray-50 dark:bg-gray-700/50 border-t border-gray-200 dark:border-gray-700">
              {/* Variant Selector */}
              {hasVariants && (
                <div className="mb-4">
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                    Select Exercise
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {variantOptions.map((variant) => (
                      <button
                        key={variant}
                        onClick={() => {
                          onUpdate({ selectedVariant: variant });
                        }}
                        className={clsx(
                          'px-3 py-1 text-sm rounded transition-colors',
                          exercise.selectedVariant === variant
                            ? 'bg-blue-600 text-white'
                            : 'bg-gray-200 dark:bg-gray-600 text-gray-900 dark:text-white hover:bg-gray-300 dark:hover:bg-gray-500'
                        )}
                      >
                        {variant}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Previous Performance */}
              {previousPerformance && previousPerformance.length > 0 && (
                <div>
                  <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Recent Performance
                  </h4>
                  <div className="space-y-2">
                    {previousPerformance.slice(0, 3).map((perf, idx) => (
                      <div
                        key={idx}
                        className="text-xs bg-white dark:bg-gray-800 p-2 rounded border border-gray-300 dark:border-gray-600"
                      >
                        <div className="font-medium text-gray-900 dark:text-white">{perf.date}</div>
                        <div className="text-gray-600 dark:text-gray-400">
                          {perf.weight && `${perf.weight} kg`}
                          {perf.sets && ` • ${perf.sets}×${perf.reps || '?'}`}
                        </div>
                        {perf.notes && (
                          <div className="text-gray-500 dark:text-gray-500 mt-1">{perf.notes}</div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
