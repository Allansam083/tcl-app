'use client';

import { useState } from 'react';
import { Upload, X, FileText } from 'lucide-react';
import { useStudyStore } from '@/lib/store/studyStore';
import { type ChapterImportSummary } from '@/lib/db';

interface ChapterImportModalProps {
  categoryId: number;
  subjectId: string;
  subjectName: string;
  onClose: () => void;
  onImported?: () => void;
}

function parseChapterText(text: string): string[] {
  return text
    .split('*')
    .map((part) => part.trim())
    .filter((part) => part.length > 0);
}

export function ChapterImportModal({
  categoryId,
  subjectId,
  subjectName,
  onClose,
  onImported,
}: ChapterImportModalProps) {
  const importChapters = useStudyStore((state) => state.importChapters);
  const [text, setText] = useState('');
  const [isImporting, setIsImporting] = useState(false);
  const [summary, setSummary] = useState<ChapterImportSummary | null>(null);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      setText(content);
      setSummary(null);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleImport = async () => {
    const chapterNames = parseChapterText(text);
    if (chapterNames.length === 0) {
      alert('No chapters found. Use * as separator between chapter names.');
      return;
    }

    setIsImporting(true);
    try {
      const result = await importChapters(categoryId, subjectId, chapterNames);
      setSummary(result);
      onImported?.();
    } catch (error) {
      console.error('Import error:', error);
      alert('Error importing chapters');
    } finally {
      setIsImporting(false);
    }
  };

  const previewCount = parseChapterText(text).length;

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center p-4">
      <div className="bg-white dark:bg-gray-800 rounded-lg w-full max-w-lg max-h-[90vh] overflow-y-auto border border-purple-200 dark:border-purple-700">
        <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center gap-2">
            <Upload className="w-5 h-5 text-purple-600 dark:text-purple-400" />
            <h3 className="font-semibold text-gray-900 dark:text-white">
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

        <div className="p-4 space-y-4">
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Paste text or upload a .txt file. Chapters are separated by <strong>*</strong>.
            Duplicates are ignored.
          </p>

          <label className="flex items-center justify-center gap-2 p-3 border-2 border-dashed border-purple-300 dark:border-purple-700 rounded-lg cursor-pointer hover:bg-purple-50 dark:hover:bg-purple-900/20 transition-colors">
            <FileText className="w-5 h-5 text-purple-600 dark:text-purple-400" />
            <span className="text-sm text-purple-700 dark:text-purple-300">Upload .txt file</span>
            <input type="file" accept=".txt,text/plain" onChange={handleFileUpload} className="hidden" />
          </label>

          <textarea
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              setSummary(null);
            }}
            placeholder="Chapter 1*Chapter 2*Chapter 3"
            rows={6}
            className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg resize-none"
          />

          {previewCount > 0 && !summary && (
            <p className="text-sm text-gray-500 dark:text-gray-400">
              {previewCount} chapter{previewCount !== 1 ? 's' : ''} detected
            </p>
          )}

          {summary && (
            <div className="bg-purple-50 dark:bg-purple-900/30 rounded-lg p-4 border border-purple-200 dark:border-purple-700">
              <h4 className="font-semibold text-gray-900 dark:text-white mb-2">Import Summary</h4>
              <div className="grid grid-cols-3 gap-2 text-center">
                <div>
                  <div className="text-2xl font-bold text-green-600 dark:text-green-400">
                    {summary.imported}
                  </div>
                  <div className="text-xs text-gray-600 dark:text-gray-400">Imported</div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-orange-600 dark:text-orange-400">
                    {summary.duplicates}
                  </div>
                  <div className="text-xs text-gray-600 dark:text-gray-400">Duplicates</div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-purple-600 dark:text-purple-400">
                    {summary.total}
                  </div>
                  <div className="text-xs text-gray-600 dark:text-gray-400">Total Processed</div>
                </div>
              </div>
            </div>
          )}

          <div className="flex gap-2">
            <button
              onClick={handleImport}
              disabled={isImporting || !text.trim()}
              className="flex-1 bg-purple-600 hover:bg-purple-700 disabled:bg-gray-400 text-white font-medium py-2 rounded-lg transition-colors"
            >
              {isImporting ? 'Importing...' : summary ? 'Import Again' : 'Import'}
            </button>
            <button
              onClick={onClose}
              className="px-4 bg-gray-300 dark:bg-gray-600 hover:bg-gray-400 dark:hover:bg-gray-700 text-gray-900 dark:text-white font-medium py-2 rounded-lg"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
