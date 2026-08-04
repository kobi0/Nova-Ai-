
import React, { useEffect, useRef, useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArcVisualizer } from './ArcVisualizer';
import { LogoIcon, BotIcon, MicIcon, MapPinIcon, ArrowRightIcon, ShieldCheckIcon, LockIcon, SparklesIcon, ZapIcon, BellIcon } from './icons/Icons';
import { aiService } from '../services/aiService';
import { useHaptics } from '../hooks/useHaptics';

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
    // Ensure the data length is even for Int16Array
    const length = data.byteLength;
    const evenLength = length % 2 === 0 ? length : length - 1;
    
    // Create a new buffer to ensure alignment
    const bufferCopy = new ArrayBuffer(evenLength);
    new Uint8Array(bufferCopy).set(data.slice(0, evenLength));
    
    const dataView = new DataView(bufferCopy);
    const frameCount = evenLength / (numChannels * 2);
    const audioBuffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

    for (let channel = 0; channel < numChannels; channel++) {
        const channelData = audioBuffer.getChannelData(channel);
        for (let i = 0; i < frameCount; i++) {
            // Normalize 16-bit Signed PCM (Little Endian) to [-1.0, 1.0]
            try {
                channelData[i] = dataView.getInt16(i * numChannels * 2 + channel * 2, true) / 32768.0;
            } catch (e) {
                channelData[i] = 0;
            }
        }
    }
    return audioBuffer;
}

interface WelcomeScreenProps {
    onDismiss: () => void;
    onSignIn?: () => void;
    user?: any;
}

type OnboardingStep = 'intro' | 'mic_permission' | 'geo_permission' | 'visualizing' | 'showcase';

export const WelcomeScreen: React.FC<WelcomeScreenProps> = ({ onDismiss, onSignIn, user }) => {
    const haptics = useHaptics();
    const audioContextRef = useRef<AudioContext | null>(null);
    const [step, setStep] = useState<OnboardingStep>('intro');
    const [analyserNode, setAnalyserNode] = useState<AnalyserNode | null>(null);
    const [isFadingOut, setIsFadingOut] = useState(false);
    const audioPromiseRef = useRef<Promise<string | undefined>>();
    const [showcaseStep, setShowcaseStep] = useState(0);
    const audioSourceRef = useRef<AudioBufferSourceNode | null>(null);
    const isPlayingRef = useRef(false);
    const [showManualSync, setShowManualSync] = useState(false);
    const [config, setConfig] = useState<{ hasAiKey?: boolean }>({});

    useEffect(() => {
        fetch('/api/config').then(res => res.json()).then(setConfig).catch(console.error);
    }, []);

    // AudioContext state logging and global resume
    useEffect(() => {
        const resume = async () => {
            if (audioContextRef.current && audioContextRef.current.state === 'suspended') {
                console.log("Nova: Global interaction detected, resuming AudioContext...");
                try {
                    await audioContextRef.current.resume();
                    console.log("Nova: AudioContext resumed successfully. State:", audioContextRef.current.state);
                } catch (e) {
                    console.error("Nova: Failed to resume AudioContext:", e);
                }
            }
        };
        window.addEventListener('mousedown', resume);
        window.addEventListener('keydown', resume);
        window.addEventListener('touchstart', resume);

        const interval = setInterval(() => {
            if (audioContextRef.current) {
                console.log("Nova: AudioContext state monitor:", audioContextRef.current.state);
            }
        }, 5000);
        return () => {
            window.removeEventListener('mousedown', resume);
            window.removeEventListener('keydown', resume);
            window.removeEventListener('touchstart', resume);
            clearInterval(interval);
        };
    }, []);

    // Randomized showcase messages
    const [showcaseMessages, setShowcaseMessages] = useState({ m1: "", m2: "", m3: "" });
    
    const slots = useMemo(() => ({
        slot1: [
            "Schedule optimized. Three hours of focus time cleared.",
            "Neural link synchronized. Daily briefing prepared.",
            "Logistics verified. Your evening commute is clear.",
            "Productivity peak detected. High-value tasks prioritized.",
            "System check complete. All life-flows are balanced.",
            "Deep work session identified. Silencing non-urgent alerts.",
            "Calendar audit complete. Found 45 minutes of recovery time.",
            "Workflow streamlined. Redundant meetings archived.",
            "Energy management active. Peak performance windows identified.",
            "Cognitive load analysis: Suggesting delegation for low-impact tasks.",
            "Deep focus detected. Activating environmental noise suppression.",
            "Schedule audit: Found 20% efficiency gain by batching calls."
        ],
        slot2: [
            "Odogwu found a gift deal for Sarah's birthday!",
            "Odogwu reserved a table at your favorite bistro.",
            "Odogwu detected a price drop on your wishlist items.",
            "Odogwu scheduled a reminder for your anniversary.",
            "Odogwu optimized your subscription renewals.",
            "Odogwu drafted a response to your pending invitations.",
            "Odogwu identified a networking opportunity in your area.",
            "Odogwu synchronized your fitness goals with your schedule.",
            "Odogwu negotiated a better rate for your insurance renewal.",
            "Odogwu curated a personalized learning path for your new skill.",
            "Odogwu optimized your travel itinerary for maximum relaxation.",
            "Odogwu identified a potential investment aligned with your goals."
        ],
        slot3: [
            "Traffic detected. Re-routing your 10AM meeting.",
            "Weather alert: Rain expected. Umbrella reminder set.",
            "Flight delayed. Re-syncing your airport transfer.",
            "Meeting conflict resolved. Calendar updated.",
            "Energy levels low. Suggesting a 15-minute reset.",
            "Package out for delivery. Adjusting your evening arrival.",
            "Gym session confirmed. Pre-workout alert active.",
            "Local event detected: Tech Summit starts in 2 hours.",
            "Air quality alert: Closing smart vents in your home office.",
            "Noise levels rising. Activating noise-canceling neural filter.",
            "Smart home sync: Pre-heating your workspace for arrival.",
            "Biometric scan: Stress levels rising. Recommending 5-min breathwork."
        ]
    }), []);

    const updateMessages = () => {
        setShowcaseMessages({
            m1: slots.slot1[Math.floor(Math.random() * slots.slot1.length)],
            m2: slots.slot2[Math.floor(Math.random() * slots.slot2.length)],
            m3: slots.slot3[Math.floor(Math.random() * slots.slot3.length)]
        });
    };

    useEffect(() => {
        updateMessages();
        // Change every 3 minutes as requested
        const interval = setInterval(updateMessages, 3 * 60 * 1000);
        return () => clearInterval(interval);
    }, [slots]);

    useEffect(() => {
        // Show manual sync if audio doesn't start after 8 seconds of being in permission steps
        // This is now disabled as per user request to remove intro audio
    }, [step]);

    const playIntroAudio = async () => {
        // Audio playback disabled as per user request
    };

    const nextStep = async () => {
        haptics.medium();
        if (step === 'intro') {
            setStep('mic_permission');
            // playIntroAudio(); // Removed as per user request
        }
        else if (step === 'mic_permission') setStep('geo_permission');
        else if (step === 'geo_permission') handleBegin();
    };

    const handleBegin = async () => {
        setStep('visualizing');
        // Audio removed as per user request
        
        // Wait for a fixed duration to simulate initialization
        setTimeout(() => { 
            setStep('showcase'); 
            haptics.success(); 
        }, 3000); // Reduced duration since no audio is playing
    };

    useEffect(() => {
        if (step === 'showcase') {
            const timers = [
                setTimeout(() => setShowcaseStep(1), 400),
                setTimeout(() => setShowcaseStep(2), 1200),
                setTimeout(() => setShowcaseStep(3), 2000),
                setTimeout(() => setShowcaseStep(4), 2800),
            ];
            return () => timers.forEach(clearTimeout);
        }
    }, [step]);

    // Auto-dismiss if user signs in
    useEffect(() => {
        if (user) {
            console.log("Nova Onboarding: User detected, transitioning to final state...");
            if (step !== 'showcase') {
                setStep('showcase');
                setShowcaseStep(4);
            }
            if (showcaseStep >= 4) {
                const timer = setTimeout(() => {
                    handleEnterApp();
                }, 2000);
                return () => clearTimeout(timer);
            }
        }
    }, [user, showcaseStep, step]);

    const handleEnterApp = () => {
        haptics.heavy();
        setIsFadingOut(true);
        setTimeout(() => onDismiss(), 700);
    };

    const playTestBeep = async () => {
        try {
            const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
            if (audioCtx.state === 'suspended') await audioCtx.resume();
            
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            
            osc.connect(gain);
            gain.connect(audioCtx.destination);
            
            gain.gain.setValueAtTime(0.1, audioCtx.currentTime);
            osc.frequency.setValueAtTime(440, audioCtx.currentTime);
            
            osc.start();
            osc.stop(audioCtx.currentTime + 0.5);
            console.log("Nova: Test beep played.");
        } catch (e) {
            console.error("Nova: Test beep failed:", e);
        }
    };

    return (
        <div className={`welcome-screen-bg fixed inset-0 flex flex-col items-center justify-center text-white z-[1000] transition-all duration-1000 overflow-hidden ${isFadingOut ? 'opacity-0 scale-105 blur-2xl' : 'opacity-100 scale-100'}`}>
            
            {/* Animated Ambient Light Background */}
            <div className="absolute top-0 left-0 w-full h-full pointer-events-none overflow-hidden">
                <div className="absolute top-[-10%] left-[-10%] w-[60%] h-[60%] bg-blue-600/10 blur-[140px] rounded-full animate-pulse" />
                <div className="absolute bottom-[-10%] right-[-10%] w-[60%] h-[60%] bg-indigo-600/10 blur-[140px] rounded-full animate-pulse" style={{ animationDelay: '3s' }} />
                
                {/* Hyper-Realistic Background Grid */}
                <div className="absolute inset-0 opacity-[0.03]" 
                     style={{ 
                         backgroundImage: `
                            radial-gradient(circle at 2px 2px, rgba(59, 130, 246, 0.1) 1px, transparent 0),
                            linear-gradient(to right, rgba(59, 130, 246, 0.03) 1px, transparent 1px),
                            linear-gradient(to bottom, rgba(59, 130, 246, 0.03) 1px, transparent 1px)
                         `,
                         backgroundSize: '60px 60px, 60px 60px, 60px 60px'
                     }} />

                {/* Film Grain / Noise Overlay for Matured Look */}
                <div className="absolute inset-0 opacity-[0.02] pointer-events-none mix-blend-overlay" 
                     style={{ backgroundImage: 'url("https://grainy-gradients.vercel.app/noise.svg")' }} />
                
                {/* Floating Data Particles */}
                {[...Array(15)].map((_, i) => (
                    <motion.div
                        key={i}
                        initial={{ 
                            x: Math.random() * window.innerWidth, 
                            y: Math.random() * window.innerHeight,
                            opacity: 0 
                        }}
                        animate={{ 
                            y: [null, Math.random() * -100 - 50],
                            opacity: [0, 0.3, 0],
                            scale: [0.5, 1, 0.5]
                        }}
                        transition={{ 
                            duration: Math.random() * 10 + 10, 
                            repeat: Infinity,
                            ease: "linear"
                        }}
                        className="absolute w-1 h-1 bg-blue-400 rounded-full blur-[1px]"
                    />
                ))}
            </div>

            {/* Background Arc Visualizer - Visible once audio starts */}
            <AnimatePresence>
                {analyserNode && (step === 'mic_permission' || step === 'geo_permission' || step === 'visualizing') && (
                    <motion.div 
                        initial={{ opacity: 0, scale: 0.8 }}
                        animate={{ opacity: 0.2, scale: 1 }}
                        exit={{ opacity: 0, scale: 1.1 }}
                        transition={{ duration: 1 }}
                        className="fixed inset-0 flex items-center justify-center pointer-events-none z-0 overflow-hidden"
                    >
                        <div className="relative w-[200px] h-[200px]">
                            <div className="absolute inset-0 bg-blue-500/5 blur-[40px] rounded-full scale-150 animate-pulse" />
                            <ArcVisualizer analyserNode={analyserNode} />
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            <div className="relative z-10 w-full max-w-[420px] flex flex-col items-center max-h-screen overflow-y-auto py-12 px-6 no-scrollbar">
                
                {step === 'intro' && (
                    <div className="text-center w-full animate-fade-in flex flex-col items-center">
                        <div className="relative mb-10">
                            <LogoIcon className="h-12 w-12 text-blue-400 drop-shadow-[0_0_30px_rgba(59,130,246,0.5)] animate-slow-spin" />
                            <div className="absolute inset-0 bg-blue-500/5 blur-[40px] rounded-full scale-150 animate-pulse" />
                        </div>
                        <h1 className="text-5xl font-black tracking-tighter mb-4 bg-clip-text text-transparent bg-gradient-to-b from-white to-white/60">Nova</h1>
                        <p className="text-blue-400/40 text-[10px] font-black mb-12 tracking-[0.8em] uppercase">Life Orchestration Engine</p>
                        
                        {config.hasAiKey === false && (
                            <motion.div 
                                initial={{ opacity: 0, scale: 0.9 }}
                                animate={{ opacity: 1, scale: 1 }}
                                className="mb-8 px-4 py-2 bg-red-500/10 border border-red-500/20 rounded-xl text-[10px] text-red-400 font-black uppercase tracking-[0.2em] flex items-center space-x-2"
                            >
                                <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
                                <span>AI API Key Missing - Check Settings</span>
                            </motion.div>
                        )}

                        {showManualSync && !isPlayingRef.current && (
                            <motion.button
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                onClick={() => { haptics.light(); playIntroAudio(); }}
                                className="mb-6 text-blue-400/60 hover:text-blue-400 font-black text-[9px] uppercase tracking-[0.3em] border border-blue-400/20 px-4 py-2 rounded-full transition-all"
                            >
                                Re-trigger Intro Audio
                            </motion.button>
                        )}
                        
                        <motion.button 
                            onClick={nextStep} 
                            whileHover={{ scale: 1.02, boxShadow: '0 0 40px rgba(59, 130, 246, 0.4)' }}
                            whileTap={{ scale: 0.98 }}
                            className="relative group w-[260px] h-16 bg-slate-900 rounded-2xl border border-white/10 overflow-hidden shadow-2xl flex items-center justify-center transition-all duration-300"
                        >
                            <div className="absolute inset-0 bg-gradient-to-r from-blue-600/20 via-cyan-500/20 to-blue-600/20 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent -translate-x-[100%] group-hover:animate-periodic-shine" style={{ animationDuration: '2s' }} />
                            <div className="absolute inset-0 pointer-events-none opacity-[0.05]" 
                                 style={{ backgroundImage: 'linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px)', backgroundSize: '100% 4px' }} />
                            <div className="relative z-10 flex items-center space-x-3">
                                <span className="text-sm font-black text-white tracking-[0.25em]">INITIALIZE ENGINE</span>
                                <ArrowRightIcon className="w-4 h-4 text-blue-400 group-hover:translate-x-1 transition-transform duration-300" />
                            </div>
                            <div className="absolute top-0 left-0 w-2 h-2 border-t border-l border-blue-400/50 rounded-tl-lg" />
                            <div className="absolute top-0 right-0 w-2 h-2 border-t border-r border-blue-400/50 rounded-tr-lg" />
                            <div className="absolute bottom-0 left-0 w-2 h-2 border-b border-l border-blue-400/50 rounded-bl-lg" />
                            <div className="absolute bottom-0 right-0 w-2 h-2 border-b border-r border-blue-400/50 rounded-br-lg" />
                        </motion.button>

                        <div className="mt-8 flex flex-col items-center space-y-4 w-full">
                            <div className="flex items-center space-x-4 w-full max-w-[200px]">
                                <div className="h-[1px] flex-grow bg-gradient-to-r from-transparent to-slate-800" />
                                <span className="text-[9px] font-black text-slate-600 uppercase tracking-widest">OR</span>
                                <div className="h-[1px] flex-grow bg-gradient-to-l from-transparent to-slate-800" />
                            </div>
                            
                            <button 
                                onClick={() => {
                                    haptics.medium();
                                    setStep('showcase');
                                    setShowcaseStep(4);
                                }}
                                className="text-blue-400/60 hover:text-blue-400 font-black text-[10px] uppercase tracking-[0.4em] transition-all duration-300 hover:tracking-[0.5em]"
                            >
                                Already have an account? Sign In
                            </button>
                        </div>
                        
                        <div className="mt-8 flex items-center space-x-2 text-[10px] text-slate-500 font-bold uppercase tracking-[0.2em]">
                            <LockIcon className="h-3 w-3" />
                            <span>Encrypted Session</span>
                        </div>
                    </div>
                )}

                {step === 'mic_permission' && (
                    <div className="text-center w-full animate-pop-in flex flex-col items-center">
                        <div className="w-20 h-20 glass-card rounded-3xl flex items-center justify-center mb-8 border-blue-400/20">
                            <MicIcon className="h-8 w-8 text-blue-400" />
                        </div>
                        <h2 className="text-2xl font-black mb-3">Voice Control</h2>
                        <p className="text-slate-400 text-sm mb-10 leading-relaxed px-4">
                            Nova processes natural language to manage your tasks and communications.
                        </p>
                        <motion.button 
                            onClick={nextStep} 
                            whileHover={{ scale: 1.02, boxShadow: '0 0 30px rgba(59, 130, 246, 0.4)' }}
                            whileTap={{ scale: 0.98 }}
                            className="relative group w-[220px] h-16 bg-slate-900 rounded-2xl border border-white/10 overflow-hidden shadow-2xl flex items-center justify-center transition-all duration-300"
                        >
                            {/* Animated Background Glow */}
                            <div className="absolute inset-0 bg-gradient-to-r from-blue-600/20 via-cyan-500/20 to-blue-600/20 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                            
                            {/* Periodic Shine Effect */}
                            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent -translate-x-[100%] group-hover:animate-periodic-shine" style={{ animationDuration: '2s' }} />
                            
                            {/* Scanline Overlay */}
                            <div className="absolute inset-0 pointer-events-none opacity-[0.05]" 
                                 style={{ backgroundImage: 'linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px)', backgroundSize: '100% 4px' }} />
                            
                            {/* Button Content */}
                            <div className="relative z-10 flex items-center space-x-3">
                                <span className="text-sm font-black text-white tracking-[0.2em]">GRANT ACCESS</span>
                                <MicIcon className="w-4 h-4 text-blue-400 group-hover:scale-110 transition-transform duration-300" />
                            </div>

                            {/* Corner Accents */}
                            <div className="absolute top-0 left-0 w-2 h-2 border-t border-l border-blue-400/50 rounded-tl-lg" />
                            <div className="absolute top-0 right-0 w-2 h-2 border-t border-r border-blue-400/50 rounded-tr-lg" />
                            <div className="absolute bottom-0 left-0 w-2 h-2 border-b border-l border-blue-400/50 rounded-bl-lg" />
                            <div className="absolute bottom-0 right-0 w-2 h-2 border-b border-r border-blue-400/50 rounded-br-lg" />
                        </motion.button>
                    </div>
                )}

                {step === 'geo_permission' && (
                    <div className="text-center w-full animate-pop-in flex flex-col items-center">
                        <div className="w-20 h-20 glass-card rounded-3xl flex items-center justify-center mb-8 border-cyan-400/20">
                            <MapPinIcon className="h-8 w-8 text-cyan-400" />
                        </div>
                        <h2 className="text-2xl font-black mb-3">Spatial Awareness</h2>
                        <p className="text-slate-400 text-sm mb-10 leading-relaxed px-4">
                            Enable location to sync local traffic, store availability, and logistics.
                        </p>
                        <motion.button 
                            onClick={nextStep} 
                            whileHover={{ scale: 1.02, boxShadow: '0 0 30px rgba(8, 145, 178, 0.4)' }}
                            whileTap={{ scale: 0.98 }}
                            className="relative group w-[220px] h-16 bg-slate-900 rounded-2xl border border-white/10 overflow-hidden shadow-2xl flex items-center justify-center transition-all duration-300"
                        >
                            {/* Animated Background Glow */}
                            <div className="absolute inset-0 bg-gradient-to-r from-cyan-600/20 via-blue-500/20 to-cyan-600/20 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                            
                            {/* Periodic Shine Effect */}
                            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent -translate-x-[100%] group-hover:animate-periodic-shine" style={{ animationDuration: '2s' }} />
                            
                            {/* Scanline Overlay */}
                            <div className="absolute inset-0 pointer-events-none opacity-[0.05]" 
                                 style={{ backgroundImage: 'linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px)', backgroundSize: '100% 4px' }} />
                            
                            {/* Button Content */}
                            <div className="relative z-10 flex items-center space-x-3">
                                <span className="text-sm font-black text-white tracking-[0.2em]">ENABLE LOCATION</span>
                                <MapPinIcon className="w-4 h-4 text-cyan-400 group-hover:scale-110 transition-transform duration-300" />
                            </div>

                            {/* Corner Accents */}
                            <div className="absolute top-0 left-0 w-2 h-2 border-t border-l border-cyan-400/50 rounded-tl-lg" />
                            <div className="absolute top-0 right-0 w-2 h-2 border-t border-r border-cyan-400/50 rounded-tr-lg" />
                            <div className="absolute bottom-0 left-0 w-2 h-2 border-b border-l border-cyan-400/50 rounded-bl-lg" />
                            <div className="absolute bottom-0 right-0 w-2 h-2 border-b border-r border-cyan-400/50 rounded-br-lg" />
                        </motion.button>
                    </div>
                )}

                {step === 'visualizing' && (
                    <div className="flex flex-col items-center justify-center w-full animate-fade-in">
                        <div className="relative w-40 h-40">
                            <div className="absolute inset-0 bg-blue-500/10 blur-[30px] rounded-full scale-125 animate-pulse"></div>
                            <div className="w-full h-full relative z-10">
                                {analyserNode && <ArcVisualizer analyserNode={analyserNode} />}
                            </div>
                        </div>
                        <div className="mt-12 text-center">
                            <p className="text-[10px] text-blue-400 font-black uppercase tracking-[0.5em] animate-pulse mb-4">Systems Operational</p>
                            
                            {/* Hyper-Realistic Progress Bar */}
                            <div className="w-48 h-1 bg-slate-900 rounded-full overflow-hidden mb-6 relative border border-white/5 mx-auto">
                                <motion.div 
                                    initial={{ width: "0%" }}
                                    animate={{ width: "100%" }}
                                    transition={{ 
                                        duration: 8, 
                                        ease: "easeInOut"
                                    }}
                                    className="h-full bg-gradient-to-r from-blue-600 via-cyan-400 to-blue-500 relative"
                                >
                                    <div className="absolute top-0 right-0 w-8 h-full bg-white blur-sm opacity-50 animate-pulse" />
                                </motion.div>
                            </div>

                            <p className="text-[9px] text-slate-500 font-bold uppercase tracking-[0.2em]">Synchronizing Life Orchestration Engine</p>
                        </div>
                    </div>
                )}

                {step === 'showcase' && (
                    <div className="w-full animate-fade-in flex flex-col items-center">
                        <div className="relative mb-10">
                            {/* FIX: Icon now always rotates side-to-side once operational */}
                            <div className="glass-card rounded-full p-6 border-blue-500/20 shadow-2xl animate-side-to-side">
                                <BotIcon className="w-16 h-16 text-blue-400" />
                                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-3 h-3 bg-blue-400 rounded-full blur-[4px] animate-pulse"></div>
                            </div>
                        </div>
                        
                        <div className="space-y-4 w-full px-2">
                            <AnimatePresence>
                                {showcaseStep >= 1 && (
                                <motion.div 
                                    initial={{ opacity: 0, x: -20, y: 10, scale: 0.95 }}
                                    animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
                                    whileHover={{ 
                                        scale: 1.02, 
                                        x: 5, 
                                        backgroundColor: 'rgba(255, 255, 255, 0.12)',
                                        boxShadow: '0 10px 30px rgba(59, 130, 246, 0.15)',
                                        borderColor: 'rgba(59, 130, 246, 0.4)'
                                    }}
                                    className="relative glass-card p-3.5 rounded-2xl rounded-tl-none border border-white/10 shadow-[0_8px_32px_rgba(0,0,0,0.3)] cursor-default group overflow-hidden transition-all duration-500"
                                >
                                    <div className="absolute inset-0 bg-gradient-to-br from-blue-500/20 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                                    <div className="absolute inset-0 pointer-events-none opacity-[0.03] group-hover:opacity-[0.1] transition-opacity duration-500" 
                                         style={{ backgroundImage: 'linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px)', backgroundSize: '100% 3px' }} />
                                    <div className="flex items-start space-x-4 relative z-10">
                                        <div className="mt-0.5 p-2 rounded-xl bg-blue-500/20 border border-blue-400/30 text-blue-400 group-hover:scale-110 group-hover:rotate-12 transition-all duration-500 shadow-[0_0_15px_rgba(59,130,246,0.3)]">
                                            <ZapIcon className="w-4 h-4" />
                                        </div>
                                        <div className="flex-grow">
                                            <span className="text-blue-400/80 text-[10px] font-black uppercase tracking-[0.2em] block mb-1.5 animate-pulse">System Optimization</span>
                                            <p className="text-sm font-bold text-slate-100 leading-snug tracking-wide group-hover:text-white transition-colors">
                                                "{showcaseMessages.m1}"
                                            </p>
                                        </div>
                                    </div>
                                    {/* Interactive Scanline */}
                                    <div className="absolute bottom-0 left-0 w-full h-[1px] bg-blue-400/50 scale-x-0 group-hover:scale-x-100 transition-transform duration-700 origin-left" />
                                </motion.div>
                                )}
                                {showcaseStep >= 2 && (
                                <motion.div 
                                    initial={{ opacity: 0, x: 20, y: 10, scale: 0.95 }}
                                    animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
                                    whileHover={{ 
                                        scale: 1.02, 
                                        x: -5, 
                                        backgroundColor: 'rgba(37, 99, 235, 1)',
                                        boxShadow: '0 15px 40px rgba(37, 99, 235, 0.5)',
                                        borderColor: 'rgba(255, 255, 255, 0.4)'
                                    }}
                                    className="relative bg-blue-600 p-3.5 rounded-2xl rounded-tr-none shadow-[0_12px_40px_rgba(37,99,235,0.4)] ml-auto max-w-[92%] cursor-default group overflow-hidden border border-blue-400/30 transition-all duration-500"
                                >
                                    <div className="absolute inset-0 bg-gradient-to-br from-white/30 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                                    <div className="absolute inset-0 pointer-events-none opacity-[0.05] group-hover:opacity-[0.15] transition-opacity duration-500" 
                                         style={{ backgroundImage: 'linear-gradient(rgba(255,255,255,0.2) 1px, transparent 1px)', backgroundSize: '100% 2px' }} />
                                    <div className="flex items-start space-x-4 relative z-10">
                                        <div className="mt-0.5 p-2 rounded-xl bg-white/20 border border-white/30 text-white group-hover:rotate-[-12deg] group-hover:scale-110 transition-all duration-500 shadow-[0_0_15px_rgba(255,255,255,0.3)]">
                                            <SparklesIcon className="w-4 h-4" />
                                        </div>
                                        <div className="flex-grow">
                                            <span className="text-blue-100/80 text-[10px] font-black uppercase tracking-[0.2em] block mb-1.5">Odogwu Intelligence</span>
                                            <p className="text-sm font-bold text-white leading-snug tracking-wide">
                                                "{showcaseMessages.m2}"
                                            </p>
                                        </div>
                                    </div>
                                    {/* Interactive Shine */}
                                    <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-[100%] group-hover:animate-periodic-shine" style={{ animationDuration: '1.5s' }} />
                                </motion.div>
                                )}
                                {showcaseStep >= 3 && (
                                <motion.div 
                                    initial={{ opacity: 0, x: -20, y: 10, scale: 0.95 }}
                                    animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
                                    whileHover={{ 
                                        scale: 1.02, 
                                        x: 5, 
                                        backgroundColor: 'rgba(255, 255, 255, 0.12)',
                                        boxShadow: '0 10px 30px rgba(34, 211, 238, 0.15)',
                                        borderColor: 'rgba(34, 211, 238, 0.4)'
                                    }}
                                    className="relative glass-card p-3.5 rounded-2xl rounded-tl-none border border-white/10 shadow-[0_8px_32px_rgba(0,0,0,0.3)] cursor-default group overflow-hidden transition-all duration-500"
                                >
                                    <div className="absolute inset-0 bg-gradient-to-br from-cyan-500/20 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                                    <div className="absolute inset-0 pointer-events-none opacity-[0.03] group-hover:opacity-[0.1] transition-opacity duration-500" 
                                         style={{ backgroundImage: 'linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px)', backgroundSize: '100% 3px' }} />
                                    <div className="flex items-start space-x-4 relative z-10">
                                        <div className="mt-0.5 p-2 rounded-xl bg-cyan-500/20 border border-cyan-400/30 text-cyan-400 group-hover:scale-110 group-hover:animate-bounce transition-all duration-500 shadow-[0_0_15px_rgba(34,211,238,0.3)]">
                                            <BellIcon className="w-4 h-4" />
                                        </div>
                                        <div className="flex-grow">
                                            <span className="text-cyan-400/80 text-[10px] font-black uppercase tracking-[0.2em] block mb-1.5">Environmental Awareness</span>
                                            <p className="text-sm font-bold text-slate-100 leading-snug tracking-wide group-hover:text-white transition-colors">
                                                "{showcaseMessages.m3}"
                                            </p>
                                        </div>
                                    </div>
                                    {/* Interactive Scanline */}
                                    <div className="absolute bottom-0 left-0 w-full h-[1px] bg-cyan-400/50 scale-x-0 group-hover:scale-x-100 transition-transform duration-700 origin-left" />
                                </motion.div>
                                )}
                            </AnimatePresence>
                        </div>

                        {showcaseStep >= 4 && (
                            <motion.div 
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                className="mt-16 w-full flex flex-col items-center space-y-12 px-8"
                            >
                                {user ? (
                                    <div className="w-full max-w-lg flex flex-col items-center space-y-6">
                                        <motion.div
                                            initial={{ opacity: 0, scale: 0.9 }}
                                            animate={{ opacity: 1, scale: 1 }}
                                            className="flex flex-col items-center text-center mb-4"
                                        >
                                            <div className="w-16 h-16 rounded-full border-2 border-blue-500/30 p-1 mb-4 shadow-[0_0_30px_rgba(59,130,246,0.2)]">
                                                <img 
                                                    src={user.user_metadata?.avatar_url || user.user_metadata?.picture || `https://ui-avatars.com/api/?name=${user.email}&background=0D8ABC&color=fff`} 
                                                    alt="User" 
                                                    className="w-full h-full rounded-full object-cover"
                                                />
                                            </div>
                                            <span className="text-[10px] text-blue-400 font-black uppercase tracking-[0.5em] mb-1">Identity Verified</span>
                                            <span className="text-lg font-black text-white tracking-tight">Welcome back, {user.user_metadata?.full_name?.split(' ')[0] || user.email?.split('@')[0]}</span>
                                        </motion.div>

                                        <motion.button 
                                            onClick={handleEnterApp} 
                                            whileHover={{ scale: 1.02, boxShadow: '0 0 80px rgba(59, 130, 246, 0.5)' }}
                                            whileTap={{ scale: 0.98 }}
                                            className="relative group w-full h-24 bg-slate-900/90 backdrop-blur-3xl rounded-[2rem] border border-blue-500/40 overflow-hidden shadow-[0_30px_60px_-12px_rgba(0,0,0,0.7)] flex items-center justify-between px-10 transition-all duration-700"
                                        >
                                            {/* Hyper-Realistic Liquid Fill Effect */}
                                            <div className="absolute inset-0 bg-gradient-to-r from-blue-600/30 via-cyan-500/30 to-blue-600/30 opacity-0 group-hover:opacity-100 transition-opacity duration-1000" />
                                            
                                            {/* Intense Neural Glow */}
                                            <div className="absolute inset-0 bg-blue-500/10 blur-[50px] opacity-0 group-hover:opacity-100 transition-opacity duration-700 scale-125" />
                                            
                                            {/* Periodic Shine Effect */}
                                            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-[100%] group-hover:animate-periodic-shine" style={{ animationDuration: '2.5s' }} />
                                            
                                            {/* Scanline Overlay */}
                                            <div className="absolute inset-0 pointer-events-none opacity-[0.08]" 
                                                 style={{ backgroundImage: 'linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px)', backgroundSize: '100% 4px' }} />
                                            
                                            {/* Button Content */}
                                            <div className="relative z-10 flex flex-col items-start text-left">
                                                <span className="text-[9px] text-blue-400 font-black uppercase tracking-[0.6em] mb-2 animate-pulse">Neural Link Ready</span>
                                                <span className="text-2xl font-black text-white tracking-[0.15em] whitespace-nowrap">ENTER DASHBOARD</span>
                                            </div>
                                            
                                            <div className="relative z-10 p-4 rounded-2xl bg-blue-500/30 border border-blue-400/50 text-blue-400 group-hover:translate-x-3 group-hover:rotate-12 transition-all duration-700 shadow-[0_0_40px_rgba(59,130,246,0.4)]">
                                                <ArrowRightIcon className="w-8 h-8" />
                                            </div>

                                            {/* Corner Accents - Matured */}
                                            <div className="absolute top-0 left-0 w-8 h-8 border-t-2 border-l-2 border-blue-400/30 rounded-tl-[2rem]" />
                                            <div className="absolute top-0 right-0 w-8 h-8 border-t-2 border-r-2 border-blue-400/30 rounded-tr-[2rem]" />
                                            <div className="absolute bottom-0 left-0 w-8 h-8 border-b-2 border-l-2 border-blue-400/30 rounded-bl-[2rem]" />
                                            <div className="absolute bottom-0 right-0 w-8 h-8 border-b-2 border-r-2 border-blue-400/30 rounded-br-[2rem]" />
                                        </motion.button>
                                    </div>
                                ) : (
                                    <div className="w-full max-w-lg space-y-10">
                                        {onSignIn && (
                                            <div className="space-y-6">
                                                <div className="flex items-center space-x-4 w-full">
                                                    <div className="h-[1px] flex-grow bg-gradient-to-r from-transparent to-blue-500/20" />
                                                    <span className="text-[10px] font-black text-blue-400/40 uppercase tracking-[0.5em]">Neural Authentication</span>
                                                    <div className="h-[1px] flex-grow bg-gradient-to-l from-transparent to-blue-500/20" />
                                                </div>

                                                <motion.button
                                                    onClick={onSignIn}
                                                    whileHover={{ scale: 1.01, backgroundColor: 'rgba(255, 255, 255, 0.03)', borderColor: 'rgba(59, 130, 246, 0.5)' }}
                                                    whileTap={{ scale: 0.99 }}
                                                    className="group relative w-full flex items-center justify-between bg-white/[0.02] border border-white/10 p-10 rounded-[3rem] transition-all duration-1000 shadow-[0_50px_100px_-30px_rgba(0,0,0,0.9)] overflow-hidden backdrop-blur-xl"
                                                >
                                                    {/* Inner Glow Effect */}
                                                    <div className="absolute inset-0 bg-gradient-to-tr from-blue-500/20 via-transparent to-indigo-500/20 opacity-0 group-hover:opacity-100 transition-opacity duration-1000" />
                                                    
                                                    {/* Subtle Animated Border */}
                                                    <div className="absolute inset-0 border border-white/5 rounded-[3rem] pointer-events-none" />
                                                    
                                                    <div className="relative z-10 flex flex-col items-start text-left">
                                                        <span className="text-[9px] text-blue-400 font-black uppercase tracking-[0.6em] mb-4 animate-pulse">Identity Verification Required</span>
                                                        <span className="text-2xl font-black text-white tracking-[0.15em] whitespace-nowrap drop-shadow-2xl">SIGN IN WITH GOOGLE</span>
                                                    </div>
                                                    
                                                    <div className="relative z-10 p-6 rounded-[2rem] bg-blue-500/20 border border-blue-400/30 text-blue-400 group-hover:scale-110 group-hover:rotate-[-5deg] transition-all duration-1000 shadow-[0_0_40px_rgba(59,130,246,0.3)]">
                                                        <LogoIcon className="w-12 h-12" />
                                                    </div>

                                                    {/* Hyper-Realistic Lens Flare Effect */}
                                                    <div className="absolute -right-10 -top-10 w-60 h-60 bg-blue-500/10 blur-[80px] rounded-full group-hover:bg-blue-500/25 transition-all duration-1000" />
                                                    
                                                    {/* Scanline Overlay */}
                                                    <div className="absolute inset-0 pointer-events-none opacity-[0.05] group-hover:opacity-[0.1] transition-opacity duration-1000" 
                                                         style={{ backgroundImage: 'linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px)', backgroundSize: '100% 4px' }} />
                                                </motion.button>
                                            </div>
                                        )}

                                        <div className="flex flex-col items-center space-y-4">
                                            <div className="w-full h-[1px] bg-gradient-to-r from-transparent via-white/10 to-transparent" />
                                            <motion.button 
                                                onClick={handleEnterApp}
                                                whileHover={{ scale: 1.05, color: '#60a5fa' }}
                                                className="py-2 text-[11px] font-black text-slate-500 uppercase tracking-[0.8em] transition-all duration-500"
                                            >
                                                Continue as Guest
                                            </motion.button>
                                        </div>
                                    </div>
                                )}
                            </motion.div>
                        )}
                    </div>
                )}
            </div>

            {/* Footer Regulatory compliance text for Stores */}
            <div className="absolute bottom-8 left-0 w-full px-8 text-center opacity-30 pointer-events-none">
                <p className="text-[9px] font-black uppercase tracking-widest text-slate-400">
                    <ShieldCheckIcon className="inline h-3 w-3 mr-1" /> Precision AI Framework • v3.1.2 • Verified Safe
                </p>
                {showManualSync && (
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="fixed bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-3 z-50 pointer-events-auto"
                    >
                        <button
                            onClick={() => {
                                setShowManualSync(false);
                                playIntroAudio();
                            }}
                            className="px-6 py-3 bg-blue-500/20 border border-blue-500/40 rounded-2xl text-[11px] text-blue-400 font-black uppercase tracking-[0.2em] hover:bg-blue-500/30 transition-all shadow-[0_0_30px_rgba(59,130,246,0.3)]"
                        >
                            Nova: Manual Audio Sync
                        </button>
                        <button
                            onClick={playTestBeep}
                            className="px-4 py-2 bg-slate-800/50 border border-white/10 rounded-xl text-[9px] text-slate-400 font-bold uppercase tracking-widest hover:bg-slate-700 transition-colors"
                        >
                            Test Audio Path (Beep)
                        </button>
                    </motion.div>
                )}
            </div>
        </div>
    );
};
