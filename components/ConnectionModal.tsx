import React, { useState } from 'react';
import { Integration } from '../types';
// FIX: Import `LinkIcon` as it is used as a fallback icon.
import { XIcon, EmailIcon, LockIcon, PhoneIcon, IconMap, LinkIcon } from './icons/Icons';

interface ConnectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  integration: Integration | null;
}

export const ConnectionModal: React.FC<ConnectionModalProps> = ({ isOpen, onClose, onConfirm, integration }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [isConnecting, setIsConnecting] = useState(false);

  if (!isOpen || !integration) return null;

  const IconComponent = IconMap[integration.icon] || LinkIcon;

  const handleConfirmClick = () => {
    setIsConnecting(true);
    // Simulate API call
    setTimeout(() => {
        onConfirm();
        setIsConnecting(false); 
    }, 1500);
  };

  const renderForm = () => {
    switch(integration.id) {
        case 'whatsapp':
            return (
                <div className="relative">
                    <PhoneIcon className="h-5 w-5 text-gray-400 absolute top-1/2 left-3 -translate-y-1/2" />
                    <input 
                        type="tel" 
                        placeholder="Phone Number" 
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        className="w-full bg-gray-900/70 border border-gray-600 rounded-lg pl-10 pr-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                </div>
            );
        default:
            return (
                <div className="text-center p-4">
                    <p className="text-gray-400 mb-2">Connecting this service will securely link your data with Nova.</p>
                    <p className="text-xs text-gray-500 italic">Authentication will open in a secure popup window.</p>
                </div>
            );
    }
  }

  const getButtonText = () => {
    switch(integration.id) {
        case 'google-calendar': return 'Sign In & Connect';
        case 'whatsapp': return 'Connect';
        default: return 'Confirm Connection';
    }
  }

  return (
    <div 
        className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fade-in"
        onClick={onClose}
    >
        <div 
            className="bg-gray-800 border border-gray-700 p-8 rounded-2xl max-w-md w-full shadow-lg relative animate-modal-content"
            onClick={(e) => e.stopPropagation()}
        >
            <button onClick={onClose} className="absolute top-4 right-4 text-gray-500 hover:text-white">
                <XIcon className="h-6 w-6" />
            </button>
            <div className="text-center mb-6">
                <div className="inline-block p-3 bg-blue-500/10 border border-blue-500/30 rounded-full mb-4">
                  <IconComponent className="h-8 w-8 text-blue-400" />
                </div>
                <h2 className="text-2xl font-bold text-white mb-2">Connect to {integration.name}</h2>
                <p className="text-gray-400">
                    Please enter your credentials to securely connect your account.
                </p>
            </div>
            
            <div className="mb-6">
                {renderForm()}
            </div>
            
            <div className="grid grid-cols-2 gap-4">
                <button 
                    onClick={onClose} 
                    className="bg-gray-700 hover:bg-gray-600 text-white font-bold py-2 px-4 rounded-lg"
                >
                    Cancel
                </button>
                <button 
                    onClick={handleConfirmClick}
                    disabled={isConnecting}
                    className="bg-green-600 hover:bg-green-700 text-white font-bold py-2 px-4 rounded-lg disabled:opacity-50 disabled:cursor-wait"
                >
                    {isConnecting ? 'Connecting...' : getButtonText()}
                </button>
            </div>
        </div>
    </div>
  );
};