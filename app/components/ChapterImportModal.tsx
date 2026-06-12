'use client';

import { useState } from 'react';
import { Upload, X, FileText, Check, AlertCircle, ArrowLeft } from 'lucide-react';
import { useStudyStore } from '@/lib/store/studyStore';
import clsx from 'clsx';

interface ChapterImportModalProps {
  categoryId: number;
  subjectId: string;
  subjectName: string;
  onClose: () => void;
  onImported?: () => void;
}

export function ChapterImportModal({
  categoryId,
  subjectId,
  subjectName,
  onClose,
  onImported,
}: ChapterImportModalProps) {
  const categories = useStudyStore((state) => state.categories);
  const importChapters = useStudyStore((state) => state.importChapters);

  const [text, setText] = useState('');
  const [step, setStep] = useState<'input' | 'preview'>('input');
  const [isImporting, setIsImporting] = useState(false);

  // Preview arrays
  const [chaptersToAdd, setChaptersToAdd] = useState<string[]>([]);
  const [chaptersToSkip, setChaptersToSkip] = useState<{ name: string; reason: string }[]>([]);

  // Find existing chapters for duplicate check
  const category = categories.find((c) => c.id === categoryId);
  const subject = category?.subjects.find((s) => s.id === subjectId);
  const existingChapters = subject?.chapters || [];

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      setText(content);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleGeneratePreview = () => {
    const rawChapters = text
      .split('*')
      .map((part) => part.trim())
      .filter((part) => part.length > 0);

    if (rawChapters.length === 0) {
      alert('No chapters found. Please enter chapter names separated by "*".');
      return;
    }

    const existingNames = new Set(existingChapters.map((ch) => ch.name.toLowerCase()));
    const seenInImport = new Set<string>();

    const toAdd: string[] = [];
    const toSkip: { name: string; reason: string }[] = [];

    for (const name of rawChapters) {
      const key = name.toLowerCase();
      if (existingNames.has(key)) {
        toSkip.push({ name, reason: 'already exists' });
      } else if (seenInImport.has(key)) {
        toSkip.push({ name, reason: 'duplicate in import' });
      } else {
        toAdd.push(name);
        seenInImport.add(key);
      }
    }

    setChaptersToAdd(toAdd);
    setChaptersToSkip(toSkip);
    setStep('preview');
  };

  const handleConfirmImport = async () => {
    if (chaptersToAdd.length === 0) {
      alert('No new chapters to import.');
      return;
    }

    setIsImporting(true);
    try {
      // Import only the valid, deduplicated chapters
      await importChapters(categoryId, subjectId, chaptersToAdd);
      onImported?.();
      onClose();
    } catch (error) {
      console.error('Import error:', error);
      alert('Error importing chapters');
    } finally {
      setIsImporting(false);
    }
  };

  const detectedCount = text
    .split('*')
    .map((part) => part.trim())
    .filter((part) => part.length > 0).length;

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center p-4">
      <div className="bg-white dark:bg-gray-800 rounded-lg w-full max-w-lg max-h-[90vh] flex flex-col border border-purple-250 dark:border-purple-800 shadow-xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700 shrink-0">
          <div className="flex items-center gap-2">
            <Upload className="w-5 h-5 text-purple-600 dark:text-purple-400" />
            <h3 className="font-semibold text-gray-900 dark:text-white text-sm sm:text-base">
              Import Chapters — {subjectName}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-4 overflow-y-auto space-y-4 flex-1">
          {step === 'input' ? (
            <>
              <p className="text-xs text-gray-600 dark:text-gray-400 leading-relaxed">
                Paste list of chapters or upload a <strong>.txt</strong> file. Use <strong>*</strong> as a separator between chapter names. Duplicates will be filtered.
              </p>

              {/* File Upload */}
              <label className="flex items-center justify-center gap-2 p-3 border-2 border-dashed border-purple-300 dark:border-purple-700 rounded-lg cursor-pointer hover:bg-purple-50 dark:hover:bg-purple-900/25 transition-colors">
                <FileText className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                <span className="text-xs font-semibold text-purple-700 dark:text-purple-300">Upload .txt file</span>
                <input type="file" accept=".txt,text/plain" onChange={handleFileUpload} className="hidden" />
              </label>

              {/* Textarea */}
              <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Percentages&#10;*&#10;Profit and Loss&#10;*&#10;Time and Work"
                rows={8}
                className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg resize-none focus:ring-1 focus:ring-purple-500 focus:outline-none"
              />

              {detectedCount > 0 && (
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  {detectedCount} chapter{detectedCount !== 1 ? 's' : ''} detected. Click Preview to view.
                </p>
              )}

              {/* Actions */}
              <div className="flex gap-2 pt-2">
                <button
                  onClick={handleGeneratePreview}
                  disabled={!text.trim()}
                  className="flex-1 bg-purple-600 hover:bg-purple-700 disabled:bg-gray-300 dark:disabled:bg-gray-700 disabled:text-gray-500 text-white text-xs font-bold py-2.5 rounded-lg transition-colors"
                >
                  Preview Import
                </button>
                <button
                  onClick={onClose}
                  className="px-4 bg-gray-150 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-650 text-gray-700 dark:text-gray-300 text-xs font-bold py-2.5 rounded-lg transition-colors"
                >
                  Cancel
                </button>
              </div>
            </>
          ) : (
            <>
              {/* Counts Header */}
              <div className="bg-purple-50 dark:bg-purple-900/20 rounded-lg p-3 border border-purple-150 dark:border-purple-800 text-xs">
                <h4 className="font-semibold text-gray-900 dark:text-white mb-2">Import Summary</h4>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="p-1 rounded bg-white dark:bg-gray-850">
                    <div className="text-base font-bold text-gray-900 dark:text-white">
                      {chaptersToAdd.length + chaptersToSkip.length}
                    </div>
                    <div className="text-[10px] text-gray-500">Processed</div>
                  </div>
                  <div className="p-1 rounded bg-green-50 dark:bg-green-950/20">
                    <div className="text-base font-bold text-green-600 dark:text-green-400">
                      {chaptersToAdd.length}
                    </div>
                    <div className="text-[10px] text-green-600 dark:text-green-400">To Add</div>
                  </div>
                  <div className="p-1 rounded bg-gray-100 dark:bg-gray-700">
                    <div className="text-base font-bold text-gray-600 dark:text-gray-400">
                      {chaptersToSkip.length}
                    </div>
                    <div className="text-[10px] text-gray-500">To Skip</div>
                  </div>
                </div>
              </div>

              {/* Chapters to Add */}
              <div className="space-y-1.5">
                <h4 className="text-xs font-bold text-green-700 dark:text-green-450 uppercase tracking-wider flex items-center gap-1">
                  <Check className="w-3.5 h-3.5" />
                  Chapters to Add ({chaptersToAdd.length})
                </h4>
                <div className="max-h-36 overflow-y-auto border border-gray-150 dark:border-gray-750 p-2 rounded-lg bg-gray-50 dark:bg-gray-850/50 text-xs space-y-1">
                  {chaptersToAdd.length > 0 ? (
                    chaptersToAdd.map((name, idx) => (
                      <div key={idx} className="text-green-700 dark:text-green-400 truncate flex items-center gap-1">
                        <span>✓</span>
                        <span>{name}</span>
                      </div>
                    ))
                  ) : (
                    <p className="text-gray-400 text-center py-2">No new chapters to add.</p>
                  )}
                </div>
              </div>

              {/* Chapters to Skip */}
              <div className="space-y-1.5">
                <h4 className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5" />
                  Chapters to Skip ({chaptersToSkip.length})
                </h4>
                <div className="max-h-36 overflow-y-auto border border-gray-150 dark:border-gray-750 p-2 rounded-lg bg-gray-50 dark:bg-gray-850/50 text-xs space-y-1">
                  {chaptersToSkip.length > 0 ? (
                    chaptersToSkip.map((item, idx) => (
                      <div key={idx} className="text-gray-500 dark:text-gray-400 truncate flex items-center gap-1">
                        <span>•</span>
                        <span>
                          {item.name}{' '}
                          <span className="text-[10px] text-orange-600 dark:text-orange-400 font-medium">
                            ({item.reason})
                          </span>
                        </span>
                      </div>
                    ))
                  ) : (
                    <p className="text-gray-400 text-center py-2">No skipped chapters.</p>
                  )}
                </div>
              </div>

              {/* Actions */}
              <div className="flex gap-2 pt-2">
                <button
                  onClick={handleConfirmImport}
                  disabled={isImporting || chaptersToAdd.length === 0}
                  className="flex-1 bg-purple-600 hover:bg-purple-700 disabled:bg-gray-400 text-white text-xs font-bold py-2.5 rounded-lg transition-colors"
                >
                  {isImporting ? 'Importing...' : 'Confirm Import'}
                </button>
                <button
                  onClick={() => setStep('input')}
                  className="flex items-center justify-center gap-1 px-4 bg-gray-150 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-650 text-gray-700 dark:text-gray-300 text-xs font-bold py-2.5 rounded-lg transition-colors"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Back
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
