
import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Task, 
  CalendarEvent 
} from '../types';
import { 
  CheckListIcon, 
  CalendarIcon, 
  HeartIcon, 
  CopyIcon, 
  TwitterIcon, 
  FacebookIcon, 
  XIcon,
  WhatsAppIcon,
  InstagramIcon,
  CheckmarkIcon,
  TrophyIcon
} from './icons/Icons';

interface DailyStoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  tasks: Task[];
  events: CalendarEvent[];
  healthData: { steps: number; targetSteps: number; };
  onShare?: () => void;
}

const LogoIcon = () => (
    <svg width="32" height="32" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className="text-blue-400">
        <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
);

export const DailyStoryModal: React.FC<DailyStoryModalProps> = ({ isOpen, onClose, tasks, events, healthData, onShare }) => {
  const [activeSceneIndex, setActiveSceneIndex] = useState(0);
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied'>('idle');

  const completedTasks = tasks.filter(t => t.completed).length;
  const todaysEvents = events.filter(e => new Date(e.date).toDateString() === new Date().toDateString()).length;
  const stepPercentage = Math.min(Math.round((healthData.steps / healthData.targetSteps) * 100), 100);
  
  const scenes = [
      { Icon: CheckListIcon, title: "Tasks Completed", stat: completedTasks.toString(), label: "Productivity Power", color: "text-green-400", bg: "from-green-500/20" },
      { Icon: CalendarIcon, title: "Events & Meetings", stat: todaysEvents.toString(), label: "Schedule Mastered", color: "text-purple-400", bg: "from-purple-500/20" },
      { Icon: HeartIcon, title: "Steps Goal", stat: `${stepPercentage}%`, label: "Wellness Journey", color: "text-red-400", bg: "from-red-500/20" }
  ];
  
  const totalScenes = scenes.length + 1; // +1 for the outro scene

  useEffect(() => {
    if (!isOpen) {
      setActiveSceneIndex(0);
      return;
    }

    const timers = scenes.map((_, index) => 
        setTimeout(() => setActiveSceneIndex(index + 1), (index + 1) * 3000)
    );
    
    return () => timers.forEach(clearTimeout);
  }, [isOpen, scenes.length]);
  
  const handleSocialShare = (platform: string) => {
    if (onShare) onShare();
    const text = `I've completed ${completedTasks} tasks and hit ${stepPercentage}% of my step goal today with Nova! #LifeInSync`;
    const url = window.location.origin;
    
    let shareUrl = '';
    switch (platform) {
      case 'x':
        shareUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`;
        break;
      case 'facebook':
        shareUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`;
        break;
      case 'whatsapp':
        shareUrl = `https://wa.me/?text=${encodeURIComponent(text + ' ' + url)}`;
        break;
      case 'instagram':
        handleCopyLink();
        return;
    }
    
    if (shareUrl) {
      window.open(shareUrl, '_blank', 'width=600,height=400');
    }
  };

  const handleCopyLink = () => {
    const shareableLink = window.location.origin;
    navigator.clipboard.writeText(shareableLink);
    setCopyStatus('copied');
    if (onShare) onShare();
    setTimeout(() => setCopyStatus('idle'), 2000);
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6">
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/90 backdrop-blur-2xl"
          />

          <motion.div 
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className="relative w-full max-w-[380px] aspect-[9/16] bg-slate-950 rounded-[2.5rem] overflow-hidden shadow-[0_50px_100px_-20px_rgba(0,0,0,0.5)] border border-white/10" 
            onClick={e => e.stopPropagation()}
          >
            {/* Progress Bars */}
            <div className="absolute top-6 left-6 right-6 h-1 flex space-x-1.5 z-30">
                {Array.from({ length: totalScenes }).map((_, index) => (
                    <div key={index} className="flex-1 bg-white/10 rounded-full overflow-hidden">
                        <motion.div 
                            initial={{ width: 0 }}
                            animate={{ width: activeSceneIndex > index ? '100%' : activeSceneIndex === index ? '100%' : '0%' }}
                            transition={{ 
                                duration: activeSceneIndex === index ? 3 : 0.3, 
                                ease: "linear" 
                            }}
                            className="h-full bg-white shadow-[0_0_8px_rgba(255,255,255,0.5)]" 
                        />
                    </div>
                ))}
            </div>
            
            {/* Header Controls */}
            <div className="absolute top-10 left-6 right-6 flex justify-between items-center z-30">
                <button 
                    onClick={() => setActiveSceneIndex(scenes.length)}
                    className="px-3 py-1.5 bg-white/10 hover:bg-white/20 rounded-full backdrop-blur-md border border-white/10 text-[8px] font-black text-white uppercase tracking-widest transition-all"
                >
                    Skip to Share
                </button>
                <button 
                    onClick={onClose} 
                    className="p-2 bg-black/20 hover:bg-black/40 rounded-full transition-all text-white/50 hover:text-white backdrop-blur-md border border-white/5"
                >
                    <XIcon className="h-5 w-5" />
                </button>
            </div>

            {/* Scenes Container */}
            <div className="relative h-full w-full">
                <AnimatePresence mode="wait">
                    {scenes.map((scene, index) => (
                        activeSceneIndex === index && (
                            <motion.div 
                                key={index} 
                                initial={{ opacity: 0, scale: 1.1 }}
                                animate={{ opacity: 1, scale: 1 }}
                                exit={{ opacity: 0, scale: 0.9 }}
                                transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                                className={`absolute inset-0 flex flex-col items-center justify-center p-12 text-center bg-gradient-to-b ${scene.bg} to-transparent`}
                            >
                                <motion.div
                                    initial={{ y: 20, opacity: 0 }}
                                    animate={{ y: 0, opacity: 1 }}
                                    transition={{ delay: 0.2 }}
                                    className="relative"
                                >
                                    <div className="absolute inset-0 bg-white/20 blur-3xl rounded-full animate-pulse" />
                                    <scene.Icon className={`h-24 w-24 ${scene.color} drop-shadow-[0_0_15px_rgba(255,255,255,0.2)] relative z-10`} />
                                </motion.div>
                                <motion.p 
                                    initial={{ y: 20, opacity: 0 }}
                                    animate={{ y: 0, opacity: 1 }}
                                    transition={{ delay: 0.3 }}
                                    className="text-xl font-black mt-8 text-white uppercase tracking-widest opacity-60"
                                >
                                    {scene.title}
                                </motion.p>
                                <motion.p 
                                    initial={{ scale: 0.5, opacity: 0 }}
                                    animate={{ scale: 1, opacity: 1 }}
                                    transition={{ delay: 0.4, type: "spring", stiffness: 100 }}
                                    className={`text-8xl font-black ${scene.color} tracking-tighter my-2`}
                                >
                                    {scene.stat}
                                </motion.p>
                                <motion.p 
                                    initial={{ y: 20, opacity: 0 }}
                                    animate={{ y: 0, opacity: 1 }}
                                    transition={{ delay: 0.5 }}
                                    className="text-white/80 font-bold text-lg italic"
                                >
                                    {scene.label}
                                </motion.p>
                            </motion.div>
                        )
                    ))}

                    {activeSceneIndex === scenes.length && (
                        <motion.div 
                            key="outro"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            className="absolute inset-0 flex flex-col items-center justify-center p-8 bg-gradient-to-b from-blue-600/20 to-slate-950"
                        >
                            <motion.div
                                initial={{ y: -20, opacity: 0 }}
                                animate={{ y: 0, opacity: 1 }}
                                transition={{ delay: 0.2 }}
                                className="text-center space-y-2 mb-8"
                            >
                                <h2 className="text-4xl font-black text-white tracking-tighter leading-none">SHARE YOUR<br/>PROGRESS</h2>
                                <p className="text-blue-400 font-black text-[10px] uppercase tracking-[0.4em]">#LifeInSync</p>
                            </motion.div>

                            {/* Share to Win Banner */}
                            <motion.div 
                                initial={{ scale: 0.9, opacity: 0 }}
                                animate={{ scale: 1, opacity: 1 }}
                                transition={{ delay: 0.4 }}
                                className="w-full bg-gradient-to-r from-yellow-500/20 to-orange-600/20 border border-yellow-500/30 rounded-2xl p-4 mb-8 flex items-center space-x-4"
                            >
                                <div className="w-10 h-10 bg-yellow-500/20 rounded-xl flex items-center justify-center flex-shrink-0">
                                    <TrophyIcon className="h-6 w-6 text-yellow-500" />
                                </div>
                                <div>
                                    <p className="text-[10px] font-black text-yellow-500 uppercase tracking-widest">Share to Win</p>
                                    <p className="text-[9px] text-slate-300 font-medium">Top 20 sharers win 4 weeks of Nova Pro!</p>
                                </div>
                            </motion.div>

                            <div className="w-full space-y-6">
                                <div className="grid grid-cols-2 gap-4">
                                    <button 
                                        onClick={() => handleSocialShare('x')} 
                                        className="flex flex-col items-center justify-center space-y-3 bg-black border border-white/10 p-5 rounded-[2rem] hover:bg-white/5 transition-all active:scale-95 group"
                                    >
                                        <div className="w-12 h-12 bg-white/5 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform">
                                            <TwitterIcon className="h-6 w-6 text-white" />
                                        </div>
                                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest group-hover:text-white transition-colors">X / Twitter</span>
                                    </button>
                                    <button 
                                        onClick={() => handleSocialShare('whatsapp')} 
                                        className="flex flex-col items-center justify-center space-y-3 bg-green-600/10 border border-green-500/20 p-5 rounded-[2rem] hover:bg-green-600/20 transition-all active:scale-95 group"
                                    >
                                        <div className="w-12 h-12 bg-green-500/10 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform">
                                            <WhatsAppIcon className="h-6 w-6 text-green-400" />
                                        </div>
                                        <span className="text-[10px] font-black text-green-500 uppercase tracking-widest group-hover:text-green-400 transition-colors">WhatsApp</span>
                                    </button>
                                    <button 
                                        onClick={() => handleSocialShare('instagram')} 
                                        className="flex flex-col items-center justify-center space-y-3 bg-gradient-to-tr from-yellow-400/10 via-red-500/10 to-purple-600/10 border border-white/10 p-5 rounded-[2rem] hover:bg-white/5 transition-all active:scale-95 group"
                                    >
                                        <div className="w-12 h-12 bg-pink-500/10 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform">
                                            <InstagramIcon className="h-6 w-6 text-pink-400" />
                                        </div>
                                        <span className="text-[10px] font-black text-pink-400 uppercase tracking-widest group-hover:text-pink-300 transition-colors">Instagram</span>
                                    </button>
                                    <button 
                                        onClick={() => handleSocialShare('facebook')} 
                                        className="flex flex-col items-center justify-center space-y-3 bg-blue-600/10 border border-blue-500/20 p-5 rounded-[2rem] hover:bg-blue-600/20 transition-all active:scale-95 group"
                                    >
                                        <div className="w-12 h-12 bg-blue-500/10 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform">
                                            <FacebookIcon className="h-6 w-6 text-blue-400" />
                                        </div>
                                        <span className="text-[10px] font-black text-blue-500 uppercase tracking-widest group-hover:text-blue-400 transition-colors">Facebook</span>
                                    </button>
                                </div>

                                <button 
                                    onClick={handleCopyLink} 
                                    className="w-full py-5 bg-slate-900 border border-white/10 rounded-2xl flex items-center justify-center space-x-4 transition-all active:scale-95 group shadow-2xl"
                                >
                                    {copyStatus === 'copied' ? (
                                        <>
                                            <CheckmarkIcon className="h-4 w-4 text-green-400" />
                                            <span className="text-xs font-black text-green-400 uppercase tracking-[0.2em]">Link Copied!</span>
                                        </>
                                    ) : (
                                        <>
                                            <CopyIcon className="h-4 w-4 text-slate-500 group-hover:text-white transition-colors" />
                                            <span className="text-xs font-black text-slate-500 group-hover:text-white transition-colors uppercase tracking-[0.2em]">Copy Share Link</span>
                                        </>
                                    )}
                                </button>
                            </div>

                            <motion.div 
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                transition={{ delay: 1 }}
                                className="mt-10 flex items-center space-x-3"
                            >
                                <LogoIcon />
                                <span className="text-xl font-black text-white tracking-tighter">Nova</span>
                            </motion.div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
