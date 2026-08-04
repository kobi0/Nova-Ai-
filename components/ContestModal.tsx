
import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  XIcon, 
  StarIcon, 
  ShareIcon, 
  TrophyIcon, 
  UsersIcon, 
  ShieldCheckIcon, 
  InstagramIcon, 
  TwitterIcon, 
  WhatsAppIcon, 
  FacebookIcon,
  CopyIcon,
  CheckmarkIcon
} from './icons/Icons';
import { ContestState } from '../types';

interface ContestModalProps {
  isOpen: boolean;
  onClose: () => void;
  contestState: ContestState;
  onShare?: () => void;
}

export const ContestModal: React.FC<ContestModalProps> = ({ isOpen, onClose, contestState, onShare }) => {
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied'>('idle');
  const [activeTab, setActiveTab] = useState<'rules' | 'leaderboard'>('rules');

  if (!isOpen) return null;

  const handleCopyLink = () => {
    const shareableLink = window.location.origin;
    navigator.clipboard.writeText(shareableLink);
    setCopyStatus('copied');
    if (onShare) onShare();
    setTimeout(() => setCopyStatus('idle'), 2000);
  };

  const handleSocialShare = (platform: string) => {
    if (onShare) onShare();
    const text = "I'm using Nova to orchestrate my life! Join the Odyssey and win premium access.";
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
        // Instagram doesn't have a direct web share URL for posts, usually copy link is best
        handleCopyLink();
        return;
    }
    
    if (shareUrl) {
      window.open(shareUrl, '_blank', 'width=600,height=400');
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6">
          {/* Backdrop */}
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-slate-950/90 backdrop-blur-xl"
          />

          {/* Modal Container */}
          <motion.div 
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className="relative w-full max-w-2xl bg-slate-900 border border-white/10 rounded-[2.5rem] shadow-[0_50px_100px_-20px_rgba(0,0,0,0.5)] overflow-hidden flex flex-col max-h-[90vh]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Banner Section */}
            <div className="relative h-48 sm:h-56 bg-gradient-to-br from-yellow-500 via-orange-600 to-red-700 overflow-hidden flex items-center px-8 sm:px-12">
                {/* Animated Background Elements */}
                <motion.div 
                    animate={{ 
                        scale: [1, 1.2, 1],
                        rotate: [0, 90, 0],
                        opacity: [0.3, 0.5, 0.3]
                    }}
                    transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
                    className="absolute top-0 right-0 w-96 h-96 bg-white/20 blur-[100px] rounded-full -mr-48 -mt-48" 
                />
                <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] opacity-10 mix-blend-overlay" />
                
                <div className="relative z-10 flex items-center space-x-6">
                    <motion.div 
                        initial={{ rotate: -20, scale: 0.8 }}
                        animate={{ rotate: 0, scale: 1 }}
                        className="p-4 bg-white/20 backdrop-blur-2xl rounded-[2rem] border border-white/30 shadow-2xl"
                    >
                        <TrophyIcon className="h-12 w-12 text-white drop-shadow-lg" />
                    </motion.div>
                    <div>
                        <motion.h2 
                            initial={{ x: -20, opacity: 0 }}
                            animate={{ x: 0, opacity: 1 }}
                            className="text-3xl sm:text-4xl font-black text-white tracking-tighter uppercase italic leading-none mb-2"
                        >
                            The Odogwu Odyssey
                        </motion.h2>
                        <motion.p 
                            initial={{ x: -20, opacity: 0 }}
                            animate={{ x: 0, opacity: 1 }}
                            transition={{ delay: 0.1 }}
                            className="text-yellow-100 font-bold text-sm sm:text-base tracking-wide"
                        >
                            Win 4 Weeks of Nova Pro Free!
                        </motion.p>
                    </div>
                </div>

                <button 
                    onClick={onClose} 
                    className="absolute top-6 right-6 p-2.5 bg-black/20 hover:bg-black/40 rounded-full transition-all text-white/80 hover:text-white backdrop-blur-md border border-white/10"
                >
                    <XIcon className="h-5 w-5" />
                </button>
            </div>

            {/* Navigation Tabs */}
            <div className="flex px-8 pt-6 border-b border-white/5">
                <button 
                    onClick={() => setActiveTab('rules')}
                    className={`pb-4 px-4 text-xs font-black uppercase tracking-widest transition-all relative ${activeTab === 'rules' ? 'text-blue-400' : 'text-slate-500 hover:text-slate-300'}`}
                >
                    Contest Rules
                    {activeTab === 'rules' && <motion.div layoutId="tab-underline" className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-400" />}
                </button>
                <button 
                    onClick={() => setActiveTab('leaderboard')}
                    className={`pb-4 px-4 text-xs font-black uppercase tracking-widest transition-all relative ${activeTab === 'leaderboard' ? 'text-blue-400' : 'text-slate-500 hover:text-slate-300'}`}
                >
                    Leaderboard
                    {activeTab === 'leaderboard' && <motion.div layoutId="tab-underline" className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-400" />}
                </button>
            </div>

            {/* Scrollable Content */}
            <div className="flex-1 overflow-y-auto p-8 sm:p-12 space-y-12 custom-scrollbar">
                <AnimatePresence mode="wait">
                    {activeTab === 'rules' ? (
                        <motion.div 
                            key="rules"
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -10 }}
                            className="space-y-10"
                        >
                            <section className="grid gap-8">
                                <div className="flex items-start space-x-6 group">
                                    <div className="w-14 h-14 bg-blue-500/10 rounded-2xl flex items-center justify-center flex-shrink-0 border border-blue-500/20 group-hover:bg-blue-500/20 transition-all duration-500 group-hover:scale-110 group-hover:rotate-3">
                                        <UsersIcon className="h-7 w-7 text-blue-400" />
                                    </div>
                                    <div>
                                        <h3 className="text-white font-black text-xl mb-2 tracking-tight">1. Share Your Wisdom</h3>
                                        <p className="text-slate-400 text-sm leading-relaxed font-medium">Share the app or Odogwu's Daily Wisdom. Each platform share counts as an entry into the monthly pool. The more you spread the word, the higher your chances.</p>
                                    </div>
                                </div>

                                <div className="flex items-start space-x-6 group">
                                    <div className="w-14 h-14 bg-purple-500/10 rounded-2xl flex items-center justify-center flex-shrink-0 border border-purple-500/20 group-hover:bg-purple-500/20 transition-all duration-500 group-hover:scale-110 group-hover:rotate-3">
                                        <StarIcon className="h-7 w-7 text-purple-400" />
                                    </div>
                                    <div>
                                        <h3 className="text-white font-black text-xl mb-2 tracking-tight">2. Top 20 Global Leaderboard</h3>
                                        <p className="text-slate-400 text-sm leading-relaxed font-medium">Our weekly selection pool includes the top 20 users with the most unique referrals and shares. Check the leaderboard to see where you stand.</p>
                                    </div>
                                </div>

                                <div className="flex items-start space-x-6 group">
                                    <div className="w-14 h-14 bg-green-500/10 rounded-2xl flex items-center justify-center flex-shrink-0 border border-green-500/20 group-hover:bg-green-500/20 transition-all duration-500 group-hover:scale-110 group-hover:rotate-3">
                                        <ShieldCheckIcon className="h-7 w-7 text-green-400" />
                                    </div>
                                    <div>
                                        <h3 className="text-white font-black text-xl mb-2 tracking-tight">3. Random Selection (10 Winners)</h3>
                                        <p className="text-slate-400 text-sm leading-relaxed font-medium">Every week, we pick 10 winners at random from the pool. Your odds improve the more you share! Winners get 4 weeks of Nova Pro for free.</p>
                                    </div>
                                </div>
                            </section>

                            {/* User Stats Card */}
                            <div className="relative group">
                                <div className="absolute -inset-1 bg-gradient-to-r from-blue-500 via-indigo-500 to-purple-600 rounded-[2rem] blur opacity-25 group-hover:opacity-50 transition duration-1000 group-hover:duration-200"></div>
                                <div className="relative bg-slate-950 border border-white/10 p-10 rounded-[2rem] flex items-center justify-between overflow-hidden">
                                    <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/10 blur-[50px] rounded-full -mr-16 -mt-16" />
                                    <div className="relative z-10 space-y-3">
                                        <p className="text-[10px] font-black text-blue-400 uppercase tracking-[0.4em]">Your Odyssey Progress</p>
                                        <div className="flex items-baseline space-x-4">
                                            <span className="text-6xl font-black text-white tracking-tighter">{contestState.shares}</span>
                                            <span className="text-slate-500 font-black text-sm uppercase tracking-widest">Total Shares</span>
                                        </div>
                                    </div>
                                    <div className="relative z-10 text-right space-y-3">
                                        <p className="text-[10px] font-black text-yellow-500 uppercase tracking-[0.4em]">Global Rank</p>
                                        <div className="flex items-baseline justify-end space-x-2">
                                            <span className="text-5xl font-black text-white tracking-tighter">#{contestState.rank}</span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </motion.div>
                    ) : (
                        <motion.div 
                            key="leaderboard"
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -10 }}
                            className="space-y-6"
                        >
                            <div className="bg-slate-950 rounded-[2rem] border border-white/10 overflow-hidden shadow-2xl">
                                {[
                                    { rank: 1, name: "Alex M.", shares: 142, avatar: "https://picsum.photos/seed/1/40", trend: 'up' },
                                    { rank: 2, name: "Sarah K.", shares: 128, avatar: "https://picsum.photos/seed/2/40", trend: 'stable' },
                                    { rank: 3, name: "John D.", shares: 115, avatar: "https://picsum.photos/seed/3/40", trend: 'down' },
                                    { rank: 4, name: "Elena R.", shares: 98, avatar: "https://picsum.photos/seed/4/40", trend: 'up' },
                                    { rank: 5, name: "Marcus T.", shares: 87, avatar: "https://picsum.photos/seed/5/40", trend: 'up' },
                                ].map((user, i) => (
                                    <div key={i} className={`flex items-center justify-between p-6 border-b border-white/5 last:border-0 ${i < 3 ? 'bg-blue-500/[0.03]' : ''} hover:bg-white/[0.02] transition-colors`}>
                                        <div className="flex items-center space-x-6">
                                            <div className="w-8 flex justify-center">
                                                {i === 0 ? (
                                                    <TrophyIcon className="h-6 w-6 text-yellow-500" />
                                                ) : (
                                                    <span className={`text-sm font-black ${i === 1 ? 'text-slate-300' : i === 2 ? 'text-orange-500' : 'text-slate-600'}`}>#{user.rank}</span>
                                                )}
                                            </div>
                                            <div className="relative">
                                                <img src={user.avatar} alt="" className="w-10 h-10 rounded-full border-2 border-white/10" />
                                                <div className={`absolute -bottom-1 -right-1 w-4 h-4 rounded-full border-2 border-slate-950 flex items-center justify-center ${user.trend === 'up' ? 'bg-emerald-500' : user.trend === 'down' ? 'bg-red-500' : 'bg-slate-500'}`}>
                                                    <div className="w-1.5 h-1.5 bg-white rounded-full" />
                                                </div>
                                            </div>
                                            <span className="text-base font-black text-white tracking-tight">{user.name}</span>
                                        </div>
                                        <div className="text-right">
                                            <span className="text-sm font-black text-blue-400 tracking-tight">{user.shares}</span>
                                            <p className="text-[8px] text-slate-500 font-black uppercase tracking-widest">Shares</p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                            <div className="flex items-center justify-center space-x-3 text-[10px] text-slate-500 font-black uppercase tracking-[0.3em]">
                                <div className="w-1.5 h-1.5 bg-blue-500 rounded-full animate-pulse" />
                                <span>Top 20 qualify for the weekly pool</span>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* Social Sharing Section */}
                <div className="space-y-8 pt-4">
                    <div className="flex items-center space-x-6">
                        <div className="h-px flex-1 bg-gradient-to-r from-transparent to-white/10"></div>
                        <span className="text-[10px] font-black text-slate-500 uppercase tracking-[0.5em]">Share to Qualify</span>
                        <div className="h-px flex-1 bg-gradient-to-l from-transparent to-white/10"></div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-6">
                        {[
                            { id: 'instagram', icon: InstagramIcon, color: 'bg-gradient-to-tr from-yellow-400 via-red-500 to-purple-600', label: 'Instagram', sub: 'Story/Post' },
                            { id: 'x', icon: TwitterIcon, color: 'bg-black', label: 'X / Twitter', sub: 'Post Link' },
                            { id: 'whatsapp', icon: WhatsAppIcon, color: 'bg-green-500', label: 'WhatsApp', sub: 'Send to Friends' },
                            { id: 'facebook', icon: FacebookIcon, color: 'bg-blue-600', label: 'Facebook', sub: 'Share Post' },
                        ].map((platform) => (
                            <motion.button
                                key={platform.id}
                                whileHover={{ y: -8, scale: 1.02 }}
                                whileTap={{ scale: 0.98 }}
                                onClick={() => handleSocialShare(platform.id)}
                                className="flex flex-col items-center space-y-3 group p-4 bg-slate-800/20 rounded-3xl border border-white/5 hover:border-white/20 transition-all"
                            >
                                <div className={`w-16 h-16 ${platform.color} rounded-2xl flex items-center justify-center shadow-2xl border border-white/20 group-hover:border-white/40 transition-all relative overflow-hidden`}>
                                    <div className="absolute inset-0 bg-white/10 opacity-0 group-hover:opacity-100 transition-opacity" />
                                    <platform.icon className="h-7 w-7 text-white drop-shadow-md" />
                                </div>
                                <div className="text-center">
                                    <span className="block text-[10px] font-black text-white uppercase tracking-widest mb-0.5">{platform.label}</span>
                                    <span className="block text-[8px] font-bold text-slate-500 uppercase tracking-tighter">{platform.sub}</span>
                                </div>
                            </motion.button>
                        ))}
                    </div>

                    <button 
                        onClick={handleCopyLink}
                        className="w-full py-5 bg-slate-950 hover:bg-slate-900 border border-white/10 rounded-[1.5rem] flex items-center justify-center space-x-4 transition-all active:scale-[0.98] group shadow-2xl"
                    >
                        {copyStatus === 'copied' ? (
                            <>
                                <div className="w-6 h-6 bg-green-500/20 rounded-full flex items-center justify-center">
                                    <CheckmarkIcon className="h-3 w-3 text-green-400" />
                                </div>
                                <span className="text-xs font-black text-green-400 uppercase tracking-[0.2em]">Referral Link Copied to Clipboard</span>
                            </>
                        ) : (
                            <>
                                <div className="w-6 h-6 bg-white/5 rounded-full flex items-center justify-center group-hover:bg-white/10 transition-colors">
                                    <CopyIcon className="h-3 w-3 text-slate-400 group-hover:text-white transition-colors" />
                                </div>
                                <span className="text-xs font-black text-slate-400 group-hover:text-white transition-colors uppercase tracking-[0.2em]">Copy My Unique Referral Link</span>
                            </>
                        )}
                    </button>
                </div>
            </div>

            {/* Footer */}
            <div className="p-8 bg-slate-800/30 border-t border-white/5 flex items-center justify-between">
                <div className="flex items-center space-x-3">
                    <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse shadow-[0_0_8px_#22c55e]"></div>
                    <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Contest Live</span>
                </div>
                <button 
                    onClick={onClose}
                    className="px-8 py-3 bg-blue-600 hover:bg-blue-500 text-white text-xs font-black rounded-xl transition-all active:scale-95 shadow-xl shadow-blue-600/20 uppercase tracking-widest"
                >
                    Got it
                </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
