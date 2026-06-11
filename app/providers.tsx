'use client';

import { useEffect } from 'react';
import { initializeDatabase } from '@/lib/db';
import { useStudyStore } from '@/lib/store/studyStore';

export function ClientProvider({ children }: { children: React.ReactNode }) {
  const loadCategories = useStudyStore((state) => state.loadCategories);
  const loadResourceTypes = useStudyStore((state) => state.loadResourceTypes);

  useEffect(() => {
    const init = async () => {
      try {
        await initializeDatabase();
        await loadCategories();
        await loadResourceTypes();
      } catch (error) {
        console.error('Error initializing database:', error);
      }
    };

    init();
  }, [loadCategories, loadResourceTypes]);

  return <>{children}</>;
}
