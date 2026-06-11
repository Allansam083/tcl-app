'use client';

import { useState, useEffect } from 'react';
import { Target, X } from 'lucide-react';
import {
  type Goal,
  type GoalType,
  type GoalKind,
  WEEKLY_GOAL_KINDS,
  MONTHLY_GOAL_KINDS,
  GOAL_KIND_LABELS,
  GOAL_KIND_UNITS,
} from '@/lib/db';
import { getDefaultGoalDates, getDefaultGoalName } from '@/lib/goalProgress';
import { useGoalStore } from '@/lib/store/goalStore';

interface GoalFormProps {
  goal?: Goal | null;
  onSaved?: () => void;
  onCancel?: () => void;
}

export function GoalForm({ goal, onSaved, onCancel }: GoalFormProps) {
  const addGoal = useGoalStore((state) => state.addGoal);
  const updateGoal = useGoalStore((state) => state.updateGoal);

  const [type, setType] = useState<GoalType>('weekly');
  const [kind, setKind] = useState<GoalKind>('cat_study_hours');
  const [name, setName] = useState('');
  const [target, setTarget] = useState('');
  const [unit, setUnit] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [manualProgress, setManualProgress] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const availableKinds = type === 'weekly' ? WEEKLY_GOAL_KINDS : MONTHLY_GOAL_KINDS;

  useEffect(() => {
    if (goal) {
      setType(goal.type);
      setKind(goal.kind);
      setName(goal.name);
      setTarget(goal.target.toString());
      setUnit(goal.unit);
      setStartDate(goal.startDate);
      setEndDate(goal.endDate);
      setManualProgress(goal.manualProgress?.toString() || '0');
    } else {
      const dates = getDefaultGoalDates('weekly');
      setType('weekly');
      setKind('cat_study_hours');
      setName(getDefaultGoalName('cat_study_hours', 'weekly'));
      setTarget('');
      setUnit(GOAL_KIND_UNITS.cat_study_hours);
      setStartDate(dates.startDate);
      setEndDate(dates.endDate);
      setManualProgress('0');
    }
  }, [goal]);

  const handleTypeChange = (newType: GoalType) => {
    setType(newType);
    const kinds = newType === 'weekly' ? WEEKLY_GOAL_KINDS : MONTHLY_GOAL_KINDS;
    const newKind = kinds.includes(kind) ? kind : kinds[0];
    setKind(newKind);
    if (!goal) {
      setName(getDefaultGoalName(newKind, newType));
      setUnit(GOAL_KIND_UNITS[newKind]);
      const dates = getDefaultGoalDates(newType);
      setStartDate(dates.startDate);
      setEndDate(dates.endDate);
    }
  };

  const handleKindChange = (newKind: GoalKind) => {
    setKind(newKind);
    if (!goal) {
      setName(getDefaultGoalName(newKind, type));
      setUnit(GOAL_KIND_UNITS[newKind]);
    } else if (newKind !== 'custom') {
      setUnit(GOAL_KIND_UNITS[newKind]);
    }
  };

  const handleSave = async () => {
    const targetNum = parseFloat(target);
    if (isNaN(targetNum) || targetNum <= 0) {
      alert('Please enter a valid target value');
      return;
    }
    if (!name.trim() && kind !== 'custom') {
      alert('Please enter a goal name');
      return;
    }
    if (kind === 'custom' && !name.trim()) {
      alert('Please enter a name for your custom goal');
      return;
    }
    if (!startDate || !endDate) {
      alert('Please set start and end dates');
      return;
    }
    if (startDate > endDate) {
      alert('Start date must be before end date');
      return;
    }

    setIsSaving(true);
    try {
      const goalData = {
        name: name.trim() || GOAL_KIND_LABELS[kind],
        type,
        kind,
        target: targetNum,
        unit: kind === 'custom' ? unit.trim() || 'units' : GOAL_KIND_UNITS[kind],
        startDate,
        endDate,
        manualProgress: kind === 'custom' ? parseFloat(manualProgress) || 0 : undefined,
      };

      if (goal?.id) {
        await updateGoal(goal.id, goalData);
      } else {
        await addGoal(goalData);
      }
      onSaved?.();
    } catch (error) {
      console.error('Error saving goal:', error);
      alert('Error saving goal');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg border border-green-200 dark:border-green-700 p-4 mb-6">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Target className="w-5 h-5 text-green-600 dark:text-green-400" />
          <h3 className="font-semibold text-gray-900 dark:text-white">
            {goal ? 'Edit Goal' : 'Create Goal'}
          </h3>
        </div>
        {goal && onCancel && (
          <button
            onClick={onCancel}
            className="text-gray-500 dark:text-gray-400 hover:text-gray-700"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Period
            </label>
            <select
              value={type}
              onChange={(e) => handleTypeChange(e.target.value as GoalType)}
              className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg"
            >
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Goal Type
            </label>
            <select
              value={kind}
              onChange={(e) => handleKindChange(e.target.value as GoalKind)}
              className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg"
            >
              {availableKinds.map((k) => (
                <option key={k} value={k}>
                  {GOAL_KIND_LABELS[k]}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Name
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={GOAL_KIND_LABELS[kind]}
            className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Target {kind !== 'custom' && `(${GOAL_KIND_UNITS[kind]})`}
            </label>
            <input
              type="number"
              min="0"
              step="0.1"
              value={target}
              onChange={(e) => setTarget(e.target.value)}
              placeholder="e.g. 10"
              className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg"
            />
          </div>
          {kind === 'custom' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Unit
              </label>
              <input
                type="text"
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                placeholder="e.g. pages"
                className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg"
              />
            </div>
          )}
          {kind === 'custom' && goal && (
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Current Progress
              </label>
              <input
                type="number"
                min="0"
                step="0.1"
                value={manualProgress}
                onChange={(e) => setManualProgress(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg"
              />
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Start Date
            </label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              End Date
            </label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg"
            />
          </div>
        </div>

        <button
          onClick={handleSave}
          disabled={isSaving}
          className="w-full bg-green-600 hover:bg-green-700 disabled:bg-gray-400 text-white font-medium py-2 rounded-lg transition-colors"
        >
          {isSaving ? 'Saving...' : goal ? 'Update Goal' : 'Create Goal'}
        </button>
      </div>
    </div>
  );
}
