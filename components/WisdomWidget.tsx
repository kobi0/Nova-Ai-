
import React, { useState, useEffect } from 'react';
import { Widget } from './Widget';
import { BotIcon, CopyIcon, TwitterIcon, FacebookIcon, WhatsAppIcon, StarIcon, LockIcon, OdogwuIcon } from './icons/Icons';
import { aiService } from '../services/aiService';
import { WisdomState } from '../types';

interface WisdomWidgetProps {
  wisdomState: WisdomState;
  onTrackUsage: (wisdom: string) => void;
  isPremium: boolean;
  onUpgradeClick: () => void;
}

export const WisdomWidget: React.FC<WisdomWidgetProps> = ({ wisdomState, onTrackUsage, isPremium, onUpgradeClick }) => {
  const [wisdom, setWisdom] = useState(wisdomState.currentWisdom);
  const [isLoading, setIsLoading] = useState(false);
  const [copyText, setCopyText] = useState('Copy');

  const todayStr = new Date().toISOString().split('T')[0];
  const isNewDay = wisdomState.lastDate !== todayStr;
  const currentCount = isNewDay ? 0 : wisdomState.count;
  
  const limit = isPremium ? 3 : 1;
  const remaining = Math.max(0, limit - currentCount);
  const isLimitReached = remaining === 0;

  useEffect(() => {
    if (wisdomState.currentWisdom && !wisdom) {
        setWisdom(wisdomState.currentWisdom);
    }
  }, [wisdomState.currentWisdom]);

  const getWisdom = async () => {
    if (isLimitReached) return;

    setIsLoading(true);
    setCopyText('Copy');

    const prompt = `You are Odogwu, a wise and street-smart Nigerian AI. Generate a short, inspirational, and sharable quote in your unique, up-to-date Nigerian Pidgin/English mix. 
    Address the user as 'Oga', 'Boss', 'Boss Man', 'Chief', 'Chairman', or 'Senior Man'. 
    Use modern slang and relate to the user's hustle like a true human brother. 
    One or two sentences max. Keep it punchy, vibrant, and full of life.`;
    
    try {
        const text = await aiService.generateText(prompt, 'gemini-3-flash-preview');
        const finalWisdom = text.replace(/"/g, '');
        setWisdom(finalWisdom);
        onTrackUsage(finalWisdom);
    } catch (error) {
        console.error("Error fetching wisdom:", error);
        setWisdom("Today's wisdom is to try again later.");
    } finally {
        setIsLoading(false);
    }
  };
  
  const handleCopy = () => {
    navigator.clipboard.writeText(`"${wisdom}" - Odogwu (via Nova) #NovaAI #LifeInSync`);
    setCopyText('Copied!');
    setTimeout(() => setCopyText('Copy'), 2000);
  };

  const shareText = `"${wisdom}" - Odogwu (via Nova) #NovaAI #LifeInSync`;
  const shareUrl = `https://nova-ai-orchestrator.web.app`;

  return (
    <Widget title="Odogwu's Wisdom" icon={<OdogwuIcon className="h-6 w-6" />}>
        <div className="flex flex-col items-center justify-between text-center h-full min-h-[10rem]">
            <div className="w-full flex justify-between items-center mb-3">
                <div className="flex items-center space-x-1.5 px-2 py-1 bg-slate-900/50 rounded-full border border-slate-700">
                    <div className="flex space-x-0.5">
                        {Array.from({ length: limit }).map((_, i) => (
                            <div key={i} className={`w-2 h-2 rounded-full ${i < currentCount ? 'bg-yellow-500 shadow-[0_0_8px_rgba(234,179,8,0.5)]' : 'bg-slate-700'}`}></div>
                        ))}
                    </div>
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{remaining} Gems Left</span>
                </div>
                {!isPremium && (
                    <button onClick={onUpgradeClick} className="text-[10px] font-bold text-yellow-400 flex items-center hover:text-yellow-300 transition-colors">
                        <StarIcon className="h-3 w-3 mr-1" />
                        Get More
                    </button>
                )}
            </div>

            <div className="flex-grow flex items-center justify-center w-full">
                {isLoading ? (
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-400"></div>
                ) : wisdom ? (
                    <div className="w-full animate-fade-in">
                        <p className="text-lg font-medium text-gray-200 italic leading-relaxed">"{wisdom}"</p>
                    </div>
                ) : (
                    <div className="text-slate-400 space-y-2">
                        <p>Ask Odogwu for a Daily Blessing.</p>
                    </div>
                )}
            </div>
            
            {wisdom && !isLoading && (
                 <div className="w-full mt-4 pt-4 border-t border-gray-700/50">
                    <div className="flex items-center justify-center space-x-2">
                         <a href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(shareUrl)}`} target="_blank" rel="noopener noreferrer" className="p-2 bg-gray-700 hover:bg-gray-600 rounded-full transition-colors">
                            <TwitterIcon className="h-5 w-5" />
                        </a>
                        <a href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}&quote=${encodeURIComponent(shareText)}`} target="_blank" rel="noopener noreferrer" className="p-2 bg-gray-700 hover:bg-gray-600 rounded-full transition-colors">
                            <FacebookIcon className="h-5 w-5" />
                        </a>
                        <a href={`https://api.whatsapp.com/send?text=${encodeURIComponent(shareText + ' ' + shareUrl)}`} target="_blank" rel="noopener noreferrer" className="p-2 bg-gray-700 hover:bg-gray-600 rounded-full transition-colors">
                            <WhatsAppIcon className="h-5 w-5" />
                        </a>
                        <button onClick={handleCopy} className="bg-gray-700 hover:bg-gray-600 text-xs text-white font-bold py-2 px-3 rounded-full flex items-center">
                            <CopyIcon className="h-4 w-4 mr-1.5" />
                            {copyText}
                        </button>
                    </div>
                </div>
            )}
            
            {!isLoading && (
                 <button
                    onClick={getWisdom}
                    disabled={isLimitReached}
                    className={`mt-4 w-full flex items-center justify-center space-x-2 font-bold py-3 px-4 rounded-xl transition-all duration-300 shadow-lg ${
                        isLimitReached 
                        ? 'bg-slate-800 text-slate-500 cursor-not-allowed grayscale' 
                        : 'bg-gradient-to-r from-yellow-500 to-orange-600 hover:from-yellow-400 hover:to-orange-500 text-white shadow-yellow-500/20 active:scale-95'
                    }`}
                >
                    {isLimitReached ? (
                        <>
                            <LockIcon className="h-4 w-4" />
                            <span>No Blessings Left</span>
                        </>
                    ) : (
                        <>
                            <OdogwuIcon className="h-5 w-5 border-none bg-transparent shadow-none" />
                            <span>{wisdom ? 'Refresh Blessing' : 'Receive Blessing'}</span>
                        </>
                    )}
                </button>
            )}
        </div>
    </Widget>
  );
};
