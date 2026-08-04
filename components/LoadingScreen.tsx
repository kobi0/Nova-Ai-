import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { LogoIcon } from './icons/Icons';
import { NovaSpinner } from './NovaSpinner';
import { aiService } from '../services/aiService';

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
    const length = data.byteLength;
    const evenLength = length % 2 === 0 ? length : length - 1;
    const bufferCopy = new ArrayBuffer(evenLength);
    new Uint8Array(bufferCopy).set(data.slice(0, evenLength));
    const dataView = new DataView(bufferCopy);
    const frameCount = evenLength / (numChannels * 2);
    const audioBuffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

    for (let channel = 0; channel < numChannels; channel++) {
        const channelData = audioBuffer.getChannelData(channel);
        for (let i = 0; i < frameCount; i++) {
            try {
                channelData[i] = dataView.getInt16(i * numChannels * 2 + channel * 2, true) / 32768.0;
            } catch (e) {
                channelData[i] = 0;
            }
        }
    }
    return audioBuffer;
}

const Counter: React.FC<{ from: number; to: number; duration: number }> = ({ from, to, duration }) => {
    const [count, setCount] = useState(from);

    useEffect(() => {
        let startTime: number;
        let animationFrame: number;

        const updateCount = (timestamp: number) => {
            if (!startTime) startTime = timestamp;
            const progress = (timestamp - startTime) / (duration * 1000);

            if (progress < 1) {
                setCount(Math.floor(from + (to - from) * progress));
                animationFrame = requestAnimationFrame(updateCount);
            } else {
                setCount(to);
            }
        };

        animationFrame = requestAnimationFrame(updateCount);
        return () => cancelAnimationFrame(animationFrame);
    }, [from, to, duration]);

    return <span>{count}%</span>;
};

export const LoadingScreen: React.FC = () => {
  const [showReset, setShowReset] = useState(false);
  const audioContextRef = useRef<AudioContext | null>(null);
  const isPlayingRef = useRef(false);
  const isLoadingAudioRef = useRef(false);
  const [audioBlocked, setAudioBlocked] = useState(false);

  const playGreeting = async () => {
      if (isPlayingRef.current || isLoadingAudioRef.current) {
          console.log("Nova: Greeting already playing or loading, skipping.");
          return;
      }
      isLoadingAudioRef.current = true;
      try {
          console.log("Nova: Initializing core optimization sequence...");
          const greetingText = "System optimized. Welcome back. All life-flows are now synchronized.";
          
          // Check if we have a cached audio or if we need to fetch
          const base64Audio = await aiService.generateSpeech(greetingText, {
              voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Aoede' } }
          });

          if (!base64Audio) {
              console.warn("Nova: No greeting audio data received from aiService.");
              return;
          }
          console.log("Nova: Greeting audio data received, length:", base64Audio.length);

          if (!audioContextRef.current) {
              audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
          }
          const audioCtx = audioContextRef.current;
          console.log("Nova: AudioContext state:", audioCtx.state);

          // Try to resume if suspended
          if (audioCtx.state === 'suspended') {
              console.log("Nova: AudioContext suspended, attempting to resume...");
              await audioCtx.resume().catch((err) => {
                  console.warn("Nova: Audio resume failed, blocked by browser.", err);
              });
              console.log("Nova: AudioContext state after resume attempt:", audioCtx.state);
          }

          if (audioCtx.state === 'running') {
              setAudioBlocked(false);
              const audioData = decode(base64Audio);
              console.log("Nova: Decoded audio byte length:", audioData.byteLength);
              let audioBuffer: AudioBuffer;
              try {
                  console.log("Nova: Attempting browser decodeAudioData...");
                  audioBuffer = await audioCtx.decodeAudioData(audioData.buffer.slice(0));
                  console.log("Nova: Browser decodeAudioData successful.");
              } catch (e) {
                  console.log("Nova: Browser decodeAudioData failed, using custom PCM decoder.", e);
                  audioBuffer = await decodeAudioData(audioData, audioCtx, 24000, 1);
                  console.log("Nova: Custom PCM decoder successful.");
              }

              const source = audioCtx.createBufferSource();
              source.buffer = audioBuffer;
              source.connect(audioCtx.destination);
              source.start(0);
              isPlayingRef.current = true;
              console.log("Nova: Greeting playback started successfully.");
          } else {
              console.warn("Nova: AudioContext still suspended. Playback blocked by browser policy.");
              setAudioBlocked(true);
          }
      } catch (error) {
          console.error("Nova: Greeting playback error:", error);
      } finally {
          isLoadingAudioRef.current = false;
      }
  };

  useEffect(() => {
    const timer = setTimeout(() => setShowReset(true), 10000); // Increased to 10s
    
    // Attempt to play greeting after a short delay to ensure component is fully mounted
    const greetingTimer = setTimeout(() => {
        playGreeting();
    }, 1000);

    // Global interaction listener to resume audio context
    const handleGlobalInteraction = () => {
        if (audioContextRef.current && audioContextRef.current.state === 'suspended') {
            console.log("Nova: Global interaction detected, resuming AudioContext...");
            audioContextRef.current.resume().then(() => {
                setAudioBlocked(false);
                if (!isPlayingRef.current) {
                    playGreeting();
                }
            });
        }
    };

    window.addEventListener('click', handleGlobalInteraction);
    window.addEventListener('touchstart', handleGlobalInteraction);

    return () => {
        clearTimeout(timer);
        clearTimeout(greetingTimer);
        window.removeEventListener('click', handleGlobalInteraction);
        window.removeEventListener('touchstart', handleGlobalInteraction);
    };
  }, []);

  const handleReset = () => {
    localStorage.clear();
    window.location.reload();
  };

  const handleManualPlay = async () => {
      if (audioContextRef.current) {
          try {
              await audioContextRef.current.resume();
              setAudioBlocked(false);
              console.log("Nova: AudioContext resumed manually. Re-triggering greeting...");
              playGreeting();
          } catch (e) {
              console.error("Nova: Manual resume failed:", e);
          }
      }
  };

  return (
    <div className="fixed inset-0 bg-slate-950 flex flex-col items-center justify-center text-white z-50 overflow-hidden">
      <div className="absolute inset-0 bg-radial-gradient animate-slow-pan opacity-50" />
      <div id="stars" className="absolute inset-0" />
      <div id="stars2" className="absolute inset-0" />
      <div id="stars3" className="absolute inset-0" />
      
      <div className="relative z-10 flex flex-col items-center justify-center text-center p-8">
        <div className="relative mb-8">
            <NovaSpinner />
        </div>
        
        <h1 className="text-2xl font-black tracking-[0.3em] mb-2 animate-pulse">NOVA</h1>
        <p className="text-blue-300/60 text-[10px] font-bold uppercase tracking-[0.5em] mb-8">System Optimized</p>

        {/* Feature Showcase in Loading Screen */}
        <div className="max-w-xs w-full mb-12">
            <AnimatePresence mode="wait">
                <motion.div
                    key={Math.floor(Date.now() / 6000)} // Change every 6 seconds for dynamic features
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="glass-card p-4 rounded-2xl border border-white/5 text-center"
                >
                    <p className="text-[9px] text-blue-400 font-black uppercase tracking-[0.3em] mb-2">System Insight</p>
                    <p className="text-xs font-medium text-slate-300">
                        {["Global Location Lock for precision tracking.", "Proactive life orchestration by Nova.", "Street-smart wisdom from Odogwu.", "Real-time traffic and logistics sync.", "Secure Identity Verification."][Math.floor(Math.random() * 5)]}
                    </p>
                </motion.div>
            </AnimatePresence>
        </div>

        {audioBlocked && (
          <motion.button
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            onClick={handleManualPlay}
            className="mb-8 px-4 py-2 bg-blue-500/10 border border-blue-500/20 rounded-full text-[9px] text-blue-300 font-black uppercase tracking-widest hover:bg-blue-500/20 transition-all flex items-center gap-2"
          >
            <div className="w-1 h-1 bg-blue-400 rounded-full animate-ping" />
            Tap to Enable Audio
          </motion.button>
        )}

        {/* Hyper-Realistic Progress Bar */}
        <div className="w-64 flex flex-col items-center">
            <div className="w-full h-1 bg-slate-900 rounded-full overflow-hidden mb-3 relative border border-white/5 shadow-[0_0_15px_rgba(0,0,0,0.5)]">
                <motion.div 
                    initial={{ width: "0%" }}
                    animate={{ width: "100%" }}
                    transition={{ 
                        duration: 60, 
                        ease: "linear"
                    }}
                    className="h-full bg-gradient-to-r from-blue-600 via-cyan-400 to-blue-500 relative"
                >
                    <div className="absolute top-0 right-0 w-8 h-full bg-white blur-sm opacity-50 animate-pulse" />
                </motion.div>
                {/* Background scanline effect on bar */}
                <div className="absolute inset-0 opacity-20" style={{ backgroundImage: 'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.1) 50%, transparent 100%)', backgroundSize: '20px 100%' }} />
            </div>
            
            <div className="flex items-center space-x-4">
                <motion.span 
                    className="text-[10px] text-blue-400 font-black tabular-nums tracking-widest"
                >
                    {/* Animated Percentage */}
                    <Counter from={0} to={100} duration={60} />
                </motion.span>
                <div className="w-1.5 h-1.5 bg-blue-500 rounded-full animate-pulse shadow-[0_0_8px_rgba(59,130,246,0.8)]" />
                <span className="text-[10px] text-slate-500 font-bold uppercase tracking-[0.2em]">Optimizing Global Link</span>
            </div>
        </div>

        {audioBlocked && (
            <motion.button 
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={handleManualPlay}
                className="mb-12 px-10 py-4 bg-blue-600/20 border-2 border-blue-400/50 rounded-2xl text-xs text-white font-black uppercase tracking-[0.3em] shadow-[0_0_30px_rgba(59,130,246,0.4)] animate-pulse flex items-center space-x-3 group transition-all"
            >
                <div className="w-2 h-2 bg-blue-400 rounded-full animate-ping" />
                <span>Tap to Wake Nova</span>
                <div className="w-2 h-2 bg-blue-400 rounded-full animate-ping" />
            </motion.button>
        )}

        {showReset && (
          <div className="animate-fade-in flex flex-col items-center">
            <p className="text-slate-500 text-xs mb-6 max-w-[240px] leading-relaxed">
              Initialization is taking longer than expected.
            </p>
            <button
              onClick={handleReset}
              className="px-8 py-3 bg-slate-900/80 hover:bg-slate-800 border border-white/10 rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] text-blue-400 transition-all hover:scale-105 active:scale-95 shadow-2xl"
            >
              Reset App Data
            </button>
          </div>
        )}
      </div>
       <style>{`
            @keyframes slow-pan {
                0% { background-position: 0% 50%; }
                50% { background-position: 100% 50%; }
                100% { background-position: 0% 50%; }
            }
            .bg-radial-gradient {
                background: radial-gradient(circle, #1e3a8a 0%, #111827 70%);
                background-size: 200% 200%;
            }
            .animate-slow-pan {
                animation: slow-pan 30s ease infinite;
            }
            
            #stars, #stars2, #stars3 {
                position: absolute;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                animation-iteration-count: infinite;
                animation-timing-function: linear;
            }
            #stars {
                background: transparent;
                background-image: radial-gradient(white, rgba(255, 255, 255, 0.2)), radial-gradient(white, rgba(255, 255, 255, 0.2));
                background-size: 1px 1px, 2px 2px;
                background-position: 50% 50%, 20% 80%;
                animation-name: sparkle;
                animation-duration: 10s;
            }
            #stars2 {
                background: transparent;
                background-image: radial-gradient(white, rgba(255, 255, 255, 0.2)), radial-gradient(rgba(255, 255, 255, 0.1), rgba(255, 255, 255, 0));
                background-size: 1px 1px, 3px 3px;
                background-position: 10% 40%, 80% 60%;
                animation-name: sparkle;
                animation-duration: 15s;
            }
            #stars3 {
                background: transparent;
                background-image: radial-gradient(rgba(255, 255, 255, .1), rgba(255, 255, 255, 0)), radial-gradient(rgba(255, 255, 255, .1), rgba(255, 255, 255, 0));
                background-size: 4px 4px, 5px 5px;
                background-position: 60% 20%, 40% 90%;
                animation-name: sparkle;
                animation-duration: 20s;
            }

            @keyframes sparkle {
                0% { opacity: 0; }
                50% { opacity: 1; }
                100% { opacity: 0; }
            }
        `}</style>
    </div>
  );
};