import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { NovaSpinner } from './NovaSpinner';
import { UserIcon, SyncIcon, ShieldCheckIcon, MapIcon, SparklesIcon, XIcon } from './icons/Icons';

interface Message {
  id: string;
  sender: 'Nova' | 'Odogwu';
  content: string;
  timestamp: Date;
  feature?: string;
}

const FEATURE_MESSAGES: Message[] = [
  {
    id: '1',
    sender: 'Nova',
    content: "Greetings. I am Nova, your high-end executive orchestrator. My purpose is to bring absolute precision to your life's logistics.",
    timestamp: new Date(),
    feature: 'Executive Orchestration'
  },
  {
    id: '2',
    sender: 'Odogwu',
    content: "And I'm Odogwu. Chief, I'm here to give you that street-smart wisdom. Real-world insights, no filters. We're a team.",
    timestamp: new Date(),
    feature: 'Street-Smart Wisdom'
  },
  {
    id: '3',
    sender: 'Nova',
    content: "The Global Location Lock is now active. Whether you're in Lagos, London, or Los Angeles, my synchronization engine ensures your data is hyper-local and perfectly timed.",
    timestamp: new Date(),
    feature: 'Global Location Sync'
  },
  {
    id: '4',
    sender: 'Odogwu',
    content: "Exact things, Boss. You need the best price for a car or a store nearby? I'll scrap the internet, find the images, and pinpoint the best sellers with real-time ETAs. No stories.",
    timestamp: new Date(),
    feature: 'Market Intelligence'
  },
  {
    id: '5',
    sender: 'Nova',
    content: "My System Optimization protocols refresh every 6 minutes, ensuring your dashboard reflects only the most pertinent insights for your current context.",
    timestamp: new Date(),
    feature: 'Contextual Optimization'
  },
  {
    id: '6',
    sender: 'Odogwu',
    content: "We've got your back on security too. Everything is locked down. Encrypted. The link is purely yours. Only you call the shots here, Senior Man.",
    timestamp: new Date(),
    feature: 'Military-Grade Security'
  }
];

export const FeatureShowcase: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const chatContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (currentIndex < FEATURE_MESSAGES.length) {
      const timer = setTimeout(() => {
        setMessages(prev => [...prev, FEATURE_MESSAGES[currentIndex]]);
        setCurrentIndex(prev => prev + 1);
      }, currentIndex === 0 ? 500 : 2500);
      return () => clearTimeout(timer);
    }
  }, [currentIndex]);

  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [messages]);

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-slate-950 z-[100] flex flex-col overflow-hidden font-sans"
    >
      {/* Background Ambience */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,_#1e3a8a_0%,_transparent_50%)] opacity-30 pointer-events-none" />
      <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/stardust.png')] opacity-10 pointer-events-none" />
      
      {/* Header */}
      <header className="relative z-10 px-6 py-8 flex items-center justify-between border-b border-white/5 bg-slate-950/50 backdrop-blur-xl">
        <div className="flex items-center space-x-4">
          <NovaSpinner />
          <div>
            <h2 className="text-xl font-black tracking-tighter text-white">Nova Core Hub</h2>
            <div className="flex items-center space-x-2">
              <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />
              <span className="text-[10px] text-emerald-400 font-black uppercase tracking-widest">Global Link v4.2 Active</span>
            </div>
          </div>
        </div>
        <button 
          onClick={onClose}
          className="p-3 bg-white/5 rounded-full hover:bg-white/10 transition-colors border border-white/5"
        >
          <XIcon className="h-5 w-5 text-white" />
        </button>
      </header>

      {/* Chat Area */}
      <div 
        ref={chatContainerRef}
        className="flex-1 overflow-y-auto p-6 space-y-8 scroll-smooth"
      >
        <AnimatePresence initial={false}>
          {messages.map((msg, idx) => (
            <motion.div
              key={msg.id}
              initial={{ opacity: 0, y: 30, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ type: 'spring', damping: 20, stiffness: 100 }}
              className={`flex ${msg.sender === 'Nova' ? 'justify-start' : 'justify-end'}`}
            >
              <div className={`max-w-[85%] md:max-w-[60%] flex flex-col ${msg.sender === 'Nova' ? 'items-start' : 'items-end'}`}>
                <div className="flex items-center space-x-2 mb-2">
                  {msg.sender === 'Nova' && (
                    <div className="p-1 bg-blue-500 rounded-md">
                      <SparklesIcon className="h-3 w-3 text-white" />
                    </div>
                  )}
                  <span className={`text-[10px] font-black uppercase tracking-widest ${msg.sender === 'Nova' ? 'text-blue-400' : 'text-purple-400'}`}>
                    {msg.sender}
                  </span>
                  {msg.sender === 'Odogwu' && (
                    <div className="p-1 bg-purple-500 rounded-md">
                      <UserIcon className="h-3 w-3 text-white" />
                    </div>
                  )}
                </div>

                <div className={`relative p-5 rounded-[2rem] border backdrop-blur-2xl shadow-2xl transition-all duration-500 ${
                  msg.sender === 'Nova' 
                  ? 'bg-blue-600/10 border-blue-500/20 text-blue-50 rounded-tl-none hover:border-blue-500/40' 
                  : 'bg-purple-600/10 border-purple-500/20 text-purple-50 rounded-tr-none hover:border-purple-500/40'
                }`}>
                  <p className="text-sm leading-relaxed font-medium">
                    {msg.content}
                  </p>
                  
                  {msg.feature && (
                    <div className={`mt-4 pt-3 border-t text-[9px] font-black uppercase tracking-[0.2em] flex items-center space-x-2 ${
                      msg.sender === 'Nova' ? 'border-blue-500/10 text-blue-400/60' : 'border-purple-500/10 text-purple-400/60'
                    }`}>
                      <ShieldCheckIcon className="h-3 w-3" />
                      <span>{msg.feature} Locked</span>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
        
        {currentIndex < FEATURE_MESSAGES.length && (
          <div className={`flex ${FEATURE_MESSAGES[currentIndex].sender === 'Nova' ? 'justify-start' : 'justify-end'}`}>
            <div className={`flex items-center space-x-1.5 p-4 rounded-3xl bg-white/5 border border-white/5 ${FEATURE_MESSAGES[currentIndex].sender === 'Nova' ? 'rounded-tl-none' : 'rounded-tr-none'}`}>
              <div className="w-1.5 h-1.5 bg-white/40 rounded-full animate-bounce [animation-delay:-0.3s]" />
              <div className="w-1.5 h-1.5 bg-white/40 rounded-full animate-bounce [animation-delay:-0.15s]" />
              <div className="w-1.5 h-1.5 bg-white/40 rounded-full animate-bounce" />
            </div>
          </div>
        )}
      </div>

      {/* Footer Info */}
      <footer className="p-6 bg-slate-950/80 backdrop-blur-xl border-t border-white/5">
        <div className="flex flex-col items-center text-center">
          <div className="flex items-center space-x-6 mb-4">
             <div className="flex flex-col items-center">
               <div className="p-2 bg-blue-500/10 border border-blue-500/20 rounded-xl mb-1">
                 <MapIcon className="h-4 w-4 text-blue-400" />
               </div>
               <span className="text-[7px] text-slate-500 font-black uppercase tracking-widest">Global Lock</span>
             </div>
             <div className="flex flex-col items-center">
               <div className="p-2 bg-purple-500/10 border border-purple-500/20 rounded-xl mb-1">
                 <SyncIcon className="h-4 w-4 text-purple-400" />
               </div>
               <span className="text-[7px] text-slate-500 font-black uppercase tracking-widest">Core Sync</span>
             </div>
             <div className="flex flex-col items-center">
               <div className="p-2 bg-indigo-500/10 border border-indigo-500/20 rounded-xl mb-1">
                 <ShieldCheckIcon className="h-4 w-4 text-indigo-400" />
               </div>
               <span className="text-[7px] text-slate-500 font-black uppercase tracking-widest">Protocols Verified</span>
             </div>
          </div>
          <p className="text-[9px] text-slate-500 font-bold uppercase tracking-[0.4em]">Experience Excellence with Nova OS</p>
        </div>
      </footer>
    </motion.div>
  );
};
