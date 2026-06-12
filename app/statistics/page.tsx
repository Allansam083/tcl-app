'use client';

import { useEffect, useState } from 'react';
import { Navigation } from '@/app/components/Navigation';
import {
  getWorkoutStats,
  getExerciseProgression,
  getWeightStats,
  getStudyStats,
  getGoalStats,
  getConsistencyStats,
  type ExerciseProgressPoint,
  type ChapterAnalyticItem
} from '@/lib/statistics';
import { useGoalStore } from '@/lib/store/goalStore';
import {
  Activity,
  Brain,
  Briefcase,
  Dumbbell,
  Target,
  TrendingUp,
  Scale,
  BookOpen,
  Award,
  Calendar,
  Flame,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid
} from 'recharts';
import clsx from 'clsx';

type StatsTab = 'workout' | 'study' | 'weight' | 'goals';

export default function StatisticsPage() {
  const [activeTab, setActiveTab] = useState<StatsTab>('workout');
  const [loading, setLoading] = useState(true);

  // Stats States
  const [workoutData, setWorkoutData] = useState<any>(null);
  const [selectedExercise, setSelectedExercise] = useState<string>('');
  const [exerciseProgress, setExerciseProgress] = useState<ExerciseProgressPoint[]>([]);
  const [exerciseMetric, setExerciseMetric] = useState<'weight' | 'reps_sets'>('weight');

  const [weightData, setWeightData] = useState<any>(null);
  const [studyData, setStudyData] = useState<any>(null);
  const [goalData, setGoalData] = useState<any>(null);
  const [consistencyData, setConsistencyData] = useState<any>(null);

  // Collapse states for lists
  const [collapsedChapters, setCollapsedChapters] = useState<Record<string, boolean>>({});

  const restDaysCount = useGoalStore((state) => state.restDaysCountForWorkoutConsistency);

  useEffect(() => {
    async function loadAllStats() {
      setLoading(true);
      try {
        const [wStats, wtStats, sStats, gStats, cStats] = await Promise.all([
          getWorkoutStats(),
          getWeightStats(),
          getStudyStats(),
          getGoalStats(),
          getConsistencyStats()
        ]);

        setWorkoutData(wStats);
        setWeightData(wtStats);
        setStudyData(sStats);
        setGoalData(gStats);
        setConsistencyData(cStats);

        // Pre-select first exercise if available
        if (wStats.exerciseNames.length > 0) {
          const firstEx = wStats.exerciseNames[0];
          setSelectedExercise(firstEx);
          const progression = await getExerciseProgression(firstEx);
          setExerciseProgress(progression);
        }
      } catch (err) {
        console.error('Error loading statistics:', err);
      } finally {
        setLoading(false);
      }
    }

    loadAllStats();
  }, [restDaysCount]);

  // Load progress when selected exercise changes
  const handleExerciseChange = async (exName: string) => {
    setSelectedExercise(exName);
    const progression = await getExerciseProgression(exName);
    setExerciseProgress(progression);
  };

  const toggleChapterCollapse = (key: string) => {
    setCollapsedChapters((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const tabs: { id: StatsTab; label: string; icon: any }[] = [
    { id: 'workout', label: 'Workout', icon: Dumbbell },
    { id: 'study', label: 'Study', icon: Brain },
    { id: 'weight', label: 'Weight', icon: Scale },
    { id: 'goals', label: 'Goals & Consistency', icon: Target }
  ];

  if (loading) {
    return (
      <div className="flex flex-col h-screen bg-white dark:bg-gray-900">
        <div className="flex-1 flex flex-col items-center justify-center space-y-3">
          <div className="w-10 h-10 border-4 border-orange-500 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-sm text-gray-500 dark:text-gray-400">Loading analytics & trends...</p>
        </div>
        <Navigation />
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen bg-white dark:bg-gray-900">
      {/* Header */}
      <div className="px-4 py-3 bg-gray-50 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 shrink-0">
        <h1 className="text-xl font-bold text-gray-900 dark:text-white">Statistics & Trends</h1>
      </div>

      {/* Tabs navigation */}
      <div className="flex bg-gray-150 dark:bg-gray-850 border-b border-gray-200 dark:border-gray-800 scrollbar-none overflow-x-auto shrink-0">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={clsx(
                'flex-1 min-w-[90px] py-3 text-xs font-semibold flex flex-col items-center gap-1 border-b-2 transition-all shrink-0',
                isActive
                  ? 'text-orange-600 dark:text-orange-400 border-orange-600 dark:border-orange-400 bg-white dark:bg-gray-900'
                  : 'text-gray-600 dark:text-gray-400 border-transparent hover:text-gray-900 dark:hover:text-gray-200'
              )}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab content area */}
      <div className="flex-1 overflow-y-auto pb-24 px-4 pt-4">
        <div className="max-w-2xl mx-auto space-y-6">

          {/* WORKOUT TAB */}
          {activeTab === 'workout' && workoutData && (
            <div className="space-y-6">
              {/* Frequency Cards */}
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700 shadow-sm">
                  <h3 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase">Weekly Frequency</h3>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
                    {workoutData.weeklyFrequency[workoutData.weeklyFrequency.length - 1]?.count || 0}
                    <span className="text-xs text-gray-400 dark:text-gray-500 font-normal ml-1">this week</span>
                  </p>
                </div>
                <div className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700 shadow-sm">
                  <h3 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase">Monthly Frequency</h3>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
                    {workoutData.monthlyFrequency[workoutData.monthlyFrequency.length - 1]?.count || 0}
                    <span className="text-xs text-gray-400 dark:text-gray-500 font-normal ml-1">this month</span>
                  </p>
                </div>
              </div>

              {/* Workout Frequency Chart */}
              <div className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700 shadow-sm">
                <h3 className="text-sm font-semibold text-gray-800 dark:text-white mb-3 flex items-center gap-1.5">
                  <Activity className="w-4 h-4 text-blue-500" />
                  Weekly Workout Trend
                </h3>
                {workoutData.weeklyFrequency.length > 0 ? (
                  <div className="h-48 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={workoutData.weeklyFrequency} margin={{ top: 5, right: 5, left: -25, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" className="dark:stroke-gray-700" />
                        <XAxis dataKey="week" stroke="#9CA3AF" fontSize={10} tickLine={false} />
                        <YAxis stroke="#9CA3AF" fontSize={10} tickLine={false} allowDecimals={false} />
                        <Tooltip
                          contentStyle={{ background: '#1F2937', border: 'none', borderRadius: '6px', color: '#FFF', fontSize: '11px' }}
                          labelStyle={{ fontWeight: 'bold' }}
                        />
                        <Bar dataKey="count" fill="#3B82F6" radius={[4, 4, 0, 0]} isAnimationActive={false} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <p className="text-xs text-gray-400 text-center py-6">No historical workout data.</p>
                )}
              </div>

              {/* Exercise Progression */}
              <div className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700 shadow-sm">
                <h3 className="text-sm font-semibold text-gray-800 dark:text-white mb-3 flex items-center gap-1.5">
                  <TrendingUp className="w-4 h-4 text-green-500" />
                  Exercise Progress Tracker
                </h3>

                {workoutData.exerciseNames.length > 0 ? (
                  <div className="space-y-4">
                    {/* Exercise Select & Metric selector */}
                    <div className="flex flex-col gap-2 sm:flex-row">
                      <select
                        value={selectedExercise}
                        onChange={(e) => handleExerciseChange(e.target.value)}
                        className="flex-1 text-xs px-3 py-2 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:outline-none focus:ring-1 focus:ring-orange-500"
                      >
                        {workoutData.exerciseNames.map((name: string) => (
                          <option key={name} value={name}>
                            {name}
                          </option>
                        ))}
                      </select>

                      <div className="flex bg-gray-100 dark:bg-gray-750 p-0.5 rounded-lg border border-gray-200 dark:border-gray-700 shrink-0">
                        <button
                          onClick={() => setExerciseMetric('weight')}
                          className={clsx(
                            'px-3 py-1 text-xs font-semibold rounded-md transition-colors',
                            exerciseMetric === 'weight'
                              ? 'bg-white dark:bg-gray-600 text-gray-900 dark:text-white shadow-xs'
                              : 'text-gray-500 dark:text-gray-400'
                          )}
                        >
                          Max Weight
                        </button>
                        <button
                          onClick={() => setExerciseMetric('reps_sets')}
                          className={clsx(
                            'px-3 py-1 text-xs font-semibold rounded-md transition-colors',
                            exerciseMetric === 'reps_sets'
                              ? 'bg-white dark:bg-gray-600 text-gray-900 dark:text-white shadow-xs'
                              : 'text-gray-500 dark:text-gray-400'
                          )}
                        >
                          Reps & Sets
                        </button>
                      </div>
                    </div>

                    {/* Exercise Progression Chart */}
                    {exerciseProgress.length > 0 ? (
                      <div className="h-56 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <LineChart data={exerciseProgress} margin={{ top: 5, right: 5, left: -25, bottom: 5 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" className="dark:stroke-gray-700" />
                            <XAxis dataKey="date" stroke="#9CA3AF" fontSize={9} tickLine={false} />
                            <YAxis stroke="#9CA3AF" fontSize={9} tickLine={false} />
                            <Tooltip
                              contentStyle={{ background: '#1F2937', border: 'none', borderRadius: '6px', color: '#FFF', fontSize: '11px' }}
                            />
                            {exerciseMetric === 'weight' ? (
                              <Line
                                type="monotone"
                                dataKey="weight"
                                stroke="#10B981"
                                strokeWidth={2}
                                dot={{ r: 3 }}
                                isAnimationActive={false}
                                name="Max Weight (kg)"
                              />
                            ) : (
                              <>
                                <Line
                                  type="monotone"
                                  dataKey="reps"
                                  stroke="#3B82F6"
                                  strokeWidth={2}
                                  dot={{ r: 3 }}
                                  isAnimationActive={false}
                                  name="Avg Reps/Set"
                                />
                                <Line
                                  type="monotone"
                                  dataKey="sets"
                                  stroke="#F59E0B"
                                  strokeWidth={1.5}
                                  strokeDasharray="4 4"
                                  dot={{ r: 2 }}
                                  isAnimationActive={false}
                                  name="Total Sets"
                                />
                              </>
                            )}
                          </LineChart>
                        </ResponsiveContainer>
                      </div>
                    ) : (
                      <p className="text-xs text-gray-400 text-center py-6">No completed exercises found for progress mapping.</p>
                    )}
                  </div>
                ) : (
                  <p className="text-xs text-gray-400 text-center py-6">Log exercises to view progression graphs.</p>
                )}
              </div>
            </div>
          )}

          {/* STUDY TAB */}
          {activeTab === 'study' && studyData && (
            <div className="space-y-6">
              {/* Study Totals */}
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700 shadow-sm">
                  <h3 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase">Total Study</h3>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
                    {studyData.totalHours.toFixed(1)}h
                  </p>
                </div>
                <div className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700 shadow-sm">
                  <h3 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase">Total Sessions</h3>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
                    {studyData.totalSessions}
                  </p>
                </div>
              </div>

              {/* Study Hours Breakdown lists */}
              <div className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700 shadow-sm space-y-5">
                <h3 className="text-sm font-semibold text-gray-800 dark:text-white flex items-center gap-1.5">
                  <BookOpen className="w-4 h-4 text-purple-500" />
                  Study Hours Breakdown
                </h3>

                {/* By Category */}
                <div className="space-y-3">
                  <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wider">By Category</h4>
                  {studyData.byCategory.length > 0 ? (
                    <div className="space-y-2">
                      {studyData.byCategory.map((item: any) => {
                        const pct = studyData.totalHours > 0 ? (item.value / studyData.totalHours) * 100 : 0;
                        return (
                          <div key={item.name}>
                            <div className="flex justify-between text-xs mb-1">
                              <span className="text-gray-700 dark:text-gray-300 font-medium">{item.name}</span>
                              <span className="text-gray-900 dark:text-white font-bold">{item.value.toFixed(1)}h ({Math.round(pct)}%)</span>
                            </div>
                            <div className="w-full bg-gray-100 dark:bg-gray-700 rounded-full h-2 overflow-hidden">
                              <div className="bg-purple-500 h-full" style={{ width: `${pct}%` }}></div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-xs text-gray-400">No study logs mapped.</p>
                  )}
                </div>

                {/* By Subject */}
                <div className="space-y-3 pt-3 border-t border-gray-100 dark:border-gray-700">
                  <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wider">By Subject</h4>
                  {studyData.bySubject.length > 0 ? (
                    <div className="space-y-2">
                      {studyData.bySubject.slice(0, 5).map((item: any) => {
                        const pct = studyData.totalHours > 0 ? (item.value / studyData.totalHours) * 100 : 0;
                        return (
                          <div key={item.name}>
                            <div className="flex justify-between text-xs mb-1">
                              <span className="text-gray-700 dark:text-gray-300 font-medium truncate max-w-[70%]">{item.name}</span>
                              <span className="text-gray-900 dark:text-white font-bold shrink-0">{item.value.toFixed(1)}h</span>
                            </div>
                            <div className="w-full bg-gray-100 dark:bg-gray-700 rounded-full h-1.5 overflow-hidden">
                              <div className="bg-blue-500 h-full" style={{ width: `${pct}%` }}></div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-xs text-gray-400">No subject logs mapped.</p>
                  )}
                </div>

                {/* By Resource Type */}
                <div className="space-y-3 pt-3 border-t border-gray-100 dark:border-gray-700">
                  <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wider">By Resource Type</h4>
                  {studyData.byResourceType.length > 0 ? (
                    <div className="space-y-2">
                      {studyData.byResourceType.map((item: any) => {
                        const pct = studyData.totalHours > 0 ? (item.value / studyData.totalHours) * 100 : 0;
                        return (
                          <div key={item.name}>
                            <div className="flex justify-between text-xs mb-1">
                              <span className="text-gray-700 dark:text-gray-300 font-medium">{item.name}</span>
                              <span className="text-gray-900 dark:text-white font-bold">{item.value.toFixed(1)}h</span>
                            </div>
                            <div className="w-full bg-gray-100 dark:bg-gray-700 rounded-full h-1.5 overflow-hidden">
                              <div className="bg-yellow-500 h-full" style={{ width: `${pct}%` }}></div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-xs text-gray-400">No resource study logged.</p>
                  )}
                </div>
              </div>

              {/* Chapter Analytics List */}
              <div className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700 shadow-sm space-y-4">
                <h3 className="text-sm font-semibold text-gray-800 dark:text-white">Chapter Analytics</h3>

                {studyData.chapterAnalytics.length > 0 ? (
                  <div className="space-y-2.5">
                    {studyData.chapterAnalytics.map((chap: ChapterAnalyticItem, idx: number) => {
                      const key = `${chap.category}-${chap.subject}-${chap.chapter}`;
                      const isCollapsed = collapsedChapters[key] ?? true;

                      return (
                        <div
                          key={idx}
                          className="border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden bg-gray-50 dark:bg-gray-750/30"
                        >
                          <button
                            onClick={() => toggleChapterCollapse(key)}
                            className="w-full flex items-center justify-between p-3 text-left focus:outline-none"
                          >
                            <div className="min-w-0 pr-2">
                              <span className="text-[10px] uppercase font-bold text-gray-400">
                                {chap.category} · {chap.subject}
                              </span>
                              <h4 className="text-xs font-semibold text-gray-900 dark:text-white truncate">
                                {chap.chapter}
                              </h4>
                            </div>
                            <div className="flex items-center gap-3 shrink-0">
                              <span className="text-xs font-bold text-purple-600 dark:text-purple-400">
                                {chap.totalHours.toFixed(1)}h
                              </span>
                              {isCollapsed ? (
                                <ChevronDown className="w-4 h-4 text-gray-400" />
                              ) : (
                                <ChevronUp className="w-4 h-4 text-gray-400" />
                              )}
                            </div>
                          </button>

                          {!isCollapsed && (
                            <div className="px-3 pb-3 pt-1 border-t border-gray-100 dark:border-gray-700/60 bg-white dark:bg-gray-800/40 text-xs text-gray-600 dark:text-gray-400 space-y-1.5 grid grid-cols-2 gap-x-4">
                              <div>
                                <span className="text-gray-400">Sessions logged:</span>{' '}
                                <strong className="text-gray-700 dark:text-gray-300 font-semibold">{chap.totalSessions}</strong>
                              </div>
                              <div>
                                <span className="text-gray-400">Avg duration:</span>{' '}
                                <strong className="text-gray-700 dark:text-gray-300 font-semibold">{chap.avgDuration.toFixed(1)}h</strong>
                              </div>
                              <div className="col-span-2">
                                <span className="text-gray-400">First Studied:</span>{' '}
                                <strong className="text-gray-700 dark:text-gray-300 font-semibold">{chap.firstStudied ?? '—'}</strong>
                              </div>
                              <div className="col-span-2">
                                <span className="text-gray-400">Last Studied:</span>{' '}
                                <strong className="text-gray-700 dark:text-gray-300 font-semibold">{chap.lastStudied ?? '—'}</strong>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-xs text-gray-400">No chapters studied yet.</p>
                )}
              </div>
            </div>
          )}

          {/* WEIGHT TAB */}
          {activeTab === 'weight' && weightData && (
            <div className="space-y-6">
              {/* Weight Grid */}
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="bg-white dark:bg-gray-800 rounded-lg p-3 border border-gray-200 dark:border-gray-700 shadow-sm">
                  <h4 className="text-[10px] font-bold text-gray-500 uppercase">Highest</h4>
                  <p className="text-lg font-bold text-gray-900 dark:text-white mt-0.5">
                    {weightData.highest > 0 ? `${weightData.highest}kg` : '—'}
                  </p>
                </div>
                <div className="bg-white dark:bg-gray-800 rounded-lg p-3 border border-gray-200 dark:border-gray-700 shadow-sm">
                  <h4 className="text-[10px] font-bold text-gray-500 uppercase">Lowest</h4>
                  <p className="text-lg font-bold text-gray-900 dark:text-white mt-0.5">
                    {weightData.lowest > 0 ? `${weightData.lowest}kg` : '—'}
                  </p>
                </div>
                <div className="bg-white dark:bg-gray-800 rounded-lg p-3 border border-gray-200 dark:border-gray-700 shadow-sm">
                  <h4 className="text-[10px] font-bold text-gray-500 uppercase">Net Change</h4>
                  <p className={clsx(
                    'text-lg font-bold mt-0.5',
                    weightData.totalChange > 0
                      ? 'text-green-600'
                      : weightData.totalChange < 0
                        ? 'text-blue-600'
                        : 'text-gray-900 dark:text-white'
                  )}>
                    {weightData.totalChange > 0 ? `+${weightData.totalChange}kg` : `${weightData.totalChange}kg`}
                  </p>
                </div>
              </div>

              {/* Weight Trend Chart */}
              <div className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700 shadow-sm">
                <h3 className="text-sm font-semibold text-gray-800 dark:text-white mb-3 flex items-center gap-1.5">
                  <Scale className="w-4 h-4 text-emerald-500" />
                  Body Weight Trend
                </h3>
                {weightData.trend.length > 0 ? (
                  <div className="h-48 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={weightData.trend} margin={{ top: 5, right: 5, left: -25, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" className="dark:stroke-gray-700" />
                        <XAxis dataKey="date" stroke="#9CA3AF" fontSize={9} tickLine={false} />
                        <YAxis stroke="#9CA3AF" fontSize={9} tickLine={false} domain={['dataMin - 1', 'dataMax + 1']} />
                        <Tooltip
                          contentStyle={{ background: '#1F2937', border: 'none', borderRadius: '6px', color: '#FFF', fontSize: '11px' }}
                        />
                        <Line
                          type="monotone"
                          dataKey="weight"
                          stroke="#10B981"
                          strokeWidth={2}
                          dot={{ r: 3 }}
                          isAnimationActive={false}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <p className="text-xs text-gray-400 text-center py-6">No recorded body weight logs.</p>
                )}
              </div>

              {/* Weekly/Monthly averages */}
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700 shadow-sm">
                  <h4 className="text-xs font-bold text-gray-500 uppercase mb-2">Weekly Averages</h4>
                  {weightData.weeklyAverages.length > 0 ? (
                    <div className="space-y-1.5">
                      {weightData.weeklyAverages.slice(-4).reverse().map((item: any) => (
                        <div key={item.week} className="flex justify-between text-xs border-b border-gray-100 dark:border-gray-700 pb-1">
                          <span className="text-gray-500">{item.week}</span>
                          <span className="font-semibold text-gray-800 dark:text-gray-250">{item.average}kg</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-gray-400 py-2">No weekly weight logs.</p>
                  )}
                </div>

                <div className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700 shadow-sm">
                  <h4 className="text-xs font-bold text-gray-500 uppercase mb-2">Monthly Averages</h4>
                  {weightData.monthlyAverages.length > 0 ? (
                    <div className="space-y-1.5">
                      {weightData.monthlyAverages.slice(-4).reverse().map((item: any) => (
                        <div key={item.month} className="flex justify-between text-xs border-b border-gray-100 dark:border-gray-700 pb-1">
                          <span className="text-gray-500">{item.month}</span>
                          <span className="font-semibold text-gray-800 dark:text-gray-250">{item.average}kg</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-gray-400 py-2">No monthly weight logs.</p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* GOALS & CONSISTENCY TAB */}
          {activeTab === 'goals' && goalData && consistencyData && (
            <div className="space-y-6">
              {/* Streaks Header */}
              <div className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700 shadow-sm">
                <h3 className="text-sm font-semibold text-gray-800 dark:text-white mb-3 flex items-center gap-1.5">
                  <Flame className="w-4 h-4 text-orange-500" />
                  Streaks Analytics
                </h3>

                <div className="grid grid-cols-3 gap-2">
                  <div className="text-center p-2 rounded bg-blue-50 dark:bg-blue-900/10 border border-blue-100 dark:border-blue-800">
                    <span className="text-[10px] font-bold text-blue-500 uppercase">Workout</span>
                    <p className="text-base font-extrabold text-blue-700 dark:text-blue-400 mt-0.5">{consistencyData.streaks.workout.current}d</p>
                    <span className="text-[9px] text-gray-400 block mt-0.5">Max: {consistencyData.streaks.workout.longest}d</span>
                  </div>

                  <div className="text-center p-2 rounded bg-purple-50 dark:bg-purple-900/10 border border-purple-100 dark:border-purple-800">
                    <span className="text-[10px] font-bold text-purple-500 uppercase">CAT</span>
                    <p className="text-base font-extrabold text-purple-700 dark:text-purple-400 mt-0.5">{consistencyData.streaks.cat.current}d</p>
                    <span className="text-[9px] text-gray-400 block mt-0.5">Max: {consistencyData.streaks.cat.longest}d</span>
                  </div>

                  <div className="text-center p-2 rounded bg-orange-50 dark:bg-orange-900/10 border border-orange-100 dark:border-orange-800">
                    <span className="text-[10px] font-bold text-orange-500 uppercase">Placement</span>
                    <p className="text-base font-extrabold text-orange-700 dark:text-orange-400 mt-0.5">{consistencyData.streaks.placement.current}d</p>
                    <span className="text-[9px] text-gray-400 block mt-0.5">Max: {consistencyData.streaks.placement.longest}d</span>
                  </div>
                </div>
              </div>

              {/* Goal Resolution Progress */}
              <div className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700 shadow-sm space-y-4">
                <h3 className="text-sm font-semibold text-gray-800 dark:text-white flex items-center gap-1.5">
                  <Award className="w-4 h-4 text-amber-500" />
                  Goal Resolution Summary
                </h3>

                <div className="flex items-center gap-4">
                  <div className="w-20 h-20 rounded-full border-4 border-amber-500 flex flex-col items-center justify-center shrink-0">
                    <span className="text-xl font-bold text-gray-900 dark:text-white">{goalData.completionRate}%</span>
                    <span className="text-[9px] text-gray-400 dark:text-gray-500 uppercase font-semibold">Rate</span>
                  </div>

                  <div className="flex-1 grid grid-cols-2 gap-2 text-xs">
                    <div className="bg-gray-50 dark:bg-gray-750 p-2 rounded border border-gray-100 dark:border-gray-700">
                      <span className="text-green-600 dark:text-green-400 font-semibold block">Completed</span>
                      <strong className="text-gray-800 dark:text-white text-base">{goalData.completed}</strong>
                    </div>
                    <div className="bg-gray-50 dark:bg-gray-750 p-2 rounded border border-gray-100 dark:border-gray-700">
                      <span className="text-red-600 dark:text-red-400 font-semibold block">Missed</span>
                      <strong className="text-gray-800 dark:text-white text-base">{goalData.missed}</strong>
                    </div>
                    <div className="bg-gray-50 dark:bg-gray-750 p-2 rounded border border-gray-100 dark:border-gray-700">
                      <span className="text-blue-600 dark:text-blue-400 font-semibold block">In Progress</span>
                      <strong className="text-gray-800 dark:text-white text-base">{goalData.inProgress}</strong>
                    </div>
                    <div className="bg-gray-50 dark:bg-gray-750 p-2 rounded border border-gray-100 dark:border-gray-700">
                      <span className="text-gray-500 dark:text-gray-400 font-semibold block">Not Started</span>
                      <strong className="text-gray-800 dark:text-white text-base">{goalData.notStarted}</strong>
                    </div>
                  </div>
                </div>
              </div>

              {/* Consistency Trends Chart */}
              <div className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700 shadow-sm">
                <h3 className="text-sm font-semibold text-gray-800 dark:text-white mb-3 flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-emerald-500" />
                  Weekly Consistency Trends
                </h3>
                <div className="h-48 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={consistencyData.weeklyTrends} margin={{ top: 5, right: 5, left: -25, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" className="dark:stroke-gray-700" />
                      <XAxis dataKey="week" stroke="#9CA3AF" fontSize={9} tickLine={false} />
                      <YAxis stroke="#9CA3AF" fontSize={9} tickLine={false} domain={[0, 100]} />
                      <Tooltip
                        contentStyle={{ background: '#1F2937', border: 'none', borderRadius: '6px', color: '#FFF', fontSize: '11px' }}
                      />
                      <Line
                        type="monotone"
                        dataKey="workout"
                        stroke="#3B82F6"
                        strokeWidth={2}
                        dot={{ r: 2 }}
                        name="Workout %"
                        isAnimationActive={false}
                      />
                      <Line
                        type="monotone"
                        dataKey="cat"
                        stroke="#8B5CF6"
                        strokeWidth={2}
                        dot={{ r: 2 }}
                        name="CAT Study %"
                        isAnimationActive={false}
                      />
                      <Line
                        type="monotone"
                        dataKey="placement"
                        stroke="#F59E0B"
                        strokeWidth={2}
                        dot={{ r: 2 }}
                        name="Placement %"
                        isAnimationActive={false}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Goal History list */}
              <div className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700 shadow-sm space-y-3">
                <h3 className="text-sm font-semibold text-gray-800 dark:text-white">Historical Goal Resolutions</h3>

                {goalData.historicalPerformance.length > 0 ? (
                  <div className="space-y-2 max-h-56 overflow-y-auto">
                    {goalData.historicalPerformance.map((goal: any, idx: number) => (
                      <div
                        key={idx}
                        className="flex justify-between items-center p-2 rounded-lg text-xs bg-gray-50 dark:bg-gray-750/30 border border-gray-150 dark:border-gray-700/60"
                      >
                        <div className="min-w-0 pr-2">
                          <h4 className="font-semibold text-gray-900 dark:text-white truncate">
                            {goal.name}
                          </h4>
                          <span className="text-[10px] text-gray-400 block mt-0.5">
                            {goal.type === 'weekly' ? 'Weekly' : 'Monthly'} · Target: {goal.target} {goal.unit}
                          </span>
                        </div>
                        <span
                          className={clsx(
                            'px-2 py-0.5 rounded-full text-[10px] font-bold uppercase shrink-0',
                            goal.status === 'completed'
                              ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                              : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
                          )}
                        >
                          {goal.status}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-gray-400">No past goals logged yet.</p>
                )}
              </div>
            </div>
          )}

        </div>
      </div>

      <Navigation />
    </div>
  );
}
