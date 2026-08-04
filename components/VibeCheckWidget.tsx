
import React from 'react';
import { Widget } from './Widget';
import { UserMood } from '../types';
import { HeartIcon } from './icons/Icons';

interface VibeCheckWidgetProps {
  currentMood: UserMood;
  onSetMood: (mood: UserMood) => void;
}

const MoodButton: React.FC<{ 
    mood: UserMood; 
    icon: string; 
    label: string; 
    isActive: boolean; 
    onClick: () => void; 
    activeColor: string;
}> = ({ mood, icon, label, isActive, onClick, activeColor }) => (
    <button 
        onClick={onClick}
        className={`group relative flex flex-col items-center justify-center p-3 rounded-xl transition-all duration-300 ${
            isActive 
            ? `${activeColor} scale-105 shadow-lg` 
            : 'bg-slate-800/50 hover:bg-slate-700/70 hover:scale-105'
        }`}
    >
        <span className="text-2xl mb-1 filter drop-shadow-md group-hover:animate-bounce">{icon}</span>
        <span className={`text-[10px] font-bold uppercase tracking-wider ${isActive ? 'text-white' : 'text-slate-400'}`}>
            {label}
        </span>
        {isActive && (
            <div className="absolute inset-0 rounded-xl bg-white/10 animate-pulse pointer-events-none"></div>
        )}
    </button>
);

export const VibeCheckWidget: React.FC<VibeCheckWidgetProps> = ({ currentMood, onSetMood }) => {
  return (
    <Widget title="Vibe Check" icon={<HeartIcon />}>
      <p className="text-xs text-slate-400 mb-3 text-center">How are you feeling? Nova & Odogwu will adapt.</p>
      <div className="grid grid-cols-4 gap-2">
        <MoodButton 
            mood="energetic" 
            icon="🔥" 
            label="Hype" 
            isActive={currentMood === 'energetic'} 
            onClick={() => onSetMood('energetic')}
            activeColor="bg-gradient-to-br from-orange-500 to-red-500"
        />
        <MoodButton 
            mood="balanced" 
            icon="🧘" 
            label="Chill" 
            isActive={currentMood === 'balanced'} 
            onClick={() => onSetMood('balanced')}
            activeColor="bg-gradient-to-br from-blue-500 to-cyan-500"
        />
        <MoodButton 
            mood="tired" 
            icon="😴" 
            label="Low" 
            isActive={currentMood === 'tired'} 
            onClick={() => onSetMood('tired')}
            activeColor="bg-gradient-to-br from-indigo-500 to-purple-500"
        />
        <MoodButton 
            mood="stressed" 
            icon="😤" 
            label="Tense" 
            isActive={currentMood === 'stressed'} 
            onClick={() => onSetMood('stressed')}
            activeColor="bg-gradient-to-br from-red-600 to-pink-700"
        />
      </div>
    </Widget>
  );
};
