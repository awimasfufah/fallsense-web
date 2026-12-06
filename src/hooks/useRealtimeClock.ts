import { useEffect, useState } from 'react';
import { getIndonesianDate, getIndonesianTime } from '../utils/date';

export function useRealtimeClock() {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  return {
    now,
    date: getIndonesianDate(now),
    time: getIndonesianTime(now),
  };
}
