import React, { useState, useEffect } from 'react';
import { ShareIcon, StarIcon, LogoutIcon, SettingsIcon, LogoIcon, UserIcon, SunriseIcon, GlobeIcon } from './icons/Icons';

interface HeaderProps {
    user: { user_metadata?: { name?: string | null, avatar_url?: string | null }; } | null;
    onSignIn: () => void;
    onSignOut: () => void;
    isPremium: boolean;
    onUpgradeClick: () => void;
    onShareClick: () => void;
    onSettingsClick: () => void;
    onBriefingClick: () => void;
    isLogoSpinning?: boolean;
    isGuest?: boolean;
}

export const Header: React.FC<HeaderProps> = ({ user, onSignIn, onSignOut, isPremium, onUpgradeClick, onShareClick, onSettingsClick, onBriefingClick, isLogoSpinning, isGuest }) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isProNudgeActive, setIsProNudgeActive] = useState(false);
  const [nudgeStep, setNudgeStep] = useState<'idle' | 'star' | 'text'>('idle');
  const [isOnline, setIsOnline] = useState(navigator.onLine);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);
  
  const showProButton = (isGuest && !user) || (user && !isPremium);

  // Effect for managing the "Go Pro" button nudge animation timing
  useEffect(() => {
    if (!showProButton) return;

    let initialTimer: any;
    let subsequentInterval: any;
    let nudgeDurationTimer: any;

    const startNudgeForDuration = (duration: number) => {
        setIsProNudgeActive(true);
        nudgeDurationTimer = setTimeout(() => {
            setIsProNudgeActive(false);
        }, duration);
    };

    // Start immediately for 5 minutes on component mount
    startNudgeForDuration(5 * 60 * 1000);

    // After 5 minutes, set up the recurring 10-minute interval
    initialTimer = setTimeout(() => {
        subsequentInterval = setInterval(() => {
            startNudgeForDuration(1 * 60 * 1000); // Nudge for 1 minute
        }, 10 * 60 * 1000); // every 10 minutes
    }, 5 * 60 * 1000);

    return () => {
        clearTimeout(initialTimer);
        clearInterval(subsequentInterval);
        clearTimeout(nudgeDurationTimer);
    };
  }, [showProButton]);

  // Effect for cycling through nudge animations (star glow, text popup)
  useEffect(() => {
    if (!showProButton) return;

    let cycleInterval: any;
    if (isProNudgeActive) {
        setNudgeStep('star'); // Start with the star
        cycleInterval = setInterval(() => {
            setNudgeStep(prev => (prev === 'star' ? 'text' : 'star'));
        }, 4000); // Switch every 4 seconds
    } else {
        setNudgeStep('idle');
    }

    return () => {
        clearInterval(cycleInterval);
    };
  }, [isProNudgeActive, showProButton]);


    const userAvatar = user?.user_metadata?.avatar_url || user?.user_metadata?.picture;
    const userName = user?.user_metadata?.name || user?.user_metadata?.full_name;

    useEffect(() => {
        if (user) {
            console.log("Nova Header: User detected:", user.user_metadata?.name);
            console.log("Nova Header: User Avatar URL:", userAvatar);
        }
    }, [user, userAvatar]);

    return (
    <>
      <header className="p-4 sm:p-6 lg:px-8 flex items-center justify-between border-b border-slate-800">
        <div className="flex items-center space-x-3">
          <div className={isLogoSpinning ? "animate-slow-spin" : ""}>
            <div className="animate-flicker">
              <LogoIcon className="h-8 w-8 text-blue-400 drop-shadow-[0_0_8px_rgba(59,130,246,0.5)]" />
            </div>
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h1 className="text-3xl font-black tracking-tighter bg-clip-text text-transparent bg-gradient-to-b from-white via-blue-50 to-blue-400 drop-shadow-[0_0_15px_rgba(59,130,246,0.5)] leading-none mb-1 animate-shimmer-text">Nova</h1>
              <div className={`w-2 h-2 rounded-full mb-1 ${isOnline ? 'bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.6)]' : 'bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.6)] animate-pulse'}`} title={isOnline ? 'Online' : 'Offline'}></div>
            </div>
            <div className="flex items-center space-x-2">
              <div className="h-[1px] w-4 bg-blue-500/30"></div>
              <p className="text-[9px] font-black uppercase tracking-[0.4em] text-blue-400/60 animate-text-glow">Because chaos isn’t productive</p>
            </div>
          </div>
        </div>
        <div className="flex items-center space-x-2 sm:space-x-4">
          {/* Mobile Open in New Tab Helper */}
          <div className="sm:hidden">
            <button 
              onClick={() => window.open(window.location.href, '_blank')}
              className="p-2 rounded-full bg-blue-500/20 text-blue-400 hover:bg-blue-500/30 transition-colors"
              title="Open in New Tab"
            >
              <GlobeIcon className="h-5 w-5" />
            </button>
          </div>

          <div className="relative group">
            <button 
              onClick={() => window.dispatchEvent(new CustomEvent('open-feature-showcase'))}
              className="bg-gradient-to-b from-blue-600/80 to-indigo-900/90 backdrop-blur-md text-white font-black text-[10px] uppercase tracking-widest py-1.5 px-3 rounded-xl flex items-center transition-all duration-300 border border-blue-400/20 shadow-[0_4px_15px_rgba(59,130,246,0.3)] hover:shadow-blue-500/50 active:scale-95"
            >
              <SunriseIcon className="h-3.5 w-3.5" />
              <span className="ml-2 hidden sm:inline text-blue-200">Nova Hub</span>
            </button>
            <span className="absolute bottom-full mb-2 w-max bg-slate-900 text-xs text-white px-2 py-1 rounded-md opacity-0 invisible group-hover:visible group-hover:opacity-100 transition-opacity pointer-events-none right-0 z-50">
              Showcase Odogwu & Nova features
            </span>
          </div>
          <div className="relative group">
            <button 
              onClick={onBriefingClick}
              className="bg-gradient-to-b from-slate-700/80 to-slate-900/90 backdrop-blur-md text-white font-black text-[10px] uppercase tracking-wider py-1.5 px-3 rounded-xl flex items-center transition-all duration-300 border border-white/10 shadow-[0_4px_10px_rgba(0,0,0,0.5),inset_0_1px_1px_rgba(255,255,255,0.1)] hover:border-white/20 hover:shadow-blue-500/10 active:scale-95"
            >
              <SunriseIcon className="h-3.5 w-3.5" />
              <span className="ml-2 hidden sm:inline">Briefing</span>
            </button>
            <span className="absolute bottom-full mb-2 w-max bg-slate-900 text-xs text-white px-2 py-1 rounded-md opacity-0 invisible group-hover:visible group-hover:opacity-100 transition-opacity pointer-events-none right-0 z-50">
              Get your morning briefing
            </span>
          </div>
          <div className="relative group">
            <button 
              onClick={onShareClick} 
              className="bg-gradient-to-b from-slate-700/80 to-slate-900/90 backdrop-blur-md text-white font-black text-[10px] uppercase tracking-wider py-1.5 px-3 rounded-xl flex items-center transition-all duration-300 border border-white/10 shadow-[0_4px_10px_rgba(0,0,0,0.5),inset_0_1px_1px_rgba(255,255,255,0.1)] hover:border-white/20 hover:shadow-blue-500/10 active:scale-95"
            >
              <ShareIcon className="h-3.5 w-3.5" />
              <span className="ml-2 hidden sm:inline">Share Story</span>
            </button>
            <span className="absolute bottom-full mb-2 w-max bg-slate-900 text-xs text-white px-2 py-1 rounded-md opacity-0 invisible group-hover:visible group-hover:opacity-100 transition-opacity pointer-events-none right-0 z-50">
              Share your daily story
            </span>
          </div>
          
          {showProButton && (
            <div className="relative group">
                <button 
                  onClick={onUpgradeClick} 
                  className="bg-gradient-to-b from-indigo-500 to-blue-700 text-white font-black text-[10px] uppercase tracking-wider py-1.5 px-3 rounded-xl flex items-center transition-all duration-300 border border-white/20 shadow-[0_4px_15px_rgba(79,70,229,0.4),inset_0_1px_1px_rgba(255,255,255,0.3)] hover:from-indigo-400 hover:to-blue-600 active:scale-95"
                >
                  <StarIcon className={`h-3.5 w-3.5 mr-2 transition-all ${nudgeStep === 'star' ? 'animate-star-glow' : ''}`} />
                  <span className="hidden sm:inline">Go Pro</span>
                </button>
                 <span className={`absolute bottom-full mb-2 left-1/2 -translate-x-1/2 w-max bg-slate-900 text-xs text-white px-2 py-1 rounded-md pointer-events-none z-50 ${nudgeStep === 'text' ? 'opacity-100 visible animate-popup-enter' : 'opacity-0 invisible group-hover:visible group-hover:opacity-100 transition-opacity'}`}>
                    Unlock Nova Pro
                </span>
            </div>
          )}
          
          {/* Settings button */}
           <div className="relative group">
              <button 
                onClick={onSettingsClick} 
                className="p-2 rounded-full transition-colors bg-slate-700/50 hover:bg-slate-700"
              >
                <SettingsIcon className="h-5 w-5 text-slate-300" />
              </button>
              <span className="absolute bottom-full mb-2 w-max bg-slate-900 text-xs text-white px-2 py-1 rounded-md opacity-0 invisible group-hover:visible group-hover:opacity-100 transition-opacity pointer-events-none right-0 z-50">
                Settings
              </span>
            </div>

            <div className="relative">
                <div className="relative group">
                    <button onClick={user ? () => setIsMenuOpen(!isMenuOpen) : onSignIn} className="block focus:outline-none rounded-full transition-transform duration-200 transform hover:scale-110">
                    { user ? (
                        <img src={userAvatar || 'https://picsum.photos/40'} alt="User Avatar" referrerPolicy="no-referrer" className="w-10 h-10 rounded-full border-2 border-slate-600 shadow-lg shadow-black/40"/>
                    ) : (
                        <div className="w-10 h-10 rounded-full border-2 border-slate-600 bg-slate-700 flex items-center justify-center shadow-lg shadow-black/40">
                            <UserIcon className="h-6 w-6 text-slate-400" />
                        </div>
                    )}
                    {user && isPremium && (
                        <div className="absolute -top-1 -right-2 bg-gradient-to-r from-yellow-400 to-orange-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full shadow-md">
                        PRO
                        </div>
                    )}
                    </button>
                    <span className="absolute bottom-full mb-2 w-max bg-slate-900 text-xs text-white px-2 py-1 rounded-md opacity-0 invisible group-hover:visible group-hover:opacity-100 transition-opacity pointer-events-none right-0 z-50">
                        {user ? 'Profile' : 'Click to Sign In'}
                    </span>
                </div>
                {user && isMenuOpen && (
                <div className="absolute right-0 mt-2 w-48 bg-slate-800 border border-slate-700 rounded-lg shadow-lg z-20 animate-fade-in-up-sm">
                    <div className="p-2">
                    <p className="text-sm font-semibold text-white px-2 py-1">{userName}</p>
                    <div className="border-t border-slate-700 my-1"></div>
                    <button onClick={onSignOut} className="w-full text-left flex items-center px-2 py-2 text-sm text-red-400 hover:bg-slate-700 rounded">
                        <LogoutIcon className="h-4 w-4 mr-2" />
                        Sign Out
                    </button>
                    </div>
                </div>
                )}
            </div>
        </div>
      </header>
    </>
  );
};