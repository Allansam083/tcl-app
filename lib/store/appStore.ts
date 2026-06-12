import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface AppState {
  darkMode: boolean;
  theme: 'light' | 'dark';
  selectedDate: string; // YYYY-MM-DD
  setDarkMode: (darkMode: boolean) => void;
  setTheme: (theme: 'light' | 'dark') => void;
  setSelectedDate: (date: string) => void;
  getTodayDate: () => string;
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      darkMode: false,
      theme: 'light',
      selectedDate: new Date().toISOString().split('T')[0],
      setDarkMode: (darkMode) => set({ darkMode }),
      setTheme: (theme) => set({ theme }),
      setSelectedDate: (date) => set({ selectedDate: date }),
      getTodayDate: () => new Date().toISOString().split('T')[0],
    }),
    {
      name: 'app-storage',
    }
  )
);
