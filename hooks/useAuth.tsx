import React, { createContext, useContext, useMemo, ReactNode, useState, useEffect } from 'react';
import { supabase, isSupabaseConfigured, onSupabaseInit, isSupabaseInitialized } from '../firebaseConfig';
import { authLogger } from '../services/authLogger';

interface AuthContextType {
  user: any;
  session: any;
  profile: any;
  role: 'super_admin' | 'admin' | 'user';
  loading: boolean;
  isConfigured: boolean;
  isReady: boolean;
  error: string | null;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const SUPER_ADMIN_EMAIL = 'kpatricks007@gmail.com';

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<any>(null);
  const [session, setSession] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [role, setRole] = useState<'super_admin' | 'admin' | 'user'>('user');
  const [loading, setLoading] = useState(isSupabaseConfigured());
  const [error, setError] = useState<string | null>(null);
  const [isConfigured, setIsConfigured] = useState(isSupabaseConfigured());
  const [isReady, setIsReady] = useState(isSupabaseInitialized());

  useEffect(() => {
    if (user?.email === SUPER_ADMIN_EMAIL) {
      setRole('super_admin');
    } else {
      // In a real app, we would fetch the role from the 'profiles' table
      setRole('user');
    }
  }, [user]);

  useEffect(() => {
    // Periodically check configuration if not yet configured
    if (!isConfigured) {
      setLoading(false); // Don't block UI if not configured
      const interval = setInterval(() => {
        if (isSupabaseConfigured()) {
          setIsConfigured(true);
          setLoading(true); // Start loading once configured
          clearInterval(interval);
        }
      }, 1000);
      return () => clearInterval(interval);
    }
  }, [isConfigured]);

  useEffect(() => {
    if (!isConfigured) return;
    
    let mounted = true;

    const unsubscribeInit = onSupabaseInit(() => {
        if (mounted) setIsReady(true);
    });

    // Safety timeout to prevent indefinite loading - increased for stability on slower networks
    const timeout = setTimeout(() => {
      if (mounted && loading) {
        console.warn("Nova Identity: Auth loading timeout reached. Forcing ready state after 10s.");
        setLoading(false);
      }
    }, 10000); 

    if (!isReady) return () => {
        unsubscribeInit();
        clearTimeout(timeout);
    };

    const initializeAuth = async () => {
      try {
        if (!mounted) return;
        
        // If we are on a callback route, skip getSession to avoid double-exchange of the code.
        // The callback handler in App.tsx will handle the exchange via onAuthStateChange.
        const path = window.location.pathname.replace(/\/$/, '');
        if (path === '/auth/supabase/callback') {
          console.log("Nova Identity: Callback route detected in AuthProvider, skipping initial getSession.");
          setLoading(false);
          return;
        }

        setLoading(true);
        authLogger.info('INIT_CHECK', 'Checking active Supabase session...');
        const startTime = Date.now();
        const { data: { session: initialSession }, error: sessionError } = await supabase.auth.getSession();
        const duration = Date.now() - startTime;
        
        console.log(`Nova Identity: getSession took ${duration}ms. Session:`, initialSession ? "FOUND" : "NOT_FOUND");

        if (sessionError) {
          console.error("Nova Identity: Auth initialization error:", sessionError);
          authLogger.error('INIT_CHECK_FAILED', 'Failed to retrieve active session from Supabase', {
            errorName: sessionError.name,
            errorMessage: sessionError.message,
            status: sessionError.status,
            duration
          });
          if (mounted) setLoading(false);
          return;
        }

        if (mounted) {
          if (initialSession) {
            console.log("Nova Identity: Session found! User ID:", initialSession.user.id, "Email:", initialSession.user.email);
            authLogger.success('SESSION_DETECTED', `Active session verified for ${initialSession.user.email}`, {
              userId: initialSession.user.id,
              email: initialSession.user.email,
              provider: initialSession.user.app_metadata?.provider || 'unknown',
              duration
            });
            setSession(initialSession);
            setUser(initialSession.user);
          } else {
            console.log("Nova Identity: No active session found.");
            authLogger.info('NO_ACTIVE_SESSION', 'No active session detected on mount', { duration });
            setSession(null);
            setUser(null);
          }
          setLoading(false);
          console.log("Nova Identity: State updated with session.");
        }
      } catch (err: any) {
        console.error("Nova Identity: Critical error during auth initialization:", err);
        authLogger.error('INIT_CRITICAL_ERROR', `Exception in initializeAuth: ${err.message}`, {
          errorName: err.name,
          errorMessage: err.message,
          stack: err.stack
        });
        if (mounted) {
          setError(err.message);
          setLoading(false);
        }
      }
    };

    initializeAuth();

    // Check for existing success in localStorage (race condition fallback)
    const checkExistingSuccess = async () => {
      const keys = ['supabase_auth_success', 'nova_auth_success'];
      for (const key of keys) {
        const val = localStorage.getItem(key);
        if (val) {
          console.log(`Nova Identity: Found existing auth success in ${key} on mount!`);
          try {
            const data = JSON.parse(val);
            if (data.session) {
              await supabase.auth.setSession(data.session);
              await initializeAuth();
            }
            localStorage.removeItem(key);
          } catch (e) {}
        }
      }
    };
    checkExistingSuccess();

    const handleMessage = async (event: MessageEvent) => {
      if (event.data?.type === 'SUPABASE_AUTH_SUCCESS') {
        console.log("Nova Identity: Received SUPABASE_AUTH_SUCCESS message, refreshing session...");
        
        // 1. If session data was passed, set it immediately
        if (event.data.session) {
          console.log("Nova Identity: Direct session data received! Applying to client...");
          try {
            const { data: setData, error: setError } = await supabase.auth.setSession(event.data.session);
            if (setError) {
              console.error("Nova Identity: setSession error:", setError);
            } else {
              console.log("Nova Identity: setSession successful! Session user:", setData.user?.email);
            }
          } catch (e) {
            console.error("Nova Identity: setSession exception:", e);
          }
        }

        // 2. Refresh auth state
        console.log("Nova Identity: Calling initializeAuth after message...");
        await initializeAuth();
        
        // 3. If still no user, wait a bit and try again (storage sync delay)
        const { data: { session: checkSession } } = await supabase.auth.getSession();
        if (!checkSession) {
          console.log("Nova Identity: Session not found immediately, retrying in 1.5s...");
          await new Promise(resolve => setTimeout(resolve, 1500));
          await initializeAuth();
        }

        // 4. Final check - if still no user, the storage sync might be blocked.
        // Force a full page reload as a last resort to pick up the new session.
        const { data: { session: finalCheck } } = await supabase.auth.getSession();
        if (!finalCheck) {
          console.warn("Nova Identity: Session still not detected after retries. Forcing page reload...");
          window.location.reload();
        } else {
          console.log("Nova Identity: Session confirmed! User:", finalCheck.user.email);
        }
      }
    };

    const handleStorage = async (event: StorageEvent) => {
      if ((event.key === 'supabase_auth_success' || event.key === 'nova_auth_success') && event.newValue) {
        console.log(`Nova Identity: Auth success detected via localStorage (${event.key})!`);
        try {
          const data = JSON.parse(event.newValue);
          if (data.session) {
            console.log("Nova Identity: Applying session from storage...");
            await supabase.auth.setSession(data.session);
            await initializeAuth();
          } else if (data.userId) {
            console.log("Nova Identity: User ID found in storage, checking session...");
            await initializeAuth();
          }
          localStorage.removeItem('supabase_auth_success');
          localStorage.removeItem('nova_auth_success');
        } catch (e) {
          console.error("Nova Identity: Error parsing localStorage auth data:", e);
        }
      }
    };

    window.addEventListener('message', handleMessage);
    window.addEventListener('storage', handleStorage);

    const authListener = supabase.auth.onAuthStateChange((_event, session) => {
      console.log("Nova Identity: Auth state changed:", _event, session ? "SESSION_FOUND" : "SESSION_NONE");
      if (mounted) {
        setSession(session);
        setUser(session?.user ?? null);
        setLoading(false);
      }
    });

    const subscription = authListener?.data?.subscription;

    return () => {
      mounted = false;
      unsubscribeInit();
      window.removeEventListener('message', handleMessage);
      window.removeEventListener('storage', handleStorage);
      if (subscription) subscription.unsubscribe();
      clearTimeout(timeout);
    };
  }, [isConfigured, isReady]);

  const value = useMemo(() => ({
    user,
    session,
    profile,
    role,
    loading,
    isConfigured,
    isReady,
    error,
    signIn: async () => {
      // Debounce sign in attempts
      const now = Date.now();
      if ((window as any)._lastSignInAttempt && now - (window as any)._lastSignInAttempt < 2000) {
        console.log("Nova Identity: Sign in attempt debounced.");
        return;
      }
      (window as any)._lastSignInAttempt = now;

      try {
        setError(null);
        authLogger.info('SIGNIN_INITIATED', 'Initiating Google OAuth handshake via Supabase...', {
          redirectTo: window.location.origin
        });
        
        if (!isSupabaseConfigured()) {
          const cfgErr = "Supabase is not configured. Please provide your Supabase URL and Anon Key.";
          authLogger.error('SIGNIN_CONFIG_MISSING', cfgErr);
          throw new Error(cfgErr);
        }

        const redirectUrl = window.location.origin;

        // Direct request to Supabase for the OAuth authorization URL
        const { data, error: oauthErr } = await supabase.auth.signInWithOAuth({
          provider: 'google',
          options: {
            redirectTo: redirectUrl,
            skipBrowserRedirect: false,
          }
        });

        if (oauthErr) {
          authLogger.error('OAUTH_URL_ERROR', `Supabase OAuth initiation error: ${oauthErr.message}`, {
            errorName: oauthErr.name,
            errorMessage: oauthErr.message,
            status: oauthErr.status
          });
          throw oauthErr;
        }

        if (data?.url) {
          authLogger.info('POPUP_LAUNCH', 'Opening Supabase OAuth popup window...', {
            authUrl: data.url
          });
          const width = 600;
          const height = 700;
          const left = window.screenX + (window.outerWidth - width) / 2;
          const top = window.screenY + (window.outerHeight - height) / 2;
          
          const popup = window.open(
            data.url,
            'supabase_oauth_popup',
            `width=${width},height=${height},left=${left},top=${top},status=no,menubar=no,toolbar=no`
          );

          if (!popup) {
            authLogger.warn('POPUP_BLOCKED', 'Popup window was blocked by browser. Falling back to direct window redirect...', {
              targetUrl: data.url
            });
            window.location.href = data.url;
          }
        } else {
          authLogger.warn('NO_OAUTH_URL_RETURNED', 'Supabase did not return explicit OAuth URL, invoking browser redirect fallback...');
          await supabase.auth.signInWithOAuth({
            provider: 'google',
            options: {
              redirectTo: redirectUrl
            }
          });
        }
      } catch (err: any) {
        console.error("Nova Identity: Sign-in error:", err);
        authLogger.error('SIGNIN_HANDSHAKE_ERROR', `Sign-in failed: ${err.message || 'Unknown error'}`, {
          errorName: err.name,
          errorMessage: err.message,
          stack: err.stack
        });
        setError(err.message || "Failed to initiate Google sign-in.");
      }
    },
    signOut: async () => {
      try {
        await supabase.auth.signOut();
        setUser(null);
        setSession(null);
      } catch (err: any) {
        console.error("Nova Identity: Sign-out error:", err);
      }
    }
  }), [user, session, loading, error, isConfigured, isReady]);

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
