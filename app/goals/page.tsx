'use client';

import { useEffect, useState } from 'react';
import { Navigation } from '@/app/components/Navigation';
import { GoalCard } from '@/app/components/GoalCard';
import { GoalForm } from '@/app/components/GoalForm';
import { ConsistencyPanel } from '@/app/components/ConsistencyPanel';
import { useGoalStore } from '@/lib/store/goalStore';
import { type Goal } from '@/lib/db';
import { Target, Plus } from 'lucide-react';
import clsx from 'clsx';

type GoalsTab = 'goals' | 'consistency';

export default function GoalsPage() {
  const goals = useGoalStore((state) => state.goals);
  const loadGoals = useGoalStore((state) => state.loadGoals);
  const loadConsistency = useGoalStore((state) => state.loadConsistency);
  const loadSettings = useGoalStore((state) => state.loadSettings);
  const deleteGoal = useGoalStore((state) => state.deleteGoal);

  const [activeTab, setActiveTab] = useState<GoalsTab>('goals');
  const [showForm, setShowForm] = useState(false);
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null);
  const [filterType, setFilterType] = useState<'all' | 'weekly' | 'monthly'>('all');

  useEffect(() => {
    const init = async () => {
      await loadSettings();
      await loadGoals();
      await loadConsistency();
    };
    init();
  }, [loadGoals, loadConsistency, loadSettings]);

  const handleDelete = async (id: number | undefined) => {
    if (!id) return;
    if (!confirm('Delete this goal?')) return;
    await deleteGoal(id);
  };

  const handleEdit = (goal: Goal) => {
    setEditingGoal(goal);
    setShowForm(true);
  };

  const handleFormSaved = async () => {
    setShowForm(false);
    setEditingGoal(null);
    await loadGoals();
  };

  const filteredGoals = goals.filter((g) => filterType === 'all' || g.type === filterType);
  const weeklyGoals = filteredGoals.filter((g) => g.type === 'weekly');
  const monthlyGoals = filteredGoals.filter((g) => g.type === 'monthly');

  const tabs: { id: GoalsTab; label: string }[] = [
    { id: 'goals', label: 'Goals' },
    { id: 'consistency', label: 'Consistency' },
  ];

  const renderGoalSection = (title: string, sectionGoals: typeof goals) => {
    if (filterType !== 'all' && sectionGoals.length === 0) return null;
    if (sectionGoals.length === 0) return null;

    return (
      <div className="mb-6">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">{title}</h2>
        {sectionGoals.map((goal) => (
          <GoalCard
            key={goal.id}
            goal={goal}
            onEdit={() => handleEdit(goal)}
            onDelete={() => handleDelete(goal.id)}
          />
        ))}
      </div>
    );
  };

  return (
    <div className="flex flex-col h-screen bg-white dark:bg-gray-900">
      <div className="flex-1 overflow-y-auto pb-20 px-4">
        <div className="max-w-2xl mx-auto py-6">
          <div className="mb-6 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Target className="w-8 h-8 text-green-600 dark:text-green-400" />
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Goals</h1>
            </div>
            {activeTab === 'goals' && !showForm && (
              <button
                onClick={() => {
                  setEditingGoal(null);
                  setShowForm(true);
                }}
                className="flex items-center gap-1 px-3 py-2 bg-green-600 hover:bg-green-700 text-white text-sm rounded-lg"
              >
                <Plus className="w-4 h-4" />
                New
              </button>
            )}
          </div>

          <div className="flex gap-1 mb-6 bg-gray-100 dark:bg-gray-800 rounded-lg p-1">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={clsx(
                  'flex-1 py-2 text-sm font-medium rounded-md transition-colors',
                  activeTab === tab.id
                    ? 'bg-green-600 text-white'
                    : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {activeTab === 'goals' && (
            <>
              {showForm && (
                <GoalForm
                  goal={editingGoal}
                  onSaved={handleFormSaved}
                  onCancel={() => {
                    setShowForm(false);
                    setEditingGoal(null);
                  }}
                />
              )}

              <div className="flex gap-2 mb-4">
                {(['all', 'weekly', 'monthly'] as const).map((f) => (
                  <button
                    key={f}
                    onClick={() => setFilterType(f)}
                    className={clsx(
                      'px-3 py-1 text-sm rounded-lg transition-colors',
                      filterType === f
                        ? 'bg-green-600 text-white'
                        : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
                    )}
                  >
                    {f === 'all' ? 'All' : f === 'weekly' ? 'Weekly' : 'Monthly'}
                  </button>
                ))}
              </div>

              {filteredGoals.length === 0 ? (
                <div className="text-center py-12">
                  <Target className="w-12 h-12 text-gray-300 dark:text-gray-600 mx-auto mb-4" />
                  <p className="text-gray-500 dark:text-gray-400 mb-4">No goals yet</p>
                  {!showForm && (
                    <button
                      onClick={() => setShowForm(true)}
                      className="text-green-600 dark:text-green-400 hover:underline text-sm"
                    >
                      Create your first goal
                    </button>
                  )}
                </div>
              ) : (
                <>
                  {(filterType === 'all' || filterType === 'weekly') &&
                    renderGoalSection('Weekly Goals', weeklyGoals)}
                  {(filterType === 'all' || filterType === 'monthly') &&
                    renderGoalSection('Monthly Goals', monthlyGoals)}
                </>
              )}
            </>
          )}

          {activeTab === 'consistency' && <ConsistencyPanel />}
        </div>
      </div>

      <Navigation />
    </div>
  );
}
