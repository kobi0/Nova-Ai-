import React, { useState, useEffect, useRef } from 'react';
import { Type } from '@google/genai';
import { Task, CalendarEvent, CurrentWeather, AssistantPersona, BriefingSection } from '../types';
import { IconMap, XIcon } from './icons/Icons';
import { aiService } from '../services/aiService';

// --- Audio Helper Functions ---
function decode(base64: string): Uint8Array {
    const binaryString = atob(base64);
    const len = binaryString.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
        bytes[i] = binaryString.charCodeAt(i);
    }
    return bytes;
}

async function decodeAudioData(
    data: Uint8Array,
    ctx: AudioContext,
    sampleRate: number,
    numChannels: number,
): Promise<AudioBuffer> {
    const dataInt16 = new Int16Array(data.buffer);
    const frameCount = dataInt16.length / numChannels;
    const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

    for (let channel = 0; channel < numChannels; channel++) {
        const channelData = buffer.getChannelData(channel);
        for (let i = 0; i < frameCount; i++) {
            channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
        }
    }
    return buffer;
}


interface MorningBriefingModalProps {
  isOpen: boolean;
  onClose: () => void;
  weather: CurrentWeather | null;
  tasks: Task[];
  events: CalendarEvent[];
  persona: AssistantPersona;
  userName: string;
}

export const MorningBriefingModal: React.FC<MorningBriefingModalProps> = ({
  isOpen, onClose, weather, tasks, events, persona, userName
}) => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [sections, setSections] = useState<BriefingSection[]>([]);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [isAudioUnlocked, setIsAudioUnlocked] = useState(false);
  
  const audioContextRef = useRef<AudioContext | null>(null);
  const audioSourceRef = useRef<AudioBufferSourceNode | null>(null);

  const personaRef = useRef(persona);
  useEffect(() => { personaRef.current = persona; }, [persona]);

  const stopPlayback = () => {
    if (audioSourceRef.current) {
        try { audioSourceRef.current.stop(); } catch(e) {}
        audioSourceRef.current = null;
    }
  };

  const handleClose = () => {
    stopPlayback();
    onClose();
  };

  const unlockAudio = async () => {
    if (!audioContextRef.current || audioContextRef.current.state === 'closed') {
        audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
    }
    if (audioContextRef.current.state === 'suspended') {
        await audioContextRef.current.resume();
    }
    setIsAudioUnlocked(true);
    if (sections.length > 0 && activeIndex === -1) {
        setActiveIndex(0);
    }
  };
  
  useEffect(() => {
    if (isOpen) {
      const generateBriefing = async () => {
        setIsLoading(true);
        setError('');
        setSections([]);
        setActiveIndex(-1);

        const todaysEvents = events
            .filter(e => new Date(e.date).toDateString() === new Date().toDateString())
            .map(e => `${e.time} - ${e.title}`);
        
        const topTasks = tasks
            .filter(t => !t.completed)
            .slice(0, 3)
            .map(t => t.text);

        const prompt = `You are an AI assistant creating a morning briefing script for ${userName}. The current persona is '${personaRef.current}'.
        If the persona is 'Nova', use modern, sophisticated, and natural standard English with refined elegance and a stylish, decent manner. Respond like a real human—be relatable, warm, and professional.
        If the persona is 'Odogwu', use authentic, up-to-date Nigerian Pidgin English mixed with modern Nigerian slang. Address the user as 'Oga', 'Boss', 'Boss Man', 'Chief', 'Chairman', or 'Senior Man'. Respond like a real human brother—be bold, wise, and vibrant.
        If the persona is 'Both', create a natural dialogue between Nova (Sophisticated/Elegant English) and Odogwu (Street-smart/Vibrant Pidgin) where they relate to each other and the user like human partners.
        Based on the data below, generate a JSON array of objects for the briefing sections.
        - Today's Weather: ${weather ? `${weather.temperature}°C, ${weather.description}` : 'not available'}.
        - Today's Schedule: ${todaysEvents.length > 0 ? todaysEvents.join('; ') : 'is clear'}.
        - Top Tasks: ${topTasks.length > 0 ? topTasks.join('; ') : 'are all done'}.
        Each object MUST have: title, icon, dialogue (array with speaker and line), and details (array).`;

        try {
            const response = await aiService.generate({
                model: "gemini-3-flash-preview",
                contents: prompt,
                config: {
                    responseMimeType: "application/json",
                    responseSchema: {
                        type: Type.ARRAY,
                        items: {
                            type: Type.OBJECT,
                            properties: {
                                title: { type: Type.STRING },
                                icon: { type: Type.STRING },
                                dialogue: {
                                    type: Type.ARRAY,
                                    items: {
                                        type: Type.OBJECT,
                                        properties: { speaker: { type: Type.STRING }, line: { type: Type.STRING } },
                                        required: ['speaker', 'line'],
                                    }
                                },
                                details: { type: Type.ARRAY, items: { type: Type.STRING } },
                            },
                            required: ['title', 'icon', 'dialogue', 'details'],
                        },
                    },
                },
            });
            
            const parsedSections = JSON.parse(response.text || "[]");
            setSections(parsedSections);
            // Don't auto-start on iOS until unlocked
            if (isAudioUnlocked) {
                setActiveIndex(0); 
            }
        } catch (e) {
            console.error("Error generating briefing:", e);
            setError("Sorry, I couldn't prepare your briefing right now.");
        } finally {
            setIsLoading(false);
        }
      };
      
      generateBriefing();
    } else {
        stopPlayback();
    }
  }, [isOpen]);

  useEffect(() => {
    if (isOpen && sections.length > 0 && activeIndex >= 0 && activeIndex < sections.length) {
        const speakSection = async (index: number) => {
            stopPlayback();
            
            const dialogueText = sections[index].dialogue
                .map(turn => `${turn.speaker}: ${turn.line}`)
                .join('\n');
            
            try {
                const base64Audio = await aiService.generateSpeech(`TTS dialogue:\n${dialogueText}`, {
                    speechConfig: {
                        multiSpeakerVoiceConfig: {
                            speakerVoiceConfigs: [
                                { speaker: 'Nova', voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Zephyr' } } },
                                { speaker: 'Odogwu', voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Puck' } } }
                            ]
                        }
                    }
                });

                if (!audioContextRef.current || audioContextRef.current.state === 'closed') {
                    audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
                }
                const audioCtx = audioContextRef.current;
                if(audioCtx.state === 'suspended') await audioCtx.resume();
                
                if (base64Audio) {
                    const audioBuffer = await decodeAudioData(decode(base64Audio), audioCtx, 24000, 1);
                    const source = audioCtx.createBufferSource();
                    source.buffer = audioBuffer;
                    source.connect(audioCtx.destination);
                    source.start();
                    audioSourceRef.current = source;
                    source.onended = () => {
                        if (activeIndex === index) { 
                           setActiveIndex(i => i + 1);
                        }
                    };
                } else {
                    setActiveIndex(i => i + 1);
                }
            } catch (e) {
                console.error("TTS Error:", e);
                setActiveIndex(i => i + 1);
            }
        };

        speakSection(activeIndex);
    }
  }, [isOpen, sections, activeIndex]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-xl flex items-center justify-center z-50 p-4 animate-fade-in" onClick={handleClose}>
        <div className="w-full h-full flex flex-col items-center justify-center" onClick={e => e.stopPropagation()}>
            <button onClick={handleClose} className="absolute top-6 right-6 text-slate-400 hover:text-white z-20">
                <XIcon className="h-8 w-8" />
            </button>
            
            {isLoading && (
                <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-400 mx-auto"></div>
                    <p className="mt-4 text-lg">Preparing your daily briefing...</p>
                </div>
            )}

            {!isLoading && !isAudioUnlocked && !error && (
                <div className="text-center animate-pop-in">
                    <h2 className="text-2xl font-bold mb-4">Briefing Ready</h2>
                    <button 
                        onClick={unlockAudio}
                        className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-3 rounded-2xl font-bold shadow-xl transition-all active:scale-95"
                    >
                        Start Listening
                    </button>
                </div>
            )}
            
            {error && <p className="text-center text-red-400 text-lg">{error}</p>}

            {!isLoading && isAudioUnlocked && !error && sections.map((section, index) => {
                const Icon = IconMap[section.icon] || IconMap['BotIcon'];
                const isActive = index === activeIndex;
                const isPast = index < activeIndex;

                return (
                    <div 
                        key={index} 
                        className="w-full max-w-2xl my-4 transition-all duration-500"
                        style={{
                            opacity: isActive ? 1 : isPast ? 0.5 : 0.3,
                            transform: `scale(${isActive ? 1 : 0.95})`,
                            maxHeight: isActive ? '500px' : '80px',
                            overflow: 'hidden'
                        }}
                    >
                        <div className={`flex items-start space-x-4 p-4 rounded-xl ${isActive ? 'bg-blue-500/10' : ''}`}>
                            <div className={`p-3 rounded-full transition-colors ${isActive ? 'bg-blue-500/20' : 'bg-slate-700/50'}`}>
                                <Icon className={`h-8 w-8 transition-colors ${isActive ? 'text-blue-300' : 'text-slate-400'}`} />
                            </div>
                            <div>
                                <h3 className="text-xl font-bold">{section.title}</h3>
                                {isActive ? (
                                    section.dialogue.map((turn, turnIndex) => (
                                        <p key={turnIndex} className="mt-1">
                                            <span className="font-bold text-blue-300">{turn.speaker}: </span>
                                            <span className="text-slate-100">{turn.line}</span>
                                        </p>
                                    ))
                                ) : (
                                    <p className="mt-1 text-slate-400">
                                        {section.dialogue.map(d => d.line).join(' ')}
                                    </p>
                                )}
                                {isActive && section.details.length > 0 && (
                                    <ul className="mt-3 space-y-1 text-sm text-slate-300 list-disc list-inside">
                                        {section.details.map((item, i) => <li key={i}>{item}</li>)}
                                    </ul>
                                )}
                            </div>
                        </div>
                    </div>
                );
            })}
             {!isLoading && !error && activeIndex >= sections.length && sections.length > 0 && (
                <div className="text-center animate-fade-in">
                    <h2 className="text-2xl font-bold">That's your briefing!</h2>
                    <p className="text-slate-300">Have a productive day.</p>
                    <button 
                        onClick={handleClose} 
                        className="mt-6 bg-gradient-to-b from-blue-500 to-blue-700 text-white font-black text-[10px] uppercase tracking-wider py-2 px-6 rounded-xl border border-white/10 shadow-[0_4px_15px_rgba(37,99,235,0.3),inset_0_1px_1px_rgba(255,255,255,0.2)] hover:from-blue-400 hover:to-blue-600 active:scale-95 transition-all"
                    >
                        Dismiss
                    </button>
                </div>
            )}
        </div>
    </div>
  );
};