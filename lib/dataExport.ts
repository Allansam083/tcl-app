import { db } from './db';

export interface ExportData {
  version: string;
  exportTimestamp: string;
  appVersion: string;
  data: {
    workoutTemplates: any[];
    dailyWorkoutPlans: any[];
    workoutSessions: any[];
    bodyWeightEntries: any[];
    studySessions: any[];
    studyCategories: any[];
    studyResourceTypes: any[];
    goals: any[];
    settings: any[];
  };
}

export async function exportAllData(): Promise<ExportData> {
  const [
    workoutTemplates,
    dailyWorkoutPlans,
    workoutSessions,
    bodyWeightEntries,
    studySessions,
    studyCategories,
    studyResourceTypes,
    goals,
    settings,
  ] = await Promise.all([
    db.workoutTemplates.toArray(),
    db.dailyWorkoutPlans.toArray(),
    db.workoutSessions.toArray(),
    db.bodyWeightEntries.toArray(),
    db.studySessions.toArray(),
    db.studyCategories.toArray(),
    db.studyResourceTypes.toArray(),
    db.goals.toArray(),
    db.settings.toArray(),
  ]);

  return {
    version: '1.0',
    exportTimestamp: new Date().toISOString(),
    appVersion: '0.1.0',
    data: {
      workoutTemplates,
      dailyWorkoutPlans,
      workoutSessions,
      bodyWeightEntries,
      studySessions,
      studyCategories,
      studyResourceTypes,
      goals,
      settings,
    },
  };
}

export function downloadExportData(exportData: ExportData): void {
  const dataStr = JSON.stringify(exportData, null, 2);
  const dataBlob = new Blob([dataStr], { type: 'application/json' });
  const url = URL.createObjectURL(dataBlob);
  const link = document.createElement('a');
  link.href = url;
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  link.download = `tcl-backup-${timestamp}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function validateImportData(data: any): { valid: boolean; error?: string } {
  if (!data || typeof data !== 'object') {
    return { valid: false, error: 'Invalid data format' };
  }

  if (!data.version || !data.exportTimestamp || !data.appVersion) {
    return { valid: false, error: 'Missing required metadata fields' };
  }

  if (!data.data || typeof data.data !== 'object') {
    return { valid: false, error: 'Missing data section' };
  }

  const requiredFields = [
    'workoutTemplates',
    'dailyWorkoutPlans',
    'workoutSessions',
    'bodyWeightEntries',
    'studySessions',
    'studyCategories',
    'studyResourceTypes',
    'goals',
    'settings',
  ];

  for (const field of requiredFields) {
    if (!Array.isArray(data.data[field])) {
      return { valid: false, error: `Missing or invalid ${field}` };
    }
  }

  return { valid: true };
}

export interface ImportSummary {
  workoutTemplates: number;
  dailyWorkoutPlans: number;
  workoutSessions: number;
  bodyWeightEntries: number;
  studySessions: number;
  studyCategories: number;
  studyResourceTypes: number;
  goals: number;
  settings: number;
  total: number;
}

export function getImportSummary(data: ExportData): ImportSummary {
  const d = data.data;
  return {
    workoutTemplates: d.workoutTemplates.length,
    dailyWorkoutPlans: d.dailyWorkoutPlans.length,
    workoutSessions: d.workoutSessions.length,
    bodyWeightEntries: d.bodyWeightEntries.length,
    studySessions: d.studySessions.length,
    studyCategories: d.studyCategories.length,
    studyResourceTypes: d.studyResourceTypes.length,
    goals: d.goals.length,
    settings: d.settings.length,
    total:
      d.workoutTemplates.length +
      d.dailyWorkoutPlans.length +
      d.workoutSessions.length +
      d.bodyWeightEntries.length +
      d.studySessions.length +
      d.studyCategories.length +
      d.studyResourceTypes.length +
      d.goals.length +
      d.settings.length,
  };
}

export async function importDataMerge(data: ExportData): Promise<void> {
  const d = data.data;

  // Import each table, adding new records without deleting existing ones
  await db.transaction('rw', db.tables, async () => {
    for (const template of d.workoutTemplates) {
      const existing = await db.workoutTemplates.where('name').equals(template.name).first();
      if (!existing) {
        await db.workoutTemplates.add({ ...template, id: undefined });
      }
    }

    for (const plan of d.dailyWorkoutPlans) {
      const existing = await db.dailyWorkoutPlans.where('date').equals(plan.date).first();
      if (!existing) {
        await db.dailyWorkoutPlans.add({ ...plan, id: undefined });
      }
    }

    for (const session of d.workoutSessions) {
      const existing = await db.workoutSessions.where('date').equals(session.date).first();
      if (!existing) {
        await db.workoutSessions.add({ ...session, id: undefined });
      }
    }

    for (const entry of d.bodyWeightEntries) {
      const existing = await db.bodyWeightEntries.where('date').equals(entry.date).first();
      if (!existing) {
        await db.bodyWeightEntries.add({ ...entry, id: undefined });
      }
    }

    for (const session of d.studySessions) {
      await db.studySessions.add({ ...session, id: undefined });
    }

    for (const category of d.studyCategories) {
      const existing = await db.studyCategories.where('name').equals(category.name).first();
      if (!existing) {
        await db.studyCategories.add({ ...category, id: undefined });
      }
    }

    for (const resourceType of d.studyResourceTypes) {
      const existing = await db.studyResourceTypes.where('name').equals(resourceType.name).first();
      if (!existing) {
        await db.studyResourceTypes.add({ ...resourceType, id: undefined });
      }
    }

    for (const goal of d.goals) {
      await db.goals.add({ ...goal, id: undefined });
    }

    // Only import settings if they don't exist
    const settingsCount = await db.settings.count();
    if (settingsCount === 0 && d.settings.length > 0) {
      await db.settings.add({ ...d.settings[0], id: undefined });
    }
  });
}

export async function importDataReplace(data: ExportData): Promise<void> {
  const d = data.data;

  // Clear all existing data
  await db.transaction('rw', db.tables, async () => {
    await db.workoutTemplates.clear();
    await db.dailyWorkoutPlans.clear();
    await db.workoutSessions.clear();
    await db.bodyWeightEntries.clear();
    await db.studySessions.clear();
    await db.studyCategories.clear();
    await db.studyResourceTypes.clear();
    await db.goals.clear();
    await db.settings.clear();

    // Import all data
    for (const template of d.workoutTemplates) {
      await db.workoutTemplates.add({ ...template, id: undefined });
    }
    for (const plan of d.dailyWorkoutPlans) {
      await db.dailyWorkoutPlans.add({ ...plan, id: undefined });
    }
    for (const session of d.workoutSessions) {
      await db.workoutSessions.add({ ...session, id: undefined });
    }
    for (const entry of d.bodyWeightEntries) {
      await db.bodyWeightEntries.add({ ...entry, id: undefined });
    }
    for (const session of d.studySessions) {
      await db.studySessions.add({ ...session, id: undefined });
    }
    for (const category of d.studyCategories) {
      await db.studyCategories.add({ ...category, id: undefined });
    }
    for (const resourceType of d.studyResourceTypes) {
      await db.studyResourceTypes.add({ ...resourceType, id: undefined });
    }
    for (const goal of d.goals) {
      await db.goals.add({ ...goal, id: undefined });
    }
    if (d.settings.length > 0) {
      await db.settings.add({ ...d.settings[0], id: undefined });
    }
  });
}
