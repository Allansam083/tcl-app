'use client';

import { useState } from 'react';
import { Plus, Trash2, Tag } from 'lucide-react';
import { useStudyStore } from '@/lib/store/studyStore';

export function ResourceTypeManager() {
  const resourceTypes = useStudyStore((state) => state.resourceTypes);
  const addResourceType = useStudyStore((state) => state.addResourceType);
  const deleteResourceType = useStudyStore((state) => state.deleteResourceType);
  const [newType, setNewType] = useState('');
  const [isAdding, setIsAdding] = useState(false);

  const handleAdd = async () => {
    if (!newType.trim()) return;
    await addResourceType(newType.trim());
    setNewType('');
    setIsAdding(false);
  };

  const handleDelete = async (id: number | undefined, isDefault: boolean) => {
    if (!id || isDefault) return;
    if (!confirm('Delete this resource type? Historical sessions will keep their original type.')) return;
    await deleteResourceType(id);
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg border border-purple-200 dark:border-purple-700 p-4 mb-6">
      <div className="flex items-center gap-2 mb-4">
        <Tag className="w-5 h-5 text-purple-600 dark:text-purple-400" />
        <h3 className="font-semibold text-gray-900 dark:text-white">Resource Types</h3>
      </div>

      <div className="flex flex-wrap gap-2 mb-3">
        {resourceTypes.map((type) => (
          <span
            key={type.id}
            className="inline-flex items-center gap-1 px-3 py-1 text-sm rounded-full bg-purple-100 dark:bg-purple-900/40 text-purple-800 dark:text-purple-200 border border-purple-200 dark:border-purple-700"
          >
            {type.name}
            {!type.isDefault && (
              <button
                onClick={() => handleDelete(type.id, type.isDefault)}
                className="text-red-500 hover:text-red-700 dark:hover:text-red-400"
                title="Delete custom type"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            )}
          </span>
        ))}
      </div>

      {isAdding ? (
        <div className="flex gap-2">
          <input
            type="text"
            value={newType}
            onChange={(e) => setNewType(e.target.value)}
            placeholder="New resource type"
            className="flex-1 px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg"
            onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
          />
          <button
            onClick={handleAdd}
            className="px-3 py-2 bg-purple-600 hover:bg-purple-700 text-white text-sm rounded-lg"
          >
            Add
          </button>
          <button
            onClick={() => {
              setIsAdding(false);
              setNewType('');
            }}
            className="px-3 py-2 bg-gray-300 dark:bg-gray-600 text-gray-900 dark:text-white text-sm rounded-lg"
          >
            Cancel
          </button>
        </div>
      ) : (
        <button
          onClick={() => setIsAdding(true)}
          className="flex items-center gap-1 text-sm text-purple-600 dark:text-purple-400 hover:underline"
        >
          <Plus className="w-4 h-4" />
          Add custom resource type
        </button>
      )}
    </div>
  );
}
