'use client';

import { useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Plus,
  Pencil,
  Trash2,
  Upload,
  FolderOpen,
  BookOpen,
  FileText,
} from 'lucide-react';
import { useStudyStore } from '@/lib/store/studyStore';
import { ChapterImportModal } from '@/app/components/ChapterImportModal';
import { ChapterProgressCard } from '@/app/components/ChapterProgressCard';
import clsx from 'clsx';

type EditTarget =
  | { type: 'category'; categoryId: number; name: string }
  | { type: 'subject'; categoryId: number; subjectId: string; name: string }
  | { type: 'chapter'; categoryId: number; subjectId: string; chapterId: string; name: string };

export function StudyHierarchyManager() {
  const categories = useStudyStore((state) => state.categories);
  const addCategory = useStudyStore((state) => state.addCategory);
  const updateCategory = useStudyStore((state) => state.updateCategory);
  const deleteCategory = useStudyStore((state) => state.deleteCategory);
  const addSubject = useStudyStore((state) => state.addSubject);
  const updateSubject = useStudyStore((state) => state.updateSubject);
  const deleteSubject = useStudyStore((state) => state.deleteSubject);
  const addChapter = useStudyStore((state) => state.addChapter);
  const updateChapter = useStudyStore((state) => state.updateChapter);
  const deleteChapter = useStudyStore((state) => state.deleteChapter);

  const [expandedCategories, setExpandedCategories] = useState<Set<number>>(new Set());
  const [expandedSubjects, setExpandedSubjects] = useState<Set<string>>(new Set());
  const [newCategoryName, setNewCategoryName] = useState('');
  const [addingSubjectTo, setAddingSubjectTo] = useState<number | null>(null);
  const [newSubjectName, setNewSubjectName] = useState('');
  const [addingChapterTo, setAddingChapterTo] = useState<string | null>(null);
  const [newChapterName, setNewChapterName] = useState('');
  const [editTarget, setEditTarget] = useState<EditTarget | null>(null);
  const [editName, setEditName] = useState('');
  const [importTarget, setImportTarget] = useState<{
    categoryId: number;
    subjectId: string;
    subjectName: string;
  } | null>(null);
  const [progressTarget, setProgressTarget] = useState<{
    category: string;
    subject: string;
    chapter: string;
  } | null>(null);

  const toggleCategory = (id: number) => {
    setExpandedCategories((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSubject = (id: string) => {
    setExpandedSubjects((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleAddCategory = async () => {
    if (!newCategoryName.trim()) return;
    await addCategory(newCategoryName.trim());
    setNewCategoryName('');
  };

  const handleAddSubject = async (categoryId: number) => {
    if (!newSubjectName.trim()) return;
    await addSubject(categoryId, newSubjectName.trim());
    setNewSubjectName('');
    setAddingSubjectTo(null);
    setExpandedCategories((prev) => new Set(prev).add(categoryId));
  };

  const handleAddChapter = async (categoryId: number, subjectId: string) => {
    if (!newChapterName.trim()) return;
    await addChapter(categoryId, subjectId, newChapterName.trim());
    setNewChapterName('');
    setAddingChapterTo(null);
    setExpandedSubjects((prev) => new Set(prev).add(subjectId));
  };

  const startEdit = (target: EditTarget) => {
    setEditTarget(target);
    setEditName(target.name);
  };

  const handleSaveEdit = async () => {
    if (!editTarget || !editName.trim()) return;

    switch (editTarget.type) {
      case 'category':
        await updateCategory(editTarget.categoryId, editName.trim());
        break;
      case 'subject':
        await updateSubject(editTarget.categoryId, editTarget.subjectId, editName.trim());
        break;
      case 'chapter':
        await updateChapter(
          editTarget.categoryId,
          editTarget.subjectId,
          editTarget.chapterId,
          editName.trim()
        );
        break;
    }
    setEditTarget(null);
    setEditName('');
  };

  const handleDeleteCategory = async (categoryId: number, name: string) => {
    if (!confirm(`Delete category "${name}" and all its subjects/chapters?`)) return;
    await deleteCategory(categoryId);
  };

  const handleDeleteSubject = async (categoryId: number, subjectId: string, name: string) => {
    if (!confirm(`Delete subject "${name}" and all its chapters?`)) return;
    await deleteSubject(categoryId, subjectId);
  };

  const handleDeleteChapter = async (
    categoryId: number,
    subjectId: string,
    chapterId: string,
    name: string
  ) => {
    if (!confirm(`Delete chapter "${name}"?`)) return;
    await deleteChapter(categoryId, subjectId, chapterId);
    if (
      progressTarget?.chapter === name &&
      progressTarget?.subject &&
      progressTarget?.category
    ) {
      setProgressTarget(null);
    }
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg border border-purple-200 dark:border-purple-700 p-4">
      <div className="flex items-center gap-2 mb-4">
        <FolderOpen className="w-5 h-5 text-purple-600 dark:text-purple-400" />
        <h3 className="font-semibold text-gray-900 dark:text-white">Study Hierarchy</h3>
      </div>

      {progressTarget && (
        <ChapterProgressCard
          category={progressTarget.category}
          subject={progressTarget.subject}
          chapter={progressTarget.chapter}
        />
      )}

      <div className="space-y-2 mb-4">
        {categories.map((category) => (
          <div
            key={category.id}
            className="border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden"
          >
            <div className="flex items-center gap-2 p-3 bg-gray-50 dark:bg-gray-700/50">
              <button
                onClick={() => category.id && toggleCategory(category.id)}
                className="text-gray-500 dark:text-gray-400"
              >
                {category.id && expandedCategories.has(category.id) ? (
                  <ChevronDown className="w-4 h-4" />
                ) : (
                  <ChevronRight className="w-4 h-4" />
                )}
              </button>
              <FolderOpen className="w-4 h-4 text-purple-600 dark:text-purple-400" />
              {editTarget?.type === 'category' && editTarget.categoryId === category.id ? (
                <input
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="flex-1 px-2 py-1 text-sm border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded"
                  onKeyDown={(e) => e.key === 'Enter' && handleSaveEdit()}
                  autoFocus
                />
              ) : (
                <span className="flex-1 font-medium text-gray-900 dark:text-white">
                  {category.name}
                </span>
              )}
              <div className="flex gap-1">
                {editTarget?.type === 'category' && editTarget.categoryId === category.id ? (
                  <>
                    <button
                      onClick={handleSaveEdit}
                      className="text-xs px-2 py-1 bg-purple-600 text-white rounded"
                    >
                      Save
                    </button>
                    <button
                      onClick={() => setEditTarget(null)}
                      className="text-xs px-2 py-1 bg-gray-300 dark:bg-gray-600 rounded"
                    >
                      Cancel
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      onClick={() => category.id && startEdit({ type: 'category', categoryId: category.id, name: category.name })}
                      className="p-1 text-gray-500 hover:text-purple-600"
                      title="Edit"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => category.id && handleDeleteCategory(category.id, category.name)}
                      className="p-1 text-gray-500 hover:text-red-600"
                      title="Delete"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </>
                )}
              </div>
            </div>

            {category.id && expandedCategories.has(category.id) && (
              <div className="p-3 pl-8 space-y-2">
                {category.subjects.map((subject) => (
                  <div key={subject.id}>
                    <div className="flex items-center gap-2 py-1">
                      <button
                        onClick={() => toggleSubject(subject.id)}
                        className="text-gray-500 dark:text-gray-400"
                      >
                        {expandedSubjects.has(subject.id) ? (
                          <ChevronDown className="w-3 h-3" />
                        ) : (
                          <ChevronRight className="w-3 h-3" />
                        )}
                      </button>
                      <BookOpen className="w-4 h-4 text-purple-500" />
                      {editTarget?.type === 'subject' && editTarget.subjectId === subject.id ? (
                        <input
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          className="flex-1 px-2 py-1 text-sm border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded"
                          onKeyDown={(e) => e.key === 'Enter' && handleSaveEdit()}
                          autoFocus
                        />
                      ) : (
                        <span className="flex-1 text-sm text-gray-900 dark:text-white">
                          {subject.name}
                          <span className="text-gray-400 ml-1">({subject.chapters.length})</span>
                        </span>
                      )}
                      <div className="flex gap-1">
                        {editTarget?.type === 'subject' && editTarget.subjectId === subject.id ? (
                          <>
                            <button onClick={handleSaveEdit} className="text-xs px-2 py-0.5 bg-purple-600 text-white rounded">
                              Save
                            </button>
                            <button onClick={() => setEditTarget(null)} className="text-xs px-2 py-0.5 bg-gray-300 dark:bg-gray-600 rounded">
                              Cancel
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              onClick={() =>
                                category.id &&
                                setImportTarget({
                                  categoryId: category.id,
                                  subjectId: subject.id,
                                  subjectName: subject.name,
                                })
                              }
                              className="p-1 text-gray-500 hover:text-purple-600"
                              title="Import chapters"
                            >
                              <Upload className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() =>
                                category.id &&
                                startEdit({
                                  type: 'subject',
                                  categoryId: category.id,
                                  subjectId: subject.id,
                                  name: subject.name,
                                })
                              }
                              className="p-1 text-gray-500 hover:text-purple-600"
                              title="Edit"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() =>
                                category.id &&
                                handleDeleteSubject(category.id, subject.id, subject.name)
                              }
                              className="p-1 text-gray-500 hover:text-red-600"
                              title="Delete"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>

                    {expandedSubjects.has(subject.id) && (
                      <div className="pl-6 space-y-1 mt-1">
                        {subject.chapters.map((chapter) => (
                          <div key={chapter.id} className="flex items-center gap-2 py-1">
                            <FileText className="w-3.5 h-3.5 text-gray-400" />
                            {editTarget?.type === 'chapter' && editTarget.chapterId === chapter.id ? (
                              <input
                                value={editName}
                                onChange={(e) => setEditName(e.target.value)}
                                className="flex-1 px-2 py-1 text-xs border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded"
                                onKeyDown={(e) => e.key === 'Enter' && handleSaveEdit()}
                                autoFocus
                              />
                            ) : (
                              <button
                                onClick={() =>
                                  setProgressTarget({
                                    category: category.name,
                                    subject: subject.name,
                                    chapter: chapter.name,
                                  })
                                }
                                className={clsx(
                                  'flex-1 text-left text-xs text-gray-700 dark:text-gray-300 hover:text-purple-600 dark:hover:text-purple-400',
                                  progressTarget?.chapter === chapter.name &&
                                    progressTarget?.subject === subject.name &&
                                    progressTarget?.category === category.name &&
                                    'text-purple-600 dark:text-purple-400 font-medium'
                                )}
                              >
                                {chapter.name}
                              </button>
                            )}
                            <div className="flex gap-1">
                              {editTarget?.type === 'chapter' && editTarget.chapterId === chapter.id ? (
                                <>
                                  <button onClick={handleSaveEdit} className="text-xs px-1.5 py-0.5 bg-purple-600 text-white rounded">
                                    Save
                                  </button>
                                  <button onClick={() => setEditTarget(null)} className="text-xs px-1.5 py-0.5 bg-gray-300 dark:bg-gray-600 rounded">
                                    Cancel
                                  </button>
                                </>
                              ) : (
                                <>
                                  <button
                                    onClick={() =>
                                      category.id &&
                                      startEdit({
                                        type: 'chapter',
                                        categoryId: category.id,
                                        subjectId: subject.id,
                                        chapterId: chapter.id,
                                        name: chapter.name,
                                      })
                                    }
                                    className="p-0.5 text-gray-500 hover:text-purple-600"
                                  >
                                    <Pencil className="w-3 h-3" />
                                  </button>
                                  <button
                                    onClick={() =>
                                      category.id &&
                                      handleDeleteChapter(
                                        category.id,
                                        subject.id,
                                        chapter.id,
                                        chapter.name
                                      )
                                    }
                                    className="p-0.5 text-gray-500 hover:text-red-600"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                  </button>
                                </>
                              )}
                            </div>
                          </div>
                        ))}

                        {addingChapterTo === subject.id ? (
                          <div className="flex gap-2 mt-1">
                            <input
                              value={newChapterName}
                              onChange={(e) => setNewChapterName(e.target.value)}
                              placeholder="Chapter name"
                              className="flex-1 px-2 py-1 text-xs border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded"
                              onKeyDown={(e) =>
                                e.key === 'Enter' && category.id && handleAddChapter(category.id, subject.id)
                              }
                              autoFocus
                            />
                            <button
                              onClick={() => category.id && handleAddChapter(category.id, subject.id)}
                              className="text-xs px-2 py-1 bg-purple-600 text-white rounded"
                            >
                              Add
                            </button>
                            <button
                              onClick={() => {
                                setAddingChapterTo(null);
                                setNewChapterName('');
                              }}
                              className="text-xs px-2 py-1 bg-gray-300 dark:bg-gray-600 rounded"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-3 mt-1">
                            <button
                              onClick={() => setAddingChapterTo(subject.id)}
                              className="flex items-center gap-1 text-xs text-purple-600 dark:text-purple-400 font-semibold"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              Add chapter
                            </button>
                            <span className="text-gray-300 dark:text-gray-650 text-xs">|</span>
                            <button
                              onClick={() =>
                                category.id &&
                                setImportTarget({
                                  categoryId: category.id,
                                  subjectId: subject.id,
                                  subjectName: subject.name,
                                })
                              }
                              className="flex items-center gap-1 text-xs text-purple-600 dark:text-purple-400 font-semibold"
                            >
                              <Upload className="w-3 h-3 text-purple-500" />
                              Import chapters
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ))}

                {addingSubjectTo === category.id ? (
                  <div className="flex gap-2">
                    <input
                      value={newSubjectName}
                      onChange={(e) => setNewSubjectName(e.target.value)}
                      placeholder="Subject name"
                      className="flex-1 px-2 py-1 text-sm border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded"
                      onKeyDown={(e) => e.key === 'Enter' && category.id && handleAddSubject(category.id)}
                      autoFocus
                    />
                    <button
                      onClick={() => category.id && handleAddSubject(category.id)}
                      className="text-xs px-2 py-1 bg-purple-600 text-white rounded"
                    >
                      Add
                    </button>
                    <button
                      onClick={() => {
                        setAddingSubjectTo(null);
                        setNewSubjectName('');
                      }}
                      className="text-xs px-2 py-1 bg-gray-300 dark:bg-gray-600 rounded"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => category.id && setAddingSubjectTo(category.id)}
                    className="flex items-center gap-1 text-sm text-purple-600 dark:text-purple-400"
                  >
                    <Plus className="w-4 h-4" />
                    Add subject
                  </button>
                )}
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="flex gap-2">
        <input
          type="text"
          value={newCategoryName}
          onChange={(e) => setNewCategoryName(e.target.value)}
          placeholder="New category name"
          className="flex-1 px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg"
          onKeyDown={(e) => e.key === 'Enter' && handleAddCategory()}
        />
        <button
          onClick={handleAddCategory}
          className="flex items-center gap-1 px-3 py-2 bg-purple-600 hover:bg-purple-700 text-white text-sm rounded-lg"
        >
          <Plus className="w-4 h-4" />
          Category
        </button>
      </div>

      {importTarget && (
        <ChapterImportModal
          categoryId={importTarget.categoryId}
          subjectId={importTarget.subjectId}
          subjectName={importTarget.subjectName}
          onClose={() => setImportTarget(null)}
        />
      )}
    </div>
  );
}
