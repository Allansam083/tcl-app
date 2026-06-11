import { create } from 'zustand';
import {
  db,
  type StudySession,
  type StudyCategory,
  type StudyResourceType,
  type ChapterImportSummary,
  type ChapterProgress,
  type StudySessionFilters,
  type StudySessionSort,
} from '@/lib/db';

function sessionDurationMinutes(session: StudySession): number {
  return session.hoursStudied * 60 + session.minutesStudied;
}

function sortSessions(sessions: StudySession[], sort: StudySessionSort): StudySession[] {
  const sorted = [...sessions];
  switch (sort) {
    case 'oldest':
      return sorted.sort((a, b) => a.createdAt - b.createdAt);
    case 'longest':
      return sorted.sort((a, b) => sessionDurationMinutes(b) - sessionDurationMinutes(a));
    case 'newest':
    default:
      return sorted.sort((a, b) => b.createdAt - a.createdAt);
  }
}

function filterSessions(sessions: StudySession[], filters: StudySessionFilters): StudySession[] {
  return sessions.filter((session) => {
    if (filters.category && session.category !== filters.category) return false;
    if (filters.subject && session.subject !== filters.subject) return false;
    if (filters.chapter && session.chapter !== filters.chapter) return false;
    if (filters.resourceType && session.resourceType !== filters.resourceType) return false;
    if (filters.dateFrom && session.date < filters.dateFrom) return false;
    if (filters.dateTo && session.date > filters.dateTo) return false;
    return true;
  });
}

interface StudyState {
  categories: StudyCategory[];
  resourceTypes: StudyResourceType[];
  loadCategories: () => Promise<void>;
  loadResourceTypes: () => Promise<void>;

  addCategory: (name: string) => Promise<void>;
  updateCategory: (categoryId: number, name: string) => Promise<void>;
  deleteCategory: (categoryId: number) => Promise<void>;

  addSubject: (categoryId: number, subjectName: string) => Promise<void>;
  updateSubject: (categoryId: number, subjectId: string, name: string) => Promise<void>;
  deleteSubject: (categoryId: number, subjectId: string) => Promise<void>;

  addChapter: (categoryId: number, subjectId: string, chapterName: string) => Promise<void>;
  updateChapter: (
    categoryId: number,
    subjectId: string,
    chapterId: string,
    name: string
  ) => Promise<void>;
  deleteChapter: (categoryId: number, subjectId: string, chapterId: string) => Promise<void>;
  importChapters: (
    categoryId: number,
    subjectId: string,
    chapterNames: string[]
  ) => Promise<ChapterImportSummary>;

  addResourceType: (name: string) => Promise<void>;
  deleteResourceType: (id: number) => Promise<void>;

  saveStudySession: (session: StudySession) => Promise<void>;
  deleteStudySession: (id: number) => Promise<void>;
  loadStudySessions: (date: string) => Promise<StudySession[]>;
  loadFilteredStudySessions: (
    filters: StudySessionFilters,
    sort: StudySessionSort
  ) => Promise<StudySession[]>;

  getChapterProgress: (
    category: string,
    subject: string,
    chapter: string
  ) => Promise<ChapterProgress>;
}

export const useStudyStore = create<StudyState>((set, get) => ({
  categories: [],
  resourceTypes: [],

  loadCategories: async () => {
    const categories = await db.studyCategories.toArray();
    set({ categories });
  },

  loadResourceTypes: async () => {
    const resourceTypes = await db.studyResourceTypes.orderBy('name').toArray();
    set({ resourceTypes });
  },

  addCategory: async (name: string) => {
    await db.studyCategories.add({
      name,
      subjects: [],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });
    await get().loadCategories();
  },

  updateCategory: async (categoryId: number, name: string) => {
    await db.studyCategories.update(categoryId, {
      name,
      updatedAt: Date.now(),
    });
    await get().loadCategories();
  },

  deleteCategory: async (categoryId: number) => {
    await db.studyCategories.delete(categoryId);
    await get().loadCategories();
  },

  addSubject: async (categoryId: number, subjectName: string) => {
    const category = await db.studyCategories.get(categoryId);
    if (!category) return;

    const newSubject = {
      id: `${categoryId}-${Date.now()}`,
      name: subjectName,
      chapters: [],
    };

    await db.studyCategories.update(categoryId, {
      subjects: [...(category.subjects || []), newSubject],
      updatedAt: Date.now(),
    });
    await get().loadCategories();
  },

  updateSubject: async (categoryId: number, subjectId: string, name: string) => {
    const category = await db.studyCategories.get(categoryId);
    if (!category) return;

    const updatedSubjects = category.subjects.map((subject) =>
      subject.id === subjectId ? { ...subject, name } : subject
    );

    await db.studyCategories.update(categoryId, {
      subjects: updatedSubjects,
      updatedAt: Date.now(),
    });
    await get().loadCategories();
  },

  deleteSubject: async (categoryId: number, subjectId: string) => {
    const category = await db.studyCategories.get(categoryId);
    if (!category) return;

    const updatedSubjects = category.subjects.filter((subject) => subject.id !== subjectId);
    await db.studyCategories.update(categoryId, {
      subjects: updatedSubjects,
      updatedAt: Date.now(),
    });
    await get().loadCategories();
  },

  addChapter: async (categoryId: number, subjectId: string, chapterName: string) => {
    const category = await db.studyCategories.get(categoryId);
    if (!category) return;

    const updatedSubjects = category.subjects.map((subject) => {
      if (subject.id === subjectId) {
        return {
          ...subject,
          chapters: [
            ...subject.chapters,
            {
              id: `${subjectId}-${Date.now()}`,
              name: chapterName,
            },
          ],
        };
      }
      return subject;
    });

    await db.studyCategories.update(categoryId, {
      subjects: updatedSubjects,
      updatedAt: Date.now(),
    });
    await get().loadCategories();
  },

  updateChapter: async (
    categoryId: number,
    subjectId: string,
    chapterId: string,
    name: string
  ) => {
    const category = await db.studyCategories.get(categoryId);
    if (!category) return;

    const updatedSubjects = category.subjects.map((subject) => {
      if (subject.id === subjectId) {
        return {
          ...subject,
          chapters: subject.chapters.map((ch) =>
            ch.id === chapterId ? { ...ch, name } : ch
          ),
        };
      }
      return subject;
    });

    await db.studyCategories.update(categoryId, {
      subjects: updatedSubjects,
      updatedAt: Date.now(),
    });
    await get().loadCategories();
  },

  deleteChapter: async (categoryId: number, subjectId: string, chapterId: string) => {
    const category = await db.studyCategories.get(categoryId);
    if (!category) return;

    const updatedSubjects = category.subjects.map((subject) => {
      if (subject.id === subjectId) {
        return {
          ...subject,
          chapters: subject.chapters.filter((ch) => ch.id !== chapterId),
        };
      }
      return subject;
    });

    await db.studyCategories.update(categoryId, {
      subjects: updatedSubjects,
      updatedAt: Date.now(),
    });
    await get().loadCategories();
  },

  importChapters: async (categoryId: number, subjectId: string, chapterNames: string[]) => {
    const category = await db.studyCategories.get(categoryId);
    if (!category) {
      return { imported: 0, duplicates: 0, total: chapterNames.length };
    }

    const subject = category.subjects.find((s) => s.id === subjectId);
    if (!subject) {
      return { imported: 0, duplicates: 0, total: chapterNames.length };
    }

    const existingNames = new Set(subject.chapters.map((ch) => ch.name.toLowerCase()));
    const seenInBatch = new Set<string>();
    const newChapters: { id: string; name: string }[] = [];
    let duplicates = 0;

    for (const rawName of chapterNames) {
      const name = rawName.trim();
      if (!name) continue;

      const key = name.toLowerCase();
      if (existingNames.has(key) || seenInBatch.has(key)) {
        duplicates++;
        continue;
      }

      seenInBatch.add(key);
      existingNames.add(key);
      newChapters.push({
        id: `${subjectId}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        name,
      });
    }

    if (newChapters.length > 0) {
      const updatedSubjects = category.subjects.map((s) => {
        if (s.id === subjectId) {
          return { ...s, chapters: [...s.chapters, ...newChapters] };
        }
        return s;
      });

      await db.studyCategories.update(categoryId, {
        subjects: updatedSubjects,
        updatedAt: Date.now(),
      });
      await get().loadCategories();
    }

    const total = chapterNames.filter((n) => n.trim()).length;
    return { imported: newChapters.length, duplicates, total };
  },

  addResourceType: async (name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;

    const existing = await db.studyResourceTypes.where('name').equals(trimmed).first();
    if (existing) return;

    await db.studyResourceTypes.add({
      name: trimmed,
      isDefault: false,
      createdAt: Date.now(),
    });
    await get().loadResourceTypes();
  },

  deleteResourceType: async (id: number) => {
    const resourceType = await db.studyResourceTypes.get(id);
    if (!resourceType || resourceType.isDefault) return;

    await db.studyResourceTypes.delete(id);
    await get().loadResourceTypes();
  },

  saveStudySession: async (session: StudySession) => {
    if (session.id) {
      await db.studySessions.update(session.id, {
        ...session,
        updatedAt: Date.now(),
      });
    } else {
      await db.studySessions.add({
        ...session,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      });
    }
  },

  deleteStudySession: async (id: number) => {
    await db.studySessions.delete(id);
  },

  loadStudySessions: async (date: string) => {
    const sessions = await db.studySessions.where('date').equals(date).toArray();
    return sortSessions(sessions, 'newest');
  },

  loadFilteredStudySessions: async (filters: StudySessionFilters, sort: StudySessionSort) => {
    const sessions = await db.studySessions.toArray();
    const filtered = filterSessions(sessions, filters);
    return sortSessions(filtered, sort);
  },

  getChapterProgress: async (category: string, subject: string, chapter: string) => {
    const allSessions = await db.studySessions.toArray();
    const fallbackSessions = allSessions.filter(
      (s) => s.category === category && s.subject === subject && s.chapter === chapter
    );

    const totalMinutes = fallbackSessions.reduce(
      (sum, s) => sum + s.hoursStudied * 60 + s.minutesStudied,
      0
    );

    const dates = fallbackSessions.map((s) => s.date).sort();
    const resourceMap = new Map<string, { hours: number; sessions: number }>();

    for (const session of fallbackSessions) {
      const hours = session.hoursStudied + session.minutesStudied / 60;
      const existing = resourceMap.get(session.resourceType) || { hours: 0, sessions: 0 };
      resourceMap.set(session.resourceType, {
        hours: existing.hours + hours,
        sessions: existing.sessions + 1,
      });
    }

    return {
      category,
      subject,
      chapter,
      totalHours: Math.round((totalMinutes / 60) * 100) / 100,
      totalSessions: fallbackSessions.length,
      firstStudiedDate: dates[0] || null,
      lastStudiedDate: dates[dates.length - 1] || null,
      resourceBreakdown: Array.from(resourceMap.entries())
        .map(([resourceType, data]) => ({
          resourceType,
          hours: Math.round(data.hours * 100) / 100,
          sessions: data.sessions,
        }))
        .sort((a, b) => b.hours - a.hours),
    };
  },
}));
