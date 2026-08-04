
console.log("Nova Engine: LoginScreen.tsx module loading...");
import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../hooks/useAuth.tsx';
import { getEnv, saveSupabaseCredentials } from '../firebaseConfig';
import { GoogleIcon, ShieldIcon, LogoIcon, FingerprintIcon, LockIcon } from './icons/Icons';
import { NovaSpinner } from './NovaSpinner';
import { BiometricLoginModal } from './BiometricLoginModal';
import { AuthDiagnosticsModal } from './AuthDiagnosticsModal';
import { ScanType } from '../types';

interface LoginScreenProps {
    onContinueAsGuest: () => void;
    registeredBiometricType: ScanType | null;
    onRegisterBiometric: (type: ScanType) => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({ onContinueAsGuest, registeredBiometricType, onRegisterBiometric }) => {
    console.log("Nova Engine: LoginScreen Rendering...");
    const { user, signIn, error, isConfigured } = useAuth();
    const [isBiometricModalOpen, setIsBiometricModalOpen] = useState(false);
    const [isDiagnosticsOpen, setIsDiagnosticsOpen] = useState(false);
    const [isSigningIn, setIsSigningIn] = useState(false);
    
    const [supabaseUrlInput, setSupabaseUrlInput] = useState(getEnv('VITE_SUPABASE_URL') || '');
    const [supabaseKeyInput, setSupabaseKeyInput] = useState(getEnv('VITE_SUPABASE_ANON_KEY') || '');
    const [isSavingKeys, setIsSavingKeys] = useState(false);
    const [configError, setConfigError] = useState<string | null>(null);

    useEffect(() => {
        console.log("Nova Login: Screen mounted. Configured:", isConfigured);
    }, [isConfigured]);

    const handleSaveKeys = async () => {
        if (!supabaseUrlInput || !supabaseKeyInput) {
            setConfigError("Please fill in both Supabase URL and Anon Key.");
            return;
        }
        setIsSavingKeys(true);
        setConfigError(null);
        try {
            const ok = await saveSupabaseCredentials(supabaseUrlInput, supabaseKeyInput);
            if (ok) {
                window.location.reload();
            } else {
                setConfigError("Could not connect with those credentials. Please verify your Supabase URL (e.g. https://xxx.supabase.co) and Anon Key.");
            }
        } catch (e: any) {
            setConfigError(e.message || "Failed to save Supabase credentials.");
        } finally {
            setIsSavingKeys(false);
        }
    };

    const handleGoogleSignIn = async () => {
        console.log("Nova Login: Initiating Google Sign-In...");
        setIsSigningIn(true);
        try {
            await signIn();
        } catch (err) {
            console.error("Nova Login: Sign-In failed:", err);
            setIsSigningIn(false);
        }
        // No automatic timeout reset here - we want to stay in signing in state 
        // until the popup notifies us or the user closes it/errors out.
    };

    return (
        <>
            <div className="fixed inset-0 bg-slate-950 flex flex-col items-center justify-center text-white z-50 overflow-hidden">
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_-20%,_#1e3a8a_0%,_#020617_80%)]" />
                
                <motion.div 
                    initial={{ opacity: 0, y: 30, scale: 0.9 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    className="relative z-10 flex flex-col items-center justify-center text-center p-10 backdrop-blur-[40px] bg-slate-900/40 border border-white/10 rounded-[3.5rem] w-full max-w-[360px] shadow-[0_50px_100px_-20px_rgba(0,0,0,0.8),inset_0_1px_1px_rgba(255,255,255,0.1)]"
                >
                    <div className="absolute -top-12 left-1/2 -translate-x-1/2 w-24 h-24 bg-blue-600/20 rounded-full blur-3xl animate-pulse" />
                    
                    <div className="relative mb-10">
                        <NovaSpinner />
                    </div>
                    
                    <h1 className="text-4xl font-black tracking-tight text-white mb-3">Welcome</h1>
                    <p className="text-slate-400 text-sm mb-10 font-medium">Authentication Required</p>

                    {!isConfigured && (
                        <div className="mb-8 p-4 bg-amber-500/5 border border-amber-500/20 rounded-2xl text-[10px] text-amber-200/70 font-mono text-left w-full">
                            <p className="mb-1 text-amber-400 font-black uppercase tracking-widest text-[9px]">Debug Info:</p>
                            <p>VITE_SUPABASE_URL: {getEnv('VITE_SUPABASE_URL') ? 'FOUND (starts with ' + getEnv('VITE_SUPABASE_URL').substring(0, 10) + '...)' : 'MISSING'}</p>
                            <p>VITE_SUPABASE_ANON_KEY: {getEnv('VITE_SUPABASE_ANON_KEY') ? 'FOUND' : 'MISSING'}</p>
                            <p className="mt-2 text-[8px] opacity-50 italic">Check Settings menu for these keys.</p>
                        </div>
                    )}

                    {error && (
                        <div className="mb-6 p-4 glass-card border-red-500/30 text-red-300 rounded-2xl text-xs w-full text-left">
                            <p className="font-black uppercase mb-1 tracking-widest text-center">Authentication Error</p>
                            <p className="text-center mb-3 opacity-80">{error}</p>
                            
                            <div className="mt-3 pt-3 border-t border-red-500/20 space-y-3">
                                <p className="text-[10px] font-bold text-red-400">💡 Troubleshooting 403 Forbidden:</p>
                                
                                <div className="space-y-3">
                                    <div className="bg-red-500/20 p-3 rounded-lg border border-red-500/30">
                                        <p className="text-[10px] text-red-400 uppercase font-black tracking-tighter mb-1">#1 MOST LIKELY FIX: USER TYPE</p>
                                        <p className="text-[10px] leading-relaxed text-red-100">
                                            In Google Cloud Console, go to <strong>OAuth consent screen</strong>. 
                                            <br/>Look at <strong>User Type</strong>. If it says <strong>"Internal"</strong>, your @gmail.com account will be BLOCKED with a 403 error.
                                            <br/><span className="font-bold text-white">It MUST be set to "External".</span>
                                        </p>
                                    </div>

                                    <div className="bg-blue-500/10 p-3 rounded-lg border border-blue-500/20">
                                        <p className="text-[10px] text-blue-400 uppercase font-black tracking-tighter mb-1">#2: CLIENT ID TYPE</p>
                                        <p className="text-[10px] leading-relaxed text-blue-100">
                                            When creating your credentials, you <strong>MUST</strong> select <strong>"Web Application"</strong> as the Application Type. 
                                            <br/>If you chose "Android", "iOS", or "Desktop", it will fail.
                                        </p>
                                    </div>

                                    <div className="bg-orange-500/10 p-3 rounded-lg border border-orange-500/20">
                                        <p className="text-[10px] text-orange-400 uppercase font-black tracking-tighter mb-1">#3: INCOGNITO / EXTENSIONS</p>
                                        <p className="text-[10px] leading-relaxed text-orange-100">
                                            Try signing in using an <strong>Incognito/Private window</strong>. Some browser extensions or multiple logged-in Google accounts can cause this specific 403 error.
                                        </p>
                                    </div>

                                    <div className="bg-emerald-500/10 p-3 rounded-lg border border-emerald-500/20">
                                        <p className="text-[10px] text-emerald-400 uppercase font-black tracking-tighter mb-1">#4: SUPABASE REDIRECT URI</p>
                                        <p className="text-[10px] leading-relaxed text-emerald-100">
                                            In Supabase Dashboard, go to <strong>Authentication → URL Configuration</strong>. 
                                            <br/>Add this to <strong>Redirect URIs</strong>:
                                            <br/><code className="select-all bg-black/40 px-1 rounded">{window.location.origin}/auth/supabase/callback</code>
                                        </p>
                                    </div>

                                    <div className="space-y-2 pt-2">
                                        <p className="text-[9px] text-slate-400 uppercase font-black tracking-tighter">5. Authorized Redirect URIs (Google Cloud)</p>
                                        <p className="text-[9px] leading-relaxed">Add BOTH to your Google Client ID settings:</p>
                                        <div className="bg-black/40 p-2 rounded border border-white/5 font-mono text-[8px] break-all space-y-2">
                                            <div>
                                                <p className="text-blue-400 mb-1">A. For Main Login (Supabase):</p>
                                                <code className="select-all block bg-black/60 p-1.5 rounded border border-blue-500/20">{window.location.origin}/auth/supabase/callback</code>
                                            </div>
                                            <div className="pt-1 border-t border-white/5">
                                                <p className="text-emerald-400 mb-1">B. For App (Calendar Sync):</p>
                                                <code className="select-all block bg-black/60 p-1.5 rounded border border-emerald-500/20">{window.location.origin}/auth/google/callback</code>
                                            </div>
                                        </div>
                                        <p className="text-[8px] text-slate-500 italic mt-1">Copy these exactly into the "Authorized redirect URIs" field in your Google Cloud Console.</p>
                                    </div>
                                    
                                    <div className="pt-2">
                                        <a 
                                            href="/api/auth/google/config" 
                                            target="_blank" 
                                            className="text-[9px] text-blue-400 hover:text-blue-300 underline flex items-center gap-1"
                                        >
                                            <span className="w-1 h-1 bg-blue-400 rounded-full"></span>
                                            View Server Diagnostic Data (Check if Client ID is loaded)
                                        </a>
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <p className="text-[9px] text-slate-400 uppercase font-black tracking-tighter">3. Supabase Dashboard Configuration</p>
                                    <p className="text-[9px] leading-relaxed">
                                        Go to <strong>Authentication → Providers → Google</strong>. 
                                        <br/>• Is it <strong>Enabled</strong>?
                                        <br/>• Are the <strong>Client ID</strong> and <strong>Secret</strong> pasted correctly?
                                    </p>
                                </div>
                            </div>
                        </div>
                    )}

                    <div className="space-y-4 w-full">
                        <motion.button 
                            id="google-login"
                            onClick={handleGoogleSignIn}
                            disabled={isSigningIn}
                            whileHover={{ scale: 1.02 }}
                            whileTap={{ scale: 0.98 }}
                            className="w-full flex items-center justify-center space-x-3 bg-white text-slate-900 font-black text-sm py-4 rounded-2xl transition-all duration-300 shadow-2xl disabled:opacity-70 disabled:cursor-not-allowed relative overflow-hidden"
                        >
                            <AnimatePresence mode="wait">
                                {isSigningIn ? (
                                    <motion.div
                                        key="loading"
                                        initial={{ opacity: 0, y: 10 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        exit={{ opacity: 0, y: -10 }}
                                        className="flex flex-col items-center space-y-2"
                                    >
                                        <div className="flex items-center space-x-2">
                                            <div className="w-4 h-4 border-2 border-slate-900 border-t-transparent rounded-full animate-spin" />
                                            <span>SIGNING IN...</span>
                                        </div>
                                        <span className="text-[8px] opacity-50 font-normal">Check the popup window</span>
                                    </motion.div>
                                ) : (
                                    <motion.div
                                        key="normal"
                                        initial={{ opacity: 0, y: 10 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        exit={{ opacity: 0, y: -10 }}
                                        className="flex items-center space-x-3"
                                    >
                                        <GoogleIcon className="h-5 w-5" />
                                        <span>SIGN IN WITH GOOGLE</span>
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </motion.button>
                        
                        {!isConfigured && (
                            <div className="mt-4 p-4 bg-amber-500/10 border border-amber-500/30 rounded-2xl text-left space-y-3">
                                <div>
                                    <p className="text-[10px] text-amber-400 font-black uppercase tracking-widest mb-1">
                                        Supabase Connection Required
                                    </p>
                                    <p className="text-[9px] text-slate-300 leading-relaxed">
                                        Your Supabase project is active, but the app needs your <strong>Project URL</strong> and <strong>Anon Key</strong> to establish the connection.
                                    </p>
                                </div>

                                <div className="space-y-2 pt-2 border-t border-amber-500/20">
                                    <div>
                                        <label className="text-[9px] font-bold text-amber-200/80 block mb-1">Supabase URL</label>
                                        <input 
                                            type="text"
                                            value={supabaseUrlInput}
                                            onChange={(e) => setSupabaseUrlInput(e.target.value)}
                                            placeholder="https://your-project.supabase.co"
                                            className="w-full bg-slate-900/90 border border-slate-700 rounded-lg p-2 text-[10px] font-mono text-white focus:outline-none focus:border-amber-400"
                                        />
                                    </div>
                                    <div>
                                        <label className="text-[9px] font-bold text-amber-200/80 block mb-1">Supabase Anon Key</label>
                                        <input 
                                            type="password"
                                            value={supabaseKeyInput}
                                            onChange={(e) => setSupabaseKeyInput(e.target.value)}
                                            placeholder="eyJhbGciOiJIUzI1NiIsIn..."
                                            className="w-full bg-slate-900/90 border border-slate-700 rounded-lg p-2 text-[10px] font-mono text-white focus:outline-none focus:border-amber-400"
                                        />
                                    </div>
                                    {configError && (
                                        <p className="text-[9px] text-red-400 font-bold">{configError}</p>
                                    )}
                                    <button
                                        onClick={handleSaveKeys}
                                        disabled={isSavingKeys}
                                        className="w-full mt-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-[10px] uppercase tracking-wider py-2.5 rounded-xl transition-all disabled:opacity-50"
                                    >
                                        {isSavingKeys ? 'CONNECTING...' : 'SAVE & CONNECT SUPABASE'}
                                    </button>
                                    <p className="text-[8px] text-slate-400 italic text-center mt-1">
                                        Get these from Supabase Dashboard → Project Settings → API
                                    </p>
                                </div>
                            </div>
                        )}
                        
                        <motion.button
                            onClick={() => setIsBiometricModalOpen(true)}
                            whileHover={{ scale: 1.02 }}
                            whileTap={{ scale: 0.98 }}
                            className={`w-full flex items-center justify-center space-x-3 font-black text-[10px] py-3 rounded-2xl border transition-all ${
                                registeredBiometricType 
                                    ? 'text-blue-400 border-blue-500/30 bg-blue-500/5' 
                                    : 'text-slate-500 hover:text-slate-300 border-white/5'
                            }`}
                        >
                           <FingerprintIcon className={`h-4 w-4 ${registeredBiometricType ? 'animate-pulse' : ''}`} />
                           <span>{registeredBiometricType ? 'BIOMETRIC SECURE LOGIN' : 'SETUP BIOMETRIC LOGIN'}</span>
                        </motion.button>
                        
                        <motion.button 
                            onClick={onContinueAsGuest}
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                            className="w-full text-slate-500 hover:text-slate-300 font-black text-[11px] uppercase tracking-[0.2em] pt-4 transition-colors"
                        >
                            Enter Dashboard (Guest Mode)
                        </motion.button>

                        <button 
                            onClick={() => setIsDiagnosticsOpen(true)}
                            className="w-full text-blue-400/70 hover:text-blue-300 font-mono text-[9px] uppercase tracking-widest pt-2 flex items-center justify-center gap-1 hover:underline"
                        >
                            <span>🔍 View Handshake Diagnostic Logs</span>
                        </button>
                    </div>

                    <div className="mt-12 flex flex-col items-center space-y-4">
                        <div className="flex items-center space-x-4 text-[10px] font-black uppercase tracking-widest text-slate-500">
                            <a href="/privacy.html" target="_blank" rel="noopener noreferrer" className="hover:text-blue-400 transition-colors">Privacy Policy</a>
                            <span className="w-1 h-1 bg-slate-700 rounded-full"></span>
                            <a href="/terms.html" target="_blank" rel="noopener noreferrer" className="hover:text-blue-400 transition-colors">Terms of Service</a>
                        </div>
                        
                        <div className="flex flex-col items-center space-y-2 opacity-30 pointer-events-none">
                            <div className="flex items-center space-x-2 text-[9px] font-black uppercase tracking-widest text-slate-400">
                                <ShieldIcon className="h-3 w-3 text-green-400" />
                                <span>End-to-End Encryption</span>
                            </div>
                            <div className="flex items-center space-x-2 text-[9px] font-black uppercase tracking-widest text-slate-400">
                                <LockIcon className="h-3 w-3 text-blue-400" />
                                <span>Vault Security Protocol</span>
                            </div>
                        </div>
                    </div>
                </motion.div>
                
                {/* Background Particle Effects */}
                <div className="absolute inset-0 pointer-events-none overflow-hidden opacity-20">
                    <div className="absolute top-1/4 left-1/4 w-1 h-1 bg-white rounded-full animate-ping" />
                    <div className="absolute top-3/4 right-1/4 w-1 h-1 bg-white rounded-full animate-ping" style={{ animationDelay: '1.5s' }} />
                </div>

                {/* Discreet Supabase Status - Bottom Left */}
                <div className="absolute bottom-6 left-6 flex items-center space-x-2 opacity-40 hover:opacity-100 transition-opacity">
                    <div className={`w-1.5 h-1.5 rounded-full ${isConfigured ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                    <span className="text-[7px] font-black uppercase tracking-[0.2em] text-slate-500">
                        {isConfigured ? 'Supabase Connected' : 'Supabase Required'}
                    </span>
                </div>
            </div>
            
            <BiometricLoginModal 
                isOpen={isBiometricModalOpen}
                onClose={() => setIsBiometricModalOpen(false)}
                onSuccess={onContinueAsGuest}
                userPhotoUrl={user?.user_metadata?.avatar_url || user?.user_metadata?.picture}
                registeredBiometricType={registeredBiometricType}
                onRegister={onRegisterBiometric}
            />

            <AuthDiagnosticsModal
                isOpen={isDiagnosticsOpen}
                onClose={() => setIsDiagnosticsOpen(false)}
            />
        </>
    );
};
