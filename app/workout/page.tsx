'use client';

import { useEffect, useState } from 'react';
import { Navigation } from '@/app/components/Navigation';
import { DatePicker } from '@/app/components/DatePicker';
import { WorkoutPlanSelector } from '@/app/components/WorkoutPlanSelector';
import { ExerciseCard } from '@/app/components/ExerciseCard';
import { BodyWeightEntryForm } from '@/app/components/BodyWeightEntryForm';
import { useAppStore } from '@/lib/store/appStore';
import { useWorkoutStore } from '@/lib/store/workoutStore';
import { db, type ExercisePerformance } from '@/lib/db';
import { Activity } from 'lucide-react';

export default function WorkoutPage() {
  const selectedDate = useAppStore((state) => state.selectedDate);
  const currentDailyPlan = useWorkoutStore((state) => state.currentDailyPlan);
  const currentWorkoutSession = useWorkoutStore((state) => state.currentWorkoutSession);
  const loadDailyPlan = useWorkoutStore((state) => state.loadDailyPlan);
  const loadWorkoutSession = useWorkoutStore((state) => state.loadWorkoutSession);
  const updateExercisePerformance = useWorkoutStore((state) => state.updateExercisePerformance);
  const deleteExerciseFromSession = useWorkoutStore((state) => state.deleteExerciseFromSession);

  const [previousPerformances, setPreviousPerformances] = useState<
    Record<string, { date: string; weight?: number; sets?: number; reps?: number; notes?: string }[]>
  >({});

  useEffect(() => {
    const loadData = async () => {
      await loadDailyPlan(selectedDate);
      await loadWorkoutSession(selectedDate);

      // Load previous performances
      if (currentWorkoutSession) {
        const performances: Record<string, any[]> = {};
        for (const exercise of currentWorkoutSession.exercises) {
          const allSessions = await db.workoutSessions.orderBy('date').reverse().limit(20).toArray();
          const history = allSessions
            .filter((s) => s.date !== selectedDate)
            .flatMap((s) =>
              s.exercises
                .filter((ex) => ex.exerciseName === exercise.exerciseName && ex.completed)
                .map((ex) => ({
                  date: s.date,
                  weight: ex.weight,
                  sets: ex.sets,
                  reps: ex.reps,
                  notes: ex.notes,
                }))
            );
          if (history.length > 0) {
            performances[exercise.id] = history;
          }
        }
        setPreviousPerformances(performances);
      }
    };

    loadData();
  }, [selectedDate, loadDailyPlan, loadWorkoutSession, currentWorkoutSession]);

  const handleUpdateExercise = async (exerciseId: string, updates: Partial<ExercisePerformance>) => {
    await updateExercisePerformance(exerciseId, updates);
  };

  const handleDeleteExercise = async (exerciseId: string) => {
    if (!confirm('Are you sure you want to delete this exercise?')) return;
    await deleteExerciseFromSession(exerciseId);
  };

  const workoutCompletion =
    currentWorkoutSession && currentWorkoutSession.exercises.length > 0
      ? Math.round(
          (currentWorkoutSession.exercises.filter((ex) => ex.completed).length /
            currentWorkoutSession.exercises.length) *
            100
        )
      : 0;

  return (
    <div className="flex flex-col h-screen bg-white dark:bg-gray-900">
      <DatePicker />

      <div className="flex-1 overflow-y-auto pb-20 px-4">
        <div className="max-w-2xl mx-auto py-6">
          {/* Header */}
          <div className="mb-8 flex items-center gap-3">
            <Activity className="w-8 h-8 text-blue-600 dark:text-blue-400" />
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Workout</h1>
          </div>

          {/* Workout Plan Selector */}
          <WorkoutPlanSelector
            date={selectedDate}
            onPlanSelected={() => {
              loadDailyPlan(selectedDate);
              loadWorkoutSession(selectedDate);
            }}
          />

          {/* Rest Day */}
          {currentDailyPlan?.planType === 'rest' && (
            <div className="bg-gray-100 dark:bg-gray-800 rounded-lg p-12 text-center border-2 border-dashed border-gray-300 dark:border-gray-700">
              <Activity className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">Rest Day</h2>
              <p className="text-gray-600 dark:text-gray-400">
                Recovery is just as important as training. Relax and prepare for the next session.
              </p>
            </div>
          )}

          {/* Workout Session */}
          {(currentDailyPlan?.planType === 'template' || currentDailyPlan?.planType === 'custom') &&
            currentWorkoutSession && (
              <>
                {/* Progress Bar */}
                <div className="mb-6 bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-semibold text-gray-900 dark:text-white">Completion</span>
                    <span className="text-lg font-bold text-blue-600 dark:text-blue-400">
                      {workoutCompletion}%
                    </span>
                  </div>
                  <div className="w-full bg-gray-300 dark:bg-gray-600 rounded-full h-3">
                    <div
                      className="bg-blue-600 dark:bg-blue-400 h-3 rounded-full transition-all"
                      style={{ width: `${workoutCompletion}%` }}
                    />
                  </div>
                </div>

                {/* Body Weight Entry */}
                <BodyWeightEntryForm date={selectedDate} />

                {/* Exercises */}
                <div className="mb-6">
                  <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
                    Exercises
                  </h2>

                  {currentWorkoutSession.exercises.length > 0 ? (
                    <div>
                      {currentWorkoutSession.exercises.map((exercise) => (
                        <ExerciseCard
                          key={exercise.id}
                          exercise={exercise}
                          onUpdate={(updates) => handleUpdateExercise(exercise.id, updates)}
                          onDelete={() => handleDeleteExercise(exercise.id)}
                          previousPerformance={previousPerformances[exercise.id]}
                        />
                      ))}
                    </div>
                  ) : (
                    <p className="text-gray-600 dark:text-gray-400">No exercises in this workout.</p>
                  )}
                </div>
              </>
            )}
        </div>
      </div>

      <Navigation />
    </div>
  );
}
