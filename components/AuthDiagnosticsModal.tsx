import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { authLogger, AuthLogEntry } from '../services/authLogger';
import { useAuth } from '../hooks/useAuth';
import { supabase, getEnv } from '../firebaseConfig';

interface AuthDiagnosticsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface LatencyState {
  status: 'idle' | 'testing' | 'success' | 'error';
  ms: number | null;
  endpoint: string;
  message?: string;
}

export const AuthDiagnosticsModal: React.FC<AuthDiagnosticsModalProps> = ({ isOpen, onClose }) => {
  const { signIn } = useAuth();
  const [logs, setLogs] = useState<AuthLogEntry[]>([]);
  const [selectedFilter, setSelectedFilter] = useState<'all' | 'error' | 'warn' | 'info' | 'success'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedLogId, setExpandedLogId] = useState<string | null>(null);
  const [copiedStatus, setCopiedStatus] = useState(false);
  const [copiedUrlStatus, setCopiedUrlStatus] = useState(false);
  const [clearedStatus, setClearedStatus] = useState(false);
  const [isRetrying, setIsRetrying] = useState(false);

  const expectedCallbackUrl = typeof window !== 'undefined' ? `${window.location.origin}/auth/supabase/callback` : '';

  const handleCopyCallbackUrl = () => {
    if (expectedCallbackUrl) {
      navigator.clipboard.writeText(expectedCallbackUrl);
      setCopiedUrlStatus(true);
      setTimeout(() => setCopiedUrlStatus(false), 2000);
    }
  };

  // Network Latency Checker States
  const [supabaseLatency, setSupabaseLatency] = useState<LatencyState>({
    status: 'idle',
    ms: null,
    endpoint: 'Supabase Endpoint',
  });

  const [backendLatency, setBackendLatency] = useState<LatencyState>({
    status: 'idle',
    ms: null,
    endpoint: 'Backend Server (/api)',
  });

  const refreshLogs = () => {
    setLogs(authLogger.getLogs());
  };

  const runLatencyCheck = async () => {
    setSupabaseLatency((prev) => ({ ...prev, status: 'testing', message: undefined }));
    setBackendLatency((prev) => ({ ...prev, status: 'testing', message: undefined }));

    const rawSupabaseUrl = getEnv('VITE_SUPABASE_URL');
    const supabaseUrl = rawSupabaseUrl ? rawSupabaseUrl.replace(/\/$/, '') : '';

    // 1. Check Supabase Endpoint Latency
    if (supabaseUrl) {
      const targetEndpoint = `${supabaseUrl}/auth/v1/health`;
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 6000);
      const start = performance.now();

      try {
        const res = await fetch(targetEndpoint, {
          method: 'GET',
          signal: controller.signal,
          mode: 'cors',
        });
        clearTimeout(timeoutId);
        const elapsed = Math.round(performance.now() - start);

        if (res.ok || res.status < 500) {
          setSupabaseLatency({
            status: 'success',
            ms: elapsed,
            endpoint: supabaseUrl,
          });
          authLogger.info('LATENCY_CHECK', `Supabase endpoint latency: ${elapsed}ms`, {
            endpoint: targetEndpoint,
            status: res.status,
            latencyMs: elapsed,
          });
        } else {
          setSupabaseLatency({
            status: 'error',
            ms: elapsed,
            endpoint: supabaseUrl,
            message: `HTTP ${res.status} ${res.statusText}`,
          });
          authLogger.warn('LATENCY_CHECK_WARN', `Supabase returned status ${res.status}`, {
            latencyMs: elapsed,
            status: res.status,
          });
        }
      } catch (err: any) {
        clearTimeout(timeoutId);
        const elapsed = Math.round(performance.now() - start);
        const isTimeout = err.name === 'AbortError';
        const errMsg = isTimeout ? 'Connection Timeout (>6000ms)' : err?.message || 'Unreachable / Network Error';

        setSupabaseLatency({
          status: 'error',
          ms: elapsed,
          endpoint: supabaseUrl,
          message: errMsg,
        });

        authLogger.error('LATENCY_CHECK_FAILED', `Supabase connection check failed: ${errMsg}`, {
          endpoint: targetEndpoint,
          error: errMsg,
          isTimeout,
        });
      }
    } else {
      setSupabaseLatency({
        status: 'error',
        ms: null,
        endpoint: 'Supabase URL (Unset)',
        message: 'No Supabase URL configured in environment',
      });
    }

    // 2. Check Local Backend API Latency
    const backendTarget = '/api/auth/google/config';
    const controllerBackend = new AbortController();
    const timeoutBackend = setTimeout(() => controllerBackend.abort(), 5000);
    const startBackend = performance.now();

    try {
      const res = await fetch(backendTarget, {
        method: 'GET',
        signal: controllerBackend.signal,
      });
      clearTimeout(timeoutBackend);
      const elapsedBackend = Math.round(performance.now() - startBackend);

      if (res.ok) {
        setBackendLatency({
          status: 'success',
          ms: elapsedBackend,
          endpoint: backendTarget,
        });
        authLogger.info('LATENCY_CHECK_BACKEND', `Backend route latency: ${elapsedBackend}ms`, {
          endpoint: backendTarget,
          latencyMs: elapsedBackend,
        });
      } else {
        setBackendLatency({
          status: 'error',
          ms: elapsedBackend,
          endpoint: backendTarget,
          message: `HTTP ${res.status}`,
        });
      }
    } catch (err: any) {
      clearTimeout(timeoutBackend);
      const elapsedBackend = Math.round(performance.now() - startBackend);
      setBackendLatency({
        status: 'error',
        ms: elapsedBackend,
        endpoint: backendTarget,
        message: err.name === 'AbortError' ? 'Timeout' : err.message || 'Offline',
      });
    }
  };

  useEffect(() => {
    if (isOpen) {
      refreshLogs();
      runLatencyCheck();
    }
  }, [isOpen]);

  useEffect(() => {
    const handleLogAdded = () => {
      if (isOpen) refreshLogs();
    };
    const handleLogsCleared = () => {
      if (isOpen) refreshLogs();
    };

    window.addEventListener('nova_auth_log_added', handleLogAdded);
    window.addEventListener('nova_auth_logs_cleared', handleLogsCleared);

    return () => {
      window.removeEventListener('nova_auth_log_added', handleLogAdded);
      window.removeEventListener('nova_auth_logs_cleared', handleLogsCleared);
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const filteredLogs = logs
    .filter((log) => {
      if (selectedFilter !== 'all' && log.level !== selectedFilter) return false;
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        return (
          log.stage.toLowerCase().includes(query) ||
          log.message.toLowerCase().includes(query) ||
          JSON.stringify(log.details || {}).toLowerCase().includes(query)
        );
      }
      return true;
    })
    .reverse(); // Newest first

  const errorCount = logs.filter((l) => l.level === 'error').length;
  const warnCount = logs.filter((l) => l.level === 'warn').length;

  const handleCopyReport = async () => {
    const success = await authLogger.copyReportToClipboard();
    if (success) {
      setCopiedStatus(true);
      setTimeout(() => setCopiedStatus(false), 2500);
    } else {
      alert("Failed to copy automatically. Use the 'Download' button instead.");
    }
  };

  const handleClearLogs = () => {
    if (confirm("Are you sure you want to clear all auth handshake logs?")) {
      authLogger.clearLogs();
      setClearedStatus(true);
      setTimeout(() => setClearedStatus(false), 2000);
    }
  };

  const handleDownload = () => {
    authLogger.downloadReport();
  };

  const handleRetryAuth = async () => {
    setIsRetrying(true);
    authLogger.info('RETRY_AUTH_STARTED', 'User triggered authentication retry. Clearing cached session state...');

    try {
      // 1. Clear Supabase auth session
      try {
        await supabase.auth.signOut();
      } catch (e: any) {
        console.warn('AuthDiagnosticsModal: Supabase signout error during retry:', e);
      }

      // 2. Clear stored auth tokens in localStorage
      if (typeof window !== 'undefined' && window.localStorage) {
        localStorage.removeItem('nova_auth_v1');
        localStorage.removeItem('supabase.auth.token');
        localStorage.removeItem('sb-access-token');
        localStorage.removeItem('sb-refresh-token');

        const keysToRemove: string[] = [];
        for (let i = 0; i < localStorage.length; i++) {
          const key = localStorage.key(i);
          if (key && (key.startsWith('sb-') || key.toLowerCase().includes('supabase'))) {
            keysToRemove.push(key);
          }
        }
        keysToRemove.forEach((k) => localStorage.removeItem(k));
      }

      // 3. Clean up error/auth hash/query parameters in current URL
      if (typeof window !== 'undefined' && (window.location.search || window.location.hash)) {
        window.history.replaceState({}, document.title, window.location.pathname);
      }

      authLogger.success('SESSION_CACHE_CLEARED', 'Successfully cleared cached tokens and session state.');

      // 4. Trigger sign-in flow
      authLogger.info('RETRY_AUTH_EXECUTING', 'Restarting Supabase auth handshake...');
      await signIn();
      authLogger.success('RETRY_AUTH_DISPATCHED', 'Supabase sign-in process launched.');
    } catch (err: any) {
      authLogger.error('RETRY_AUTH_FAILED', `Retry auth failed: ${err?.message || 'Unknown error'}`, {
        error: err,
      });
    } finally {
      setIsRetrying(false);
    }
  };

  const getBadgeStyle = (level: AuthLogEntry['level']) => {
    switch (level) {
      case 'error':
        return 'bg-red-500/20 text-red-400 border-red-500/40';
      case 'warn':
        return 'bg-amber-500/20 text-amber-400 border-amber-500/40';
      case 'success':
        return 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40';
      default:
        return 'bg-blue-500/20 text-blue-400 border-blue-500/40';
    }
  };

  return (
    <div
      className="fixed inset-0 bg-slate-950/80 backdrop-blur-md flex items-center justify-center z-50 p-3 sm:p-6 animate-fade-in"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        className="bg-slate-900 border border-slate-800 rounded-3xl max-w-3xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden relative"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-5 border-b border-slate-800 flex items-center justify-between bg-slate-950/60">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 rounded-2xl bg-indigo-500/10 border border-indigo-500/30 text-indigo-400">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
            <div>
              <h2 className="text-lg font-black text-white tracking-tight flex items-center space-x-2">
                <span>Auth Handshake Diagnostics</span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700">
                  {logs.length} Logged
                </span>
              </h2>
              <p className="text-xs text-slate-400">
                Detailed handshake events & error diagnostics saved in browser storage.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-2 rounded-xl hover:bg-slate-800 transition-colors"
          >
            ✕
          </button>
        </div>

        {/* Expected Redirect URI Field */}
        <div className="px-5 py-3 bg-slate-950/90 border-b border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5 text-xs">
          <div className="flex-1 min-w-0 space-y-1 w-full">
            <div className="flex items-center space-x-1.5 text-slate-300 font-extrabold text-[11px] uppercase tracking-wider">
              <span className="text-indigo-400">🔗</span>
              <span>Expected OAuth Redirect URI</span>
            </div>
            <div className="flex items-center space-x-2">
              <input
                type="text"
                readOnly
                value={expectedCallbackUrl}
                className="w-full bg-slate-900 border border-slate-800 text-slate-300 text-xs font-mono px-3 py-1.5 rounded-xl select-all focus:outline-none focus:border-indigo-500/50"
              />
              <button
                onClick={handleCopyCallbackUrl}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap flex items-center space-x-1 shrink-0 ${
                  copiedUrlStatus
                    ? 'bg-emerald-500 text-slate-950'
                    : 'bg-indigo-600/30 hover:bg-indigo-600/50 text-indigo-300 border border-indigo-500/30'
                }`}
              >
                <span>{copiedUrlStatus ? '✓ Copied!' : '📋 Copy URI'}</span>
              </button>
            </div>
            <p className="text-[10px] text-slate-500">
              Verify this exact callback URL is listed under Authorized Redirect URIs in your Google Cloud Console and Supabase Authentication settings.
            </p>
          </div>
        </div>

        {/* Network Latency Checker Banner */}
        <div className="px-5 py-3 bg-slate-950/80 border-b border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center space-x-3 min-w-0 flex-1">
            <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 shrink-0 font-bold">
              ⚡
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-extrabold text-white text-xs">Endpoint Latency:</span>
                {supabaseLatency.status === 'testing' ? (
                  <span className="text-[10px] text-amber-400 font-mono animate-pulse">Testing ping...</span>
                ) : supabaseLatency.status === 'success' ? (
                  <span className={`text-[10px] font-black font-mono px-2 py-0.5 rounded-md border ${
                    supabaseLatency.ms! < 150 
                      ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30' 
                      : supabaseLatency.ms! < 450 
                      ? 'bg-amber-500/20 text-amber-400 border-amber-500/30' 
                      : 'bg-red-500/20 text-red-400 border-red-500/30'
                  }`}>
                    Supabase: {supabaseLatency.ms} ms {supabaseLatency.ms! < 150 ? '⚡ (Fast)' : supabaseLatency.ms! < 450 ? '⚠️ (Moderate)' : '🐢 (Slow)'}
                  </span>
                ) : (
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-red-500/20 text-red-400 border border-red-500/30">
                    Supabase: {supabaseLatency.message || 'Error / Unreachable'}
                  </span>
                )}

                {backendLatency.status === 'success' && (
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                    Backend Proxy: {backendLatency.ms} ms
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5 truncate">
                Measures connection speed to Supabase Auth endpoint to detect packet loss or firewall delays.
              </p>
            </div>
          </div>

          <button
            onClick={runLatencyCheck}
            disabled={supabaseLatency.status === 'testing'}
            className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-bold transition-all active:scale-95 disabled:opacity-50 flex items-center space-x-1 shrink-0"
          >
            <span>{supabaseLatency.status === 'testing' ? 'Testing...' : '⚡ Check Latency'}</span>
          </button>
        </div>

        {/* Toolbar & Filters */}
        <div className="p-4 bg-slate-950/40 border-b border-slate-800 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
          {/* Level Filters */}
          <div className="flex items-center space-x-1.5 overflow-x-auto pb-1 sm:pb-0">
            {(['all', 'error', 'warn', 'info', 'success'] as const).map((filter) => {
              const count = filter === 'all' 
                ? logs.length 
                : logs.filter((l) => l.level === filter).length;

              return (
                <button
                  key={filter}
                  onClick={() => setSelectedFilter(filter)}
                  className={`px-3 py-1.5 rounded-xl text-[10px] font-extrabold uppercase tracking-wider transition-all border whitespace-nowrap ${
                    selectedFilter === filter
                      ? 'bg-indigo-600 text-white border-indigo-500 shadow-md'
                      : 'bg-slate-900 text-slate-400 border-slate-800 hover:bg-slate-800 hover:text-slate-200'
                  }`}
                >
                  {filter} ({count})
                </button>
              );
            })}
          </div>

          {/* Search Box */}
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search logs or error details..."
            className="bg-slate-950 border border-slate-800 text-xs text-slate-200 placeholder-slate-500 px-3 py-1.5 rounded-xl focus:outline-none focus:border-indigo-500 w-full sm:w-60"
          />
        </div>

        {/* Action Buttons */}
        <div className="px-5 py-3 bg-slate-900/90 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleRetryAuth}
              disabled={isRetrying}
              className="px-3.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs transition-all flex items-center space-x-1.5 shadow-md active:scale-95 disabled:opacity-50"
            >
              <svg className={`w-3.5 h-3.5 ${isRetrying ? 'animate-spin' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              <span>{isRetrying ? 'Retrying Auth...' : 'Retry Authentication'}</span>
            </button>

            <button
              onClick={handleCopyReport}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center space-x-1.5 shadow-sm active:scale-95 ${
                copiedStatus
                  ? 'bg-emerald-500 text-slate-950'
                  : 'bg-indigo-600 hover:bg-indigo-500 text-white'
              }`}
            >
              <span>{copiedStatus ? '✓ Report Copied!' : '📋 Copy Report'}</span>
            </button>

            <button
              onClick={handleDownload}
              className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-bold transition-all active:scale-95 flex items-center space-x-1"
            >
              <span>⬇️ .JSON</span>
            </button>
          </div>

          <button
            onClick={handleClearLogs}
            className="px-3 py-1.5 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/30 text-xs font-bold transition-all active:scale-95"
          >
            {clearedStatus ? 'Logs Cleared!' : '🗑️ Clear Logs'}
          </button>
        </div>

        {/* Browser Cache & Site Settings Tip Banner (Visible when error logs exist or user is troubleshooting) */}
        {errorCount > 0 && (
          <div className="mx-4 mt-3 p-3.5 bg-amber-500/10 border border-amber-500/30 rounded-2xl text-xs space-y-2">
            <div className="flex items-center justify-between text-amber-400 font-extrabold">
              <div className="flex items-center space-x-2">
                <span>🛠️ Persistent Error Troubleshooting Tip</span>
              </div>
              <span className="text-[10px] bg-amber-500/20 text-amber-300 px-2 py-0.5 rounded-full border border-amber-500/30">
                {errorCount} Error{errorCount > 1 ? 's' : ''} Detected
              </span>
            </div>
            <p className="text-slate-300 leading-relaxed text-[11px]">
              If login attempts persist in failing despite retrying:
            </p>
            <ul className="list-disc list-inside space-y-1 text-slate-400 text-[11px]">
              <li><strong className="text-slate-200">Clear Site Data:</strong> Click the lock/settings icon in your browser address bar → select <strong className="text-amber-300">Site Settings</strong> or <strong className="text-amber-300">Cookies and site data</strong> → click <strong className="text-amber-300">Clear Data</strong>.</li>
              <li><strong className="text-slate-200">Allow Popups & Redirects:</strong> Check that your browser isn't blocking authentication popups for this domain.</li>
              <li><strong className="text-slate-200">Incognito Mode:</strong> Try opening a private browser window to bypass stale session cookies or extension interference.</li>
            </ul>
          </div>
        )}

        {/* Log List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
          {filteredLogs.length === 0 ? (
            <div className="text-center py-12 space-y-2">
              <p className="text-slate-400 text-sm font-semibold">No auth handshake logs match your criteria.</p>
              <p className="text-slate-600 text-xs">Try clearing filters or attempting sign in to record new events.</p>
            </div>
          ) : (
            filteredLogs.map((log) => {
              const isExpanded = expandedLogId === log.id;
              const formattedTime = new Date(log.timestamp).toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
                fractionalSecondDigits: 3,
              });

              return (
                <div
                  key={log.id}
                  className="bg-slate-950/70 border border-slate-800/80 rounded-2xl p-3.5 space-y-2 transition-all hover:border-slate-700"
                >
                  <div
                    className="flex items-center justify-between cursor-pointer select-none"
                    onClick={() => setExpandedLogId(isExpanded ? null : log.id)}
                  >
                    <div className="flex items-center space-x-2.5 min-w-0 flex-1">
                      <span
                        className={`text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md border ${getBadgeStyle(
                          log.level
                        )}`}
                      >
                        {log.level}
                      </span>

                      <span className="text-xs font-black text-indigo-300 font-mono tracking-tight">
                        [{log.stage}]
                      </span>

                      <p className="text-xs text-slate-200 font-medium truncate flex-1">
                        {log.message}
                      </p>
                    </div>

                    <div className="flex items-center space-x-2 ml-2 flex-shrink-0">
                      <span className="text-[10px] text-slate-500 font-mono">{formattedTime}</span>
                      <span className="text-slate-500 text-xs">{isExpanded ? '▲' : '▼'}</span>
                    </div>
                  </div>

                  {/* Expanded details */}
                  <AnimatePresence>
                    {isExpanded && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="pt-2 border-t border-slate-800/80 space-y-2 text-xs"
                      >
                        <div className="bg-slate-900 p-3 rounded-xl border border-slate-800 space-y-1.5">
                          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                            Log Metadata & Parameters
                          </p>
                          <pre className="text-[10px] font-mono text-emerald-400 overflow-x-auto whitespace-pre-wrap leading-relaxed max-h-60 p-2 bg-black/50 rounded-lg border border-slate-800">
                            {JSON.stringify(log.details || {}, null, 2)}
                          </pre>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-950/80 border-t border-slate-800 flex items-center justify-between text-[11px] text-slate-500">
          <span>Nova Diagnostic Service v1.0 • Logs persisted in localStorage</span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs"
          >
            Close
          </button>
        </div>
      </motion.div>
    </div>
  );
};
