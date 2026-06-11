'use client';

import { useEffect, useState } from 'react';
import { Navigation } from '@/app/components/Navigation';
import { DatePicker } from '@/app/components/DatePicker';
import { StudySessionForm } from '@/app/components/StudySessionForm';
import { StudySessionHistory } from '@/app/components/StudySessionHistory';
import { StudyHierarchyManager } from '@/app/components/StudyHierarchyManager';
import { ResourceTypeManager } from '@/app/components/ResourceTypeManager';
import { useAppStore } from '@/lib/store/appStore';
import { useStudyStore } from '@/lib/store/studyStore';
import { Book } from 'lucide-react';
import clsx from 'clsx';

type StudyTab = 'log' | 'history' | 'manage';

export default function StudyPage() {
  const selectedDate = useAppStore((state) => state.selectedDate);
  const loadCategories = useStudyStore((state) => state.loadCategories);
  const loadResourceTypes = useStudyStore((state) => state.loadResourceTypes);
  const loadStudySessions = useStudyStore((state) => state.loadStudySessions);

  const [activeTab, setActiveTab] = useState<StudyTab>('log');
  const [todaySessionCount, setTodaySessionCount] = useState(0);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    const init = async () => {
      await loadCategories();
      await loadResourceTypes();
    };
    init();
  }, [loadCategories, loadResourceTypes]);

  useEffect(() => {
    const loadCount = async () => {
      const sessions = await loadStudySessions(selectedDate);
      setTodaySessionCount(sessions.length);
    };
    loadCount();
  }, [selectedDate, loadStudySessions, refreshKey]);

  const handleSessionSaved = () => {
    setRefreshKey((k) => k + 1);
  };

  const tabs: { id: StudyTab; label: string }[] = [
    { id: 'log', label: 'Log' },
    { id: 'history', label: 'History' },
    { id: 'manage', label: 'Manage' },
  ];

  return (
    <div className="flex flex-col h-screen bg-white dark:bg-gray-900">
      <DatePicker />

      <div className="flex-1 overflow-y-auto pb-20 px-4">
        <div className="max-w-2xl mx-auto py-6">
          <div className="mb-6 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Book className="w-8 h-8 text-purple-600 dark:text-purple-400" />
              <div>
                <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Study</h1>
                {activeTab === 'log' && todaySessionCount > 0 && (
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    {todaySessionCount} session{todaySessionCount !== 1 ? 's' : ''} logged today
                  </p>
                )}
              </div>
            </div>
          </div>

          <div className="flex gap-1 mb-6 bg-gray-100 dark:bg-gray-800 rounded-lg p-1">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={clsx(
                  'flex-1 py-2 text-sm font-medium rounded-md transition-colors',
                  activeTab === tab.id
                    ? 'bg-purple-600 text-white'
                    : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {activeTab === 'log' && (
            <>
              <StudySessionForm date={selectedDate} onSaved={handleSessionSaved} />
              <StudySessionHistory
                key={`log-${selectedDate}-${refreshKey}`}
                defaultDate={selectedDate}
                showDateFilter={false}
              />
            </>
          )}

          {activeTab === 'history' && (
            <StudySessionHistory key={`history-${refreshKey}`} showDateFilter />
          )}

          {activeTab === 'manage' && (
            <>
              <ResourceTypeManager />
              <StudyHierarchyManager />
            </>
          )}
        </div>
      </div>

      <Navigation />
    </div>
  );
}
