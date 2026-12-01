import React, { useState, useEffect } from 'react';
import { Clock } from 'lucide-react';

interface LiveClockProps {
  showIcon?: boolean;
  showSeconds?: boolean;
  showDay?: boolean;
  className?: string;
  badgeMode?: boolean;
}

export const LiveClock: React.FC<LiveClockProps> = ({
  showIcon = true,
  showSeconds = true,
  showDay = false,
  className = '',
  badgeMode = false,
}) => {
  const [time, setTime] = useState<Date>(new Date());

  useEffect(() => {
    const timer = setInterval(() => {
      setTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const days = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  const months = [
    'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
    'Jul', 'Ags', 'Sep', 'Okt', 'Nov', 'Des'
  ];

  const dayName = days[time.getDay()];
  const dateNum = time.getDate();
  const monthName = months[time.getMonth()];
  const year = time.getFullYear();

  const hours = String(time.getHours()).padStart(2, '0');
  const minutes = String(time.getMinutes()).padStart(2, '0');
  const seconds = String(time.getSeconds()).padStart(2, '0');

  const timeString = showSeconds
    ? `${hours}:${minutes}:${seconds}`
    : `${hours}:${minutes}`;

  const dateString = showDay
    ? `${dayName}, ${dateNum} ${monthName} ${year}`
    : `${dateNum} ${monthName} ${year}`;

  if (badgeMode) {
    return (
      <div
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-mono font-medium ${className}`}
        title="Waktu Real-Time Server & Operasional Kost (WIB)"
      >
        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0" />
        <span className="font-semibold text-slate-700 hidden sm:inline">WIB:</span>
        <span className="tabular-nums font-bold">{timeString}</span>
      </div>
    );
  }

  return (
    <div
      className={`inline-flex items-center gap-2 text-xs text-slate-600 font-mono ${className}`}
      title="Waktu Real-Time Operasional Kost Putri Dewi"
    >
      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0" />
      {showIcon && <Clock className="w-3.5 h-3.5 text-emerald-600 shrink-0" />}
      <span className="hidden sm:inline text-slate-500">{dateString}</span>
      <span className="text-slate-300 hidden sm:inline">·</span>
      <span className="font-bold text-slate-800 tabular-nums">{timeString} WIB</span>
    </div>
  );
};
