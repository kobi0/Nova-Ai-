import React from 'react';
import { PlayIcon, StopIcon } from './icons/Icons';

interface InactivityPromptModalProps {
  onContinue: () => void;
  onEnd: () => void;
}

export const InactivityPromptModal: React.FC<InactivityPromptModalProps> = ({ onContinue, onEnd }) => {
  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center z-50 p-4 animate-fade-in">
        <div 
            className="bg-slate-800/80 border border-blue-500/30 p-8 rounded-2xl max-w-md w-full shadow-2xl shadow-blue-500/10 text-center animate-modal-content"
            onClick={(e) => e.stopPropagation()}
        >
            <h2 className="text-3xl font-bold text-white mb-4">Are you still there?</h2>
            <p className="text-slate-300 mb-8">
                Your focus session is running. Would you like to continue or end the session?
            </p>
            <div className="flex justify-center space-x-4">
                <button
                    onClick={onContinue}
                    className="flex items-center justify-center space-x-2 w-40 bg-green-600 hover:bg-green-700 text-white font-bold py-3 px-4 rounded-lg transition-colors"
                >
                    <PlayIcon className="h-5 w-5" />
                    <span>Continue</span>
                </button>
                <button
                    onClick={onEnd}
                    className="flex items-center justify-center space-x-2 w-40 bg-red-600 hover:bg-red-700 text-white font-bold py-3 px-4 rounded-lg transition-colors"
                >
                    <StopIcon className="h-5 w-5" />
                    <span>End Session</span>
                </button>
            </div>
        </div>
    </div>
  );
};
