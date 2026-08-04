import React from 'react';
import { Widget } from './Widget';
import { ClockRewindIcon } from './icons/Icons';

interface TimeSavedWidgetProps {
  timeSavedInMinutes: number;
}

export const TimeSavedWidget: React.FC<TimeSavedWidgetProps> = ({ timeSavedInMinutes }) => {
  const hoursSaved = (timeSavedInMinutes / 60).toFixed(1);

  return (
    <Widget title="Time Saved" icon={<ClockRewindIcon />}>
      <div className="flex flex-col items-center justify-center text-center h-full min-h-[10rem] p-4 bg-gradient-to-br from-blue-900/50 to-slate-800/30 rounded-lg">
        <p className="text-sm text-slate-400">This month, Nova saved you</p>
        <p className="text-6xl font-bold my-2 text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 to-blue-400">
          {hoursSaved}
        </p>
        <p className="text-xl font-semibold text-slate-300">hours</p>
        <p className="text-xs text-slate-500 mt-2">...of planning & organizing.</p>
      </div>
    </Widget>
  );
};
