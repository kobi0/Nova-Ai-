import React, { useState, useEffect } from 'react';
import { XIcon, LockIcon } from './icons/Icons';

interface SecurityModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  userPin: string | null;
}

export const SecurityModal: React.FC<SecurityModalProps> = ({ isOpen, onClose, onSuccess, userPin }) => {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    // Reset state when modal opens
    if (isOpen) {
      setPin('');
      setError('');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = () => {
    if (!userPin) {
        setError("No PIN is set. Please set a PIN in Settings.");
        return;
    }
    if (pin === userPin) {
      onSuccess();
    } else {
      setError('Incorrect PIN. Please try again.');
      setPin('');
    }
  };
  
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
        handleSubmit();
    }
  };

  return (
    <div 
        className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fade-in"
        onClick={onClose}
    >
        <div 
            className="bg-gray-800 border border-gray-700 p-8 rounded-2xl max-w-sm w-full shadow-lg relative animate-modal-content"
            onClick={(e) => e.stopPropagation()}
        >
            <button onClick={onClose} className="absolute top-4 right-4 text-gray-500 hover:text-white">
                <XIcon className="h-6 w-6" />
            </button>
            <div className="text-center mb-6">
                <div className="inline-block p-3 bg-blue-500/10 border border-blue-500/30 rounded-full mb-4">
                  <LockIcon className="h-8 w-8 text-blue-400" />
                </div>
                <h2 className="text-2xl font-bold text-white mb-2">Enter PIN</h2>
                <p className="text-gray-400">
                    Enter your 4-digit PIN to view this private reminder.
                </p>
            </div>
            
            <div className="space-y-4 mb-6">
                <input 
                    type="password" 
                    maxLength={4}
                    value={pin}
                    onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
                    onKeyDown={handleKeyDown}
                    placeholder="••••" 
                    className="w-full text-center text-2xl tracking-[1em] bg-gray-900/70 border border-gray-600 rounded-lg p-3 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    autoFocus
                />
            </div>
            
            {error && <p className="text-center text-red-400 mb-4">{error}</p>}
            
            <button 
                onClick={handleSubmit} 
                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-4 rounded-lg"
            >
                Unlock
            </button>
        </div>
    </div>
  );
};