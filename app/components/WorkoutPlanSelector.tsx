'use client';

import { useState, useEffect } from 'react';
import { useWorkoutStore } from '@/lib/store/workoutStore';
import { Activity, Plus, RotateCw, X } from 'lucide-react';
import clsx from 'clsx';
import { type WorkoutTemplate } from '@/lib/db';

interface WorkoutPlanSelectorProps {
  date: string;
  onPlanSelected?: () => void;
}

export function WorkoutPlanSelector({ date, onPlanSelected }: WorkoutPlanSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [showTemplateSelector, setShowTemplateSelector] = useState(false);
  const currentDailyPlan = useWorkoutStore((state) => state.currentDailyPlan);
  const templates = useWorkoutStore((state) => state.templates);
  const loadTemplates = useWorkoutStore((state) => state.loadTemplates);
  const loadDailyPlan = useWorkoutStore((state) => state.loadDailyPlan);
  const selectTemplate = useWorkoutStore((state) => state.selectTemplate);
  const selectRestDay = useWorkoutStore((state) => state.selectRestDay);
  const selectCustomWorkout = useWorkoutStore((state) => state.selectCustomWorkout);

  useEffect(() => {
    loadTemplates();
  }, [loadTemplates]);

  const handleSelectTemplate = async (template: WorkoutTemplate) => {
    if (template.id) {
      await selectTemplate(date, template.id);
      await loadDailyPlan(date);
      setIsOpen(false);
      setShowTemplateSelector(false);
      onPlanSelected?.();
    }
  };

  const handleSelectRest = async () => {
    await selectRestDay(date);
    await loadDailyPlan(date);
    setIsOpen(false);
    onPlanSelected?.();
  };

  const isRestDay = currentDailyPlan?.planType === 'rest';
  const selectedTemplateName =
    currentDailyPlan?.planType === 'template'
      ? templates.find((t) => t.id === currentDailyPlan.templateId)?.name
      : currentDailyPlan?.planType === 'custom'
        ? 'Custom Workout'
        : null;

  return (
    <div className="mb-6">
      {!isOpen ? (
        <button
          onClick={() => setIsOpen(true)}
          className={clsx(
            'w-full p-4 rounded-lg border-2 transition-all text-left font-medium',
            isRestDay
              ? 'bg-gray-100 dark:bg-gray-700 border-gray-300 dark:border-gray-600'
              : 'bg-blue-50 dark:bg-blue-900/30 border-blue-300 dark:border-blue-700 hover:shadow-md'
          )}
        >
          <div className="flex items-center gap-3">
            <Activity className={`w-6 h-6 ${isRestDay ? 'text-gray-500' : 'text-blue-600 dark:text-blue-400'}`} />
            <div>
              <div className={`font-semibold ${isRestDay ? 'text-gray-700 dark:text-gray-300' : 'text-gray-900 dark:text-white'}`}>
                {selectedTemplateName ? selectedTemplateName : isRestDay ? 'Rest Day' : 'Select Workout'}
              </div>
              {!selectedTemplateName && !isRestDay && (
                <div className="text-xs text-gray-600 dark:text-gray-400">Tap to choose a workout</div>
              )}
            </div>
          </div>
        </button>
      ) : (
        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden">
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-700">
            <h3 className="font-semibold text-gray-900 dark:text-white">Select Workout</h3>
            <button
              onClick={() => {
                setIsOpen(false);
                setShowTemplateSelector(false);
              }}
              className="text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Content */}
          <div className="p-4 max-h-96 overflow-y-auto">
            {!showTemplateSelector ? (
              <div className="space-y-3">
                {/* Template Selection */}
                <div>
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300 block mb-3">
                    Workout Templates
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {templates.map((template) => (
                      <button
                        key={template.id}
                        onClick={() => handleSelectTemplate(template)}
                        className={clsx(
                          'p-3 rounded-lg border-2 text-center font-medium transition-all',
                          selectedTemplateName === template.name
                            ? 'bg-blue-600 text-white border-blue-600 dark:bg-blue-700 dark:border-blue-600'
                            : 'bg-gray-100 dark:bg-gray-700 border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white hover:bg-gray-200 dark:hover:bg-gray-600'
                        )}
                      >
                        {template.name}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Divider */}
                <div className="relative my-4">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-gray-300 dark:border-gray-600" />
                  </div>
                  <div className="relative flex justify-center text-sm">
                    <span className="px-2 bg-white dark:bg-gray-800 text-gray-500 dark:text-gray-400">or</span>
                  </div>
                </div>

                {/* Custom Options */}
                <button
                  onClick={() => setShowTemplateSelector(true)}
                  className="w-full flex items-center justify-center gap-2 p-3 rounded-lg border-2 border-dashed border-orange-300 dark:border-orange-700 text-orange-700 dark:text-orange-400 hover:bg-orange-50 dark:hover:bg-orange-900/20 font-medium transition-colors"
                >
                  <Plus className="w-5 h-5" />
                  Create Custom Workout
                </button>

                <button
                  onClick={handleSelectRest}
                  className={clsx(
                    'w-full p-3 rounded-lg border-2 font-medium transition-all',
                    isRestDay
                      ? 'bg-gray-600 text-white border-gray-600 dark:bg-gray-700 dark:border-gray-600'
                      : 'bg-gray-100 dark:bg-gray-700 border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white hover:bg-gray-200 dark:hover:bg-gray-600'
                  )}
                >
                  Rest Day
                </button>
              </div>
            ) : (
              <div>
                <button
                  onClick={() => setShowTemplateSelector(false)}
                  className="mb-4 flex items-center gap-2 text-blue-600 dark:text-blue-400 font-medium"
                >
                  <RotateCw className="w-4 h-4" />
                  Back to Templates
                </button>
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                  Custom workout editor coming soon
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
