import { create } from 'zustand';
import {
  db,
  type Goal,
  type GoalWithProgress,
  type GoalType,
  type ConsistencyMetrics,
  type ConsistencyArea,
  GOAL_KIND_UNITS,
} from '@/lib/db';
import { calculateAllGoalsProgress } from '@/lib/goalProgress';
import { calculateConsistencyMetrics } from '@/lib/consistency';

interface GoalState {
  goals: GoalWithProgress[];
  restDaysCountForWorkoutConsistency: boolean;
  consistency: Record<ConsistencyArea, ConsistencyMetrics | null>;

  loadGoals: () => Promise<void>;
  addGoal: (goal: Omit<Goal, 'id' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  updateGoal: (id: number, updates: Partial<Goal>) => Promise<void>;
  deleteGoal: (id: number) => Promise<void>;
  updateManualProgress: (id: number, progress: number) => Promise<void>;

  loadConsistency: () => Promise<void>;
  setRestDaysCountForWorkoutConsistency: (value: boolean) => Promise<void>;
  loadSettings: () => Promise<void>;
}

const emptyConsistency: Record<ConsistencyArea, ConsistencyMetrics | null> = {
  workout: null,
  cat: null,
  placement: null,
};

export const useGoalStore = create<GoalState>((set, get) => ({
  goals: [],
  restDaysCountForWorkoutConsistency: false,
  consistency: { ...emptyConsistency },

  loadGoals: async () => {
    const rawGoals = await db.goals.toArray();
    const withProgress = await calculateAllGoalsProgress(rawGoals);
    set({ goals: withProgress });
  },

  addGoal: async (goalData) => {
    const unit =
      goalData.unit ||
      GOAL_KIND_UNITS[goalData.kind] ||
      (goalData.kind === 'custom' ? 'units' : '');

    await db.goals.add({
      ...goalData,
      unit,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });
    await get().loadGoals();
  },

  updateGoal: async (id, updates) => {
    await db.goals.update(id, {
      ...updates,
      updatedAt: Date.now(),
    });
    await get().loadGoals();
  },

  deleteGoal: async (id) => {
    await db.goals.delete(id);
    await get().loadGoals();
  },

  updateManualProgress: async (id, progress) => {
    await db.goals.update(id, {
      manualProgress: progress,
      updatedAt: Date.now(),
    });
    await get().loadGoals();
  },

  loadConsistency: async () => {
    const { restDaysCountForWorkoutConsistency } = get();
    const [workout, cat, placement] = await Promise.all([
      calculateConsistencyMetrics('workout', restDaysCountForWorkoutConsistency),
      calculateConsistencyMetrics('cat'),
      calculateConsistencyMetrics('placement'),
    ]);
    set({
      consistency: { workout, cat, placement },
    });
  },

  setRestDaysCountForWorkoutConsistency: async (value) => {
    const settings = await db.settings.toCollection().first();
    if (settings?.id) {
      await db.settings.update(settings.id, {
        restDaysCountForWorkoutConsistency: value,
        updatedAt: Date.now(),
      });
    }
    set({ restDaysCountForWorkoutConsistency: value });
    await get().loadConsistency();
  },

  loadSettings: async () => {
    const settings = await db.settings.toCollection().first();
    set({
      restDaysCountForWorkoutConsistency: settings?.restDaysCountForWorkoutConsistency ?? false,
    });
  },
}));
