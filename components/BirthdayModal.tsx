
import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { XIcon, SparklesIcon, TrophyIcon } from './icons/Icons';

interface BirthdayModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  persona: string;
}

export const BirthdayModal: React.FC<BirthdayModalProps> = ({ isOpen, onClose, title, persona }) => {
  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[2000] flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-slate-950/80 backdrop-blur-md"
          />
          
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className="relative w-full max-w-md bg-slate-900 border border-blue-500/30 rounded-[2.5rem] shadow-[0_0_100px_rgba(59,130,246,0.2)] overflow-hidden"
          >
            {/* Background Effects */}
            <div className="absolute inset-0 pointer-events-none">
              <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-b from-blue-600/10 to-transparent" />
              <div className="absolute -top-24 -left-24 w-64 h-64 bg-blue-500/20 blur-[80px] rounded-full" />
              <div className="absolute -bottom-24 -right-24 w-64 h-64 bg-purple-500/20 blur-[80px] rounded-full" />
            </div>

            <div className="relative z-10 p-8 flex flex-col items-center text-center">
              <button 
                onClick={onClose}
                className="absolute top-6 right-6 p-2 rounded-full bg-white/5 hover:bg-white/10 text-slate-400 transition-colors"
              >
                <XIcon className="w-5 h-5" />
              </button>

              <div className="mb-8 relative">
                <div className="w-24 h-24 rounded-full bg-gradient-to-tr from-blue-600 to-cyan-400 p-1 shadow-[0_0_40px_rgba(59,130,246,0.4)]">
                  <div className="w-full h-full rounded-full bg-slate-900 flex items-center justify-center">
                    <TrophyIcon className="w-10 h-10 text-blue-400 animate-bounce" />
                  </div>
                </div>
                <motion.div 
                  animate={{ scale: [1, 1.2, 1], opacity: [0.5, 1, 0.5] }}
                  transition={{ duration: 2, repeat: Infinity }}
                  className="absolute -top-2 -right-2 p-2 bg-yellow-500 rounded-full shadow-lg"
                >
                  <SparklesIcon className="w-4 h-4 text-white" />
                </motion.div>
              </div>

              <span className="text-[10px] text-blue-400 font-black uppercase tracking-[0.5em] mb-2">Special Event Detected</span>
              <h2 className="text-3xl font-black text-white tracking-tight mb-4">Happy Birthday!</h2>
              
              <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-6 mb-8 w-full">
                <p className="text-slate-300 text-lg font-medium leading-relaxed">
                  "{title}"
                </p>
              </div>

              <div className="flex flex-col items-center space-y-4 w-full">
                <p className="text-slate-500 text-[11px] font-bold uppercase tracking-widest">
                  Personalized Greeting from {persona}
                </p>
                
                <button
                  onClick={onClose}
                  className="w-full py-4 bg-blue-600 hover:bg-blue-500 text-white font-black uppercase tracking-[0.2em] rounded-2xl shadow-[0_10px_30px_rgba(37,99,235,0.3)] transition-all active:scale-95"
                >
                  Thank You, {persona}
                </button>
              </div>
            </div>

            {/* Bottom Accent */}
            <div className="h-1.5 w-full bg-gradient-to-r from-blue-600 via-cyan-400 to-blue-600" />
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
