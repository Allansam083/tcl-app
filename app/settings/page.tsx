'use client';

import { useState } from 'react';
import { Navigation } from '@/app/components/Navigation';
import { Settings, Moon, Sun, Info, Download, Upload, Trash2, AlertTriangle, CheckCircle, X } from 'lucide-react';
import { useAppStore } from '@/lib/store/appStore';
import { db } from '@/lib/db';
import { exportAllData, downloadExportData, validateImportData, getImportSummary, importDataMerge, importDataReplace, type ExportData } from '@/lib/dataExport';
import { clearWorkoutLogs, clearWeightHistory, clearStudySessions, clearGoals, clearAllUserData, factoryReset } from '@/lib/dataManagement';
import { useStudyStore } from '@/lib/store/studyStore';
import { useWorkoutStore } from '@/lib/store/workoutStore';
import { useGoalStore } from '@/lib/store/goalStore';
import clsx from 'clsx';

type SettingsTab = 'appearance' | 'app' | 'data' | 'management';

export default function SettingsPage() {
  const darkMode = useAppStore((state) => state.darkMode);
  const theme = useAppStore((state) => state.theme);
  const setDarkMode = useAppStore((state) => state.setDarkMode);
  const setTheme = useAppStore((state) => state.setTheme);
  
  const loadCategories = useStudyStore((state) => state.loadCategories);
  const loadResourceTypes = useStudyStore((state) => state.loadResourceTypes);
  const loadTemplates = useWorkoutStore((state) => state.loadTemplates);
  const loadGoals = useGoalStore((state) => state.loadGoals);

  const [activeTab, setActiveTab] = useState<SettingsTab>('appearance');
  const [showAppInfo, setShowAppInfo] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [importing, setImporting] = useState(false);
  const [importPreview, setImportPreview] = useState<ExportData | null>(null);
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge');
  const [importError, setImportError] = useState<string | null>(null);
  const [clearConfirm, setClearConfirm] = useState<string | null>(null);
  const [factoryConfirm, setFactoryConfirm] = useState(false);
  const [factorySecondConfirm, setFactorySecondConfirm] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const handleThemeToggle = async () => {
    const newDarkMode = !darkMode;
    const newTheme = newDarkMode ? 'dark' : 'light';
    setDarkMode(newDarkMode);
    setTheme(newTheme);

    // Persist to database
    const settings = await db.settings.toCollection().first();
    if (settings?.id) {
      await db.settings.update(settings.id, {
        darkMode: newDarkMode,
        theme: newTheme,
        updatedAt: Date.now(),
      });
    }
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      const data = await exportAllData();
      downloadExportData(data);
      setSuccessMessage('Data exported successfully');
      setTimeout(() => setSuccessMessage(null), 3000);
    } catch (error) {
      console.error('Export error:', error);
      alert('Failed to export data');
    } finally {
      setExporting(false);
    }
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const data = JSON.parse(event.target?.result as string);
        const validation = validateImportData(data);
        
        if (!validation.valid) {
          setImportError(validation.error || 'Invalid file format');
          return;
        }

        setImportError(null);
        setImportPreview(data);
      } catch (error) {
        setImportError('Failed to parse file');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleImportConfirm = async () => {
    if (!importPreview) return;

    setImporting(true);
    try {
      if (importMode === 'merge') {
        await importDataMerge(importPreview);
      } else {
        await importDataReplace(importPreview);
      }

      // Reload stores
      await loadCategories();
      await loadResourceTypes();
      await loadTemplates();
      await loadGoals();

      setImportPreview(null);
      setSuccessMessage(`Data imported successfully (${importMode} mode)`);
      setTimeout(() => setSuccessMessage(null), 3000);
    } catch (error) {
      console.error('Import error:', error);
      alert('Failed to import data');
    } finally {
      setImporting(false);
    }
  };

  const handleClearAction = async (action: string) => {
    try {
      switch (action) {
        case 'workoutLogs':
          await clearWorkoutLogs();
          break;
        case 'weightHistory':
          await clearWeightHistory();
          break;
        case 'studySessions':
          await clearStudySessions();
          break;
        case 'goals':
          await clearGoals();
          break;
        case 'allUserData':
          await clearAllUserData();
          await loadCategories();
          await loadResourceTypes();
          await loadTemplates();
          await loadGoals();
          break;
      }
      setClearConfirm(null);
      setSuccessMessage(`${action} cleared successfully`);
      setTimeout(() => setSuccessMessage(null), 3000);
    } catch (error) {
      console.error('Clear error:', error);
      alert('Failed to clear data');
    }
  };

  const handleFactoryReset = async () => {
    try {
      await factoryReset();
      await loadCategories();
      await loadResourceTypes();
      await loadTemplates();
      await loadGoals();
      setFactoryConfirm(false);
      setFactorySecondConfirm(false);
      setSuccessMessage('Factory reset completed');
      setTimeout(() => setSuccessMessage(null), 3000);
    } catch (error) {
      console.error('Factory reset error:', error);
      alert('Failed to perform factory reset');
    }
  };

  const tabs: { id: SettingsTab; label: string }[] = [
    { id: 'appearance', label: 'Appearance' },
    { id: 'app', label: 'App Info' },
    { id: 'data', label: 'Data' },
    { id: 'management', label: 'Management' },
  ];

  return (
    <div className="flex flex-col h-screen bg-white dark:bg-gray-900">
      <div className="px-4 py-3 bg-gray-50 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Settings</h1>
      </div>

      <div className="flex-1 overflow-y-auto pb-20 px-4">
        <div className="max-w-2xl mx-auto py-6">
          {/* Tabs */}
          <div className="flex gap-1 mb-6 bg-gray-100 dark:bg-gray-800 rounded-lg p-1">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={clsx(
                  'flex-1 py-2 text-sm font-medium rounded-md transition-colors',
                  activeTab === tab.id
                    ? 'bg-blue-600 text-white'
                    : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Success Message */}
          {successMessage && (
            <div className="mb-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-3 flex items-center gap-2">
              <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400" />
              <span className="text-sm text-green-800 dark:text-green-200">{successMessage}</span>
              <button onClick={() => setSuccessMessage(null)} className="ml-auto">
                <X className="w-4 h-4 text-green-600 dark:text-green-400" />
              </button>
            </div>
          )}

          {/* Appearance Tab */}
          {activeTab === 'appearance' && (
            <div className="space-y-4">
              <div className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700">
                <h3 className="font-semibold text-gray-900 dark:text-white mb-4">Theme</h3>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    {darkMode ? (
                      <Moon className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                    ) : (
                      <Sun className="w-5 h-5 text-orange-500" />
                    )}
                    <span className="text-gray-700 dark:text-gray-300">
                      {darkMode ? 'Dark Mode' : 'Light Mode'}
                    </span>
                  </div>
                  <button
                    onClick={handleThemeToggle}
                    className={clsx(
                      'relative inline-flex h-6 w-11 items-center rounded-full transition-colors',
                      darkMode ? 'bg-blue-600' : 'bg-gray-300'
                    )}
                  >
                    <span
                      className={clsx(
                        'inline-block h-4 w-4 transform rounded-full bg-white transition-transform',
                        darkMode ? 'translate-x-6' : 'translate-x-1'
                      )}
                    />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* App Info Tab */}
          {activeTab === 'app' && (
            <div className="space-y-4">
              <div className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700">
                <div className="flex items-center gap-3 mb-4">
                  <Info className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                  <h3 className="font-semibold text-gray-900 dark:text-white">About TCL</h3>
                </div>
                <div className="space-y-3">
                  <div>
                    <span className="text-sm text-gray-500 dark:text-gray-400">App Name</span>
                    <p className="font-medium text-gray-900 dark:text-white">TCL (Train, Conquer, Learn)</p>
                  </div>
                  <div>
                    <span className="text-sm text-gray-500 dark:text-gray-400">Version</span>
                    <p className="font-medium text-gray-900 dark:text-white">0.1.0</p>
                  </div>
                  <div>
                    <span className="text-sm text-gray-500 dark:text-gray-400">Description</span>
                    <p className="text-gray-700 dark:text-gray-300 text-sm">
                      Personal offline-first PWA for tracking workouts, studies, and goals
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Data Tab */}
          {activeTab === 'data' && (
            <div className="space-y-4">
              {/* Export */}
              <div className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700">
                <div className="flex items-center gap-3 mb-4">
                  <Download className="w-5 h-5 text-green-600 dark:text-green-400" />
                  <h3 className="font-semibold text-gray-900 dark:text-white">Export Data</h3>
                </div>
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                  Export all your data as a JSON backup file. Includes workouts, study sessions, goals, and settings.
                </p>
                <button
                  onClick={handleExport}
                  disabled={exporting}
                  className="w-full bg-green-600 hover:bg-green-700 disabled:bg-gray-400 text-white font-medium py-2 rounded-lg transition-colors"
                >
                  {exporting ? 'Exporting...' : 'Export All Data'}
                </button>
              </div>

              {/* Import */}
              <div className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700">
                <div className="flex items-center gap-3 mb-4">
                  <Upload className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                  <h3 className="font-semibold text-gray-900 dark:text-white">Import Data</h3>
                </div>
                
                {!importPreview ? (
                  <>
                    <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                      Import a previously exported TCL backup file. Choose between merge or replace mode.
                    </p>
                    <label className="w-full flex items-center justify-center gap-2 p-4 border-2 border-dashed border-blue-300 dark:border-blue-700 rounded-lg cursor-pointer hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors">
                      <Upload className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                      <span className="text-sm font-medium text-blue-700 dark:text-blue-300">Select backup file</span>
                      <input type="file" accept=".json" onChange={handleImportFile} className="hidden" />
                    </label>
                    {importError && (
                      <p className="mt-2 text-sm text-red-600 dark:text-red-400">{importError}</p>
                    )}
                  </>
                ) : (
                  <>
                    <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-3 border border-blue-200 dark:border-blue-800 mb-4">
                      <h4 className="font-semibold text-gray-900 dark:text-white mb-2">Import Summary</h4>
                      <div className="grid grid-cols-2 gap-2 text-xs">
                        {Object.entries(getImportSummary(importPreview)).map(([key, value]) => (
                          key !== 'total' && (
                            <div key={key} className="flex justify-between">
                              <span className="text-gray-600 dark:text-gray-400 capitalize">{key.replace(/([A-Z])/g, ' $1')}</span>
                              <span className="font-medium text-gray-900 dark:text-white">{value}</span>
                            </div>
                          )
                        ))}
                      </div>
                    </div>

                    <div className="flex gap-2 mb-4">
                      <button
                        onClick={() => setImportMode('merge')}
                        className={clsx(
                          'flex-1 py-2 text-sm font-medium rounded-lg transition-colors',
                          importMode === 'merge'
                            ? 'bg-blue-600 text-white'
                            : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
                        )}
                      >
                        Merge
                      </button>
                      <button
                        onClick={() => setImportMode('replace')}
                        className={clsx(
                          'flex-1 py-2 text-sm font-medium rounded-lg transition-colors',
                          importMode === 'replace'
                            ? 'bg-red-600 text-white'
                            : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
                        )}
                      >
                        Replace
                      </button>
                    </div>

                    <p className="text-xs text-gray-500 dark:text-gray-400 mb-4">
                      {importMode === 'merge' 
                        ? 'Merge: Add imported records without deleting existing data. Duplicates will be skipped.'
                        : 'Replace: Delete ALL current data and replace with imported data. This cannot be undone.'}
                    </p>

                    <div className="flex gap-2">
                      <button
                        onClick={handleImportConfirm}
                        disabled={importing}
                        className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white font-medium py-2 rounded-lg transition-colors"
                      >
                        {importing ? 'Importing...' : 'Confirm Import'}
                      </button>
                      <button
                        onClick={() => {
                          setImportPreview(null);
                          setImportError(null);
                        }}
                        className="px-4 bg-gray-300 dark:bg-gray-600 text-gray-900 dark:text-white font-medium py-2 rounded-lg transition-colors"
                      >
                        Cancel
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          )}

          {/* Management Tab */}
          {activeTab === 'management' && (
            <div className="space-y-4">
              <div className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700">
                <div className="flex items-center gap-3 mb-4">
                  <Trash2 className="w-5 h-5 text-red-600 dark:text-red-400" />
                  <h3 className="font-semibold text-gray-900 dark:text-white">Data Management</h3>
                </div>
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                  Clear specific types of data while preserving your setup and configurations.
                </p>

                <div className="space-y-3">
                  <button
                    onClick={() => setClearConfirm('workoutLogs')}
                    className="w-full flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg border border-gray-200 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                  >
                    <span className="text-sm text-gray-700 dark:text-gray-300">Clear Workout Logs</span>
                    <Trash2 className="w-4 h-4 text-gray-500" />
                  </button>

                  <button
                    onClick={() => setClearConfirm('weightHistory')}
                    className="w-full flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg border border-gray-200 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                  >
                    <span className="text-sm text-gray-700 dark:text-gray-300">Clear Weight History</span>
                    <Trash2 className="w-4 h-4 text-gray-500" />
                  </button>

                  <button
                    onClick={() => setClearConfirm('studySessions')}
                    className="w-full flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg border border-gray-200 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                  >
                    <span className="text-sm text-gray-700 dark:text-gray-300">Clear Study Sessions</span>
                    <Trash2 className="w-4 h-4 text-gray-500" />
                  </button>

                  <button
                    onClick={() => setClearConfirm('goals')}
                    className="w-full flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg border border-gray-200 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                  >
                    <span className="text-sm text-gray-700 dark:text-gray-300">Clear Goals</span>
                    <Trash2 className="w-4 h-4 text-gray-500" />
                  </button>

                  <button
                    onClick={() => setClearConfirm('allUserData')}
                    className="w-full flex items-center justify-between p-3 bg-orange-50 dark:bg-orange-900/20 rounded-lg border border-orange-200 dark:border-orange-800 hover:bg-orange-100 dark:hover:bg-orange-900/30 transition-colors"
                  >
                    <span className="text-sm text-orange-800 dark:text-orange-200 font-medium">Clear All User Data</span>
                    <Trash2 className="w-4 h-4 text-orange-600 dark:text-orange-400" />
                  </button>
                </div>
              </div>

              {/* Factory Reset */}
              <div className="bg-red-50 dark:bg-red-900/20 rounded-lg p-4 border border-red-200 dark:border-red-800">
                <div className="flex items-center gap-3 mb-4">
                  <AlertTriangle className="w-5 h-5 text-red-600 dark:text-red-400" />
                  <h3 className="font-semibold text-red-900 dark:text-red-100">Factory Reset</h3>
                </div>
                <p className="text-sm text-red-800 dark:text-red-200 mb-4">
                  Delete ALL data including templates, categories, and settings. This will restore the app to its default state. This action cannot be undone.
                </p>
                <button
                  onClick={() => setFactoryConfirm(true)}
                  className="w-full bg-red-600 hover:bg-red-700 text-white font-medium py-2 rounded-lg transition-colors"
                >
                  Factory Reset
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      <Navigation />

      {/* Confirmation Modal */}
      {clearConfirm && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg w-full max-w-md p-6 border border-gray-200 dark:border-gray-700">
            <div className="flex items-center gap-3 mb-4">
              <AlertTriangle className="w-6 h-6 text-orange-500" />
              <h3 className="font-semibold text-gray-900 dark:text-white">Confirm Clear Action</h3>
            </div>
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-6">
              {clearConfirm === 'workoutLogs' && 'This will delete all workout logs and exercise performance history. Workout templates will be preserved.'}
              {clearConfirm === 'weightHistory' && 'This will delete all body weight entries.'}
              {clearConfirm === 'studySessions' && 'This will delete all study sessions. Categories, subjects, and chapters will be preserved.'}
              {clearConfirm === 'goals' && 'This will delete all goals and goal progress history.'}
              {clearConfirm === 'allUserData' && 'This will delete all tracking data (workout logs, weight entries, study sessions, goals) while preserving your setup (templates, categories, subjects, chapters, resource types, settings).'}
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setClearConfirm(null)}
                className="flex-1 px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-900 dark:text-white font-medium rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => handleClearAction(clearConfirm)}
                className="flex-1 px-4 py-2 bg-red-600 hover:bg-red-700 text-white font-medium rounded-lg transition-colors"
              >
                Clear
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Factory Reset Confirmation Modal */}
      {factoryConfirm && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg w-full max-w-md p-6 border border-red-200 dark:border-red-800">
            <div className="flex items-center gap-3 mb-4">
              <AlertTriangle className="w-6 h-6 text-red-600 dark:text-red-400" />
              <h3 className="font-semibold text-red-900 dark:text-red-100">Factory Reset Warning</h3>
            </div>
            
            {!factorySecondConfirm ? (
              <>
                <p className="text-sm text-red-800 dark:text-red-200 mb-4">
                  This will delete EVERYTHING including:
                </p>
                <ul className="text-sm text-red-700 dark:text-red-300 mb-6 list-disc list-inside space-y-1">
                  <li>All workout templates and logs</li>
                  <li>All body weight entries</li>
                  <li>All categories, subjects, and chapters</li>
                  <li>All study sessions and resource types</li>
                  <li>All goals and settings</li>
                </ul>
                <p className="text-sm text-red-800 dark:text-red-200 mb-6">
                  The app will be restored to its default state with CAT and Placement categories.
                </p>
                <div className="flex gap-3">
                  <button
                    onClick={() => setFactoryConfirm(false)}
                    className="flex-1 px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-900 dark:text-white font-medium rounded-lg transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => setFactorySecondConfirm(true)}
                    className="flex-1 px-4 py-2 bg-red-600 hover:bg-red-700 text-white font-medium rounded-lg transition-colors"
                  >
                    I Understand
                  </button>
                </div>
              </>
            ) : (
              <>
                <p className="text-sm text-red-800 dark:text-red-200 mb-6">
                  This is your FINAL warning. After this action, ALL data will be permanently deleted and cannot be recovered.
                </p>
                <div className="flex gap-3">
                  <button
                    onClick={() => {
                      setFactoryConfirm(false);
                      setFactorySecondConfirm(false);
                    }}
                    className="flex-1 px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-900 dark:text-white font-medium rounded-lg transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleFactoryReset}
                    className="flex-1 px-4 py-2 bg-red-600 hover:bg-red-700 text-white font-medium rounded-lg transition-colors"
                  >
                    Permanently Delete All
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
