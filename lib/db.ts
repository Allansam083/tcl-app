import Dexie, { type Table } from 'dexie';

// Workout Template Types
export interface TemplateExercise {
  id: string;
  name: string; // e.g., "Weighted Pull-ups / Lat Pulldowns"
  order: number;
}

export interface WorkoutTemplate {
  id?: number;
  name: string; // 'Upper-1', 'Lower-1', 'Custom Upper', etc.
  exercises: TemplateExercise[];
  isDefault: boolean; // true for Upper-1, Lower-1, Upper-2, Lower-2
  createdAt: number;
  updatedAt: number;
}

// Daily Workout Plan - User's choice for a specific date
export interface DailyWorkoutPlan {
  id?: number;
  date: string; // YYYY-MM-DD
  planType: 'template' | 'custom' | 'rest'; // What kind of day is this?
  templateId?: number; // Reference to template if planType is 'template'
  templateSnapshot?: TemplateExercise[]; // Snapshot of template exercises at time of selection
  customExercises?: TemplateExercise[]; // If planType is 'custom'
  notes?: string;
  createdAt: number;
  updatedAt: number;
}

// Actual Workout Session - completed data
export interface WorkoutSession {
  id?: number;
  date: string; // YYYY-MM-DD
  dailyWorkoutPlanId?: number; // Reference to the daily plan
  exercises: ExercisePerformance[];
  notes?: string;
  createdAt: number;
  updatedAt: number;
}

export interface ExercisePerformance {
  id: string; // UUID or unique identifier
  exerciseName: string;
  completed: boolean;
  weight?: number;
  sets?: number;
  reps?: number;
  notes?: string;
  selectedVariant?: string; // For exercises with alternatives (e.g., "Weighted Pull-Ups")
}

export interface BodyWeightEntry {
  id?: number;
  date: string; // YYYY-MM-DD
  weight: number; // in kg or lbs
  notes?: string;
  createdAt: number;
  updatedAt: number;
}

export interface StudySession {
  id?: number;
  date: string; // YYYY-MM-DD
  category: string; // CAT, Placement, or custom
  subject: string;
  chapter: string;
  hoursStudied: number;
  minutesStudied: number;
  resourceType: string;
  notes?: string;
  createdAt: number;
  updatedAt: number;
}

export interface StudyCategory {
  id?: number;
  name: string;
  subjects: StudySubject[];
  createdAt: number;
  updatedAt: number;
}

export interface StudySubject {
  id: string;
  name: string;
  chapters: StudyChapter[];
}

export interface StudyChapter {
  id: string;
  name: string;
}

export interface StudyResourceType {
  id?: number;
  name: string;
  isDefault: boolean;
  createdAt: number;
}

export const DEFAULT_STUDY_RESOURCE_TYPES = [
  'PYQ',
  'Coaching Material',
  'Extra Book',
  'Mock Analysis',
  'Revision',
  'Video Lecture',
] as const;

export interface ChapterImportSummary {
  imported: number;
  duplicates: number;
  total: number;
}

export interface ChapterProgress {
  category: string;
  subject: string;
  chapter: string;
  totalHours: number;
  totalSessions: number;
  firstStudiedDate: string | null;
  lastStudiedDate: string | null;
  resourceBreakdown: { resourceType: string; hours: number; sessions: number }[];
}

export type StudySessionSort = 'newest' | 'oldest' | 'longest';

export interface StudySessionFilters {
  category?: string;
  subject?: string;
  chapter?: string;
  resourceType?: string;
  dateFrom?: string;
  dateTo?: string;
}

export type GoalType = 'weekly' | 'monthly';

export type GoalKind =
  | 'cat_study_hours'
  | 'placement_study_hours'
  | 'workout_count'
  | 'target_body_weight'
  | 'weight_gain_target'
  | 'chapters_completed'
  | 'custom';

export type GoalStatus = 'not_started' | 'in_progress' | 'completed' | 'missed';

export interface Goal {
  id?: number;
  name: string;
  type: GoalType;
  kind: GoalKind;
  /** @deprecated Legacy field — use `kind` instead */
  category?: string;
  target: number;
  unit: string;
  startDate: string;
  endDate: string;
  baselineValue?: number;
  manualProgress?: number;
  createdAt: number;
  updatedAt: number;
}

export interface GoalWithProgress extends Goal {
  progress: number;
  progressPercent: number;
  status: GoalStatus;
  daysRemaining: number;
  remainingTarget: number;
}

export interface ConsistencyMetrics {
  currentStreak: number;
  longestStreak: number;
  weeklyConsistencyPercent: number;
  monthlyConsistencyPercent: number;
  activeDaysCount: number;
  weeklyActiveDays: number;
  monthlyActiveDays: number;
}

export type ConsistencyArea = 'workout' | 'cat' | 'placement';

export const WEEKLY_GOAL_KINDS: GoalKind[] = [
  'cat_study_hours',
  'placement_study_hours',
  'workout_count',
  'target_body_weight',
  'chapters_completed',
  'custom',
];

export const MONTHLY_GOAL_KINDS: GoalKind[] = [
  'cat_study_hours',
  'placement_study_hours',
  'workout_count',
  'weight_gain_target',
  'chapters_completed',
  'custom',
];

export const GOAL_KIND_LABELS: Record<GoalKind, string> = {
  cat_study_hours: 'CAT Study Hours',
  placement_study_hours: 'Placement Study Hours',
  workout_count: 'Workout Count',
  target_body_weight: 'Target Body Weight',
  weight_gain_target: 'Weight Gain Target',
  chapters_completed: 'Chapters Completed',
  custom: 'Custom Goal',
};

export const GOAL_KIND_UNITS: Record<GoalKind, string> = {
  cat_study_hours: 'hours',
  placement_study_hours: 'hours',
  workout_count: 'workouts',
  target_body_weight: 'kg',
  weight_gain_target: 'kg',
  chapters_completed: 'chapters',
  custom: '',
};

export interface AppSettings {
  id?: number;
  darkMode: boolean;
  theme: 'light' | 'dark';
  restDaysCountForWorkoutConsistency: boolean;
  lastBackupDate?: string;
  createdAt: number;
  updatedAt: number;
}

// Dexie Database
export class TCLDatabase extends Dexie {
  workoutTemplates!: Table<WorkoutTemplate>;
  dailyWorkoutPlans!: Table<DailyWorkoutPlan>;
  workoutSessions!: Table<WorkoutSession>;
  bodyWeightEntries!: Table<BodyWeightEntry>;
  studySessions!: Table<StudySession>;
  studyCategories!: Table<StudyCategory>;
  studyResourceTypes!: Table<StudyResourceType>;
  goals!: Table<Goal>;
  settings!: Table<AppSettings>;

  constructor() {
    super('TCL');
    this.version(1).stores({
      workoutTemplates: '++id, name',
      dailyWorkoutPlans: '++id, date',
      workoutSessions: '++id, date',
      bodyWeightEntries: '++id, date',
      studySessions: '++id, date',
      studyCategories: '++id, name',
      goals: '++id, type, category',
      settings: '++id',
    });
    this.version(2).stores({
      workoutTemplates: '++id, name',
      dailyWorkoutPlans: '++id, date',
      workoutSessions: '++id, date',
      bodyWeightEntries: '++id, date',
      studySessions: '++id, date, category, subject, chapter, resourceType, createdAt',
      studyCategories: '++id, name',
      studyResourceTypes: '++id, name',
      goals: '++id, type, category',
      settings: '++id',
    });
    this.version(3)
      .stores({
        workoutTemplates: '++id, name',
        dailyWorkoutPlans: '++id, date',
        workoutSessions: '++id, date',
        bodyWeightEntries: '++id, date',
        studySessions: '++id, date, category, subject, chapter, resourceType, createdAt',
        studyCategories: '++id, name',
        studyResourceTypes: '++id, name',
        goals: '++id, type, kind, startDate, endDate',
        settings: '++id',
      })
      .upgrade(async (tx) => {
        const goals = await tx.table('goals').toArray();
        const today = new Date().toISOString().split('T')[0];
        for (const goal of goals) {
          if (!goal.kind) {
            const legacyCategory = goal.category || 'custom';
            const kindMap: Record<string, GoalKind> = {
              cat: 'cat_study_hours',
              placement: 'placement_study_hours',
              workout: 'workout_count',
              weight: 'target_body_weight',
            };
            await tx.table('goals').update(goal.id, {
              name: goal.name || legacyCategory,
              kind: kindMap[legacyCategory] || 'custom',
              startDate: goal.startDate || today,
              endDate: goal.endDate || today,
            });
          }
        }
      });
  }
}

// Singleton instance
export const db = new TCLDatabase();

// Initialize default data
export async function initializeDatabase() {
  const settingsCount = await db.settings.count();
  if (settingsCount === 0) {
    await db.settings.add({
      darkMode: false,
      theme: 'light',
      restDaysCountForWorkoutConsistency: false,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });
  } else {
    const settings = await db.settings.toCollection().first();
    if (settings?.id && settings.restDaysCountForWorkoutConsistency === undefined) {
      await db.settings.update(settings.id, {
        restDaysCountForWorkoutConsistency: false,
        updatedAt: Date.now(),
      });
    }
  }

  // Initialize default workout templates
  const templatesCount = await db.workoutTemplates.count();
  if (templatesCount === 0) {
    // Upper-1 Template
    await db.workoutTemplates.add({
      name: 'Upper-1',
      isDefault: true,
      exercises: [
        { id: 'u1-1', name: 'Weighted Pull-ups / Lat Pulldowns', order: 0 },
        { id: 'u1-2', name: 'Incline Dumbbell Press / Machine Press', order: 1 },
        { id: 'u1-3', name: 'Chest Supported Dumbbell / Machine Rows', order: 2 },
        { id: 'u1-4', name: 'Cable Lateral Raises / Dumbbell Lateral Raises', order: 3 },
        { id: 'u1-5', name: 'Reverse Pec Deck Flys', order: 4 },
        { id: 'u1-6', name: 'Meadows Curls / Preacher Curls', order: 5 },
        { id: 'u1-7', name: 'Single Arm Tricep Pushdown', order: 6 },
        { id: 'u1-8', name: 'Chest Supported Upper Back Rows', order: 7 },
      ],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });

    // Lower-1 Template
    await db.workoutTemplates.add({
      name: 'Lower-1',
      isDefault: true,
      exercises: [
        { id: 'l1-1', name: 'Barbell Squats / Smith Machine Squats', order: 0 },
        { id: 'l1-2', name: 'Romanian Deadlift', order: 1 },
        { id: 'l1-3', name: 'Leg Extension', order: 2 },
        { id: 'l1-4', name: 'Abductors / Adductors', order: 3 },
        { id: 'l1-5', name: 'Calf Raises', order: 4 },
        { id: 'l1-6', name: 'Hanging Raises / Bench Leg Raises', order: 5 },
      ],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });

    // Upper-2 Template
    await db.workoutTemplates.add({
      name: 'Upper-2',
      isDefault: true,
      exercises: [
        { id: 'u2-1', name: 'Shoulder Press', order: 0 },
        { id: 'u2-2', name: 'Preacher Curl / Meadows Curl', order: 1 },
        { id: 'u2-3', name: 'Meadows Hammer Curl', order: 2 },
        { id: 'u2-4', name: 'Tricep Pushdowns', order: 3 },
        { id: 'u2-5', name: 'Single Arm Extension', order: 4 },
        { id: 'u2-6', name: 'Weighted Pull-ups / Pulldowns', order: 5 },
        { id: 'u2-7', name: 'Pec Deck Fly', order: 6 },
        { id: 'u2-8', name: 'Reverse Pec', order: 7 },
        { id: 'u2-9', name: 'Cable Lateral Raise', order: 8 },
        { id: 'u2-10', name: 'Cable Flies (Low to High)', order: 9 },
        {
          id: 'u2-11',
          name: 'Chest Supported Incline Rows (Upper Back Focused)',
          order: 10,
        },
        {
          id: 'u2-12',
          name: 'Chest Supported Incline Rows (Lower Back Focused)',
          order: 11,
        },
      ],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });

    // Lower-2 Template
    await db.workoutTemplates.add({
      name: 'Lower-2',
      isDefault: true,
      exercises: [
        { id: 'l2-1', name: 'Leg Curls', order: 0 },
        { id: 'l2-2', name: 'Squats or Leg Press', order: 1 },
        { id: 'l2-3', name: 'Leg Extension', order: 2 },
        { id: 'l2-4', name: 'Hyper Extension', order: 3 },
        { id: 'l2-5', name: 'Calf Raises', order: 4 },
        { id: 'l2-6', name: 'Oblique Crunches', order: 5 },
        { id: 'l2-7', name: 'Hanging Leg Raises', order: 6 },
      ],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });
  }

  const catCategoryExists = await db.studyCategories.where('name').equals('CAT').first();
  if (!catCategoryExists) {
    await db.studyCategories.add({
      name: 'CAT',
      subjects: [
        {
          id: 'quants',
          name: 'Quants',
          chapters: [],
        },
        {
          id: 'varc',
          name: 'VARC',
          chapters: [],
        },
        {
          id: 'lrdi',
          name: 'LRDI',
          chapters: [],
        },
      ],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });
  }

  const placementCategoryExists = await db.studyCategories.where('name').equals('Placement').first();
  if (!placementCategoryExists) {
    await db.studyCategories.add({
      name: 'Placement',
      subjects: [
        {
          id: 'java',
          name: 'Java',
          chapters: [],
        },
      ],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });
  }

  const resourceTypesCount = await db.studyResourceTypes.count();
  if (resourceTypesCount === 0) {
    for (const name of DEFAULT_STUDY_RESOURCE_TYPES) {
      await db.studyResourceTypes.add({
        name,
        isDefault: true,
        createdAt: Date.now(),
      });
    }
  }
}
