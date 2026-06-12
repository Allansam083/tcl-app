import { format, parse, startOfWeek, endOfWeek, eachDayOfInterval, subDays, startOfMonth } from 'date-fns';

export const formatDate = (date: string | Date): string => {
  if (typeof date === 'string') return date;
  return format(date, 'yyyy-MM-dd');
};

export const getTodayDate = (): string => {
  return format(new Date(), 'yyyy-MM-dd');
};

export const getDateRange = (date: string): { start: Date; end: Date } => {
  const parsedDate = parse(date, 'yyyy-MM-dd', new Date());
  return {
    start: startOfWeek(parsedDate),
    end: endOfWeek(parsedDate),
  };
};

export const getWeekDates = (date: string): string[] => {
  const parsedDate = parse(date, 'yyyy-MM-dd', new Date());
  const { start, end } = getDateRange(date);
  return eachDayOfInterval({ start, end }).map((d) => formatDate(d));
};

export const getMonthDates = (date: string): string[] => {
  const parsedDate = parse(date, 'yyyy-MM-dd', new Date());
  const start = startOfMonth(parsedDate);
  const end = new Date(parsedDate.getFullYear(), parsedDate.getMonth() + 1, 0);
  return eachDayOfInterval({ start, end }).map((d) => formatDate(d));
};

export const getLast30Days = (): string[] => {
  const today = new Date();
  const dates: string[] = [];
  for (let i = 29; i >= 0; i--) {
    const date = subDays(today, i);
    dates.push(formatDate(date));
  }
  return dates;
};

export const getDayOfWeek = (date: string): number => {
  const parsedDate = parse(date, 'yyyy-MM-dd', new Date());
  return parsedDate.getDay();
};

export const getDayName = (dayOfWeek: number): string => {
  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  return days[dayOfWeek];
};

export const getFormattedDate = (date: string): string => {
  const parsedDate = parse(date, 'yyyy-MM-dd', new Date());
  return format(parsedDate, 'MMM dd, yyyy');
};

export const calculateStreak = (dates: string[], currentDate: string = getTodayDate()): number => {
  const sortedDates = [...dates].sort().reverse();
  let streak = 0;
  let checkDate = parse(currentDate, 'yyyy-MM-dd', new Date());

  for (const date of sortedDates) {
    const parsedDate = parse(date, 'yyyy-MM-dd', new Date());
    if (
      checkDate.getFullYear() === parsedDate.getFullYear() &&
      checkDate.getMonth() === parsedDate.getMonth() &&
      checkDate.getDate() === parsedDate.getDate()
    ) {
      streak++;
      checkDate = subDays(checkDate, 1);
    } else if (checkDate > parsedDate) {
      break;
    }
  }

  return streak;
};

export const calculateDaysSince = (date: string): number => {
  const parsedDate = parse(date, 'yyyy-MM-dd', new Date());
  const today = new Date();
  const diffTime = today.getTime() - parsedDate.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  return diffDays;
};
