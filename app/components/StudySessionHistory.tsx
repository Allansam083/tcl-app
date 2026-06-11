'use client';

import { useEffect, useState, useCallback } from 'react';
import { History, Pencil, Trash2, Filter } from 'lucide-react';
import { useStudyStore } from '@/lib/store/studyStore';
import { type StudySession, type StudySessionFilters, type StudySessionSort } from '@/lib/db';
import { getFormattedDate } from '@/lib/utils';
import { StudySessionForm } from '@/app/components/StudySessionForm';
import clsx from 'clsx';

interface StudySessionHistoryProps {
  defaultDate?: string;
  showDateFilter?: boolean;
}

export function StudySessionHistory({ defaultDate, showDateFilter = true }: StudySessionHistoryProps) {
  const categories = useStudyStore((state) => state.categories);
  const resourceTypes = useStudyStore((state) => state.resourceTypes);
  const loadFilteredStudySessions = useStudyStore((state) => state.loadFilteredStudySessions);
  const deleteStudySession = useStudyStore((state) => state.deleteStudySession);

  const [sessions, setSessions] = useState<StudySession[]>([]);
  const [filters, setFilters] = useState<StudySessionFilters>({
    dateFrom: defaultDate,
    dateTo: defaultDate,
  });
  const [sort, setSort] = useState<StudySessionSort>('newest');
  const [showFilters, setShowFilters] = useState(false);
  const [editingSession, setEditingSession] = useState<StudySession | null>(null);

  const allSubjects = categories.flatMap((cat) =>
    cat.subjects.map((sub) => ({ category: cat.name, subject: sub.name }))
  );
  const allChapters = categories.flatMap((cat) =>
    cat.subjects.flatMap((sub) =>
      sub.chapters.map((ch) => ({
        category: cat.name,
        subject: sub.name,
        chapter: ch.name,
      }))
    )
  );

  const filteredSubjects = filters.category
    ? allSubjects.filter((s) => s.category === filters.category)
    : allSubjects;
  const filteredChapters = allChapters.filter((ch) => {
    if (filters.category && ch.category !== filters.category) return false;
    if (filters.subject && ch.subject !== filters.subject) return false;
    return true;
  });

  const loadSessions = useCallback(async () => {
    const activeFilters: StudySessionFilters = {};
    if (filters.category) activeFilters.category = filters.category;
    if (filters.subject) activeFilters.subject = filters.subject;
    if (filters.chapter) activeFilters.chapter = filters.chapter;
    if (filters.resourceType) activeFilters.resourceType = filters.resourceType;
    if (filters.dateFrom) activeFilters.dateFrom = filters.dateFrom;
    if (filters.dateTo) activeFilters.dateTo = filters.dateTo;

    const data = await loadFilteredStudySessions(activeFilters, sort);
    setSessions(data);
  }, [filters, sort, loadFilteredStudySessions]);

  useEffect(() => {
    loadSessions();
  }, [loadSessions]);

  const handleDelete = async (session: StudySession) => {
    if (!session.id) return;
    if (!confirm('Delete this study session?')) return;
    await deleteStudySession(session.id);
    await loadSessions();
  };

  const formatDuration = (session: StudySession) => {
    const parts: string[] = [];
    if (session.hoursStudied > 0) parts.push(`${session.hoursStudied}h`);
    if (session.minutesStudied > 0) parts.push(`${session.minutesStudied}m`);
    return parts.join(' ') || '0m';
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg border border-purple-200 dark:border-purple-700 p-4">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <History className="w-5 h-5 text-purple-600 dark:text-purple-400" />
          <h3 className="font-semibold text-gray-900 dark:text-white">Session History</h3>
          <span className="text-sm text-gray-500 dark:text-gray-400">({sessions.length})</span>
        </div>
        <button
          onClick={() => setShowFilters(!showFilters)}
          className={clsx(
            'flex items-center gap-1 text-sm px-3 py-1 rounded-lg transition-colors',
            showFilters
              ? 'bg-purple-600 text-white'
              : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
          )}
        >
          <Filter className="w-4 h-4" />
          Filters
        </button>
      </div>

      {showFilters && (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-4 p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
          <div>
            <label className="text-xs text-gray-500 dark:text-gray-400">Category</label>
            <select
              value={filters.category || ''}
              onChange={(e) =>
                setFilters((f) => ({
                  ...f,
                  category: e.target.value || undefined,
                  subject: undefined,
                  chapter: undefined,
                }))
              }
              className="w-full px-2 py-1 text-sm border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded"
            >
              <option value="">All</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.name}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs text-gray-500 dark:text-gray-400">Subject</label>
            <select
              value={filters.subject || ''}
              onChange={(e) =>
                setFilters((f) => ({
                  ...f,
                  subject: e.target.value || undefined,
                  chapter: undefined,
                }))
              }
              className="w-full px-2 py-1 text-sm border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded"
            >
              <option value="">All</option>
              {filteredSubjects.map((s) => (
                <option key={`${s.category}-${s.subject}`} value={s.subject}>
                  {s.subject}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs text-gray-500 dark:text-gray-400">Chapter</label>
            <select
              value={filters.chapter || ''}
              onChange={(e) =>
                setFilters((f) => ({ ...f, chapter: e.target.value || undefined }))
              }
              className="w-full px-2 py-1 text-sm border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded"
            >
              <option value="">All</option>
              {filteredChapters.map((ch) => (
                <option key={`${ch.category}-${ch.subject}-${ch.chapter}`} value={ch.chapter}>
                  {ch.chapter}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs text-gray-500 dark:text-gray-400">Resource Type</label>
            <select
              value={filters.resourceType || ''}
              onChange={(e) =>
                setFilters((f) => ({ ...f, resourceType: e.target.value || undefined }))
              }
              className="w-full px-2 py-1 text-sm border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded"
            >
              <option value="">All</option>
              {resourceTypes.map((type) => (
                <option key={type.id} value={type.name}>
                  {type.name}
                </option>
              ))}
            </select>
          </div>
          {showDateFilter && (
            <>
              <div>
                <label className="text-xs text-gray-500 dark:text-gray-400">From</label>
                <input
                  type="date"
                  value={filters.dateFrom || ''}
                  onChange={(e) =>
                    setFilters((f) => ({ ...f, dateFrom: e.target.value || undefined }))
                  }
                  className="w-full px-2 py-1 text-sm border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded"
                />
              </div>
              <div>
                <label className="text-xs text-gray-500 dark:text-gray-400">To</label>
                <input
                  type="date"
                  value={filters.dateTo || ''}
                  onChange={(e) =>
                    setFilters((f) => ({ ...f, dateTo: e.target.value || undefined }))
                  }
                  className="w-full px-2 py-1 text-sm border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded"
                />
              </div>
            </>
          )}
          <div>
            <label className="text-xs text-gray-500 dark:text-gray-400">Sort</label>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as StudySessionSort)}
              className="w-full px-2 py-1 text-sm border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded"
            >
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
              <option value="longest">Longest duration</option>
            </select>
          </div>
          <div className="col-span-2 sm:col-span-3">
            <button
              onClick={() =>
                setFilters({
                  dateFrom: defaultDate,
                  dateTo: defaultDate,
                })
              }
              className="text-xs text-purple-600 dark:text-purple-400 hover:underline"
            >
              Clear filters
            </button>
          </div>
        </div>
      )}

      {editingSession && (
        <div className="mb-4">
          <StudySessionForm
            date={editingSession.date}
            session={editingSession}
            onSaved={() => {
              setEditingSession(null);
              loadSessions();
            }}
            onCancel={() => setEditingSession(null)}
          />
        </div>
      )}

      {sessions.length === 0 ? (
        <p className="text-sm text-gray-500 dark:text-gray-400 text-center py-6">
          No study sessions found.
        </p>
      ) : (
        <div className="space-y-3">
          {sessions.map((session) => (
            <div
              key={session.id}
              className="border border-gray-200 dark:border-gray-700 rounded-lg p-3 hover:bg-gray-50 dark:hover:bg-gray-700/30 transition-colors"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1 min-w-0">
                  <div className="font-medium text-gray-900 dark:text-white truncate">
                    {session.category} → {session.subject} → {session.chapter}
                  </div>
                  <div className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                    {getFormattedDate(session.date)} · {formatDuration(session)} ·{' '}
                    {session.resourceType}
                  </div>
                  {session.notes && (
                    <p className="text-xs text-gray-500 dark:text-gray-500 mt-1 line-clamp-2">
                      {session.notes}
                    </p>
                  )}
                </div>
                <div className="flex gap-1 shrink-0">
                  <button
                    onClick={() => setEditingSession(session)}
                    className="p-1.5 text-gray-500 hover:text-purple-600 dark:hover:text-purple-400"
                    title="Edit"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(session)}
                    className="p-1.5 text-gray-500 hover:text-red-600 dark:hover:text-red-400"
                    title="Delete"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
