'use client';

import { useEffect, useState } from 'react';
import { BookOpen, Save, X } from 'lucide-react';
import { useStudyStore } from '@/lib/store/studyStore';
import { type StudySession } from '@/lib/db';

interface StudySessionFormProps {
  date: string;
  session?: StudySession | null;
  onSaved?: () => void;
  onCancel?: () => void;
}

export function StudySessionForm({ date, session, onSaved, onCancel }: StudySessionFormProps) {
  const categories = useStudyStore((state) => state.categories);
  const resourceTypes = useStudyStore((state) => state.resourceTypes);
  const saveStudySession = useStudyStore((state) => state.saveStudySession);

  const [category, setCategory] = useState('');
  const [subject, setSubject] = useState('');
  const [chapter, setChapter] = useState('');
  const [hours, setHours] = useState('0');
  const [minutes, setMinutes] = useState('0');
  const [resourceType, setResourceType] = useState('');
  const [notes, setNotes] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const selectedCategory = categories.find((c) => c.name === category);
  const subjects = selectedCategory?.subjects || [];
  const selectedSubject = subjects.find((s) => s.name === subject);
  const chapters = selectedSubject?.chapters || [];

  const resourceTypeOptions =
    session?.resourceType &&
    !resourceTypes.some((t) => t.name === session.resourceType)
      ? [{ id: -1, name: session.resourceType, isDefault: false, createdAt: 0 }, ...resourceTypes]
      : resourceTypes;

  useEffect(() => {
    if (session) {
      setCategory(session.category);
      setSubject(session.subject);
      setChapter(session.chapter);
      setHours(session.hoursStudied.toString());
      setMinutes(session.minutesStudied.toString());
      setResourceType(session.resourceType);
      setNotes(session.notes || '');
    } else {
      setCategory('');
      setSubject('');
      setChapter('');
      setHours('0');
      setMinutes('0');
      setResourceType(resourceTypes[0]?.name || '');
      setNotes('');
    }
  }, [session, resourceTypes]);

  const handleSave = async () => {
    if (!category || !subject || !chapter) {
      alert('Please select category, subject, and chapter');
      return;
    }
    if (!resourceType) {
      alert('Please select a resource type');
      return;
    }

    const hoursNum = parseInt(hours, 10) || 0;
    const minutesNum = parseInt(minutes, 10) || 0;
    if (hoursNum === 0 && minutesNum === 0) {
      alert('Please enter study duration');
      return;
    }

    setIsSaving(true);
    try {
      await saveStudySession({
        id: session?.id,
        date: session?.date || date,
        category,
        subject,
        chapter,
        hoursStudied: hoursNum,
        minutesStudied: minutesNum,
        resourceType,
        notes: notes || undefined,
        createdAt: session?.createdAt || Date.now(),
        updatedAt: Date.now(),
      });
      if (!session) {
        setCategory('');
        setSubject('');
        setChapter('');
        setHours('0');
        setMinutes('0');
        setNotes('');
        setResourceType(resourceTypes[0]?.name || '');
      }
      onSaved?.();
    } catch (error) {
      console.error('Error saving session:', error);
      alert('Error saving study session');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg border border-purple-200 dark:border-purple-700 p-4 mb-6">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <BookOpen className="w-5 h-5 text-purple-600 dark:text-purple-400" />
          <h3 className="font-semibold text-gray-900 dark:text-white">
            {session ? 'Edit Study Session' : 'Log Study Session'}
          </h3>
        </div>
        {session && onCancel && (
          <button
            onClick={onCancel}
            className="text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Category
            </label>
            <select
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                setSubject('');
                setChapter('');
              }}
              className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg"
            >
              <option value="">Select category</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.name}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Subject
            </label>
            <select
              value={subject}
              onChange={(e) => {
                setSubject(e.target.value);
                setChapter('');
              }}
              disabled={!category}
              className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg disabled:opacity-50"
            >
              <option value="">Select subject</option>
              {subjects.map((sub) => (
                <option key={sub.id} value={sub.name}>
                  {sub.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Chapter
            </label>
            <select
              value={chapter}
              onChange={(e) => setChapter(e.target.value)}
              disabled={!subject}
              className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg disabled:opacity-50"
            >
              <option value="">Select chapter</option>
              {chapters.map((ch) => (
                <option key={ch.id} value={ch.name}>
                  {ch.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Hours
            </label>
            <input
              type="number"
              min="0"
              value={hours}
              onChange={(e) => setHours(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Minutes
            </label>
            <input
              type="number"
              min="0"
              max="59"
              value={minutes}
              onChange={(e) => setMinutes(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg"
            />
          </div>
          <div className="col-span-2 sm:col-span-1">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Resource Type
            </label>
            <select
              value={resourceType}
              onChange={(e) => setResourceType(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg"
            >
              <option value="">Select type</option>
              {resourceTypeOptions.map((type) => (
                <option key={type.id ?? type.name} value={type.name}>
                  {type.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Notes
          </label>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Optional notes..."
            rows={2}
            className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg resize-none"
          />
        </div>

        <button
          onClick={handleSave}
          disabled={isSaving}
          className="w-full flex items-center justify-center gap-2 bg-purple-600 hover:bg-purple-700 disabled:bg-gray-400 text-white font-medium py-2 rounded-lg transition-colors"
        >
          <Save className="w-4 h-4" />
          {isSaving ? 'Saving...' : session ? 'Update Session' : 'Log Session'}
        </button>
      </div>
    </div>
  );
}
