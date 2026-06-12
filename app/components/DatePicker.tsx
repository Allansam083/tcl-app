'use client';

import { useAppStore } from '@/lib/store/appStore';
import { format, parse, subDays, addDays } from 'date-fns';
import { ChevronLeft, ChevronRight, Calendar } from 'lucide-react';

export function DatePicker() {
  const selectedDate = useAppStore((state) => state.selectedDate);
  const setSelectedDate = useAppStore((state) => state.setSelectedDate);
  const getTodayDate = useAppStore((state) => state.getTodayDate);

  const handlePrevDay = () => {
    const parsedDate = parse(selectedDate, 'yyyy-MM-dd', new Date());
    const prevDate = subDays(parsedDate, 1);
    setSelectedDate(format(prevDate, 'yyyy-MM-dd'));
  };

  const handleNextDay = () => {
    const parsedDate = parse(selectedDate, 'yyyy-MM-dd', new Date());
    const nextDate = addDays(parsedDate, 1);
    setSelectedDate(format(nextDate, 'yyyy-MM-dd'));
  };

  const handleToday = () => {
    setSelectedDate(getTodayDate());
  };

  const isToday = selectedDate === getTodayDate();
  const displayDate = format(parse(selectedDate, 'yyyy-MM-dd', new Date()), 'EEE, MMM d, yyyy');

  return (
    <div className="flex items-center justify-between gap-2 px-4 py-3 bg-gray-50 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
      <button
        onClick={handlePrevDay}
        className="p-2 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-lg transition-colors"
        aria-label="Previous day"
      >
        <ChevronLeft className="w-5 h-5" />
      </button>

      <div className="flex-1 text-center">
        <div className="flex items-center justify-center gap-2">
          <Calendar className="w-4 h-4 text-gray-500 dark:text-gray-400" />
          <span className="font-medium text-gray-900 dark:text-white">{displayDate}</span>
        </div>
      </div>

      <button
        onClick={handleNextDay}
        className="p-2 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-lg transition-colors"
        aria-label="Next day"
      >
        <ChevronRight className="w-5 h-5" />
      </button>

      {!isToday && (
        <button
          onClick={handleToday}
          className="px-3 py-1 text-xs font-medium bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          Today
        </button>
      )}
    </div>
  );
}
