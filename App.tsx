console.log("Nova Engine: App.tsx module loading...");
import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from './hooks/useAuth';
import { useMockData } from './hooks/useMockData';
import { useSuggestions } from './hooks/useSuggestions';
import { useHaptics } from './hooks/useHaptics';
import { motion, AnimatePresence } from 'framer-motion';
import { supabase, isSupabaseInitialized, onSupabaseInit, getEnv, setupSupabase, isSupabaseConfigured } from './firebaseConfig';

import { Integration, Suggestion, AssistantPersona } from './types';

import { aiService } from './services/aiService';
import { Header } from './components/Header';
import { AssistantWidget } from './components/AssistantWidget';
import { TasksWidget } from './components/TasksWidget';
import { CalendarWidget } from './components/CalendarWidget';
import { FinanceWidget } from './components/FinanceWidget';
import { HealthWidget } from './components/HealthWidget';
import { MilestonesWidget } from './components/MilestonesWidget';
import { HighlightsWidget } from './components/HighlightsWidget';
import { AccountabilityWidget } from './components/AccountabilityWidget';
import { SuggestionsWidget } from './components/SuggestionsWidget';
import { IntegrationsWidget } from './components/IntegrationsWidget';
import { ItineraryWidget } from './components/ItineraryWidget';
import { ScheduledCallsWidget } from './components/ScheduledCallsWidget';
import { WisdomWidget } from './components/WisdomWidget';
import { FocusWidget } from './components/FocusWidget';
import { WeatherWidget } from './components/WeatherWidget';
import { SecurityWidget } from './components/SecurityWidget';
import { ReminderHandler } from './components/ReminderHandler';
import { KeyDatesWidget } from './components/KeyDatesWidget';
import { TimeSavedWidget } from './components/TimeSavedWidget';
import { DataPrivacyWidget } from './components/DataPrivacyWidget';
import { PhraseOfTheDayWidget } from './components/PhraseOfTheDayWidget';
import { VibeCheckWidget } from './components/VibeCheckWidget';
import { NovaFeaturesWidget } from './components/NovaFeaturesWidget';

import { LoginScreen } from './components/LoginScreen';
import { LoadingScreen } from './components/LoadingScreen';
import { WelcomeScreen } from './components/WelcomeScreen';
import { UpgradeModal } from './components/UpgradeModal';
import { PaymentModal } from './components/PaymentModal';
import { ConnectionModal } from './components/ConnectionModal';
import { AuthDiagnosticsModal } from './components/AuthDiagnosticsModal';
import { authLogger } from './services/authLogger';
import { DailyStoryModal } from './components/DailyStoryModal';
import { SettingsModal } from './components/SettingsModal';
import { SecurityModal } from './components/SecurityModal';
import { FocusModal } from './components/FocusModal';
import { FocusSessionOverlay } from './components/FocusSessionOverlay';
import { AppleHealthConnectModal } from './components/AppleHealthConnectModal';
import { AddCurrencyModal } from './components/AddCurrencyModal';
import { CategoryWidget } from './components/CategoryWidget';
import { MorningBriefingModal } from './components/MorningBriefingModal';
import { LegalModal } from './components/LegalModal';
import { ContestModal } from './components/ContestModal';
import { OdogwuReveal } from './components/OdogwuReveal';
import { DeviceSyncModal } from './components/DeviceSyncModal';
import { GuidedTour } from './components/GuidedTour';
import { BirthdayModal } from './components/BirthdayModal';
import { ToastProvider, useToast } from './components/Toast';
import { NovaSpinner } from './components/NovaSpinner';
import { FeatureShowcase } from './components/FeatureShowcase';
import { 
  BriefcaseIcon, 
  UserIcon, 
  GridIcon, 
  TrophyIcon,
  AlertCircleIcon,
  CheckCircleIcon,
  NovaIcon,
  FingerprintIcon, 
  ShieldCheckIcon
} from './components/icons/Icons';

type AssistantHandle = {
  playAudio: (base64String: string) => void;
  stopPlayback: () => void;
  triggerCelebration: (taskText: string) => void;
};

const categories = {
  Productivity: ['To-Do List', 'Schedule', 'Weekly Itinerary', 'Focus Mode', 'Accountability & Leaderboard', 'Scheduled Calls'],
  Personal: ["Nova's Suggestions", 'Time Saved', 'Vibe Check', 'Key Dates', 'Phrase of the Day', 'Health & Wellness', "Odogwu's Wisdom", 'Community Wins', 'Milestones'],
  Essentials: ['Financial Snapshot', 'Weather', 'Security Center', 'Data & Privacy', 'Integrations']
};

const App: React.FC = () => {
  return (
    <ToastProvider>
      <AppContent />
    </ToastProvider>
  );
};

// Global refs to prevent double-success logic across remounts
let globalAuthSuccessTriggered = false;

const MobileHelper: React.FC = () => {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const isInIframe = window.self !== window.top;
    const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
    setShow(isInIframe && isMobile);
  }, []);

  if (!show) return null;

  return (
    <motion.div 
      initial={{ y: -100 }}
      animate={{ y: 0 }}
      className="fixed top-0 left-0 right-0 z-[9999] bg-gradient-to-r from-blue-600 to-indigo-600 text-white p-3 text-center shadow-xl flex items-center justify-between px-6 border-b border-white/20"
    >
      <div className="flex items-center space-x-3">
        <div className="bg-white/20 p-1.5 rounded-lg">
          <svg className="h-4 w-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z" />
          </svg>
        </div>
        <div className="text-left">
          <p className="text-[11px] font-black uppercase tracking-tight leading-none mb-0.5">Mobile Optimization</p>
          <p className="text-[9px] text-blue-100 font-medium">Open in a new tab for better sign-in</p>
        </div>
      </div>
      <button 
        onClick={() => window.open(window.location.href, '_blank')}
        className="bg-white text-blue-600 px-4 py-2 rounded-xl font-black uppercase tracking-wider text-[10px] shadow-lg active:scale-95 transition-all"
      >
        Open Now
      </button>
    </motion.div>
  );
};

const AppContent: React.FC = () => {
  console.log("Nova Engine: App Component Rendering...");
  const haptics = useHaptics();
  const { showToast } = useToast();
  const { user, loading: authLoading, signIn, signOut, role, isReady } = useAuth();
  
  // Initialize data hooks at the top to avoid "Cannot access before initialization" errors
  const { data, isLoaded, ...dataActions } = useMockData();
  const suggestions = useSuggestions(data.calendarEvents, data.tasks, data.keyDates, data.syncedContacts, data.weather);
  
  const [minLoading, setMinLoading] = useState(true);
  
  useEffect(() => {
    const timer = setTimeout(() => setMinLoading(false), 15000); // Reduced from 60s
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    const apiKey = getEnv('GEMINI_API_KEY') || getEnv('API_KEY');
    if (!apiKey) {
        console.warn("Nova Engine: API_KEY is MISSING! Voice features will not work.");
    } else {
        console.log("Nova Engine: API_KEY detected.");
    }
  }, []);

  const loading = authLoading || minLoading;
  
  const userAvatar = user?.user_metadata?.avatar_url || user?.user_metadata?.picture;
  const userName = user?.user_metadata?.name || user?.user_metadata?.full_name;
  
  // Handle Supabase Auth Callback in Popup
  const isCallback = window.location.pathname === '/auth/supabase/callback';
  const isAuthLogin = window.location.pathname === '/auth/supabase/login';
  const [isDiagnosticsOpen, setIsDiagnosticsOpen] = useState(false);
  const [callbackError, setCallbackError] = useState<string | null>(null);
  const [callbackStatus, setCallbackStatus] = useState<'initializing' | 'connecting' | 'verifying' | 'syncing' | 'success' | 'error'>('initializing');
  const [isTakingLong, setIsTakingLong] = useState(false);
  const [authProgressMessage, setAuthProgressMessage] = useState("Initializing Security Handshake...");

  // Capture URL parameters & callback errors automatically into authLogger
  useEffect(() => {
    try {
      const searchParams = new URLSearchParams(window.location.search);
      const hashString = window.location.hash.startsWith('#') ? window.location.hash.substring(1) : window.location.hash;
      const hashParams = new URLSearchParams(hashString);

      const err = searchParams.get('error') || hashParams.get('error');
      const errCode = searchParams.get('error_code') || hashParams.get('error_code');
      const errDesc = searchParams.get('error_description') || hashParams.get('error_description');
      const code = searchParams.get('code') || hashParams.get('code');

      if (err || errCode || errDesc) {
        authLogger.error('URL_OAUTH_ERROR_DETECTED', `OAuth Error in URL: ${err || errCode} - ${errDesc || 'No description'}`, {
          error: err,
          errorCode: errCode,
          errorDescription: errDesc,
          search: window.location.search,
          hash: window.location.hash
        });
      } else if (code) {
        authLogger.info('URL_AUTH_CODE_DETECTED', 'Authorization code detected in URL query/hash parameters', {
          codeLength: code.length
        });
      }
    } catch (e) {
      console.warn("Nova Engine: Error inspecting URL parameters:", e);
    }
  }, []);
  
  // Handle the initial login trigger inside the popup
  useEffect(() => {
    if (!isAuthLogin) return;

    const startLogin = async () => {
      try {
        console.log("Nova Identity: Auth Login route detected. Starting OAuth flow...");
        
        if (!isSupabaseConfigured()) {
            setCallbackError("Supabase configuration is missing. You MUST set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in the Settings menu to enable authentication.");
            setCallbackStatus('error');
            return;
        }

        if (!isSupabaseInitialized()) {
          await new Promise(resolve => {
            const unsub = onSupabaseInit(() => {
              unsub();
              resolve(null);
            });
            setTimeout(resolve, 3000);
          });
        }

        const { error } = await supabase.auth.signInWithOAuth({
          provider: 'google',
          options: {
            redirectTo: window.location.origin + '/auth/supabase/callback',
          }
        });

        if (error) throw error;
      } catch (err: any) {
        console.error("Nova Identity: Auth Login error:", err);
        setCallbackError(err.message);
        setCallbackStatus('error');
      }
    };

    startLogin();
  }, [isAuthLogin]);

  const mountedRef = useRef(true);
  const checkIntervalRef = useRef<any>(null);
  const timeoutTimerRef = useRef<any>(null);

  const handleSuccess = (session: any) => {
    if (globalAuthSuccessTriggered || callbackStatus === 'success') return;
    
    console.log("Nova Identity: Callback session FOUND! User:", session.user.email);
    globalAuthSuccessTriggered = true;
    
    // Crucial: Set in localStorage immediately for parent window cross-origin fallback
    const successData = JSON.stringify({ 
      timestamp: Date.now(), 
      email: session?.user?.email,
      userId: session?.user?.id,
      session: session
    });
    
    localStorage.setItem('nova_auth_success', successData);
    localStorage.setItem('supabase_auth_success', successData);

    if (mountedRef.current) {
      setCallbackStatus('success');
      setAuthProgressMessage("Identity Verified. Re-entering Nova Core...");
      
      if (window.opener) {
        console.log("Nova Identity: Notifying opener of successful auth...");
        const messageData = { type: 'SUPABASE_AUTH_SUCCESS', session };
        try {
          window.opener.postMessage(messageData, window.location.origin);
        } catch (e) {
          try {
            window.opener.postMessage(messageData, '*');
          } catch (e2) {}
        }
        // Increased delay to ensure parent window catches it on slower mobile devices
        setTimeout(() => { if (mountedRef.current) window.close(); }, 2500);
      } else {
        console.log("Nova Identity: No opener detected, executing direct route return...");
        const target = window.location.origin + '/';
        setTimeout(() => { 
          if (mountedRef.current) {
            console.log("Nova Identity: Navigating to:", target);
            window.location.href = target; 
          }
        }, 1500);
      }
    }
    if (timeoutTimerRef.current) clearTimeout(timeoutTimerRef.current);
  };

  const forceReset = () => {
    console.log("Nova Identity: Force resetting auth state...");
    localStorage.removeItem('nova_auth_v1');
    localStorage.removeItem('nova_auth_success');
    localStorage.removeItem('supabase_auth_success');
    window.location.href = window.location.origin + '/';
  };

  const performCheck = async () => {
    if (globalAuthSuccessTriggered || callbackStatus === 'success') return;
    
    console.log("Nova Identity: Manual session check triggered...");
    setCallbackStatus('verifying');
    setAuthProgressMessage("Force Syncing Identity Protocol...");
    
    try {
      if (!isSupabaseInitialized()) {
        console.log("Nova Identity: Supabase not initialized, attempting setup...");
        setAuthProgressMessage("Re-initializing Identity Core...");
        await setupSupabase();
      }

      // 1. Try to exchange code if present in URL
      const params = new URLSearchParams(window.location.search);
      const hashParams = new URLSearchParams(window.location.hash.substring(1));
      const code = params.get('code') || hashParams.get('code') || hashParams.get('access_token');
      
      if (code && code.length > 20) {
        console.log("Nova Identity: Manual check found presumptive code, attempting exchange...");
        setAuthProgressMessage("Exchanging Authorization Tokens...");
        try {
            const { data: exchangeData } = await supabase.auth.exchangeCodeForSession(code);
            if (exchangeData?.session) {
                handleSuccess(exchangeData.session);
                return;
            }
        } catch (e) {}
      }
      
      // 2. Try to get session
      setAuthProgressMessage("Confirming Global Session State...");
      const { data: { session }, error } = await supabase.auth.getSession();
      if (session) {
        console.log("Nova Identity: Manual check FOUND session!");
        setAuthProgressMessage("Session Synchronized!");
        handleSuccess(session);
      } else {
        console.log("Nova Identity: Manual check - no session found yet.");
        if (error) console.error("Nova Identity: getSession error:", error);
        
        // Final fallback: check onAuthStateChange once
        const { data } = supabase.auth.onAuthStateChange((_event, newSession) => {
           if (newSession && !globalAuthSuccessTriggered) {
               handleSuccess(newSession);
           }
        });
        setTimeout(() => data.subscription.unsubscribe(), 5000);

        setCallbackStatus('verifying');
        setAuthProgressMessage("Retry Protocol Active. Link pending...");
      }
    } catch (err) {
      console.error("Nova Identity: Manual check failed:", err);
      setAuthProgressMessage("Verification Protocol Error. Re-trying...");
    }
  };

  useEffect(() => {
    if (!isCallback) return;

    mountedRef.current = true;
    console.log("Nova Identity: Callback route active. Initializing Secure Handshake...");
    
    setCallbackStatus('connecting');
    setAuthProgressMessage("Establishing Encrypted Link...");

    let subscription: any = null;

    onSupabaseInit(async () => {
      if (!mountedRef.current) return;
      
      console.log("Nova Identity: Supabase client ready, starting identity verification...");
      setCallbackStatus('verifying');
      setAuthProgressMessage("Verifying Identity Tokens...");

      const params = new URLSearchParams(window.location.search);
      const hashParams = new URLSearchParams(window.location.hash.substring(1));
      const code = params.get('code') || hashParams.get('code');
      const accessToken = hashParams.get('access_token');
      
      // 1. Prioritize manual exchange if code is present (PKCE)
      if (code) {
        console.log("Nova Identity: Auth code detected, performing exchange...");
        setAuthProgressMessage("Syncing with Global Identity Hub...");
        try {
          const { data, error } = await supabase.auth.exchangeCodeForSession(code);
          if (error) {
            console.warn("Nova Identity: Code exchange issue:", error.message);
            // Check if already redeemed
            if (error.message.includes('4/0A') || error.message.includes('already been redeemed')) {
              const { data: { session } } = await supabase.auth.getSession();
              if (session) {
                handleSuccess(session);
                return;
              }
            }
          }
          if (data.session) {
            handleSuccess(data.session);
            return;
          }
        } catch (err: any) {
          console.warn("Nova Identity: Manual exchange failed, waiting for session fallback...");
        }
      } else if (accessToken) {
        console.log("Nova Identity: Access token detected, checking session...");
        setAuthProgressMessage("Processing Access Token...");
        const { data: { session } } = await supabase.auth.getSession();
        if (session) {
          handleSuccess(session);
          return;
        }
      }

      // 2. Check for active session in case exchange happened automatically
      console.log("Nova Identity: Checking fallback session...");
      const { data: { session: existingSession } } = await supabase.auth.getSession();
      if (existingSession && mountedRef.current) {
        console.log("Nova Identity: Session found via fallback!");
        handleSuccess(existingSession);
        return;
      }

      // 3. Listen for future auth events (if still nothing)
      setAuthProgressMessage("Waiting for Identity Confirmation...");
      const { data: { subscription: sub } } = supabase.auth.onAuthStateChange(async (event, session) => {
        console.log("Nova Identity: Auth Event detected:", event, session ? "SESSION_FOUND" : "SESSION_NOT_FOUND");
        if ((event === 'SIGNED_IN' || event === 'INITIAL_SESSION') && session && mountedRef.current) {
          handleSuccess(session);
        }
      });
      subscription = sub;
    });

    const progressMessages = [
      "Syncing Neural Handshake...",
      "Negotiating Identity Tokens...",
      "Stabilizing Data Tunnel...",
      "Verifying Global Location...",
      "Finalizing Security Handshake..."
    ];
    let msgIndex = 0;
    const progressInterval = setInterval(() => {
      if (mountedRef.current && callbackStatus !== 'success' && callbackStatus !== 'error') {
        setAuthProgressMessage(progressMessages[msgIndex % progressMessages.length]);
        msgIndex++;
      }
    }, 3500);

    const longWaitTimer = setTimeout(() => {
      if (mountedRef.current && callbackStatus !== 'success' && callbackStatus !== 'error') {
        setIsTakingLong(true);
      }
    }, 12000);

    // Final safety timeout - 90 seconds
    timeoutTimerRef.current = setTimeout(() => {
      if (mountedRef.current && callbackStatus !== 'success' && callbackStatus !== 'error' && !globalAuthSuccessTriggered) {
        console.error("Nova Identity: Authentication Handshake Timed Out.");
        let errorMsg = "Identity verification timed out. This often happens on unstable connections or if the login was interrupted.";
        
        if (!isSupabaseConfigured()) {
          errorMsg = "Critical: Supabase keys are missing. Verification cannot complete.";
        } else if (!isSupabaseInitialized()) {
          errorMsg = "Error: Identity Core failed to initialize. Check your network or project status.";
        }

        setCallbackError(errorMsg);
        setCallbackStatus('error');
      }
    }, 90000);

    return () => {
      mountedRef.current = false;
      if (subscription) subscription.unsubscribe();
      if (timeoutTimerRef.current) clearTimeout(timeoutTimerRef.current);
      clearTimeout(longWaitTimer);
      clearInterval(progressInterval);
    };
  }, [isCallback]);


  if (isCallback || isAuthLogin) {
    return (
      <div className="fixed inset-0 bg-[#020617] flex flex-col items-center justify-center text-white z-[1000] overflow-hidden font-sans">
        {/* Cinematic Background Layer */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          {/* Deep Space Gradient */}
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_-20%,_#1e3a8a_0%,_#020617_70%)]" />
          
          {/* Animated Nebula Clouds */}
          <motion.div 
            animate={{ 
              scale: [1, 1.2, 1],
              opacity: [0.1, 0.2, 0.1],
              x: [0, 50, 0],
              y: [0, -30, 0]
            }}
            transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
            className="absolute top-[-20%] left-[-10%] w-[80%] h-[80%] bg-blue-600/20 blur-[150px] rounded-full" 
          />
          <motion.div 
            animate={{ 
              scale: [1.2, 1, 1.2],
              opacity: [0.05, 0.15, 0.05],
              x: [0, -40, 0],
              y: [0, 40, 0]
            }}
            transition={{ duration: 25, repeat: Infinity, ease: "linear" }}
            className="absolute bottom-[-20%] right-[-10%] w-[70%] h-[70%] bg-indigo-600/10 blur-[150px] rounded-full" 
          />

          {/* Grid Pattern Overlay */}
          <div className="absolute inset-0 opacity-[0.03] bg-[url('https://www.transparenttextures.com/patterns/stardust.png')] mix-blend-overlay" />
          <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff05_1px,transparent_1px),linear-gradient(to_bottom,#ffffff05_1px,transparent_1px)] bg-[size:40px_40px] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_50%,#000_70%,transparent_100%)]" />
          
          {/* Floating Particles */}
          {[...Array(20)].map((_, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: Math.random() * 1000 }}
              animate={{ 
                opacity: [0, 0.5, 0],
                y: [Math.random() * 1000, Math.random() * 1000 - 500],
                x: [Math.random() * 1000, Math.random() * 1000 + 50]
              }}
              transition={{ duration: 10 + Math.random() * 20, repeat: Infinity, ease: "linear" }}
              className="absolute w-1 h-1 bg-white rounded-full"
            />
          ))}
        </div>

        <motion.div 
          initial={{ opacity: 0, y: 40, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ type: "spring", damping: 25, stiffness: 120 }}
          className="relative z-10 text-center p-8 sm:p-12 backdrop-blur-[80px] bg-slate-950/60 border border-white/10 rounded-[3.5rem] max-w-md w-[92%] shadow-[0_80px_150px_-30px_rgba(0,0,0,0.9),inset_0_1px_2px_rgba(255,255,255,0.15)] overflow-hidden"
        >
          {/* Inner Glow Effect */}
          <div className="absolute inset-0 bg-gradient-to-b from-white/5 to-transparent pointer-events-none" />
          
          {/* Branding Header */}
          <div className="flex items-center justify-center gap-2 mb-10 opacity-60">
            <div className="w-5 h-5 bg-blue-500 rounded-md rotate-45 flex items-center justify-center">
              <div className="w-2 h-2 bg-white rounded-full" />
            </div>
            <span className="text-[10px] font-black uppercase tracking-[0.4em] text-white">Nova Identity Hub</span>
          </div>
          
          <AnimatePresence mode="wait">
            {callbackStatus === 'error' || callbackError ? (
              <motion.div
                key="error"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                className="relative z-10"
              >
                <div className="w-20 h-20 bg-red-500/10 border border-red-500/30 rounded-[2rem] flex items-center justify-center mx-auto mb-8 shadow-[0_0_50px_rgba(239,68,68,0.2)]">
                  <motion.div
                    animate={{ scale: [1, 1.1, 1] }}
                    transition={{ duration: 2, repeat: Infinity }}
                  >
                    <AlertCircleIcon className="text-red-500 w-10 h-10" />
                  </motion.div>
                </div>
                
                <h2 className="text-3xl font-black mb-3 text-white tracking-tight">Auth Failed</h2>
                <div className="bg-red-500/5 border border-red-500/10 rounded-2xl p-5 mb-8">
                  <p className="text-slate-300 text-xs font-medium leading-relaxed">
                    {callbackError || "We couldn't verify your identity. This usually happens due to a session timeout or browser restriction."}
                  </p>
                </div>

                <div className="flex flex-col gap-3">
                  <button 
                    onClick={() => window.location.reload()}
                    className="w-full py-4 bg-white text-slate-950 font-black rounded-2xl text-[10px] uppercase tracking-[0.2em] hover:bg-blue-50 transition-all active:scale-95 shadow-lg"
                  >
                    Retry Connection
                  </button>
                  
                  <button 
                    onClick={forceReset}
                    className="w-full py-4 bg-red-500/10 border border-red-500/20 text-red-400 font-black rounded-2xl text-[10px] uppercase tracking-[0.2em] hover:bg-red-500/20 transition-all"
                  >
                    Force Reset Session
                  </button>
                  
                  <div className="grid grid-cols-1 gap-3 mt-2">
                    <button 
                      onClick={() => {
                        haptics.light();
                        setIsGuestMode(true);
                      }}
                      className="w-full py-4 bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-black rounded-2xl text-[10px] uppercase tracking-[0.2em] hover:shadow-[0_0_20px_rgba(59,130,246,0.3)] transition-all active:scale-95"
                    >
                      Continue as Guest (Offline)
                    </button>
                    
                    <div className="grid grid-cols-2 gap-3">
                        <button 
                          onClick={() => {
                            haptics.light();
                            setIsDiagnosticsOpen(true);
                          }}
                          className="py-3 bg-white/5 border border-white/10 text-slate-400 font-black rounded-xl text-[8px] uppercase tracking-widest hover:bg-white/10 transition-all flex items-center justify-center space-x-1"
                        >
                          <span>🔍 View Auth Logs</span>
                        </button>
                        <button 
                          onClick={() => window.location.href = window.location.origin + '/'}
                          className="py-3 bg-white/5 border border-white/10 text-slate-400 font-black rounded-xl text-[8px] uppercase tracking-widest hover:bg-white/10 transition-all"
                        >
                          Manual Reset
                        </button>
                    </div>
                  </div>
                </div>
              </motion.div>
            ) : isAuthLogin ? (
              <motion.div
                key="login"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="relative z-10"
              >
                <div className="mb-10 flex justify-center">
                  <NovaSpinner />
                </div>
                
                <h2 className="text-3xl font-black mb-3 text-white tracking-tight">
                  {callbackStatus === 'initializing' ? 'Initializing' : 'Verifying Identity'}
                </h2>
                <p className="text-slate-400 text-xs mb-10 font-medium leading-relaxed tracking-wide">
                  {callbackStatus === 'initializing' ? 'Establishing secure link tunnel...' : 'Decrypting authentication tokens...'}
                </p>
                
                <div className="space-y-6">
                  <div className="w-full bg-white/5 h-2 rounded-full overflow-hidden p-0.5 border border-white/5">
                    <motion.div 
                      animate={{ 
                        x: ["-100%", "100%"]
                      }}
                      transition={{ 
                        duration: 1.5, 
                        repeat: Infinity, 
                        ease: "easeInOut" 
                      }}
                      className="bg-gradient-to-r from-transparent via-blue-500 to-transparent w-1/2 h-full rounded-full shadow-[0_0_10px_rgba(59,130,246,0.4)]" 
                    />
                  </div>
                  <p className="text-[8px] text-slate-500 uppercase tracking-widest font-bold">Redirecting to Google Identity Services</p>
                </div>
              </motion.div>
            ) : callbackStatus === 'success' ? (
              <motion.div
                key="success"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="relative z-10"
              >
                <div className="w-24 h-24 bg-emerald-500/10 border border-emerald-500/30 rounded-[2.5rem] flex items-center justify-center mx-auto mb-8 shadow-[0_0_60px_rgba(16,185,129,0.2)]">
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ type: "spring", damping: 12, stiffness: 200, delay: 0.2 }}
                  >
                    <CheckCircleIcon className="w-12 h-12 text-emerald-400" />
                  </motion.div>
                </div>
                
                <h2 className="text-3xl font-black mb-3 text-white tracking-tight">Verified</h2>
                <p className="text-slate-400 text-xs mb-8 font-medium tracking-wide">Identity confirmed. Syncing Nova...</p>
                
                <div className="space-y-6">
                  <div className="flex items-center justify-center gap-3">
                    <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-ping" />
                    <p className="text-[10px] text-emerald-400 uppercase tracking-[0.4em] font-black">Secure Link Active</p>
                  </div>

                  <button 
                    onClick={() => {
                      if (window.opener) {
                        window.opener.postMessage({ type: 'SUPABASE_AUTH_SUCCESS' }, '*');
                        setTimeout(() => window.close(), 500);
                      } else {
                        window.location.href = window.location.origin + '/';
                      }
                    }}
                    className="w-full py-4 bg-emerald-500 text-[#020617] font-black rounded-2xl text-[10px] uppercase tracking-[0.2em] hover:bg-emerald-400 transition-all active:scale-95 shadow-xl"
                  >
                    {window.opener ? "Finalize Sync" : "Return to Dashboard"}
                  </button>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="checking"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="relative z-10"
              >
                <div className="mb-10 flex justify-center">
                  <NovaSpinner />
                </div>
                
                <h2 className="text-3xl font-black mb-3 text-white tracking-tight">Authenticating</h2>
                <p className="text-blue-400 font-mono text-[9px] mb-8 uppercase tracking-[0.3em] h-4 flex items-center justify-center animate-pulse">
                  {isTakingLong ? "Sluggish Network Detected... Persistence Protocol Active" : authProgressMessage}
                </p>
                
                <div className="space-y-6">
                  <div className="w-full bg-white/5 h-2 rounded-full overflow-hidden p-0.5 border border-white/5">
                    <motion.div 
                      initial={{ width: "0%" }}
                      animate={{ width: "100%" }}
                      transition={{ duration: 120, ease: "linear" }}
                      className="bg-gradient-to-r from-blue-600 via-indigo-400 to-blue-600 h-full rounded-full shadow-[0_0_10px_rgba(59,130,246,0.4)]" 
                    />
                  </div>
                  
                  <div className="flex flex-col gap-3">
                    <button 
                      onClick={performCheck}
                      className="w-full py-4 bg-white/5 border border-white/10 text-white font-black rounded-2xl text-[9px] uppercase tracking-[0.2em] hover:bg-white/10 transition-all active:scale-95 shadow-lg group flex items-center justify-center space-x-3"
                    >
                      <FingerprintIcon className="w-4 h-4 text-blue-400 group-hover:scale-110 transition-transform" />
                      <span>Check Session Manually</span>
                    </button>
                    <p className="text-[8px] text-slate-500 uppercase tracking-widest font-black opacity-50">Secure Handshake in Progress // Port: 443</p>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
        
        {/* Footer Branding */}
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 0.4 }}
          transition={{ delay: 1 }}
          className="mt-12 flex items-center gap-4"
        >
          <div className="h-px w-12 bg-gradient-to-r from-transparent to-white/20" />
          <span className="text-[9px] font-black uppercase tracking-[0.5em] text-white/60">Powered by Nova OS</span>
          <div className="h-px w-12 bg-gradient-to-l from-transparent to-white/20" />
        </motion.div>
      </div>
    );
  }
  
  useEffect(() => {
    console.log("Nova Engine: Auth State Update - User:", user?.email || 'NONE', "Loading:", loading, "Ready:", isReady);
  }, [user, loading, isReady]);

  const assistantRef = useRef<AssistantHandle>(null);

  const [isGuestMode, setIsGuestMode] = useState(false);
  const [isFeatureShowcaseOpen, setIsFeatureShowcaseOpen] = useState(false);
  const [isUpgradeModalOpen, setIsUpgradeModalOpen] = useState(false);
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [isConnectionModalOpen, setIsConnectionModalOpen] = useState(false);
  const [isDailyStoryModalOpen, setIsDailyStoryModalOpen] = useState(false);
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);
  const [isSecurityModalOpen, setIsSecurityModalOpen] = useState(false);
  const [isFocusModalOpen, setIsFocusModalOpen] = useState(false);
  const [isAddCurrencyModalOpen, setIsAddCurrencyModalOpen] = useState(false);
  const [isBriefingModalOpen, setIsBriefingModalOpen] = useState(false);
  const [isContestModalOpen, setIsContestModalOpen] = useState(false);
  const [isDeviceSyncModalOpen, setIsDeviceSyncModalOpen] = useState(false);
  const [isBirthdayModalOpen, setIsBirthdayModalOpen] = useState(false);
  const [birthdayTitle, setBirthdayTitle] = useState("");
  const notifiedEventsRef = useRef<Set<string>>(new Set());
  const [isTourOpen, setIsTourOpen] = useState(false);
  const [isOdogwuRevealActive, setIsOdogwuRevealActive] = useState(false);
  const [legalModalState, setLegalModalState] = useState<{isOpen: boolean, type: 'privacy' | 'terms'}>({ isOpen: false, type: 'privacy' });
  const [isOffline, setIsOffline] = useState(!navigator.onLine);
  
  const [selectedIntegration, setSelectedIntegration] = useState<Integration | null>(null);
  const [isLogoSpinning, setIsLogoSpinning] = useState(false);
  const [widgetUpdateCounts, setWidgetUpdateCounts] = useState<Record<string, number>>({});
  const [forceLoad, setForceLoad] = useState(false);

  useEffect(() => {
    console.log(`Nova Engine: Loading State - authLoading: ${authLoading}, minLoading: ${minLoading}, forceLoad: ${forceLoad}, isGuestMode: ${isGuestMode}`);
  }, [authLoading, minLoading, forceLoad, isGuestMode]);

  useEffect(() => {
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  useEffect(() => {
      const timer = setTimeout(() => setForceLoad(true), 10000); 
      return () => clearTimeout(timer);
  }, []); 

  useEffect(() => {
    if (userName && data.userProfile.name === 'User') {
        dataActions.updateUserProfile({ name: userName });
    }
  }, [userName, data.userProfile.name, dataActions]);

  useEffect(() => {
    if (!loading && (user || isGuestMode) && !data.isFirstLaunch) {
      setIsLogoSpinning(true);
    } else {
      setIsLogoSpinning(false);
    }
  }, [loading, user, isGuestMode, data.isFirstLaunch]);
  
  useEffect(() => {
    if (!data.isFirstLaunch && !data.hasSeenTour && (user || isGuestMode)) {
      setIsTourOpen(true);
    }
  }, [data.isFirstLaunch, data.hasSeenTour, user, isGuestMode]);

  const handleCloseTour = () => {
    setIsTourOpen(false);
    dataActions.completeTour();
  };

  const handleSuggestionHover = (suggestion: Suggestion | null) => {
    if (suggestion) {
      haptics.light();
    } else {
      assistantRef.current?.stopPlayback();
    }
  };

  useEffect(() => {
    if ("Notification" in window && Notification.permission === "default") {
      Notification.requestPermission();
    }
  }, []);
  
  const clearCategoryUpdates = (categoryName: keyof typeof categories) => {
    haptics.light();
    const widgetTitlesToClear = categories[categoryName];
    setWidgetUpdateCounts(prev => {
        const newState = { ...prev };
        let changed = false;
        widgetTitlesToClear.forEach(title => { if (newState[title] > 0) { delete newState[title]; changed = true; } });
        return changed ? newState : prev;
    });
  };

  const getCategoryUpdateCount = (categoryName: keyof typeof categories) => {
      return categories[categoryName].reduce((total, title) => total + (widgetUpdateCounts[title] || 0), 0);
  };

  const updateWidget = (widgetTitle: string) => {
    setWidgetUpdateCounts(prev => ({ ...prev, [widgetTitle]: (prev[widgetTitle] || 0) + 1 }));
  };
  
  const clearWidgetUpdate = (widgetTitle: string) => {
      setWidgetUpdateCounts(prev => { const newState = { ...prev }; delete newState[widgetTitle]; return newState; });
  };

  const handleSecuritySuccess = () => {
    haptics.success();
    setIsSecurityModalOpen(false);
  };

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      console.log("Nova Trace: Message received in App.tsx", event.origin, event.data);
      // Validate origin if needed, but for preview '*' is often used
      if (event.data?.type === 'GOOGLE_AUTH_SUCCESS') {
        console.log("Nova Trace: Received GOOGLE_AUTH_SUCCESS message - User authenticated");
        showToast("Google account connected! Starting synchronization...", "success");
        
        // Ensure immediate UI feedback by updating the integration state first
        console.log("Nova Trace: Triggering connectIntegration helper");
        dataActions.connectIntegration('google-calendar');
        
        // Then start the background sync process
        console.log("Nova Trace: Triggering syncGoogleCalendar helper");
        dataActions.syncGoogleCalendar();
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [dataActions, showToast]);

  const handleSyncCalendar = async () => {
    haptics.light();
    const result = await dataActions.syncGoogleCalendar();
    
    if (result?.success) {
      showToast("Calendar synchronized successfully!", "success");
      
      let voiceMessage = "Calendar synchronization complete. ";
      if (result.specialEvents && result.specialEvents.length > 0) {
        voiceMessage += "I've detected some special events. " + result.specialEvents.join(". ");
        result.specialEvents.forEach(event => showToast(event, "info"));
      } else {
        voiceMessage += "Your schedule is now up to date.";
      }
      
      playVoiceFeedback(voiceMessage);
    } else if (result?.error) {
      showToast(`Sync failed: ${result.error}`, "error");
    }
  };

  const handleSyncContacts = async () => {
    console.log("Nova: handleSyncContacts initiated");
    haptics.medium();
    dataActions.syncContacts();
    showToast("Starting mobile contact orchestration...", "info");
    
    // The hook will update the state, and the simulated sync takes 3s.
    // We could add a callback to dataActions.syncContacts if we wanted a final toast here,
    // but for now the UI reflects the "Syncing" state.
  };

  const playVoiceFeedback = async (text: string) => {
    try {
      const apiKey = getEnv('GEMINI_API_KEY') || getEnv('API_KEY');
      if (!apiKey) return;

      const voiceName = data.assistantPersona === 'Odogwu' ? 'Charon' : 'Aoede';
      const audio = await aiService.generateSpeech(text, {
        voiceConfig: { prebuiltVoiceConfig: { voiceName } }
      });
      
      if (audio) {
        assistantRef.current?.playAudio(audio);
      }
    } catch (err) {
      console.error("Voice feedback failed:", err);
    }
  };

  // Birthday Notification Effect
  useEffect(() => {
    if (data.birthdayEvent) {
      console.log("Nova: Birthday event detected!", data.birthdayEvent);
      
      setBirthdayTitle(data.birthdayEvent.title);
      setIsBirthdayModalOpen(true);
      
      // Voice feedback
      const persona = data.assistantPersona || 'Nova';
      const message = `Happy Birthday! I noticed it's your special day today. ${data.birthdayEvent.title}. I hope you have a wonderful day!`;
      
      playVoiceFeedback(message);
      
      // Clear the event so it doesn't trigger again
      dataActions.clearBirthdayEvent();
    }
  }, [data.birthdayEvent, data.assistantPersona, dataActions]);

  // Upcoming Calendar Event Notification Effect
  useEffect(() => {
    if (!data.calendarEvents || data.calendarEvents.length === 0) return;

    const checkUpcomingEvents = () => {
      const now = new Date();
      const fifteenMinutesFromNow = new Date(now.getTime() + 15 * 60 * 1000);

      data.calendarEvents.forEach(event => {
        const eventDate = new Date(event.date);
        // If event is within next 15 minutes and not already notified
        if (eventDate > now && eventDate <= fifteenMinutesFromNow && !notifiedEventsRef.current.has(event.id)) {
          console.log("Nova: Upcoming event detected!", event);
          
          showToast(`Upcoming: ${event.title} at ${event.time}`, "info");
          
          const persona = data.assistantPersona || 'Nova';
          const message = `Excuse me, you have an upcoming event: ${event.title}, starting at ${event.time}. I've highlighted this on your itinerary.`;
          
          playVoiceFeedback(message);
          notifiedEventsRef.current.add(event.id);
        }
      });
    };

    const interval = setInterval(checkUpcomingEvents, 60000); // Check every minute
    checkUpcomingEvents(); // Initial check

    return () => clearInterval(interval);
  }, [data.calendarEvents, data.assistantPersona, showToast]);

  const handleDisconnectIntegration = (id: string) => {
    console.log("Nova: handleDisconnectIntegration called for:", id);
    haptics.medium();
    if (id === 'google-calendar') {
        fetch('/api/auth/google/logout', { credentials: 'include' }).catch(err => console.error("Nova: Logout error:", err));
    }
    dataActions.disconnectIntegration(id);
    showToast(`${id === 'mobile-device' ? 'Mobile device' : 'Service'} disconnected successfully.`, "success");
    
    // Voice feedback for disconnection
    const message = `${id === 'mobile-device' ? 'Mobile device' : 'The service'} has been disconnected as requested.`;
    playVoiceFeedback(message);
  };

  const handleToggleIntegration = (integration: Integration) => {
    console.log("Nova: handleToggleIntegration called for:", integration.id, "Connected:", integration.connected);
    haptics.medium();
    
    if (integration.connected) {
        handleDisconnectIntegration(integration.id);
        return;
    }
    
    if (integration.id === 'google-calendar') {
        console.log("Nova: Initiating Google Calendar connection flow...");
        handleGoogleConnect();
        return;
    }

    console.log("Nova: Opening connection modal for:", integration.id);
    setSelectedIntegration(integration);
    setIsConnectionModalOpen(true);
  };

  const handleGoogleConnect = async () => {
    console.log("Nova: handleGoogleConnect initiated");
    authLogger.info('GOOGLE_AUTH_INITIATED', 'User triggered Google Calendar / Workspace connection flow');

    // Open a blank window immediately to avoid popup blockers
    const authWindow = window.open('about:blank', 'google_auth', 'width=600,height=700');
    if (!authWindow) {
        console.error("Popup blocked! Please allow popups for this site.");
        authLogger.warn('GOOGLE_POPUP_BLOCKED', 'Popup window blocked by browser policy');
        showToast("Popup blocked! Please allow popups to connect your Google account.", "error");
        return;
    }

    authLogger.info('GOOGLE_POPUP_LAUNCHED', 'Opened blank popup window for Google OAuth handshake');
    
    const loadingHtml = `
        <div style="background: #0A0C10; color: white; font-family: sans-serif; display: flex; align-items: center; justify-content: center; height: 100vh; margin: 0;">
            <div style="text-align: center;">
                <div style="width: 40px; height: 40px; border: 3px solid #3b82f6; border-top-color: transparent; border-radius: 50%; animation: spin 1s linear infinite; margin: 0 auto 20px;"></div>
                <h2 style="color: #3b82f6; margin: 0; font-size: 20px;">Connecting to Google...</h2>
                <p style="color: #94a3b8; font-size: 14px; margin-top: 10px;">Please wait while we establish a secure link.</p>
                <style>
                    @keyframes spin { to { transform: rotate(360deg); } }
                </style>
            </div>
        </div>
    `;
    authWindow.document.write(loadingHtml);

    try {
        console.log("Nova: Fetching Google Auth URL...");
        authLogger.info('FETCH_OAUTH_URL', 'Requesting OAuth authorization URL from backend (/api/auth/google/url)...');
        
        const response = await fetch(`/api/auth/google/url`, {
            headers: {
                'X-User-Id': user?.id || '',
                'Accept': 'application/json'
            }
        });
        
        let data;
        let textResponse = "";
        try {
            textResponse = await response.text();
            
            if (!textResponse || textResponse.trim() === "") {
                const emptyErr = "Empty response received from /api/auth/google/url";
                authLogger.error('OAUTH_URL_EMPTY', emptyErr, { status: response.status });
                throw new Error(emptyErr);
            }
            
            try {
                data = JSON.parse(textResponse);
            } catch (jsonErr) {
                console.error("Nova: JSON Parse Error. Raw response:", textResponse);
                let snippet = textResponse.substring(0, 300).replace(/</g, '&lt;').replace(/>/g, '&gt;');
                data = { 
                    error: `The server sent a non-JSON response (Status ${response.status} ${response.statusText}). This often means a 404 or 500 error page was returned.`,
                    debug: snippet,
                    isHtml: textResponse.includes('<html') || textResponse.includes('<!DOCTYPE')
                };
                authLogger.error('OAUTH_URL_JSON_PARSE_ERROR', 'Server returned non-JSON response when fetching Google OAuth URL', {
                  status: response.status,
                  statusText: response.statusText,
                  rawSnippet: snippet
                });
            }
        } catch (e: any) {
            console.error("Nova: Fetch/Response error:", e);
            data = { error: `Failed to communicate with authentication server: ${e.message}` };
            authLogger.error('OAUTH_URL_FETCH_FAILED', `Fetch error: ${e.message}`, {
              errorName: e.name,
              errorMessage: e.message
            });
        }
        
        if (!response.ok || !data.url) {
            console.error("Nova: Google Auth URL fetch failed:", data);
            authLogger.error('GOOGLE_OAUTH_URL_FAILED', `Failed to generate Google OAuth URL: ${data.error || 'No URL returned'}`, {
              status: response.status,
              code: data.code,
              error: data.error,
              debug: data.debug
            });
            
            let errorMessage = data.error || 'We encountered an error while trying to connect to Google.';
            if (data.code === 'MISSING_OAUTH_CREDENTIALS') {
                errorMessage = "Google OAuth is not configured. Please add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET to your environment variables in the Settings menu.";
            }

            authWindow.document.body.innerHTML = `
                <div style="background: #0A0C10; color: white; font-family: sans-serif; display: flex; align-items: center; justify-content: center; height: 100vh; margin: 0; padding: 20px;">
                    <div style="text-align: center; max-width: 500px; background: #1A1D23; padding: 40px; border-radius: 24px; border: 1px solid #ef4444; box-shadow: 0 20px 50px rgba(0,0,0,0.5);">
                        <div style="background: #ef4444; width: 50px; height: 50px; border-radius: 15px; display: flex; align-items: center; justify-content: center; margin: 0 auto 20px;">
                            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
                        </div>
                        <h2 style="color: white; margin: 0 0 10px 0;">Connection Failed</h2>
                        <p style="color: #94a3b8; font-size: 14px; line-height: 1.6; margin-bottom: 25px;">
                            ${errorMessage}
                        </p>
                        ${data.debug ? `
                            <div style="margin-top: 20px; text-align: left;">
                                <p style="color: #64748b; font-size: 10px; font-weight: bold; text-transform: uppercase; margin-bottom: 5px;">Server Trace Snippet:</p>
                                <div style="background: #000; color: #4ade80; padding: 12px; border-radius: 12px; font-family: 'JetBrains Mono', monospace; font-size: 9px; line-height: 1.5; border: 1px solid #1e293b; overflow-x: auto; white-space: pre-wrap;">${data.debug}</div>
                                <p style="color: #475569; font-size: 9px; margin-top: 8px; font-style: italic;">Note: If you see "Not Found" or "SPA Fallback", the API route is missing or being intercepted.</p>
                            </div>
                        ` : ''}
                        <div style="display: flex; gap: 12px; justify-content: center;">
                            <button onclick="window.close()" style="background: #3b82f6; color: white; border: none; padding: 12px 24px; border-radius: 12px; font-weight: bold; cursor: pointer; transition: all 0.2s;">Close Window</button>
                            <button onclick="window.location.reload()" style="background: transparent; color: #94a3b8; border: 1px solid #334155; padding: 12px 24px; border-radius: 12px; font-weight: bold; cursor: pointer; transition: all 0.2s;">Try Again</button>
                        </div>
                    </div>
                </div>
            `;
            return;
        }
        
        console.log("Nova: Redirecting popup to:", data.url);
        authLogger.success('GOOGLE_OAUTH_URL_GENERATED', 'Successfully generated Google OAuth URL. Redirecting popup...', {
          targetUrl: data.url
        });
        authWindow.location.href = data.url;
    } catch (error: any) {
        console.error("Nova: Critical error in handleGoogleConnect:", error);
        authLogger.error('GOOGLE_CONNECT_CRITICAL_ERROR', `Critical exception in handleGoogleConnect: ${error.message}`, {
          errorName: error.name,
          errorMessage: error.message,
          stack: error.stack
        });
        if (authWindow && !authWindow.closed) {
            authWindow.document.body.innerHTML = `
                <div style="background: #0A0C10; color: white; font-family: sans-serif; display: flex; align-items: center; justify-content: center; height: 100vh; margin: 0; padding: 20px;">
                    <div style="text-align: center; max-width: 450px; background: #1A1D23; padding: 40px; border-radius: 24px; border: 1px solid #ef4444;">
                        <h2 style="color: #ef4444; margin: 0 0 10px 0;">System Error</h2>
                        <p style="color: #94a3b8; font-size: 14px;">${error.message || 'An unexpected error occurred.'}</p>
                        <button onclick="window.close()" style="background: #3b82f6; color: white; border: none; padding: 12px 24px; border-radius: 10px; font-weight: bold; cursor: pointer; margin-top: 20px;">Close Window</button>
                    </div>
                </div>
            `;
        }
    }
  };

  const handleConfirmConnection = () => {
    haptics.success();
    if (selectedIntegration) {
      if (selectedIntegration.id === 'mobile-device') {
          setIsDeviceSyncModalOpen(true);
          return;
      }
      dataActions.toggleIntegration(selectedIntegration.id);
    }
    setIsConnectionModalOpen(false);
    setSelectedIntegration(null);
  };

  const handleConfirmDeviceSync = () => {
    haptics.success();
    dataActions.toggleDeviceSync();
    setIsDeviceSyncModalOpen(false);
    setIsConnectionModalOpen(false);
    setSelectedIntegration(null);
  };

  const handlePaymentSuccess = () => { 
    haptics.success();
    setIsPaymentModalOpen(false); 
    dataActions.togglePremium(); 
  };
  
  const handlePersonaChange = (persona: AssistantPersona) => {
    haptics.medium();
    handleSuggestionHover(null); 
    dataActions.setAssistantPersona(persona);
    if (persona === 'Odogwu') {
      setIsOdogwuRevealActive(true);
    }
  };
  
  const handleSignOut = () => { haptics.light(); signOut(); setIsGuestMode(false); };

  const handleSignOutAll = () => {
      haptics.medium();
      dataActions.signOutAll();
  };
  
  const handleToggleTask = (id: number) => {
      const task = data.tasks.find(t => t.id === id);
      if (task && !task.completed) {
          haptics.success();
          assistantRef.current?.triggerCelebration(task.text);
      } else {
          haptics.light();
      }
      dataActions.toggleTask(id);
  };

  const handleTriggerContest = () => {
      haptics.medium();
      setIsContestModalOpen(true);
  };

  useEffect(() => {
    const handleOpenShowcase = () => setIsFeatureShowcaseOpen(true);
    window.addEventListener('open-feature-showcase', handleOpenShowcase);
    return () => window.removeEventListener('open-feature-showcase', handleOpenShowcase);
  }, []);

  const handleRevealComplete = () => {
      setIsOdogwuRevealActive(false);
  };
  
  const getMoodBackgroundClass = () => {
      switch(data.userProfile.mood) {
          case 'energetic': return 'bg-gradient-to-br from-orange-900/20 to-slate-900';
          case 'balanced': return 'bg-gradient-to-br from-blue-900/20 to-slate-900';
          case 'tired': return 'bg-gradient-to-br from-indigo-900/20 to-slate-900';
          case 'stressed': return 'bg-gradient-to-br from-red-900/20 to-slate-900';
          default: return '';
      }
  };

  const personalCategoryIcon = userAvatar ? (
      <img src={userAvatar} alt="Profile" className="w-7 h-7 rounded-full object-cover border-2 border-blue-400 shadow-md"/>
  ) : ( <UserIcon /> );

  // Resilient loading check: show loader only if loading is active and forceLoad timeout hasn't hit
  const shouldShowLoading = (loading || !isLoaded) && !forceLoad && (!user ? !isGuestMode : true);
  if (shouldShowLoading) return <LoadingScreen />;

  if (!user && !isGuestMode) {
    return (
      <>
        <MobileHelper />
        <LoginScreen onContinueAsGuest={() => { haptics.light(); setIsGuestMode(true); }} registeredBiometricType={data.registeredBiometricType} onRegisterBiometric={dataActions.registerBiometric}/>
      </>
    );
  }
  
  if (data.isFirstLaunch) {
    return (
      <>
        <MobileHelper />
        <WelcomeScreen onDismiss={dataActions.completeFirstLaunch} onSignIn={signIn} user={user} />
      </>
    );
  }

  return (
    <>
      <MobileHelper />
      <div className={`text-white min-h-screen transition-colors duration-700 ${getMoodBackgroundClass()} pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:pb-8 relative overflow-hidden`}>
        {/* Global periodic shine effect occurring every 6 minutes as requested */}
        <div className="absolute inset-x-0 top-0 h-full pointer-events-none z-[70] overflow-hidden">
            <div className="absolute inset-y-0 w-[30vw] bg-gradient-to-r from-transparent via-blue-400/10 to-transparent skew-x-[-15deg] animate-periodic-shine" />
        </div>
        {isOffline && (
          <div className="bg-red-600 text-white text-[10px] font-black uppercase tracking-[0.3em] py-1 text-center sticky top-[env(safe-area-inset-top)] z-[100] animate-pulse">
            Offline Mode • Limited Functionality
          </div>
        )}
        <Header user={user} onSignIn={signIn} onSignOut={handleSignOut} isPremium={data.isPremium} onUpgradeClick={() => { haptics.light(); setIsUpgradeModalOpen(true); }} onShareClick={() => { haptics.light(); setIsDailyStoryModalOpen(true); }} onSettingsClick={() => { haptics.light(); setIsSettingsModalOpen(true); }} onBriefingClick={() => { haptics.light(); setIsBriefingModalOpen(true); }} isLogoSpinning={isLogoSpinning} isGuest={isGuestMode}/>
        <main className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-8 xl:col-span-9 space-y-6 lg:order-2">
              <AssistantWidget
                ref={assistantRef}
                onAddTask={(task) => { haptics.success(); dataActions.addTask(task); updateWidget('To-Do List'); }}
                onAddEvent={(event) => { haptics.success(); dataActions.addCalendarEvent(event); updateWidget('Schedule'); updateWidget('Weekly Itinerary'); }}
                onAddBill={(name, amount, due) => { haptics.success(); dataActions.addBill(name, amount, due); updateWidget('Financial Snapshot'); }}
                onAddCall={(name, time) => { haptics.success(); dataActions.addScheduledCall(name, time); updateWidget('Scheduled Calls'); }}
                persona={data.assistantPersona}
                setPersona={handlePersonaChange}
                isDeviceSynced={data.isDeviceSynced}
                userProfile={data.userProfile}
                onUpdateProfile={dataActions.updateUserProfile}
                syncedContacts={data.syncedContacts}
                role={role}
              />
              <CategoryWidget title="Productivity" icon={<BriefcaseIcon />} totalUpdateCount={getCategoryUpdateCount('Productivity')} onExpand={() => clearCategoryUpdates('Productivity')}>
                <TasksWidget tasks={data.tasks} onToggleTask={handleToggleTask} onAddTask={(task) => { haptics.success(); dataActions.addTask(task); updateWidget('To-Do List'); }} onUpdateTask={dataActions.updateTask} updateCount={widgetUpdateCounts['To-Do List'] || 0} onExpand={() => clearWidgetUpdate('To-Do List')}/>
                <CalendarWidget events={data.calendarEvents} onAddEvent={(event) => { haptics.success(); dataActions.addCalendarEvent(event); updateWidget('Schedule'); }} onUpdateEvent={dataActions.updateCalendarEvent} updateCount={widgetUpdateCounts['Schedule'] || 0} onExpand={() => clearWidgetUpdate('Schedule')}/>
                <ItineraryWidget events={data.calendarEvents} onAddEvent={(event) => { haptics.success(); dataActions.addCalendarEvent(event); updateWidget('Weekly Itinerary'); }} onUpdateEvent={dataActions.updateCalendarEvent} onDeleteEvent={dataActions.deleteCalendarEvent} updateCount={widgetUpdateCounts['Weekly Itinerary'] || 0} onExpand={() => clearWidgetUpdate('Weekly Itinerary')}/>
                <FocusWidget session={data.focusSession} onStartClick={() => { haptics.light(); setIsFocusModalOpen(true); }} onStopClick={() => { haptics.heavy(); dataActions.stopFocusSession(); }}/>
                <AccountabilityWidget members={data.circleMembers} challenges={data.challenges} tasks={data.tasks} healthData={data.healthData} onAddChallenge={dataActions.addChallenge} userName={data.userProfile.name} userTimeSaved={data.timeSaved}/>
                <ScheduledCallsWidget calls={data.scheduledCalls} onAddCall={(name, time) => { haptics.success(); dataActions.addScheduledCall(name, time); updateWidget('Scheduled Calls'); }} onUpdateCall={dataActions.updateScheduledCall} onDeleteCall={dataActions.deleteScheduledCall} updateCount={widgetUpdateCounts['Scheduled Calls'] || 0} onExpand={() => clearWidgetUpdate('Scheduled Calls')}/>
              </CategoryWidget>
            </div>
            <div className="lg:col-span-4 xl:col-span-3 space-y-6 lg:order-1">
              <CategoryWidget title="Personal" icon={personalCategoryIcon} totalUpdateCount={getCategoryUpdateCount('Personal')} onExpand={() => clearCategoryUpdates('Personal')}>
                 <NovaFeaturesWidget onOpenShowcase={() => { haptics.medium(); setIsFeatureShowcaseOpen(true); }} />
                 {suggestions.length > 0 && <SuggestionsWidget suggestions={suggestions} onSuggestionHover={handleSuggestionHover}/>}
                 <VibeCheckWidget currentMood={data.userProfile.mood} onSetMood={(m) => { haptics.medium(); dataActions.setMood(m); }}/>
                 <TimeSavedWidget timeSavedInMinutes={data.timeSaved} />
                 <KeyDatesWidget keyDates={data.keyDates} syncedContacts={data.syncedContacts} onAddKeyDate={(date) => { haptics.success(); dataActions.addKeyDate(date); updateWidget('Key Dates'); }}/>
                 <PhraseOfTheDayWidget dailyPhrase={data.dailyPhrase} teamScores={data.teamScores} onNewPhrase={() => { haptics.light(); dataActions.generateNewDailyPhrase(); }} onVote={(t) => { haptics.success(); dataActions.voteForTeam(t); }} isGenerating={data.isGeneratingPhrase}/>
                <HealthWidget data={data.healthData} connections={data.healthConnections} onToggleConnection={dataActions.toggleHealthConnection} syncStatus={data.healthSyncStatus} isGuest={!user}/>
                <WisdomWidget wisdomState={data.wisdomState} onTrackUsage={dataActions.trackWisdomUsage} isPremium={data.isPremium} onUpgradeClick={() => { haptics.light(); setIsUpgradeModalOpen(true); }} />
                <HighlightsWidget highlights={data.highlights} />
                <MilestonesWidget badges={data.badges} />
              </CategoryWidget>
               <CategoryWidget title="Essentials" icon={<GridIcon />} totalUpdateCount={getCategoryUpdateCount('Essentials')} onExpand={() => clearCategoryUpdates('Essentials')}>
                 <FinanceWidget data={data.financeData} currency={data.currency} availableCurrencies={data.availableCurrencies} onCurrencyChange={(c) => { haptics.light(); dataActions.setCurrency(c); }} onAddBill={(name, amount, due) => { haptics.success(); dataActions.addBill(name, amount, due); updateWidget('Financial Snapshot'); }} onUpdateBill={dataActions.updateBill} onDeleteBill={dataActions.deleteBill} onOpenAddCurrencyModal={() => { haptics.light(); setIsAddCurrencyModalOpen(true); }} updateCount={widgetUpdateCounts['Financial Snapshot'] || 0} onExpand={() => clearWidgetUpdate('Financial Snapshot')}/>
                <WeatherWidget weatherData={data.weather} />
                <SecurityWidget loginHistory={data.loginHistory} onSignOutAll={handleSignOutAll} onOpenSettings={() => { haptics.light(); setIsSettingsModalOpen(true); }} isGuest={!user}/>
                <DataPrivacyWidget settings={data.dataSettings} onToggleLocalProcessing={() => { haptics.medium(); dataActions.toggleLocalProcessing(); }}/>
                <IntegrationsWidget 
                  integrations={data.integrations} 
                  onConnectClick={handleToggleIntegration} 
                  onDisconnectClick={handleDisconnectIntegration}
                  onAddIntegration={(n) => { haptics.success(); dataActions.addIntegration(n); }} 
                  onUpdateIntegrationName={dataActions.updateIntegrationName} 
                  onSyncCalendar={handleSyncCalendar} 
                  onSyncContacts={handleSyncContacts} 
                  calendarSyncStatus={data.calendarSyncStatus} 
                  contactsSyncStatus={data.contactsSyncStatus}
                  isDeviceSynced={data.isDeviceSynced} 
                  isPremium={data.isPremium}
                />
              </CategoryWidget>
            </div>
          </div>
        </main>
        
        {!data.isPremium && (
            <div className="fixed bottom-[calc(2rem+env(safe-area-inset-bottom))] left-8 z-[60] group">
              <button 
                  onClick={handleTriggerContest}
                  className="relative flex items-center bg-gradient-to-b from-slate-800/60 to-slate-900/90 backdrop-blur-xl border border-white/10 text-white p-2.5 rounded-2xl shadow-[0_8px_25px_rgba(0,0,0,0.5),inset_0_1px_1px_rgba(255,255,255,0.1)] transition-all duration-500 ease-out overflow-hidden hover:border-blue-400/40 hover:shadow-blue-500/20 active:scale-90 group"
              >
                  <div className="absolute inset-0 bg-gradient-to-r from-transparent via-blue-400/10 to-transparent -translate-x-[100%] animate-periodic-shine" style={{ animationDuration: '4s' }} />
                  <TrophyIcon className="h-5 w-5 text-blue-300 group-hover:scale-110 transition-transform duration-300" />
                  <div className="absolute -top-0.5 -right-0.5 w-2 h-2 bg-cyan-400 rounded-full shadow-[0_0_8px_#22d3ee] animate-pulse" />
              </button>
            </div>
        )}
      </div>
      <MorningBriefingModal isOpen={isBriefingModalOpen} onClose={() => setIsBriefingModalOpen(false)} weather={data.weather.current} tasks={data.tasks} events={data.calendarEvents} persona={data.assistantPersona} userName={userName || 'Guest'}/>
      <AddCurrencyModal isOpen={isAddCurrencyModalOpen} onClose={() => setIsAddCurrencyModalOpen(false)} onAdd={dataActions.addCurrency}/>
      <UpgradeModal isOpen={isUpgradeModalOpen} onClose={() => setIsUpgradeModalOpen(false)} onProceedToPayment={() => { haptics.medium(); setIsUpgradeModalOpen(false); setIsPaymentModalOpen(true); }} />
      <PaymentModal 
        isOpen={isPaymentModalOpen} 
        onClose={() => setIsPaymentModalOpen(false)} 
        onPaymentSuccess={handlePaymentSuccess} 
        userEmail={user?.email}
        userName={userName}
        userId={user?.id}
      />
      <ConnectionModal isOpen={isConnectionModalOpen} onClose={() => setIsConnectionModalOpen(false)} onConfirm={handleConfirmConnection} integration={selectedIntegration}/>
      <DailyStoryModal isOpen={isDailyStoryModalOpen} onClose={() => setIsDailyStoryModalOpen(false)} tasks={data.tasks} events={data.calendarEvents} healthData={data.healthData} onShare={() => { haptics.success(); dataActions.trackShare(); }}/>
       <SettingsModal 
         isOpen={isSettingsModalOpen} 
         onClose={() => setIsSettingsModalOpen(false)} 
         userProfile={data.userProfile} 
         updateUserProfile={dataActions.updateUserProfile} 
         userPin={data.userPin} 
         onSetPin={dataActions.setUserPin} 
         syncedContacts={data.syncedContacts} 
         onSyncContacts={dataActions.syncContacts} 
         isDeviceSynced={data.isDeviceSynced}
         onToggleDeviceSync={() => { haptics.medium(); setIsDeviceSyncModalOpen(true); }}
         onToggleSocialConnection={dataActions.toggleSocialConnection} 
         photoURL={userAvatar ?? null} 
         isGuest={!user} 
         onOpenLegal={(type) => setLegalModalState({ isOpen: true, type })}
         onTriggerTour={() => { setIsSettingsModalOpen(false); setIsTourOpen(true); }}
         onTogglePremium={dataActions.togglePremium}
         onSignOut={handleSignOut}
         isPremium={data.isPremium}
         premiumExpiry={data.premiumExpiry}
         role={role}
         registeredBiometricType={data.registeredBiometricType}
         onRegisterBiometric={dataActions.registerBiometric}
       />
       <SecurityModal isOpen={isSecurityModalOpen} onClose={() => setIsSecurityModalOpen(false)} onSuccess={handleSecuritySuccess} userPin={data.userPin}/>
      <FocusModal isOpen={isFocusModalOpen} onClose={() => setIsFocusModalOpen(false)} onStartSession={(config) => { haptics.success(); dataActions.startFocusSession(config); setIsFocusModalOpen(false); }} tasks={data.tasks}/>
       <AppleHealthConnectModal isOpen={data.isAppleHealthModalOpen} onClose={dataActions.closeAppleHealthModal} onConfirm={(p) => { haptics.success(); dataActions.confirmAppleHealthConnection(p); }}/>
      {data.focusSession.isActive && (
        <FocusSessionOverlay session={data.focusSession} tasks={data.tasks} onStop={() => { haptics.heavy(); dataActions.stopFocusSession(); }} onTogglePause={() => { haptics.medium(); dataActions.togglePauseFocusSession(); }}/>
      )}
      <ReminderHandler tasks={data.tasks} events={data.calendarEvents} persona={data.assistantPersona} />
      <LegalModal isOpen={legalModalState.isOpen} onClose={() => setLegalModalState(prev => ({...prev, isOpen: false}))} type={legalModalState.type} />
      <ContestModal isOpen={isContestModalOpen} onClose={() => setIsContestModalOpen(false)} contestState={data.contestState} onShare={() => { haptics.success(); dataActions.trackShare(); }} />
      <BirthdayModal 
        isOpen={isBirthdayModalOpen} 
        onClose={() => setIsBirthdayModalOpen(false)} 
        title={birthdayTitle} 
        persona={data.assistantPersona || 'Nova'} 
      />
      <DeviceSyncModal isOpen={isDeviceSyncModalOpen} onClose={() => setIsDeviceSyncModalOpen(false)} onConfirm={handleConfirmDeviceSync} />
      <AuthDiagnosticsModal isOpen={isDiagnosticsOpen} onClose={() => setIsDiagnosticsOpen(false)} />
      <GuidedTour isOpen={isTourOpen} onClose={handleCloseTour} />
      {isOdogwuRevealActive && <OdogwuReveal onComplete={handleRevealComplete} />}
      <AnimatePresence>
        {isFeatureShowcaseOpen && (
          <FeatureShowcase onClose={() => setIsFeatureShowcaseOpen(false)} />
        )}
      </AnimatePresence>
    </>
  );
};

export default App;