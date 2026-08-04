import React, { useState, useEffect } from 'react';
import { FocusSession } from '../types';
import { Widget } from './Widget';
import { BrainCircuitIcon, StopIcon } from './icons/Icons';

interface FocusWidgetProps {
  session: FocusSession;
  onStartClick: () => void;
  onStopClick: () => void;
}

const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60).toString().padStart(2, '0');
    const secs = (seconds % 60).toString().padStart(2, '0');
    return `${mins}:${secs}`;
};

export const FocusWidget: React.FC<FocusWidgetProps> = ({ session, onStartClick, onStopClick }) => {
    const [remainingTime, setRemainingTime] = useState(0);

    useEffect(() => {
        if (!session.isActive || session.isPaused) {
            return;
        }

        const calculateRemaining = () => {
            const now = Date.now();
            const elapsed = (now - (session.startTime || now)) / 1000;
            return Math.max(0, session.duration * 60 - elapsed);
        };

        setRemainingTime(calculateRemaining());

        const interval = setInterval(() => {
            const remaining = calculateRemaining();
            setRemainingTime(remaining);
            if (remaining <= 0) {
                onStopClick(); // Auto-stop when timer finishes
            }
        }, 1000);

        return () => clearInterval(interval);
    }, [session.isActive, session.isPaused, session.startTime, session.duration, onStopClick]);

    return (
        <Widget title="Focus Mode" icon={<BrainCircuitIcon />}>
            {session.isActive ? (
                <div className="flex flex-col items-center justify-center h-full text-center">
                    <p className="text-4xl font-bold font-mono text-green-400">{formatTime(Math.round(remainingTime))}</p>
                    <p className="text-sm text-gray-400 mt-1">{session.isPaused ? 'Paused' : 'Focusing...'}</p>
                    <button
                        onClick={onStopClick}
                        className="mt-4 flex items-center justify-center space-x-2 bg-red-600/50 hover:bg-red-600/80 text-white font-bold py-2 px-4 rounded-lg transition-colors text-sm"
                    >
                        <StopIcon className="h-4 w-4" />
                        <span>End Session</span>
                    </button>
                </div>
            ) : (
                <div className="flex flex-col items-center justify-center h-full text-center">
                    <p className="text-gray-400 mb-4">Block out distractions and concentrate on what matters most.</p>
                    <button
                        onClick={onStartClick}
                        className="w-full bg-gradient-to-r from-green-500 to-teal-500 hover:from-green-600 hover:to-teal-600 text-white font-bold py-3 px-4 rounded-lg transition-all duration-300 shadow-lg shadow-green-500/20 transform hover:scale-105"
                    >
                        Start Focus Session
                    </button>
                </div>
            )}
        </Widget>
    );
};