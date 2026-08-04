
import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { XIcon, ChevronRightIcon, ChevronLeftIcon, LogoIcon, SparklesIcon, UserIcon, BriefcaseIcon, GridIcon } from './icons/Icons';

interface TourStep {
    title: string;
    description: string;
    icon: React.ReactNode;
    highlight?: string; // CSS selector to highlight
}

interface GuidedTourProps {
    isOpen: boolean;
    onClose: () => void;
}

export const GuidedTour: React.FC<GuidedTourProps> = ({ isOpen, onClose }) => {
    const [currentStep, setCurrentStep] = useState(0);

    const steps: TourStep[] = [
        {
            title: "Welcome to Nova AI",
            description: "Your hyper-intelligent life orchestrator. Nova is designed to harmonize your productivity, personal growth, and daily essentials into one seamless experience.",
            icon: (
                <div className="animate-slow-spin">
                    <div className="animate-flicker">
                        <LogoIcon className="h-16 w-16 text-blue-400 drop-shadow-[0_0_15px_rgba(59,130,246,0.6)]" />
                    </div>
                </div>
            ),
        },
        {
            title: "The Three Personas",
            description: "Choose your guide. NOVA provides sophisticated, clear logic. ODOGWU offers street-smart wisdom in authentic Pidgin. Or choose BOTH for a dynamic duo that balances strategy with protective street-smarts.",
            icon: <SparklesIcon className="h-12 w-12 text-purple-400 drop-shadow-[0_0_10px_rgba(168,85,247,0.4)]" />,
        },
        {
            title: "Productivity Engine",
            description: "Manage your To-Dos, Schedule, and Focus sessions here. Nova tracks your efficiency and helps you reclaim your most valuable asset: Time.",
            icon: <BriefcaseIcon className="h-12 w-12 text-emerald-400 drop-shadow-[0_0_10px_rgba(16,185,129,0.4)]" />,
        },
        {
            title: "Personal Intelligence",
            description: "From Vibe Checks to Key Dates and Health metrics. This space is dedicated to your well-being and the moments that matter most.",
            icon: <UserIcon className="h-12 w-12 text-pink-400 drop-shadow-[0_0_10px_rgba(236,72,153,0.4)]" />,
        },
        {
            title: "Digital Essentials",
            description: "Your financial snapshot, security center, and integrations. Everything you need to keep your digital life secure and connected.",
            icon: <GridIcon className="h-12 w-12 text-amber-400 drop-shadow-[0_0_10px_rgba(245,158,11,0.4)]" />,
        },
        {
            title: "Ready to Orchestrate?",
            description: "You're all set. Nova is ready to assist. Just ask, and we'll handle the rest. Welcome to the future of personal orchestration.",
            icon: <div className="h-12 w-12 bg-blue-500 rounded-full flex items-center justify-center shadow-[0_0_20px_rgba(59,130,246,0.5)]"><ChevronRightIcon className="h-6 w-6 text-white" /></div>,
        }
    ];

    const nextStep = () => {
        if (currentStep < steps.length - 1) {
            setCurrentStep(currentStep + 1);
        } else {
            onClose();
        }
    };

    const prevStep = () => {
        if (currentStep > 0) {
            setCurrentStep(currentStep - 1);
        }
    };

    if (!isOpen) return null;

    return (
        <AnimatePresence>
            <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xl"
                onClick={onClose}
            >
                <motion.div 
                    initial={{ scale: 0.95, opacity: 0, y: 10 }}
                    animate={{ scale: 1, opacity: 1, y: 0 }}
                    exit={{ scale: 0.95, opacity: 0, y: 10 }}
                    transition={{ type: "spring", damping: 30, stiffness: 400 }}
                    className="relative max-w-md w-full bg-slate-900/90 border border-white/10 rounded-[2rem] shadow-[0_25px_60px_rgba(0,0,0,0.7),inset_0_1px_1px_rgba(255,255,255,0.1)] overflow-hidden backdrop-blur-3xl"
                    onClick={(e) => e.stopPropagation()}
                >
                    {/* Decorative Background Elements */}
                    <div className="absolute top-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-blue-500/50 to-transparent" />
                    <div className="absolute -top-12 -right-12 w-32 h-32 bg-blue-500/10 blur-[60px] rounded-full" />
                    <div className="absolute -bottom-12 -left-12 w-32 h-32 bg-purple-500/10 blur-[60px] rounded-full" />

                    <div className="p-8 sm:p-10 flex flex-col items-center text-center">
                        <button 
                            onClick={onClose}
                            className="absolute top-5 right-5 p-1.5 rounded-full bg-white/5 hover:bg-white/10 transition-colors text-slate-500 hover:text-white"
                        >
                            <XIcon className="h-4 w-4" />
                        </button>

                        <motion.div 
                            key={`icon-${currentStep}`}
                            initial={{ scale: 0.8, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            className="mb-6 p-5 bg-white/5 rounded-[1.5rem] border border-white/5 shadow-inner"
                        >
                            {steps[currentStep].icon}
                        </motion.div>

                        <motion.div
                            key={`content-${currentStep}`}
                            initial={{ y: 5, opacity: 0 }}
                            animate={{ y: 0, opacity: 1 }}
                            transition={{ delay: 0.1 }}
                        >
                            <h2 className="text-2xl font-black tracking-tight text-white mb-3">
                                {steps[currentStep].title}
                            </h2>
                            <p className="text-slate-400 text-sm leading-relaxed font-medium px-2">
                                {steps[currentStep].description}
                            </p>
                        </motion.div>

                        <div className="mt-10 w-full flex flex-col items-center space-y-6">
                            {/* Progress Dots */}
                            <div className="flex space-x-1.5">
                                {steps.map((_, idx) => (
                                    <div 
                                        key={`tour-dot-${idx}`}
                                        className={`h-1 rounded-full transition-all duration-500 ${
                                            idx === currentStep ? 'w-6 bg-blue-500' : 'w-1 bg-slate-700'
                                        }`}
                                    />
                                ))}
                            </div>

                            <div className="flex items-center justify-between w-full">
                                <button 
                                    onClick={prevStep}
                                    disabled={currentStep === 0}
                                    className={`flex items-center space-x-2 font-black text-[9px] uppercase tracking-[0.2em] transition-all ${
                                        currentStep === 0 ? 'opacity-0 pointer-events-none' : 'text-slate-500 hover:text-white'
                                    }`}
                                >
                                    <ChevronLeftIcon className="h-3 w-3" />
                                    <span>Back</span>
                                </button>

                                <motion.button 
                                    onClick={nextStep}
                                    whileHover={{ scale: 1.02, boxShadow: '0 0 25px rgba(59, 130, 246, 0.3)' }}
                                    whileTap={{ scale: 0.98 }}
                                    className="relative group bg-blue-600 text-white px-6 py-3 rounded-xl font-black text-[10px] uppercase tracking-[0.2em] transition-all shadow-lg overflow-hidden"
                                >
                                    <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent -translate-x-[100%] group-hover:animate-periodic-shine" style={{ animationDuration: '1.5s' }} />
                                    <span className="relative z-10 flex items-center">
                                        {currentStep === steps.length - 1 ? "Get Started" : "Continue"}
                                        <ChevronRightIcon className="ml-2 h-3 w-3" />
                                    </span>
                                </motion.button>
                            </div>
                        </div>
                    </div>
                </motion.div>
            </motion.div>
        </AnimatePresence>
    );
};
