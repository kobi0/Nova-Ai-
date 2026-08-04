
import React, { useState, useEffect } from 'react';
import { Widget } from './Widget';
import { HeartIcon, GoogleFitIcon, AppleHealthIcon, CheckmarkIcon, SyncIcon } from './icons/Icons';
import { HealthConnectionStatus, HealthService, SyncStatus } from '../types';

interface HealthWidgetProps {
    data: {
        steps: number;
        targetSteps: number;
        sleepHours: number;
        heartRate: number;
    };
    connections: HealthConnectionStatus;
    onToggleConnection: (service: HealthService) => void;
    syncStatus: SyncStatus;
    isGuest: boolean;
}

export interface Habit {
    id: string;
    name: string;
    icon: string;
    completedDates: Record<string, boolean>; // YYYY-MM-DD -> boolean
    createdAt: string;
}

const STORAGE_KEY = 'nova_health_habits_v1';

const DEFAULT_HABITS: Habit[] = [
    { id: 'h-hydration', name: 'Hydration', icon: '💧', completedDates: {}, createdAt: new Date().toISOString() },
    { id: 'h-meditation', name: 'Meditation', icon: '🧘', completedDates: {}, createdAt: new Date().toISOString() },
    { id: 'h-workout', name: 'Daily Workout', icon: '🏃', completedDates: {}, createdAt: new Date().toISOString() },
    { id: 'h-reading', name: 'Reading', icon: '📚', completedDates: {}, createdAt: new Date().toISOString() },
];

const PRESET_EMOJIS = ['💧', '🧘', '🏃', '📚', '🥗', '💊', '😴', '🧠', '✨', '⚡'];

const getLocalDateString = (date: Date): string => {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
};

const getPast7Days = () => {
    const days = [];
    const today = new Date();
    for (let i = 6; i >= 0; i--) {
        const target = new Date();
        target.setDate(today.getDate() - i);
        const dateStr = getLocalDateString(target);
        const dayName = target.toLocaleDateString('en-US', { weekday: 'short' });
        const dayNum = target.getDate();
        days.push({
            dateStr,
            dayName,
            dayNum,
            isToday: i === 0,
        });
    }
    return days;
};

const calculateStreak = (completedDates: Record<string, boolean>): number => {
    let streak = 0;
    const today = new Date();
    const todayStr = getLocalDateString(today);
    
    let checkDate = new Date();
    const startFromToday = !!completedDates[todayStr];
    
    if (!startFromToday) {
        checkDate.setDate(today.getDate() - 1);
        const yesterdayStr = getLocalDateString(checkDate);
        if (!completedDates[yesterdayStr]) {
            return 0;
        }
    } else {
        checkDate = today;
    }

    const curr = new Date(checkDate);
    while (true) {
        const dStr = getLocalDateString(curr);
        if (completedDates[dStr]) {
            streak++;
            curr.setDate(curr.getDate() - 1);
        } else {
            break;
        }
    }
    return streak;
};

const ServiceButton: React.FC<{
    service: HealthService;
    name: string;
    icon: React.ReactNode;
    isConnected: boolean;
    onClick: (service: HealthService) => void;
    syncStatus: SyncStatus;
    isGuest: boolean;
}> = ({ service, name, icon, isConnected, onClick, syncStatus, isGuest }) => {
    const isSyncing = syncStatus !== 'idle' && syncStatus !== 'synced' && syncStatus !== 'error';
    const isDisabled = isSyncing || isGuest;
    
    const getButtonContent = () => {
        if (isSyncing && !isConnected) return { text: 'Connecting...', icon: <SyncIcon className="h-5 w-5 animate-spin"/> };
        if (isSyncing && isConnected) return { text: 'Syncing...', icon: <SyncIcon className="h-5 w-5 animate-spin"/> };
        if (isConnected) return { text: 'Connected', icon: <CheckmarkIcon className="h-4 w-4" /> };
        return { text: name, icon: icon };
    };

    const { text, icon: dynamicIcon } = getButtonContent();

    return (
        <button 
            onClick={() => onClick(service)}
            disabled={isDisabled}
            title={isGuest ? "Sign in to connect health services" : ""}
            className={`relative group w-full flex items-center justify-center space-x-2 font-bold py-3 px-4 rounded-xl transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed border-2 active:scale-[0.98]
                ${isConnected 
                    ? 'bg-green-600 text-white shadow-lg shadow-green-500/20 border-green-700' 
                    : 'bg-slate-800 text-slate-200 shadow-lg shadow-black/30 border-slate-700'
                }`}
        >
            <span className="absolute inset-0 bg-gradient-to-b from-white/10 to-transparent rounded-xl"></span>
            <span className="absolute inset-0 rounded-xl shadow-inner shadow-black/30"></span>
            
            <span className="relative flex items-center justify-center space-x-2">
                {dynamicIcon}
                <span>{text}</span>
            </span>
        </button>
    );
};


export const HealthWidget: React.FC<HealthWidgetProps> = ({ data, connections, onToggleConnection, syncStatus, isGuest }) => {
    const stepPercentage = Math.min((data.steps / data.targetSteps) * 100, 100);
    const animationDuration = data.heartRate > 0 ? `${60 / data.heartRate}s` : '1.5s';
    const heartIconStyle = { animationDuration };

    // Habit Tracking State
    const [habits, setHabits] = useState<Habit[]>(() => {
        try {
            const saved = localStorage.getItem(STORAGE_KEY);
            if (saved) {
                const parsed = JSON.parse(saved);
                if (Array.isArray(parsed) && parsed.length > 0) {
                    return parsed;
                }
            }
        } catch (e) {
            console.warn("Failed to load habits from localStorage:", e);
        }
        return DEFAULT_HABITS;
    });

    const [isAddingHabit, setIsAddingHabit] = useState(false);
    const [newHabitName, setNewHabitName] = useState('');
    const [selectedEmoji, setSelectedEmoji] = useState('💧');

    useEffect(() => {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(habits));
        } catch (e) {
            console.warn("Failed to save habits to localStorage:", e);
        }
    }, [habits]);

    const days = getPast7Days();
    const todayStr = getLocalDateString(new Date());

    const toggleHabitDate = (habitId: string, dateStr: string) => {
        setHabits(prev => prev.map(h => {
            if (h.id !== habitId) return h;
            const isCurrentlyDone = !!h.completedDates[dateStr];
            const updated = { ...h.completedDates };
            if (isCurrentlyDone) {
                delete updated[dateStr];
            } else {
                updated[dateStr] = true;
            }
            return { ...h, completedDates: updated };
        }));
    };

    const handleAddHabit = (e?: React.FormEvent) => {
        if (e) e.preventDefault();
        const trimmed = newHabitName.trim();
        if (!trimmed) return;

        const newHabit: Habit = {
            id: `h-${Date.now()}`,
            name: trimmed,
            icon: selectedEmoji,
            completedDates: {},
            createdAt: new Date().toISOString()
        };

        setHabits(prev => [...prev, newHabit]);
        setNewHabitName('');
        setIsAddingHabit(false);
    };

    const handleDeleteHabit = (habitId: string) => {
        setHabits(prev => prev.filter(h => h.id !== habitId));
    };

    const completedTodayCount = habits.filter(h => !!h.completedDates[todayStr]).length;

    const formatDate = (date?: Date) => {
        if (!date) return 'Never';
        return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    };

    return (
        <Widget title="Health & Wellness" icon={<HeartIcon className="text-red-500 animate-heartbeat-pulse" style={heartIconStyle} />}>
            <div className="flex flex-col h-full space-y-5">
                <div className="flex justify-between items-center">
                    <div className="flex items-center space-x-2">
                        <div className={`w-2 h-2 rounded-full ${syncStatus === 'fetching' ? 'bg-blue-400 animate-pulse' : 'bg-green-400'}`}></div>
                        <span className="text-[10px] text-slate-400 uppercase font-bold tracking-widest">
                            {syncStatus === 'fetching' ? 'Live Syncing...' : 'Encrypted & Secure'}
                        </span>
                    </div>
                    {connections.lastSynced && (
                        <span className="text-[10px] text-slate-500">Updated {formatDate(connections.lastSynced)}</span>
                    )}
                </div>

                <div className="space-y-4">
                    <div>
                        <div className="flex justify-between items-end mb-1">
                            <p className="text-sm font-semibold text-slate-400">Daily Steps</p>
                            <p className="font-bold text-blue-400">{data.steps.toLocaleString()} <span className="text-sm font-normal text-slate-500">/ {data.targetSteps.toLocaleString()}</span></p>
                        </div>
                        <div className="w-full bg-slate-700 rounded-full h-2.5">
                            <div className="bg-gradient-to-r from-blue-400 to-blue-600 h-2.5 rounded-full shadow-[0_0_10px_rgba(59,130,246,0.5)] transition-all duration-1000" style={{ width: `${stepPercentage}%` }}></div>
                        </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4 text-center">
                        <div className="bg-gradient-to-br from-slate-700/40 to-slate-800/60 p-3 rounded-lg border border-white/10 shadow-lg group hover:border-purple-500/30 transition-colors">
                            <p className="text-sm text-slate-400">Sleep</p>
                            <p className="text-xl font-bold text-purple-400">{data.sleepHours.toFixed(1)} <span className="text-base font-normal">hrs</span></p>
                        </div>
                        <div className="bg-gradient-to-br from-slate-700/40 to-slate-800/60 p-3 rounded-lg border border-white/10 shadow-lg relative overflow-hidden group hover:border-red-500/30 transition-colors">
                            <p className="text-sm text-slate-400">Heart Rate</p>
                            <p className="text-xl font-bold text-red-400 relative z-10">{data.heartRate} <span className="text-base font-normal">bpm</span></p>
                             <svg viewBox="0 0 100 40" className="absolute bottom-0 left-0 w-full h-1/2 z-0 opacity-20" preserveAspectRatio="none">
                                <path
                                    d="M0,20 L10,20 L15,10 L25,30 L35,15 L45,20 L50,20 L55,25 L65,5 L75,22 L85,20 L100,20"
                                    fill="none"
                                    stroke="#ef4444"
                                    strokeWidth="2"
                                    className="animate-pulse-line"
                                />
                            </svg>
                        </div>
                    </div>
                </div>

                {/* Daily Habit Tracking Grid Section */}
                <div className="pt-4 border-t border-slate-700/80 space-y-3">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-2">
                            <h4 className="text-xs font-black uppercase tracking-wider text-slate-200">
                                Daily Habit Grid
                            </h4>
                            <span className="text-[9px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                                {completedTodayCount}/{habits.length} Today
                            </span>
                        </div>
                        <button
                            onClick={() => setIsAddingHabit(!isAddingHabit)}
                            className="text-[10px] font-bold px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white transition-all shadow-md active:scale-95 flex items-center space-x-1"
                        >
                            <span>{isAddingHabit ? 'Cancel' : '+ Add Habit'}</span>
                        </button>
                    </div>

                    {/* Today Overall Progress Bar */}
                    {habits.length > 0 && (
                        <div className="bg-slate-900/50 p-2.5 rounded-xl border border-white/5 space-y-1.5">
                            <div className="flex items-center justify-between text-[10px] text-slate-400 font-bold uppercase tracking-wider">
                                <span>Today's Habit Progress</span>
                                <span className="text-emerald-400 font-extrabold">{Math.round((completedTodayCount / habits.length) * 100)}%</span>
                            </div>
                            <div className="w-full bg-slate-800 rounded-full h-2 overflow-hidden border border-slate-700/60 p-0.5">
                                <div
                                    className="bg-gradient-to-r from-emerald-500 via-teal-400 to-green-400 h-full rounded-full transition-all duration-500 ease-out shadow-[0_0_12px_rgba(16,185,129,0.6)]"
                                    style={{ width: `${Math.round((completedTodayCount / habits.length) * 100)}%` }}
                                />
                            </div>
                        </div>
                    )}

                    {/* Add Custom Habit Form */}
                    {isAddingHabit && (
                        <form onSubmit={handleAddHabit} className="bg-slate-900/90 border border-indigo-500/30 p-3 rounded-xl space-y-2.5 animate-fadeIn">
                            <p className="text-[10px] font-bold text-indigo-300 uppercase tracking-wide">Create Custom Habit</p>
                            
                            {/* Emoji selector */}
                            <div className="flex items-center space-x-1.5 overflow-x-auto pb-1">
                                {PRESET_EMOJIS.map(emoji => (
                                    <button
                                        type="button"
                                        key={emoji}
                                        onClick={() => setSelectedEmoji(emoji)}
                                        className={`text-base p-1.5 rounded-lg transition-all ${selectedEmoji === emoji ? 'bg-indigo-600 scale-110 shadow-md ring-1 ring-white' : 'bg-slate-800/80 hover:bg-slate-700'}`}
                                    >
                                        {emoji}
                                    </button>
                                ))}
                            </div>

                            <div className="flex items-center space-x-2">
                                <input
                                    type="text"
                                    value={newHabitName}
                                    onChange={(e) => setNewHabitName(e.target.value)}
                                    placeholder="Habit name (e.g. Cold Shower, Journaling)..."
                                    className="flex-1 bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-400"
                                    autoFocus
                                />
                                <button
                                    type="submit"
                                    disabled={!newHabitName.trim()}
                                    className="bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 font-black text-xs px-3 py-1.5 rounded-lg transition-all"
                                >
                                    Save
                                </button>
                            </div>
                        </form>
                    )}

                    {/* Habits Grid */}
                    <div className="bg-slate-900/70 rounded-xl p-3 border border-white/10 space-y-2">
                        {/* Header Row Days */}
                        <div className="grid grid-cols-12 gap-1 items-center text-center text-[9px] font-bold text-slate-400 pb-2 border-b border-slate-800">
                            <div className="col-span-5 text-left pl-1 uppercase tracking-wider text-[8px] text-slate-500">
                                Habit Tracker
                            </div>
                            {days.map(day => (
                                <div
                                    key={day.dateStr}
                                    className={`col-span-1 flex flex-col items-center justify-center py-1 rounded-md transition-all duration-300 ${
                                        day.isToday 
                                            ? 'bg-blue-600/30 text-blue-300 border border-blue-400/50 shadow-sm' 
                                            : 'text-slate-400'
                                    }`}
                                >
                                    <span className="text-[8px] uppercase">{day.dayName[0]}</span>
                                    <span className="text-[9px] font-bold">{day.dayNum}</span>
                                </div>
                            ))}
                        </div>

                        {/* Habit Rows */}
                        {habits.length === 0 ? (
                            <div className="text-center py-4">
                                <p className="text-xs text-slate-400">No habits added yet.</p>
                                <button
                                    onClick={() => setHabits(DEFAULT_HABITS)}
                                    className="mt-2 text-[10px] font-bold text-indigo-400 hover:underline"
                                >
                                    Reset to Default Habits
                                </button>
                            </div>
                        ) : (
                            habits.map(habit => {
                                const streak = calculateStreak(habit.completedDates);
                                const isDoneToday = !!habit.completedDates[todayStr];
                                const weeklyDoneCount = days.filter(d => !!habit.completedDates[d.dateStr]).length;
                                const weeklyPct = Math.round((weeklyDoneCount / 7) * 100);

                                return (
                                    <div
                                        key={habit.id}
                                        className="grid grid-cols-12 gap-1 items-center group hover:bg-slate-800/40 p-1.5 rounded-lg transition-colors duration-200"
                                    >
                                        {/* Habit Details */}
                                        <div className="col-span-5 flex items-center space-x-2 pr-1 min-w-0">
                                            <span className="text-sm select-none transition-transform duration-300 group-hover:scale-110">{habit.icon}</span>
                                            <div className="min-w-0 flex-1 space-y-0.5">
                                                <p className={`text-[11px] font-bold truncate leading-tight transition-colors duration-300 ${isDoneToday ? 'text-emerald-300' : 'text-slate-200'}`}>
                                                    {habit.name}
                                                </p>
                                                
                                                {/* Habit Mini Weekly Fill Bar & Streak */}
                                                <div className="flex items-center space-x-1.5">
                                                    <div className="w-12 bg-slate-800 rounded-full h-1 overflow-hidden border border-slate-700/50">
                                                        <div
                                                            className="bg-emerald-400 h-full rounded-full transition-all duration-500 ease-out"
                                                            style={{ width: `${weeklyPct}%` }}
                                                        />
                                                    </div>
                                                    {streak > 0 && (
                                                        <span className="text-[8px] text-amber-400 font-bold flex items-center space-x-0.5">
                                                            <span>🔥</span>
                                                            <span>{streak}d</span>
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                            <button
                                                onClick={() => handleDeleteHabit(habit.id)}
                                                className="opacity-0 group-hover:opacity-100 text-slate-500 hover:text-red-400 text-[10px] p-0.5 transition-opacity duration-200"
                                                title="Delete habit"
                                            >
                                                ✕
                                            </button>
                                        </div>

                                        {/* 7-Day Completion Checkboxes */}
                                        {days.map(day => {
                                            const isDone = !!habit.completedDates[day.dateStr];
                                            return (
                                                <button
                                                    key={day.dateStr}
                                                    onClick={() => toggleHabitDate(habit.id, day.dateStr)}
                                                    title={`${habit.name} on ${day.dayName} ${day.dayNum}: ${isDone ? 'Completed' : 'Pending'}`}
                                                    className={`col-span-1 h-7 rounded-md flex items-center justify-center transition-all duration-300 ease-out transform active:scale-90 hover:scale-105 ${
                                                        isDone
                                                            ? 'bg-gradient-to-br from-emerald-400 to-emerald-600 text-slate-950 font-black shadow-md shadow-emerald-500/30 ring-1 ring-emerald-300 scale-100'
                                                            : day.isToday
                                                            ? 'bg-slate-800/90 border border-blue-400/60 hover:bg-blue-500/20 text-slate-400 hover:border-blue-300'
                                                            : 'bg-slate-800/40 border border-slate-700/50 hover:bg-slate-700/60 text-slate-600'
                                                    }`}
                                                >
                                                    <span className={`text-xs font-black transition-all duration-300 transform ${isDone ? 'scale-100 opacity-100 rotate-0' : 'scale-50 opacity-0 -rotate-12'}`}>
                                                        ✓
                                                    </span>
                                                </button>
                                            );
                                        })}
                                    </div>
                                );
                            })
                        )}
                    </div>
                </div>

                <div className="mt-auto pt-4 border-t border-slate-700">
                    <p className="text-sm font-semibold text-slate-400 mb-2">Sync Services</p>
                    <div className="grid grid-cols-2 gap-2">
                         <ServiceButton
                            service="googleFit"
                            name="Google Fit"
                            icon={<GoogleFitIcon className="h-5 w-5" />}
                            isConnected={connections.googleFit}
                            onClick={onToggleConnection}
                            syncStatus={syncStatus}
                            isGuest={isGuest}
                         />
                         <ServiceButton
                            service="appleHealth"
                            name="Apple Health"
                            icon={<AppleHealthIcon className="h-5 w-5" />}
                            isConnected={connections.appleHealth}
                            onClick={onToggleConnection}
                            syncStatus={syncStatus}
                            isGuest={isGuest}
                         />
                    </div>
                </div>
            </div>
        </Widget>
    );
};

