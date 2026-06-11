'use client';

import { useEffect, useState } from 'react';
import { BarChart3 } from 'lucide-react';
import { useStudyStore } from '@/lib/store/studyStore';
import { type ChapterProgress } from '@/lib/db';
import { getFormattedDate } from '@/lib/utils';

interface ChapterProgressCardProps {
  category: string;
  subject: string;
  chapter: string;
}

export function ChapterProgressCard({ category, subject, chapter }: ChapterProgressCardProps) {
  const getChapterProgress = useStudyStore((state) => state.getChapterProgress);
  const [progress, setProgress] = useState<ChapterProgress | null>(null);

  useEffect(() => {
    const load = async () => {
      const data = await getChapterProgress(category, subject, chapter);
      setProgress(data);
    };
    load();
  }, [category, subject, chapter, getChapterProgress]);

  if (!progress) return null;

  return (
    <div className="bg-purple-50 dark:bg-purple-900/30 rounded-lg border border-purple-200 dark:border-purple-700 p-4 mb-4">
      <div className="flex items-center gap-2 mb-3">
        <BarChart3 className="w-5 h-5 text-purple-600 dark:text-purple-400" />
        <h4 className="font-semibold text-gray-900 dark:text-white">Chapter Progress</h4>
      </div>
      <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
        {category} → {subject} → {chapter}
      </p>

      <div className="grid grid-cols-2 gap-3 mb-4">
        <div className="bg-white dark:bg-gray-800 rounded-lg p-3 border border-purple-100 dark:border-purple-800">
          <div className="text-xs text-gray-500 dark:text-gray-400">Total Hours</div>
          <div className="text-lg font-bold text-gray-900 dark:text-white">{progress.totalHours}h</div>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-lg p-3 border border-purple-100 dark:border-purple-800">
          <div className="text-xs text-gray-500 dark:text-gray-400">Sessions</div>
          <div className="text-lg font-bold text-gray-900 dark:text-white">{progress.totalSessions}</div>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-lg p-3 border border-purple-100 dark:border-purple-800">
          <div className="text-xs text-gray-500 dark:text-gray-400">First Studied</div>
          <div className="text-sm font-medium text-gray-900 dark:text-white">
            {progress.firstStudiedDate ? getFormattedDate(progress.firstStudiedDate) : '—'}
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-lg p-3 border border-purple-100 dark:border-purple-800">
          <div className="text-xs text-gray-500 dark:text-gray-400">Last Studied</div>
          <div className="text-sm font-medium text-gray-900 dark:text-white">
            {progress.lastStudiedDate ? getFormattedDate(progress.lastStudiedDate) : '—'}
          </div>
        </div>
      </div>

      {progress.resourceBreakdown.length > 0 && (
        <div>
          <h5 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Resource Breakdown
          </h5>
          <div className="space-y-2">
            {progress.resourceBreakdown.map((item) => (
              <div
                key={item.resourceType}
                className="flex justify-between items-center text-sm bg-white dark:bg-gray-800 rounded px-3 py-2 border border-purple-100 dark:border-purple-800"
              >
                <span className="text-gray-900 dark:text-white">{item.resourceType}</span>
                <span className="text-gray-600 dark:text-gray-400">
                  {item.hours}h · {item.sessions} session{item.sessions !== 1 ? 's' : ''}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {progress.totalSessions === 0 && (
        <p className="text-sm text-gray-500 dark:text-gray-400">No study sessions recorded yet.</p>
      )}
    </div>
  );
}
