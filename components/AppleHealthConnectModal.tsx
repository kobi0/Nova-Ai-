
import React, { useState } from 'react';
import { XIcon, AppleHealthIcon, CheckmarkIcon, LockIcon, ShieldIcon } from './icons/Icons';
import { HealthPermissions } from '../types';

interface AppleHealthConnectModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (permissions: HealthPermissions) => void;
}

const PermissionToggle: React.FC<{
    label: string;
    description: string;
    enabled: boolean;
    onToggle: () => void;
}> = ({ label, description, enabled, onToggle }) => (
    <div className="flex items-center justify-between p-3 rounded-xl bg-slate-900/40 border border-slate-700/50 hover:bg-slate-700/30 transition-all duration-200">
        <div>
            <p className="text-sm font-bold text-slate-200">{label}</p>
            <p className="text-[10px] text-slate-500 uppercase font-semibold">{description}</p>
        </div>
        <button 
            onClick={onToggle}
            className={`w-12 h-6 rounded-full relative transition-colors duration-300 ${enabled ? 'bg-green-500' : 'bg-slate-600'}`}
        >
            <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-transform duration-300 ${enabled ? 'left-7' : 'left-1 shadow-md'}`}></div>
        </button>
    </div>
);

export const AppleHealthConnectModal: React.FC<AppleHealthConnectModalProps> = ({ isOpen, onClose, onConfirm }) => {
  const [step, setStep] = useState<'intro' | 'permissions'>('intro');
  const [permissions, setPermissions] = useState<HealthPermissions>({
      steps: true,
      sleep: true,
      heartRate: true,
      activity: true
  });

  if (!isOpen) return null;

  const togglePermission = (key: keyof HealthPermissions) => {
      setPermissions(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const handleConfirm = () => {
      onConfirm(permissions);
      setStep('intro'); // Reset for next time
  };

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center z-50 p-4 animate-fade-in" onClick={onClose}>
        <div className="bg-slate-800 border border-slate-700 p-8 rounded-3xl max-w-md w-full shadow-2xl relative animate-modal-content overflow-hidden" onClick={(e) => e.stopPropagation()}>
            
            {/* Background Accent */}
            <div className="absolute top-0 right-0 w-32 h-32 bg-red-500/10 blur-[60px] rounded-full -mr-16 -mt-16 pointer-events-none" />

            <button onClick={onClose} className="absolute top-4 right-4 text-slate-500 hover:text-white transition-colors">
                <XIcon className="h-6 w-6" />
            </button>

            {step === 'intro' ? (
                <div className="text-center animate-fade-in">
                    <div className="inline-block p-4 bg-red-500/10 border border-red-500/30 rounded-2xl mb-6 shadow-lg shadow-red-500/10">
                        <AppleHealthIcon className="h-12 w-12 text-red-500" />
                    </div>
                    <h2 className="text-2xl font-black text-white mb-2 tracking-tight">Sync Apple Health</h2>
                    <p className="text-slate-400 text-sm mb-8 leading-relaxed">
                        Allow Nova to securely access your health metrics to provide personalized schedule and wellness optimizations.
                    </p>
                    
                    <div className="space-y-3 mb-8">
                        <div className="flex items-center space-x-3 p-3 bg-slate-900/30 rounded-xl border border-slate-700/30">
                            <ShieldIcon className="h-5 w-5 text-green-400" />
                            <p className="text-xs text-left text-slate-300">Your health data is end-to-end encrypted and stays on your device.</p>
                        </div>
                    </div>

                    <button 
                        onClick={() => setStep('permissions')}
                        className="w-full bg-white text-slate-900 font-black py-4 rounded-2xl shadow-xl hover:bg-slate-100 transition-all duration-300 transform active:scale-95"
                    >
                        Configure Access
                    </button>
                </div>
            ) : (
                <div className="animate-fade-in">
                    <div className="flex items-center space-x-3 mb-6">
                        <AppleHealthIcon className="h-6 w-6 text-red-500" />
                        <h2 className="text-xl font-bold text-white">Health Permissions</h2>
                    </div>
                    
                    <p className="text-xs text-slate-400 mb-6 font-medium">ENABLE ACCESS FOR NOVA TO READ THE FOLLOWING:</p>
                    
                    <div className="space-y-3 mb-8">
                        <PermissionToggle 
                            label="Step Count" 
                            description="Used for daily activity targets" 
                            enabled={permissions.steps} 
                            onToggle={() => togglePermission('steps')} 
                        />
                        <PermissionToggle 
                            label="Heart Rate" 
                            description="Used for Vibe Check & Stress tracking" 
                            enabled={permissions.heartRate} 
                            onToggle={() => togglePermission('heartRate')} 
                        />
                        <PermissionToggle 
                            label="Sleep Analysis" 
                            description="Used for morning briefing prep" 
                            enabled={permissions.sleep} 
                            onToggle={() => togglePermission('sleep')} 
                        />
                        <PermissionToggle 
                            label="Activity Rings" 
                            description="Used for circle competition" 
                            enabled={permissions.activity} 
                            onToggle={() => togglePermission('activity')} 
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <button 
                            onClick={() => setStep('intro')}
                            className="bg-slate-700/50 text-slate-300 font-bold py-3 rounded-2xl hover:bg-slate-700 hover:text-white transition-all"
                        >
                            Back
                        </button>
                        <button 
                            onClick={handleConfirm}
                            className="bg-red-600 text-white font-black py-3 rounded-2xl shadow-lg shadow-red-600/20 hover:bg-red-500 transition-all transform active:scale-95"
                        >
                            Authorize
                        </button>
                    </div>
                </div>
            )}
        </div>
    </div>
  );
};
