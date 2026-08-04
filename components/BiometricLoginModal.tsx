import React, { useState, useEffect } from 'react';
import { FingerprintIcon, UserIcon, CheckmarkIcon, XIcon } from './icons/Icons';
import { ScanType } from '../types';

interface BiometricLoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  userPhotoUrl?: string | null;
  registeredBiometricType: ScanType | null;
  onRegister: (type: ScanType) => void;
}

type Step = 'intro' | 'select_method' | 'scanning' | 'success';

const ScanOption: React.FC<{
    Icon: React.FC<{className?: string}>;
    label: string;
    onClick: () => void;
}> = ({ Icon, label, onClick }) => (
    <button onClick={onClick} className="group flex flex-col items-center justify-center space-y-3 p-6 bg-slate-800/50 border-2 border-slate-700 rounded-2xl transition-all duration-300 hover:bg-slate-700/70 hover:border-blue-500 hover:shadow-2xl hover:shadow-blue-500/20 transform hover:-translate-y-2">
        <Icon className="h-16 w-16 text-slate-400 group-hover:text-blue-400 transition-colors" />
        <span className="font-semibold text-slate-300 group-hover:text-white">{label}</span>
    </button>
);

export const BiometricLoginModal: React.FC<BiometricLoginModalProps> = ({ isOpen, onClose, onSuccess, userPhotoUrl, registeredBiometricType, onRegister }) => {
    const [step, setStep] = useState<Step>('intro');
    const [scanType, setScanType] = useState<ScanType | null>(null);

    const isSetupFlow = !registeredBiometricType;

    useEffect(() => {
        if (isOpen) {
            if (isSetupFlow) {
                setStep('intro');
                setScanType(null);
            } else {
                setScanType(registeredBiometricType);
                setStep('scanning');
            }
        }
    }, [isOpen, registeredBiometricType, isSetupFlow]);

    useEffect(() => {
        if (step === 'scanning') {
            const scanTimer = setTimeout(() => {
                setStep('success');
            }, 2500);
            return () => clearTimeout(scanTimer);
        }
        if (step === 'success') {
            if (isSetupFlow && scanType) {
                onRegister(scanType);
            }
            const successTimer = setTimeout(onSuccess, 1000);
            return () => clearTimeout(successTimer);
        }
    }, [step, onSuccess, isSetupFlow, scanType, onRegister]);
    
    const handleScanSelect = (type: ScanType) => {
        setScanType(type);
        setStep('scanning');
    };

    const getTitle = () => {
        if (!isSetupFlow) return 'Biometric Authentication';
        switch (step) {
            case 'intro':
            case 'select_method':
                return 'Biometric Setup';
            case 'scanning':
                return 'Enrolling Biometric';
            case 'success':
                return 'Enrollment Successful';
            default:
                return 'Biometric Login';
        }
    };

     const getStatusText = () => {
        if (!isSetupFlow) {
            if (step === 'scanning') return 'Authenticating...';
            if (step === 'success') return 'Authenticated';
            return 'Place your finger on the scanner.';
        }
        switch (step) {
            case 'intro':
                return 'For faster, more secure access, you can set up biometric login.';
            case 'select_method':
                return 'Select a method to enroll for fast login.';
            case 'scanning':
                 return `Scanning your ${scanType === 'face' ? 'face' : 'fingerprint'}...`;
            case 'success':
                return 'Enrolled & Authenticated';
            default:
                return '';
        }
    };


    const renderContent = () => {
        switch (step) {
            case 'intro':
                return (
                    <div className="text-center">
                        <p className="text-slate-300 mb-8">This one-time setup allows you to log in securely with just your face or fingerprint.</p>
                        <button onClick={() => setStep('select_method')} className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-4 rounded-lg">
                            Begin Setup
                        </button>
                    </div>
                );
            case 'select_method':
                 return (
                    <div className="grid grid-cols-2 gap-6">
                        <ScanOption Icon={UserIcon} label="Face Scan" onClick={() => handleScanSelect('face')} />
                        <ScanOption Icon={FingerprintIcon} label="Fingerprint" onClick={() => handleScanSelect('fingerprint')} />
                    </div>
                );
            case 'scanning':
                const baseClasses = "h-48 w-48 mx-auto relative flex items-center justify-center";
                switch(scanType) {
                    case 'face':
                        return (
                            <div className={baseClasses}>
                                <img src={userPhotoUrl || 'https://picsum.photos/200'} alt="User" className="h-full w-full rounded-full object-cover"/>
                                <div className="absolute inset-0 border-4 border-blue-500 rounded-full animate-face-scan-box"></div>
                                <div className="absolute inset-0 bg-blue-500/10 rounded-full"></div>
                            </div>
                        );
                    case 'fingerprint':
                         return (
                            <div className={`${baseClasses} text-blue-400`}>
                                <FingerprintIcon className="h-full w-full opacity-30 animate-pulse"/>
                                <div className="absolute inset-0 overflow-hidden">
                                    <div className="absolute top-0 left-0 w-full h-1 bg-cyan-300 shadow-[0_0_15px_2px_#06b6d4] animate-scan-line"></div>
                                </div>
                            </div>
                        );
                    default: return null;
                }
            case 'success':
                 return (
                    <div className="h-48 w-48 mx-auto flex items-center justify-center bg-green-500/10 rounded-full border-2 border-green-500/30">
                        <CheckmarkIcon className="h-24 w-24 text-green-400" />
                    </div>
                );
            default:
                return null;
        }
    };
    
    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center z-50 p-4 animate-fade-in" onClick={onClose}>
            <div 
                className="bg-slate-900/70 border border-blue-500/20 p-8 rounded-2xl max-w-lg w-full shadow-2xl shadow-blue-500/10 relative animate-modal-content"
                onClick={(e) => e.stopPropagation()}
            >
                <button onClick={onClose} className="absolute top-4 right-4 text-slate-500 hover:text-white z-20">
                    <XIcon className="h-6 w-6" />
                </button>
                <div className="text-center">
                    <h2 className="text-3xl font-bold text-white mb-2">{getTitle()}</h2>
                    <p className={`text-slate-400 mb-8 transition-colors ${step === 'success' ? 'text-green-400' : ''}`}>
                       {getStatusText()}
                    </p>
                </div>

                <div className="min-h-[200px] flex items-center justify-center">
                    {renderContent()}
                </div>
            </div>
        </div>
    );
};