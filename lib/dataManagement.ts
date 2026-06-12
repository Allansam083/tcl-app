import { db, initializeDatabase } from './db';

export async function clearWorkoutLogs(): Promise<void> {
  await db.workoutSessions.clear();
  await db.dailyWorkoutPlans.clear();
}

export async function clearWeightHistory(): Promise<void> {
  await db.bodyWeightEntries.clear();
}

export async function clearStudySessions(): Promise<void> {
  await db.studySessions.clear();
}

export async function clearGoals(): Promise<void> {
  await db.goals.clear();
}

export async function clearAllUserData(): Promise<void> {
  // Delete tracking data while preserving setup
  await db.workoutSessions.clear();
  await db.dailyWorkoutPlans.clear();
  await db.bodyWeightEntries.clear();
  await db.studySessions.clear();
  await db.goals.clear();
  // Preserve: workoutTemplates, studyCategories, studyResourceTypes, settings
}

export async function factoryReset(): Promise<void> {
  // Delete everything
  await db.workoutTemplates.clear();
  await db.dailyWorkoutPlans.clear();
  await db.workoutSessions.clear();
  await db.bodyWeightEntries.clear();
  await db.studySessions.clear();
  await db.studyCategories.clear();
  await db.studyResourceTypes.clear();
  await db.goals.clear();
  await db.settings.clear();

  // Recreate default state
  await initializeDatabase();
}
