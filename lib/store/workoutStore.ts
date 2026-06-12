import { create } from 'zustand';
import { db, type WorkoutTemplate, type DailyWorkoutPlan, type WorkoutSession, type TemplateExercise, type ExercisePerformance } from '@/lib/db';

interface WorkoutState {
  // Templates
  templates: WorkoutTemplate[];
  loadTemplates: () => Promise<void>;
  addTemplate: (name: string, exercises: TemplateExercise[]) => Promise<void>;
  updateTemplate: (id: number, updates: Partial<WorkoutTemplate>) => Promise<void>;
  deleteTemplate: (id: number) => Promise<void>;

  // Daily Plan
  currentDailyPlan: DailyWorkoutPlan | null;
  loadDailyPlan: (date: string) => Promise<void>;
  selectTemplate: (date: string, templateId: number) => Promise<void>;
  selectCustomWorkout: (date: string, exercises: TemplateExercise[]) => Promise<void>;
  selectRestDay: (date: string) => Promise<void>;
  updateDailyPlan: (date: string, updates: Partial<DailyWorkoutPlan>) => Promise<void>;

  // Workout Session
  currentWorkoutSession: WorkoutSession | null;
  loadWorkoutSession: (date: string) => Promise<void>;
  initializeWorkoutSession: (date: string, exercises: TemplateExercise[]) => Promise<void>;
  updateExercisePerformance: (exerciseId: string, updates: Partial<ExercisePerformance>) => Promise<void>;
  toggleExerciseCompletion: (exerciseId: string) => Promise<void>;
  deleteExerciseFromSession: (exerciseId: string) => Promise<void>;
  saveWorkoutSession: (workout: WorkoutSession) => Promise<void>;

  // Suggestions
  getSuggestedWorkouts: (date: string) => Promise<string[]>;
}

export const useWorkoutStore = create<WorkoutState>((set, get) => ({
  templates: [],
  currentDailyPlan: null,
  currentWorkoutSession: null,

  // === TEMPLATES ===
  loadTemplates: async () => {
    const templates = await db.workoutTemplates.toArray();
    set({ templates });
  },

  addTemplate: async (name: string, exercises: TemplateExercise[]) => {
    await db.workoutTemplates.add({
      name,
      exercises: exercises.sort((a, b) => a.order - b.order),
      isDefault: false,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });
    await get().loadTemplates();
  },

  updateTemplate: async (id: number, updates: Partial<WorkoutTemplate>) => {
    await db.workoutTemplates.update(id, {
      ...updates,
      updatedAt: Date.now(),
    });
    await get().loadTemplates();
  },

  deleteTemplate: async (id: number) => {
    const template = await db.workoutTemplates.get(id);
    if (template?.isDefault) {
      alert('Cannot delete default templates (Upper-1, Lower-1, Upper-2, Lower-2)');
      return;
    }
    await db.workoutTemplates.delete(id);
    await get().loadTemplates();
  },

  // === DAILY PLAN ===
  loadDailyPlan: async (date: string) => {
    const plan = await db.dailyWorkoutPlans.where('date').equals(date).first();
    set({ currentDailyPlan: plan || null });
  },

  selectTemplate: async (date: string, templateId: number) => {
    const template = await db.workoutTemplates.get(templateId);
    if (!template) return;

    const existingPlan = await db.dailyWorkoutPlans.where('date').equals(date).first();
    const planData = {
      date,
      planType: 'template' as const,
      templateId,
      templateSnapshot: [...template.exercises], // Snapshot for historical integrity
      updatedAt: Date.now(),
    };

    if (existingPlan?.id) {
      await db.dailyWorkoutPlans.update(existingPlan.id, planData);
    } else {
      await db.dailyWorkoutPlans.add({
        ...planData,
        createdAt: Date.now(),
      });
    }

    const updated = await db.dailyWorkoutPlans.where('date').equals(date).first();
    set({ currentDailyPlan: updated || null });
    // Initialize workout session with template exercises
    await get().initializeWorkoutSession(date, template.exercises);
  },

  selectCustomWorkout: async (date: string, exercises: TemplateExercise[]) => {
    const existingPlan = await db.dailyWorkoutPlans.where('date').equals(date).first();
    const planData = {
      date,
      planType: 'custom' as const,
      customExercises: exercises.sort((a, b) => a.order - b.order),
      updatedAt: Date.now(),
    };

    if (existingPlan?.id) {
      await db.dailyWorkoutPlans.update(existingPlan.id, planData);
    } else {
      await db.dailyWorkoutPlans.add({
        ...planData,
        createdAt: Date.now(),
      });
    }

    const updated = await db.dailyWorkoutPlans.where('date').equals(date).first();
    set({ currentDailyPlan: updated || null });
    await get().initializeWorkoutSession(date, exercises);
  },

  selectRestDay: async (date: string) => {
    const existingPlan = await db.dailyWorkoutPlans.where('date').equals(date).first();
    const planData = {
      date,
      planType: 'rest' as const,
      updatedAt: Date.now(),
    };

    if (existingPlan?.id) {
      await db.dailyWorkoutPlans.update(existingPlan.id, planData);
    } else {
      await db.dailyWorkoutPlans.add({
        ...planData,
        createdAt: Date.now(),
      });
    }

    set({ currentDailyPlan: await db.dailyWorkoutPlans.where('date').equals(date).first() || null, currentWorkoutSession: null });
  },

  updateDailyPlan: async (date: string, updates: Partial<DailyWorkoutPlan>) => {
    const existingPlan = await db.dailyWorkoutPlans.where('date').equals(date).first();
    if (!existingPlan?.id) return;

    const updateData = {
      ...updates,
      updatedAt: Date.now(),
    };
    
    await db.dailyWorkoutPlans.update(existingPlan.id, updateData as any);
    await get().loadDailyPlan(date);
  },

  // === WORKOUT SESSION ===
  loadWorkoutSession: async (date: string) => {
    const session = await db.workoutSessions.where('date').equals(date).first();
    set({ currentWorkoutSession: session || null });
  },

  initializeWorkoutSession: async (date: string, exercises: TemplateExercise[]) => {
    const existingSession = await db.workoutSessions.where('date').equals(date).first();

    if (existingSession) {
      // Session already exists, don't reinitialize
      set({ currentWorkoutSession: existingSession });
      return;
    }

    // Create new session from exercises
    const exercisePerformances: ExercisePerformance[] = exercises.map((ex, idx) => ({
      id: `${date}-${idx}-${ex.id}`,
      exerciseName: ex.name,
      completed: false,
      weight: undefined,
      sets: undefined,
      reps: undefined,
      notes: undefined,
    }));

    const session: WorkoutSession = {
      date,
      exercises: exercisePerformances,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    await db.workoutSessions.add(session);
    set({ currentWorkoutSession: session });
  },

  updateExercisePerformance: async (exerciseId: string, updates: Partial<ExercisePerformance>) => {
    const { currentWorkoutSession } = get();
    if (!currentWorkoutSession) return;

    const updatedExercises = currentWorkoutSession.exercises.map((ex) =>
      ex.id === exerciseId ? { ...ex, ...updates } : ex
    );

    const updated = { ...currentWorkoutSession, exercises: updatedExercises, updatedAt: Date.now() };
    set({ currentWorkoutSession: updated });
    
    const updateData = { exercises: updatedExercises, updatedAt: Date.now() };
    await db.workoutSessions.update(currentWorkoutSession.id!, updateData as any);
  },

  toggleExerciseCompletion: async (exerciseId: string) => {
    const { currentWorkoutSession } = get();
    if (!currentWorkoutSession) return;

    const exercise = currentWorkoutSession.exercises.find((ex) => ex.id === exerciseId);
    if (exercise) {
      await get().updateExercisePerformance(exerciseId, {
        completed: !exercise.completed,
      });
    }
  },

  deleteExerciseFromSession: async (exerciseId: string) => {
    const { currentWorkoutSession } = get();
    if (!currentWorkoutSession) return;

    const updatedExercises = currentWorkoutSession.exercises.filter((ex) => ex.id !== exerciseId);
    const updated = { ...currentWorkoutSession, exercises: updatedExercises, updatedAt: Date.now() };
    set({ currentWorkoutSession: updated });
    
    const updateData = { exercises: updatedExercises, updatedAt: Date.now() };
    await db.workoutSessions.update(currentWorkoutSession.id!, updateData as any);
  },

  saveWorkoutSession: async (workout: WorkoutSession) => {
    if (workout.id) {
      await db.workoutSessions.update(workout.id, {
        ...workout,
        updatedAt: Date.now(),
      });
    } else {
      await db.workoutSessions.add({
        ...workout,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      });
    }
  },

  // === SUGGESTIONS ===
  getSuggestedWorkouts: async (date: string) => {
    // Get previous 7 days and return what wasn't done
    const dayOfWeek = new Date(date).getDay();
    const previousDates: string[] = [];
    const tempDate = new Date(date);

    for (let i = 1; i <= 7; i++) {
      tempDate.setDate(tempDate.getDate() - 1);
      const dateStr = tempDate.toISOString().split('T')[0];
      const plan = await db.dailyWorkoutPlans.where('date').equals(dateStr).first();
      if (plan?.planType === 'template' && plan.templateId) {
        previousDates.push(`template-${plan.templateId}`);
      }
    }

    // Suggest templates that haven't been done recently
    const templates = await db.workoutTemplates.toArray();
    return templates.map((t) => t.name);
  },
}));
