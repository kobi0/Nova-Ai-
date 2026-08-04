import React, { useState, useEffect, useRef, useCallback } from 'react';
import { FocusSession, Task } from '../types';
import { PlayIcon, PauseIcon, StopIcon, ArrowLeftIcon } from './icons/Icons';
import { InactivityPromptModal } from './InactivityPromptModal';

interface FocusSessionOverlayProps {
  session: FocusSession;
  tasks: Task[];
  onStop: () => void;
  onTogglePause: () => void;
}

const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60).toString().padStart(2, '0');
    const secs = (seconds % 60).toString().padStart(2, '0');
    return `${mins}:${secs}`;
};

const motivationalQuotes = [
    "The secret of getting ahead is getting started.",
    "The only way to do great work is to love what you do.",
    "Concentrate all your thoughts upon the work in hand.",
    "The successful warrior is the average man, with laser-like focus.",
    "Focus on being productive instead of busy."
];

const INACTIVITY_TIMEOUT = 120000; // 2 minutes

export const FocusSessionOverlay: React.FC<FocusSessionOverlayProps> = ({ session, tasks, onStop, onTogglePause }) => {
    const [remainingTime, setRemainingTime] = useState(session.duration * 60);
    const [quote] = useState(motivationalQuotes[Math.floor(Math.random() * motivationalQuotes.length)]);
    const [isInactivePromptOpen, setIsInactivePromptOpen] = useState(false);
    
    const audioContextRef = useRef<AudioContext | null>(null);
    const noiseNodeRef = useRef<ScriptProcessorNode | null>(null);
    const gainNodeRef = useRef<GainNode | null>(null);
    const inactivityTimerRef = useRef<number | null>(null);

    // Countdown Timer Logic
    useEffect(() => {
        if (session.isPaused) {
            const now = Date.now();
            const pauseTime = session.pauseTime || now;
            const startTime = session.startTime || now;
            const elapsedBeforePause = (pauseTime - startTime) / 1000;
            const remaining = Math.max(0, session.duration * 60 - elapsedBeforePause);
            setRemainingTime(remaining);
            return;
        }

        const calculateRemaining = () => {
            const now = Date.now();
            const elapsed = (now - (session.startTime || now)) / 1000;
            return Math.max(0, session.duration * 60 - elapsed);
        };
        
        setRemainingTime(calculateRemaining());

        const timer = setInterval(() => {
            const remaining = calculateRemaining();
            setRemainingTime(remaining);
            if (remaining <= 0) {
                onStop();
            }
        }, 1000);

        return () => clearInterval(timer);
    }, [session.isPaused, session.startTime, session.duration, onStop, session.pauseTime]);
    
    // Inactivity Detection Logic
    const showInactivePrompt = useCallback(() => {
        setIsInactivePromptOpen(true);
    }, []);

    const resetInactivityTimer = useCallback(() => {
        if (inactivityTimerRef.current) {
            clearTimeout(inactivityTimerRef.current);
        }
        inactivityTimerRef.current = window.setTimeout(showInactivePrompt, INACTIVITY_TIMEOUT);
    }, [showInactivePrompt]);

    useEffect(() => {
        if (session.isActive && !session.isPaused && !isInactivePromptOpen) {
            const events: (keyof WindowEventMap)[] = ['mousemove', 'mousedown', 'keydown', 'touchstart', 'scroll'];
            events.forEach(event => window.addEventListener(event, resetInactivityTimer));
            
            resetInactivityTimer(); // Start the timer

            return () => {
                if (inactivityTimerRef.current) {
                    clearTimeout(inactivityTimerRef.current);
                }
                events.forEach(event => window.removeEventListener(event, resetInactivityTimer));
            };
        } else {
            // Clear timer if session is paused, inactive, or prompt is open
            if (inactivityTimerRef.current) {
                clearTimeout(inactivityTimerRef.current);
            }
        }
    }, [session.isActive, session.isPaused, isInactivePromptOpen, resetInactivityTimer]);

    const handleContinueFocusing = () => {
        setIsInactivePromptOpen(false);
        resetInactivityTimer();
    };

    const handleEndSessionFromPrompt = () => {
        setIsInactivePromptOpen(false);
        onStop();
    };
    
    // Web Audio API for Ambient Sounds
    useEffect(() => {
        const cleanupAudio = () => {
            if (noiseNodeRef.current) {
                noiseNodeRef.current.disconnect();
                noiseNodeRef.current = null;
            }
            if (gainNodeRef.current) {
                gainNodeRef.current.disconnect();
                gainNodeRef.current = null;
            }
            if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
                audioContextRef.current.close().then(() => audioContextRef.current = null);
            }
        };

        if (session.isActive && session.ambientSound !== 'none' && !session.isPaused) {
            if (!audioContextRef.current) {
                audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
            }
            const audioCtx = audioContextRef.current;
            if(audioCtx.state === 'suspended') audioCtx.resume();
            
            // Create Gain Node for volume control
            gainNodeRef.current = audioCtx.createGain();
            gainNodeRef.current.gain.setValueAtTime(session.ambientVolume, audioCtx.currentTime);
            gainNodeRef.current.connect(audioCtx.destination);

            if (session.ambientSound === 'white-noise') {
                const bufferSize = 4096;
                noiseNodeRef.current = audioCtx.createScriptProcessor(bufferSize, 1, 1);
                noiseNodeRef.current.onaudioprocess = (e) => {
                    const output = e.outputBuffer.getChannelData(0);
                    for (let i = 0; i < bufferSize; i++) {
                        output[i] = Math.random() * 2 - 1;
                    }
                };
                noiseNodeRef.current.connect(gainNodeRef.current);
            }
             // NOTE: 'rain', 'forest', 'cafe' would be implemented here, likely by fetching and decoding an audio file.
        } else {
             cleanupAudio();
        }
        
        return cleanupAudio;
    }, [session.isActive, session.ambientSound, session.isPaused, session.ambientVolume]);


    const linkedTasks = tasks.filter(task => session.linkedTaskIds.includes(task.id));
    const progress = (remainingTime / (session.duration * 60)) * 100;
    const circumference = 2 * Math.PI * 140; // 2 * pi * radius
    const strokeDashoffset = circumference - (progress / 100) * circumference;

    return (
        <div className="focus-mode-bg flex flex-col items-center justify-center p-8 text-white animate-fade-in">
             {/* This wrapper ensures all content is in a new stacking context above the animated background pseudo-elements. */}
            <div className="relative z-10 w-full h-full flex flex-col items-center justify-center">
                <button onClick={onStop} className="absolute top-6 left-6 flex items-center space-x-2 text-slate-400 hover:text-white transition-colors">
                    <ArrowLeftIcon className="h-6 w-6" />
                    <span>Back to Dashboard</span>
                </button>

                <div className="relative w-72 h-72 sm:w-80 sm:h-80 flex items-center justify-center">
                    <svg className="absolute w-full h-full transform -rotate-90" viewBox="0 0 320 320">
                        <circle cx="160" cy="160" r="140" stroke="rgba(255,255,255,0.1)" strokeWidth="15" fill="transparent" />
                        <circle
                            cx="160"
                            cy="160"
                            r="140"
                            stroke="url(#gradient)"
                            strokeWidth="15"
                            fill="transparent"
                            strokeLinecap="round"
                            strokeDasharray={circumference}
                            strokeDashoffset={strokeDashoffset}
                            style={{ transition: 'stroke-dashoffset 1s linear' }}
                        />
                        <defs>
                            <linearGradient id="gradient" x1="0%" y1="0%" x2="0%" y2="100%">
                                <stop offset="0%" stopColor="#34D399" />
                                <stop offset="100%" stopColor="#3B82F6" />
                            </linearGradient>
                        </defs>
                    </svg>
                    <div className="z-10 text-center">
                        <p className="text-6xl sm:text-7xl font-bold font-mono tracking-tighter">{formatTime(Math.ceil(remainingTime))}</p>
                    </div>
                </div>
                
                <div className="text-center mt-8">
                    <h2 className="text-2xl font-bold">{linkedTasks.length > 0 ? "Focusing On" : "Deep Work Session"}</h2>
                    {linkedTasks.map(task => (
                        <p key={task.id} className="text-lg text-gray-300">{task.text}</p>
                    ))}
                    {linkedTasks.length === 0 && <p className="text-lg text-gray-300">{quote}</p>}
                </div>

                <div className="flex items-center space-x-6 mt-12">
                    <button
                        onClick={onTogglePause}
                        className="bg-white/10 hover:bg-white/20 text-white font-bold p-4 rounded-full backdrop-blur-sm"
                    >
                        {session.isPaused ? <PlayIcon className="h-8 w-8" /> : <PauseIcon className="h-8 w-8" />}
                    </button>
                    <button
                        onClick={onStop}
                        className="bg-red-500/80 hover:bg-red-500 text-white font-bold p-5 rounded-full backdrop-blur-sm shadow-lg shadow-red-500/30"
                    >
                        <StopIcon className="h-8 w-8" />
                    </button>
                </div>
            </div>
            {isInactivePromptOpen && (
                <InactivityPromptModal
                    onContinue={handleContinueFocusing}
                    onEnd={handleEndSessionFromPrompt}
                />
            )}
        </div>
    );
};