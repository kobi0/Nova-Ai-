import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ShieldCheckIcon, SmartphoneIcon, InfoIcon, XIcon, CheckCircleIcon, SyncIcon } from './icons/Icons.tsx';

interface DeviceSyncModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

export const DeviceSyncModal: React.FC<DeviceSyncModalProps> = ({ isOpen, onClose, onConfirm }) => {
  const [step, setStep] = React.useState<'intro' | 'scanning' | 'contacts' | 'success'>('intro');
  const [progress, setProgress] = React.useState(0);
  const [syncedContacts, setSyncedContacts] = React.useState(0);

  React.useEffect(() => {
    if ((step === 'scanning' || step === 'contacts') && isOpen) {
      const interval = setInterval(() => {
        setProgress(prev => {
          if (prev >= 100) {
            clearInterval(interval);
            if (step === 'scanning') setStep('contacts');
            if (step === 'contacts') setStep('success');
            return 100;
          }
          return prev + (step === 'contacts' ? 1 : 2);
        });
      }, step === 'contacts' ? 30 : 50);
      return () => clearInterval(interval);
    }
  }, [step, isOpen]);

  React.useEffect(() => {
    if (step === 'contacts') {
      const interval = setInterval(() => {
        setSyncedContacts(prev => Math.min(prev + Math.floor(Math.random() * 15) + 5, 482));
      }, 100);
      return () => clearInterval(interval);
    }
  }, [step]);

  const handleSyncClick = () => {
    setStep('scanning');
    setProgress(0);
  };

  const handleFinish = () => {
    onConfirm();
    onClose();
    setTimeout(() => {
        setStep('intro');
        setProgress(0);
        setSyncedContacts(0);
    }, 500);
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/90 backdrop-blur-xl"
          />
          
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 30 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 30 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className="relative w-full max-w-xl bg-[#0A0C10] border border-white/10 rounded-[2.5rem] shadow-[0_0_100px_rgba(59,130,246,0.15)] overflow-hidden"
          >
            {/* Glossy Overlay */}
            <div className="absolute inset-0 bg-gradient-to-tr from-blue-500/5 via-transparent to-purple-500/5 pointer-events-none" />
            
            {/* Header */}
            <div className="p-10 pb-0 flex justify-between items-start relative z-10">
              <div className="flex items-center space-x-4">
                <div className="bg-blue-600/20 p-4 rounded-2xl border border-blue-500/30 shadow-[0_0_20px_rgba(59,130,246,0.2)]">
                  <SmartphoneIcon className="h-8 w-8 text-blue-400" />
                </div>
                <div>
                    <h2 className="text-3xl font-black text-white tracking-tight leading-none" style={{ fontFamily: 'Outfit, sans-serif' }}>
                        Device Sync
                    </h2>
                    <p className="text-blue-400/60 text-xs font-black uppercase tracking-[0.2em] mt-2">Hyper-Integration Active</p>
                </div>
              </div>
              <button 
                onClick={onClose}
                className="p-3 hover:bg-white/10 rounded-full transition-all duration-300 hover:rotate-90"
              >
                <XIcon className="h-6 w-6 text-slate-500" />
              </button>
            </div>

            <div className="p-10 pt-8 space-y-8 relative z-10">
              <div className="flex flex-col md:flex-row gap-10 items-center">
                {/* Realistic QR Code Section */}
                <div className="relative group">
                    <div className="absolute -inset-6 bg-gradient-to-r from-blue-600/30 to-purple-600/30 rounded-[3rem] opacity-20 blur-3xl group-hover:opacity-50 transition-opacity duration-700" />
                    <div className="relative bg-white p-8 rounded-[2.5rem] shadow-[0_20px_50px_rgba(0,0,0,0.3)] overflow-hidden border border-white/20">
                        {/* QR Code Mockup */}
                        <div className="w-44 h-44 bg-slate-50 rounded-2xl relative overflow-hidden flex items-center justify-center">
                            <div className="absolute inset-0 grid grid-cols-12 grid-rows-12 gap-1 p-3">
                                {[...Array(144)].map((_, i) => (
                                    <div key={i} className={`rounded-sm transition-all duration-500 ${Math.random() > 0.7 ? 'bg-slate-900' : 'bg-transparent'}`} 
                                         style={{ transitionDelay: `${Math.random() * 1000}ms` }} />
                                ))}
                            </div>
                            {/* Scanning Line */}
                            <motion.div 
                                animate={{ top: ['-10%', '110%', '-10%'] }}
                                transition={{ duration: 2.5, repeat: Infinity, ease: "easeInOut" }}
                                className="absolute left-0 right-0 h-1.5 bg-blue-500 shadow-[0_0_20px_#3b82f6,0_0_40px_#3b82f6] z-20"
                            />
                            {/* Corner Markers */}
                            <div className="absolute top-3 left-3 w-10 h-10 border-4 border-slate-900 rounded-lg flex items-center justify-center">
                                <div className="w-4 h-4 bg-slate-900 rounded-sm" />
                            </div>
                            <div className="absolute top-3 right-3 w-10 h-10 border-4 border-slate-900 rounded-lg flex items-center justify-center">
                                <div className="w-4 h-4 bg-slate-900 rounded-sm" />
                            </div>
                            <div className="absolute bottom-3 left-3 w-10 h-10 border-4 border-slate-900 rounded-lg flex items-center justify-center">
                                <div className="w-4 h-4 bg-slate-900 rounded-sm" />
                            </div>
                        </div>
                        {step !== 'intro' && (
                            <motion.div 
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                className="absolute inset-0 bg-blue-600/95 backdrop-blur-md flex flex-col items-center justify-center text-white z-30 p-6 text-center"
                            >
                                <div className="relative mb-6">
                                    <SyncIcon className="h-14 w-14 animate-spin" />
                                    <div className="absolute inset-0 bg-blue-400 blur-2xl opacity-50 animate-pulse" />
                                </div>
                                
                                {step === 'scanning' && (
                                    <>
                                        <span className="text-2xl font-black tracking-tighter mb-1">{progress}%</span>
                                        <span className="text-[10px] font-black uppercase tracking-[0.3em] animate-pulse">Neural Handshake</span>
                                    </>
                                )}
                                
                                {step === 'contacts' && (
                                    <>
                                        <span className="text-lg font-black tracking-tighter mb-1">Mapping Graph</span>
                                        <span className="text-[10px] font-black uppercase tracking-[0.2em] mb-4">Syncing Contacts...</span>
                                        <div className="flex items-center space-x-2 bg-white/10 px-3 py-1.5 rounded-full border border-white/10">
                                            <span className="text-[10px] font-black tabular-nums">{syncedContacts}</span>
                                            <span className="text-[10px] font-bold text-blue-200">ORCHESTRATED</span>
                                        </div>
                                    </>
                                )}

                                {step === 'success' && (
                                    <>
                                        <div className="p-3 bg-emerald-500 rounded-2xl mb-4">
                                            <CheckCircleIcon className="h-8 w-8 text-white" />
                                        </div>
                                        <span className="text-lg font-black tracking-tighter mb-1">LINK READY</span>
                                        <span className="text-[10px] font-black uppercase tracking-[0.2em]">Synchronization Verified</span>
                                    </>
                                )}
                            </motion.div>
                        )}
                    </div>
                    <div className="mt-6 text-center space-y-1">
                        <span className="text-[10px] text-blue-400 font-black uppercase tracking-[0.4em] block">Encrypted QR</span>
                        <span className="text-[9px] text-slate-500 font-bold uppercase tracking-widest">v4.2.1-SECURE</span>
                    </div>
                </div>

                <div className="flex-1 space-y-8">
                    <div className="space-y-3">
                        <h3 className="text-xl font-black text-white tracking-tight">Synchronize Your Life</h3>
                        <p className="text-slate-400 leading-relaxed text-base font-medium">
                            Nova AI works best when it can understand your world. Sync your device to unlock the full power of your life orchestrator.
                        </p>
                    </div>

                    <div className="space-y-5">
                        <motion.div 
                            whileHover={{ x: 10 }}
                            className="flex items-start space-x-5 group cursor-default"
                        >
                            <div className="mt-1 p-3 bg-blue-500/10 rounded-xl border border-blue-500/20 group-hover:bg-blue-500/20 group-hover:border-blue-500/40 transition-all duration-300 shadow-[0_0_15px_rgba(59,130,246,0.1)]">
                                <ShieldCheckIcon className="h-6 w-6 text-blue-400" />
                            </div>
                            <div>
                                <p className="text-white font-black text-sm tracking-wide group-hover:text-blue-300 transition-colors">End-to-End Encryption</p>
                                <p className="text-xs text-slate-500 font-medium leading-relaxed mt-1">Your data is processed locally and never shared with external servers.</p>
                            </div>
                        </motion.div>
                        <motion.div 
                            whileHover={{ x: 10 }}
                            className="flex items-start space-x-5 group cursor-default"
                        >
                            <div className="mt-1 p-3 bg-purple-500/10 rounded-xl border border-purple-500/20 group-hover:bg-purple-500/20 group-hover:border-purple-500/40 transition-all duration-300 shadow-[0_0_15px_rgba(168,85,247,0.1)]">
                                <CheckCircleIcon className="h-6 w-6 text-purple-400" />
                            </div>
                            <div>
                                <p className="text-white font-black text-sm tracking-wide group-hover:text-purple-300 transition-colors">Proactive Intelligence</p>
                                <p className="text-xs text-slate-500 font-medium leading-relaxed mt-1">Unlock smart scheduling, contextual reminders, and real-time logistics.</p>
                            </div>
                        </motion.div>
                    </div>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-5 pt-6">
                <button
                  onClick={step === 'success' ? handleFinish : handleSyncClick}
                  disabled={step === 'scanning' || step === 'contacts'}
                  className="relative flex-1 group overflow-hidden h-20 active:scale-95 transition-transform"
                >
                  <div className={`absolute inset-0 bg-gradient-to-r transition-all duration-500 group-hover:scale-105 rounded-2xl ${
                      step === 'success' ? 'from-emerald-600 via-emerald-500 to-emerald-400' : 'from-blue-700 via-blue-600 to-blue-500'
                  }`} />
                  <div className="absolute inset-0 bg-white opacity-0 group-hover:opacity-30 blur-2xl transition-opacity duration-500" />
                  
                  <div className="relative h-full px-8 flex items-center justify-center space-x-4 text-white">
                    {(step === 'scanning' || step === 'contacts') ? (
                        <>
                            <div className="relative">
                                <SyncIcon className="h-6 w-6 animate-spin" />
                                <div className="absolute inset-0 bg-white blur-md opacity-50 animate-pulse" />
                            </div>
                            <span className="text-sm font-black uppercase tracking-[0.2em]">{step === 'scanning' ? 'Establishing Link...' : 'Syncing Contacts...'}</span>
                        </>
                    ) : (
                        <>
                            <SyncIcon className={`h-6 w-6 group-hover:rotate-180 transition-transform duration-700 ${step === 'success' ? 'text-white' : 'text-white/80'}`} />
                            <span className="text-sm font-black uppercase tracking-[0.2em]">
                                {step === 'success' ? 'Access Neural Core' : 'Sync My Device'}
                            </span>
                        </>
                    )}
                  </div>

                  {/* Corner Accents */}
                  <div className="absolute top-0 left-0 w-3 h-3 border-t-2 border-l-2 border-white/30 rounded-tl-xl" />
                  <div className="absolute top-0 right-0 w-3 h-3 border-t-2 border-r-2 border-white/30 rounded-tr-xl" />
                  <div className="absolute bottom-0 left-0 w-3 h-3 border-b-2 border-l-2 border-white/30 rounded-bl-xl" />
                  <div className="absolute bottom-0 right-0 w-3 h-3 border-b-2 border-r-2 border-white/30 rounded-br-xl" />
                </button>
                <button
                  onClick={onClose}
                  className="flex-1 bg-white/5 hover:bg-white/10 text-slate-500 hover:text-slate-300 h-20 rounded-2xl font-black uppercase tracking-[0.2em] text-xs border border-white/5 transition-all active:scale-95 flex items-center justify-center"
                >
                  Maybe Later
                </button>
              </div>
              
              <div className="flex items-center justify-center space-x-2 text-[10px] text-slate-600 font-bold uppercase tracking-widest pt-2">
                <div className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse" />
                <span>Secure Link Protocol v2.4.0</span>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
