import React, { useState, useEffect } from 'react';
import { CheckmarkIcon, StarIcon, ArrowLeftIcon, XIcon } from './icons/Icons';
import axios from 'axios';
import { motion } from 'framer-motion';

interface UpgradeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onProceedToPayment: () => void;
}

const BASE_PRICE_USD = 5.99;

const FeatureListItem: React.FC<{ children: React.ReactNode }> = ({ children }) => (
    <li className="flex items-center space-x-3">
        <div className="flex-shrink-0 w-6 h-6 rounded-full bg-green-500/20 flex items-center justify-center">
            <CheckmarkIcon className="h-4 w-4 text-green-400" />
        </div>
        <span className="text-gray-300">{children}</span>
    </li>
);

export const UpgradeModal: React.FC<UpgradeModalProps> = ({ isOpen, onClose, onProceedToPayment }) => {
  const [displayPrice, setDisplayPrice] = useState(`$${BASE_PRICE_USD}`);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (isOpen) {
      const detectCurrency = async () => {
        setIsLoading(true);
        try {
          const locResponse = await axios.get('https://ipapi.co/json/');
          const currency = locResponse.data.currency || 'USD';
          
            if (currency === 'USD') {
              setDisplayPrice(`$${BASE_PRICE_USD} / week`);
            } else {
              const rateResponse = await axios.get(`https://open.er-api.com/v6/latest/USD`);
              const rate = rateResponse.data.rates[currency];
              if (rate) {
                const localPrice = Math.ceil(BASE_PRICE_USD * rate);
                const symbol = currency === 'NGN' ? '₦' : '';
                setDisplayPrice(`${symbol}${localPrice.toLocaleString()} ${currency} / week`);
              }
            }
        } catch (error) {
          console.error("Error detecting currency for modal:", error);
        } finally {
          setIsLoading(false);
        }
      };
      detectCurrency();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div 
        className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center z-[110] p-4 animate-fade-in" 
        onClick={onClose}
    >
        <div 
            className="bg-[#0A0C10] border border-white/10 p-1 rounded-[2.5rem] max-w-md w-full shadow-[0_0_100px_-20px_rgba(99,102,241,0.3)] relative animate-modal-content overflow-hidden"
            onClick={(e) => e.stopPropagation()}
        >
            {/* Glossy Overlay */}
            <div className="absolute inset-0 bg-gradient-to-tr from-indigo-500/5 via-transparent to-blue-500/5 pointer-events-none" />
            
            <div className="relative bg-slate-900/40 backdrop-blur-3xl rounded-[2.3rem] p-8 border border-white/5">
                {/* Navigation */}
                <div className="absolute top-6 left-8 right-8 flex justify-between items-center z-10">
                    <button 
                        onClick={onClose}
                        className="text-slate-500 hover:text-white transition-colors flex items-center space-x-2 group"
                    >
                        <ArrowLeftIcon className="h-3 w-3 group-hover:-translate-x-1 transition-transform" />
                        <span className="text-[9px] font-black uppercase tracking-[0.2em]">Back to Home</span>
                    </button>
                    
                    <button 
                        onClick={onClose}
                        className="text-slate-500 hover:text-white transition-colors"
                    >
                        <XIcon className="h-4 w-4" />
                    </button>
                </div>

                <div className="text-center mt-4">
                    <motion.div 
                        whileHover={{ y: [0, -12, 0] }}
                        transition={{ duration: 0.4, ease: "easeInOut" }}
                        className="inline-flex p-4 bg-gradient-to-b from-indigo-500 to-blue-600 rounded-3xl mb-6 shadow-[0_10px_30px_-5px_rgba(79,70,229,0.5)] ring-1 ring-white/20 relative group cursor-pointer"
                    >
                        <StarIcon className="h-10 w-10 text-white drop-shadow-lg animate-star-glow-periodic"/>
                        {/* Pulse effect */}
                        <div className="absolute inset-0 rounded-3xl bg-white/20 animate-[ping_10s_infinite] opacity-0" />
                    </motion.div>
                    <motion.h2 
                        whileHover={{ y: [0, -8, 0] }}
                        transition={{ duration: 0.4, ease: "easeInOut" }}
                        className="text-5xl font-black text-transparent bg-clip-text bg-gradient-to-b from-white via-white to-white/40 mb-2 tracking-tighter filter drop-shadow-sm cursor-default"
                    >
                        Nova Pro
                    </motion.h2>
                    <div className="flex items-center justify-center space-x-2 mb-8">
                        <div className="h-[1px] w-8 bg-gradient-to-r from-transparent to-indigo-500/50" />
                        <p className="text-indigo-400 text-[10px] font-black uppercase tracking-[0.4em]">Elite Tier — Weekly</p>
                        <div className="h-[1px] w-8 bg-gradient-to-l from-transparent to-indigo-500/50" />
                    </div>
                    <p className="text-slate-400 text-sm font-medium mb-10 leading-relaxed max-w-[280px] mx-auto">
                        Experience the pinnacle of AI-driven life orchestration. 
                        <span className="text-slate-200 block mt-1">Engineered for those who demand absolute precision.</span>
                    </p>
                </div>

                <div className="space-y-4 mb-10">
                    <div className="grid grid-cols-1 gap-3">
                        <FeatureListItem>Unlimited AI Life Syncing</FeatureListItem>
                        <FeatureListItem>Priority Neural Processing</FeatureListItem>
                        <FeatureListItem>Advanced Financial Analytics</FeatureListItem>
                        <FeatureListItem>Exclusive Odogwu Wisdom</FeatureListItem>
                    </div>
                </div>
                
                <div className="flex flex-col items-center space-y-4">
                    <button 
                        onClick={onProceedToPayment} 
                        className="group relative px-10 py-3.5 rounded-full transition-all duration-500 active:scale-95 overflow-hidden"
                    >
                        {/* Button Background & Glow */}
                        <div className="absolute inset-0 bg-gradient-to-b from-blue-400 to-blue-700 shadow-[0_8px_20px_-4px_rgba(37,99,235,0.5),inset_0_1px_1px_rgba(255,255,255,0.4)]" />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                        
                        <div className="relative flex items-center justify-center space-x-3">
                            {isLoading ? (
                                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                            ) : (
                                <>
                                    <span className="text-white font-black text-[11px] uppercase tracking-[0.2em] drop-shadow-sm">
                                        Upgrade Now — {displayPrice}
                                    </span>
                                </>
                            )}
                        </div>
                    </button>
                    
                    <button 
                        onClick={onClose} 
                        className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-500 hover:text-slate-300 transition-colors"
                    >
                        Maybe later
                    </button>
                </div>
            </div>
        </div>
    </div>
  );
};
