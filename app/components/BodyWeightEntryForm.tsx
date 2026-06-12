'use client';

import { useState, useEffect } from 'react';
import { Dumbbell, X } from 'lucide-react';
import { db, type BodyWeightEntry } from '@/lib/db';

interface BodyWeightEntryProps {
  date: string;
  onSave?: () => void;
}

export function BodyWeightEntryForm({ date, onSave }: BodyWeightEntryProps) {
  const [weight, setWeight] = useState('');
  const [notes, setNotes] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [existingEntry, setExistingEntry] = useState<BodyWeightEntry | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    const loadEntry = async () => {
      const entries = await db.bodyWeightEntries.where('date').equals(date).toArray();
      if (entries.length > 0) {
        setExistingEntry(entries[0]);
        setWeight(entries[0].weight.toString());
        setNotes(entries[0].notes || '');
      }
    };
    loadEntry();
  }, [date]);

  const handleSave = async () => {
    if (!weight) {
      alert('Please enter your weight');
      return;
    }

    setIsSaving(true);
    try {
      if (existingEntry?.id) {
        await db.bodyWeightEntries.update(existingEntry.id, {
          weight: parseFloat(weight),
          notes: notes || undefined,
          updatedAt: Date.now(),
        });
      } else {
        await db.bodyWeightEntries.add({
          date,
          weight: parseFloat(weight),
          notes: notes || undefined,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        });
      }
      setIsOpen(false);
      onSave?.();
    } catch (error) {
      console.error('Error saving body weight:', error);
      alert('Error saving body weight');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!existingEntry?.id) return;
    if (!confirm('Are you sure you want to delete this entry?')) return;

    try {
      await db.bodyWeightEntries.delete(existingEntry.id);
      setWeight('');
      setNotes('');
      setExistingEntry(null);
      setIsOpen(false);
      onSave?.();
    } catch (error) {
      console.error('Error deleting body weight:', error);
      alert('Error deleting body weight');
    }
  };

  return (
    <div className="mb-6">
      {!isOpen ? (
        <button
          onClick={() => setIsOpen(true)}
          className="w-full flex items-center gap-3 bg-gradient-to-br from-green-50 to-green-100 dark:from-green-900 dark:to-green-800 rounded-lg p-4 border border-green-200 dark:border-green-700 hover:shadow-md transition-shadow"
        >
          <Dumbbell className="w-6 h-6 text-green-600 dark:text-green-400" />
          <div className="text-left">
            <div className="font-semibold text-gray-900 dark:text-white">
              {existingEntry ? `${existingEntry.weight} kg` : 'Log Body Weight'}
            </div>
            {existingEntry && notes && (
              <div className="text-xs text-gray-600 dark:text-gray-400">{notes}</div>
            )}
          </div>
        </button>
      ) : (
        <div className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-green-200 dark:border-green-700">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-gray-900 dark:text-white">Body Weight</h3>
            <button
              onClick={() => setIsOpen(false)}
              className="text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Weight (kg)
              </label>
              <input
                type="number"
                step="0.1"
                value={weight}
                onChange={(e) => setWeight(e.target.value)}
                placeholder="Enter weight"
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:ring-2 focus:ring-green-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Notes
              </label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Add notes (e.g., morning measurement)"
                rows={2}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg resize-none focus:ring-2 focus:ring-green-500"
              />
            </div>

            <div className="flex gap-2">
              <button
                onClick={handleSave}
                disabled={isSaving || !weight}
                className="flex-1 bg-green-600 hover:bg-green-700 disabled:bg-gray-400 text-white font-medium py-2 rounded-lg transition-colors"
              >
                {isSaving ? 'Saving...' : 'Save'}
              </button>
              {existingEntry && (
                <button
                  onClick={handleDelete}
                  className="px-4 bg-red-600 hover:bg-red-700 text-white font-medium py-2 rounded-lg transition-colors"
                >
                  Delete
                </button>
              )}
              <button
                onClick={() => setIsOpen(false)}
                className="px-4 bg-gray-300 dark:bg-gray-600 hover:bg-gray-400 dark:hover:bg-gray-700 text-gray-900 dark:text-white font-medium py-2 rounded-lg transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
