
import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Widget } from './Widget';
import { SparklesIcon, ZapIcon, BellIcon, ShieldCheckIcon } from './icons/Icons';

interface NovaFeaturesWidgetProps {
    onOpenShowcase?: () => void;
}

export const NovaFeaturesWidget: React.FC<NovaFeaturesWidgetProps> = ({ onOpenShowcase }) => {
    const [currentIndex, setCurrentIndex] = useState(0);

    const features = useMemo(() => [
        {
            title: "System Optimization",
            icon: <ZapIcon className="w-4 h-4 text-blue-400" />,
            messages: [
                "Schedule optimized. Three hours of focus time cleared.",
                "Core optimization synchronized. Daily briefing prepared.",
                "Logistics verified. Your evening commute is clear.",
                "Productivity peak detected. High-value tasks prioritized.",
                "System check complete. All life-flows are balanced.",
                "Deep focus detected. Activating environmental noise suppression."
            ]
        },
        {
            title: "Odogwu Intelligence",
            icon: <SparklesIcon className="w-4 h-4 text-indigo-400" />,
            messages: [
                "Odogwu found a gift deal for Sarah's birthday!",
                "Odogwu reserved a table at your favorite bistro.",
                "Odogwu detected a price drop on your wishlist items.",
                "Odogwu scheduled a reminder for your anniversary.",
                "Odogwu optimized your subscription renewals.",
                "Odogwu identified a networking opportunity in your area."
            ]
        },
        {
            title: "Environmental Awareness",
            icon: <BellIcon className="w-4 h-4 text-cyan-400" />,
            messages: [
                "Traffic detected. Re-routing your 10AM meeting.",
                "Weather alert: Rain expected. Umbrella reminder set.",
                "Flight delayed. Re-syncing your airport transfer.",
                "Meeting conflict resolved. Calendar updated.",
                "Energy levels low. Suggesting a 15-minute reset.",
                "Local event detected: Tech Summit starts in 2 hours."
            ]
        }
    ], []);

    // Flatten messages for cycling
    const allMessages = useMemo(() => {
        return features.flatMap(f => f.messages.map(m => ({ ...f, message: m })));
    }, [features]);

    useEffect(() => {
        // Cycle every 30 seconds for better visibility (User requested 6-min refresh context)
        const interval = setInterval(() => {
            setCurrentIndex(prev => (prev + 1) % allMessages.length);
        }, 30 * 1000);
        return () => clearInterval(interval);
    }, [allMessages.length]);

    const currentFeature = allMessages[currentIndex];

    return (
        <Widget title="Nova Insights" icon={<SparklesIcon />} updateCount={0}>
            <div className="p-4">
                <AnimatePresence mode="wait">
                    <motion.div
                        key={currentIndex}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        transition={{ duration: 0.5 }}
                        className="relative glass-card p-4 rounded-2xl border border-white/10 shadow-xl overflow-hidden group"
                    >
                        <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                        
                        <div className="flex items-start space-x-4 relative z-10">
                            <div className="mt-0.5 p-2 rounded-xl bg-white/5 border border-white/10 text-blue-400 group-hover:scale-110 transition-transform duration-500">
                                {currentFeature.icon}
                            </div>
                            <div className="flex-grow">
                                <div className="flex items-center justify-between mb-1.5">
                                    <span className="text-blue-400/80 text-[10px] font-black uppercase tracking-[0.2em] block">
                                        {currentFeature.title}
                                    </span>
                                    <div className="flex items-center space-x-1">
                                        <div className="w-1 h-1 bg-blue-400 rounded-full animate-pulse" />
                                        <span className="text-[8px] text-slate-500 font-bold uppercase tracking-widest">Live Sync</span>
                                    </div>
                                </div>
                                <p className="text-sm font-bold text-slate-100 leading-snug tracking-wide">
                                    "{currentFeature.message}"
                                </p>
                            </div>
                        </div>

                        {/* Progress bar for the cycle */}
                        <div className="absolute bottom-0 left-0 w-full h-[2px] bg-white/5">
                            <motion.div
                                key={currentIndex}
                                initial={{ width: "0%" }}
                                animate={{ width: "100%" }}
                                transition={{ duration: 30, ease: "linear" }}
                                className="h-full bg-blue-500/30"
                            />
                        </div>
                    </motion.div>
                </AnimatePresence>

                <div className="mt-4 flex items-center justify-between px-1">
                    <div className="flex items-center space-x-2 text-[9px] text-slate-500 font-bold uppercase tracking-[0.2em]">
                        <ShieldCheckIcon className="h-3 w-3 text-emerald-500/60" />
                        <span>Global Location Lock Active</span>
                    </div>
                    <button 
                        onClick={onOpenShowcase}
                        className="text-[9px] bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 font-black uppercase tracking-widest px-3 py-1.5 rounded-full border border-blue-500/20 transition-all flex items-center group/btn"
                    >
                        Dive Deeper
                        <SparklesIcon className="h-2.5 w-2.5 ml-1.5 group-hover/btn:rotate-12 transition-transform" />
                    </button>
                    <button 
                        onClick={() => setCurrentIndex(prev => (prev + 1) % allMessages.length)}
                        className="text-[9px] text-blue-400/60 hover:text-blue-400 font-black uppercase tracking-widest transition-colors"
                    >
                        Next Insight
                    </button>
                </div>
            </div>
        </Widget>
    );
};
