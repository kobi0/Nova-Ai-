import React, { useState } from 'react';
import { XIcon, WalletIcon } from './icons/Icons';

interface AddCurrencyModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAdd: (currency: { code: string; symbol: string }) => void;
}

export const AddCurrencyModal: React.FC<AddCurrencyModalProps> = ({ isOpen, onClose, onAdd }) => {
  const [code, setCode] = useState('');
  const [symbol, setSymbol] = useState('');
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleAddClick = () => {
    if (!code.trim() || !symbol.trim()) {
        setError('Both code and symbol are required.');
        return;
    }
    onAdd({ code: code.trim().toUpperCase(), symbol: symbol.trim() });
    onClose();
    // Reset state for next time
    setCode('');
    setSymbol('');
    setError('');
  };

  return (
    <div 
        className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fade-in"
        onClick={onClose}
    >
        <div 
            className="bg-slate-800 border border-slate-700 p-8 rounded-2xl max-w-sm w-full shadow-lg relative animate-modal-content"
            onClick={(e) => e.stopPropagation()}
        >
            <button onClick={onClose} className="absolute top-4 right-4 text-slate-500 hover:text-white">
                <XIcon className="h-6 w-6" />
            </button>
            <div className="text-center mb-6">
                <div className="inline-block p-3 bg-blue-500/10 border border-blue-500/30 rounded-full mb-4">
                  <WalletIcon className="h-8 w-8 text-blue-400" />
                </div>
                <h2 className="text-2xl font-bold text-white mb-2">Add New Currency</h2>
                <p className="text-slate-400">Enter the currency code and symbol.</p>
            </div>
            
            <div className="space-y-4 mb-6">
                 <input 
                    type="text" 
                    placeholder="Currency Code (e.g., CAD)" 
                    value={code}
                    maxLength={3}
                    onChange={(e) => setCode(e.target.value)}
                    className="w-full bg-slate-900/70 border border-slate-600 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                 <input 
                    type="text" 
                    placeholder="Symbol (e.g., $)"
                    value={symbol}
                    maxLength={2}
                    onChange={(e) => setSymbol(e.target.value)} 
                    className="w-full bg-slate-900/70 border border-slate-600 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                 {error && <p className="text-red-400 text-sm text-center">{error}</p>}
            </div>
            
            <div className="grid grid-cols-2 gap-4">
                <button 
                    onClick={onClose} 
                    className="bg-slate-700 hover:bg-slate-600 text-white font-bold py-2 px-4 rounded-lg"
                >
                    Cancel
                </button>
                <button 
                    onClick={handleAddClick}
                    className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded-lg"
                >
                    Add Currency
                </button>
            </div>
        </div>
    </div>
  );
};