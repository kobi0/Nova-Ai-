// --- Environment Variable Helper ---
export const getEnv = (key: string): string => {
  // Try import.meta.env first (Standard Vite)
  try {
    // @ts-ignore
    if (typeof import.meta !== 'undefined' && import.meta.env) {
        if (import.meta.env[key]) return import.meta.env[key];
        const viteKey = key.startsWith('VITE_') ? key : `VITE_${key}`;
        if (import.meta.env[viteKey]) return import.meta.env[viteKey];
        const plainKey = key.replace('VITE_', '');
        if (import.meta.env[plainKey]) return import.meta.env[plainKey];
    }
  } catch (e) {}

  // Then try process.env (Node/Vite Polyfill)
  try {
    // @ts-ignore
    if (typeof process !== 'undefined' && process.env) {
        if (process.env[key]) return process.env[key];
        const viteKey = key.startsWith('VITE_') ? key : `VITE_${key}`;
        if (process.env[viteKey]) return process.env[viteKey];
        const plainKey = key.replace('VITE_', '');
        if (process.env[plainKey]) return process.env[plainKey];
    }
  } catch (e) {}
  
  // Then try window.process.env
  try {
      // @ts-ignore
      if (typeof window !== 'undefined' && (window as any).process?.env) {
          const env = (window as any).process.env;
          if (env[key]) return env[key];
          const viteKey = key.startsWith('VITE_') ? key : `VITE_${key}`;
          if (env[viteKey]) return env[viteKey];
          const plainKey = key.replace('VITE_', '');
          if (env[plainKey]) return env[plainKey];
      }
  } catch (e) {}
  
  // Then try localStorage
  try {
      if (typeof window !== 'undefined' && window.localStorage) {
          const val = localStorage.getItem(key) || localStorage.getItem(`VITE_${key}`) || localStorage.getItem(key.replace('VITE_', ''));
          if (val) return val;
      }
  } catch (e) {}

  return "";
};

// --- Supabase Strategy ---
// We provide a mock client immediately to prevent crashes during async initialization.
// setupSupabase will update the client if valid credentials are found.

const createMockSupabase = () => {
  console.warn("Nova Identity: Supabase is in Mock Mode. Using Guest fallback.");
  return {
    auth: {
      onAuthStateChange: (callback: any) => {
        // Immediately trigger a null session to signal guest mode
        const timer = setTimeout(() => {
          if (typeof callback === 'function') {
            callback('SIGNED_OUT', null);
          }
        }, 0);
        return { data: { subscription: { unsubscribe: () => clearTimeout(timer) } } };
      },
      getSession: async () => ({ data: { session: null }, error: null }),
      getUser: async () => ({ data: { user: null }, error: null }),
      signInWithOAuth: async () => { 
        console.error("Supabase: OAuth not available in Mock Mode.");
        return { data: null, error: new Error("Supabase not configured") };
      },
      signOut: async () => { console.log("Supabase: Mock Sign-Out"); return { error: null }; }
    },
    from: () => ({
      select: () => ({ order: () => ({ limit: () => Promise.resolve({ data: [], error: null }) }) }),
      insert: () => Promise.resolve({ data: null, error: null }),
      update: () => Promise.resolve({ data: null, error: null }),
      delete: () => Promise.resolve({ data: null, error: null }),
    })
  } as any;
};

// Initialize with mock immediately
let supabaseClient: any = createMockSupabase();
let isInitialized = false;
let initializationPromise: Promise<void> | null = null;
const initListeners: (() => void)[] = [];

export const onSupabaseInit = (callback: () => void) => {
    if (isInitialized) {
        callback();
        return () => {};
    }
    
    // Safety fallback: if it takes more than 15s to initialize, trigger anyway
    // and let the callback handle the state (it will likely be in mock mode)
    const safetyTimer = setTimeout(() => {
        console.warn("Nova Identity: onSupabaseInit safety timeout reached. Proceeding with current state.");
        callback();
    }, 15000);
    
    initListeners.push(callback);
    return () => {
        clearTimeout(safetyTimer);
        const index = initListeners.indexOf(callback);
        if (index > -1) initListeners.splice(index, 1);
    };
};

export const isSupabaseInitialized = () => isInitialized;

export const setupSupabase = async () => {
    if (isInitialized) return;
    if (initializationPromise) return initializationPromise;

    initializationPromise = (async () => {
        let url = getEnv('VITE_SUPABASE_URL') || getEnv('SUPABASE_URL');
        const key = getEnv('VITE_SUPABASE_ANON_KEY') || getEnv('SUPABASE_ANON_KEY');

        if (url && key && !url.includes('placeholder')) {
            // Normalize URL
            if (!url.startsWith('http')) {
                url = `https://${url}`;
            }

            try {
                console.log("Nova Identity: Initializing real Supabase client with URL:", url);
                const { createClient } = await import('@supabase/supabase-js');
                
                if (typeof createClient !== 'function') {
                    throw new Error("Supabase createClient is not a function. Import failed.");
                }

                const client = createClient(url, key, {
                    auth: {
                        persistSession: true,
                        autoRefreshToken: true,
                        detectSessionInUrl: true, // Let Supabase help with session detection
                        flowType: 'pkce',
                        storage: window.localStorage,
                        storageKey: 'nova_auth_v1'
                    }
                });
                
                if (client && client.auth) {
                    supabaseClient = client;
                    isInitialized = true;
                    console.log("Nova Identity: Supabase Client initialized successfully.");
                    // Notify listeners
                    initListeners.forEach(cb => cb());
                    initListeners.length = 0;
                }
            } catch (e) {
                console.error("Nova Identity: Supabase library failed to initialize:", e);
            }
        }
        initializationPromise = null;
    })();

    return initializationPromise;
};

// Start setup
setupSupabase().catch(err => {
    console.error("Nova Identity: Critical failure in setupSupabase:", err);
});

export const isSupabaseConfigured = () => {
    let url = getEnv('VITE_SUPABASE_URL') || getEnv('SUPABASE_URL');
    const key = getEnv('VITE_SUPABASE_ANON_KEY') || getEnv('SUPABASE_ANON_KEY');
    
    // Normalize for validation
    if (url && !url.startsWith('http') && !url.includes('placeholder')) {
        url = `https://${url}`;
    }

    const isValid = !!(url && key && !url.includes('placeholder') && url.startsWith('http'));
    
    if (!isValid) {
        console.warn("Nova Identity: Supabase configuration is invalid or missing.", { url: !!url, key: !!key });
    }
    
    return isValid;
};

export const saveSupabaseCredentials = async (url: string, key: string) => {
    if (typeof window !== 'undefined' && window.localStorage) {
        localStorage.setItem('VITE_SUPABASE_URL', url.trim());
        localStorage.setItem('VITE_SUPABASE_ANON_KEY', key.trim());
    }
    isInitialized = false;
    initializationPromise = null;
    await setupSupabase();
    return isSupabaseConfigured();
};

export const clearSupabaseCredentials = () => {
    if (typeof window !== 'undefined' && window.localStorage) {
        localStorage.removeItem('VITE_SUPABASE_URL');
        localStorage.removeItem('VITE_SUPABASE_ANON_KEY');
        localStorage.removeItem('SUPABASE_URL');
        localStorage.removeItem('SUPABASE_ANON_KEY');
    }
    isInitialized = false;
    initializationPromise = null;
    supabaseClient = createMockSupabase();
};

// Export a stable proxy that always points to the current supabaseClient
export const supabase = new Proxy({} as any, {
    get: (target, prop) => {
        // If not initialized, try to initialize if keys are now present
        if (!isInitialized) {
            const url = getEnv('VITE_SUPABASE_URL') || getEnv('SUPABASE_URL');
            const key = getEnv('VITE_SUPABASE_ANON_KEY') || getEnv('SUPABASE_ANON_KEY');
            if (url && key && !url.includes('placeholder')) {
                setupSupabase();
            }
        }

        const val = supabaseClient[prop];
        if (typeof val === 'function') {
            return val.bind(supabaseClient);
        }
        // If it's the 'auth' object, we need to proxy it too so that 
        // supabase.auth.onAuthStateChange always uses the latest client
        if (prop === 'auth' && val) {
            return new Proxy(val, {
                get: (authTarget, authProp) => {
                    const authVal = supabaseClient.auth[authProp];
                    if (typeof authVal === 'function') {
                        return authVal.bind(supabaseClient.auth);
                    }
                    return authVal;
                }
            });
        }
        return val;
    }
});
