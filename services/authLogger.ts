export interface AuthLogEntry {
  id: string;
  timestamp: string;
  level: 'info' | 'warn' | 'error' | 'success';
  stage: string;
  message: string;
  details?: Record<string, any>;
}

const STORAGE_KEY = 'nova_auth_handshake_logs';
const MAX_LOGS = 100;

class AuthLoggerService {
  private logs: AuthLogEntry[] = [];

  constructor() {
    this.loadFromStorage();
  }

  private loadFromStorage() {
    if (typeof window === 'undefined') return;
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        this.logs = JSON.parse(stored);
      }
    } catch (e) {
      console.warn('AuthLogger: Failed to parse logs from localStorage:', e);
      this.logs = [];
    }
  }

  private saveToStorage() {
    if (typeof window === 'undefined') return;
    try {
      // Trim to last MAX_LOGS
      if (this.logs.length > MAX_LOGS) {
        this.logs = this.logs.slice(-MAX_LOGS);
      }
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.logs));
    } catch (e) {
      console.warn('AuthLogger: Failed to persist logs to localStorage:', e);
    }
  }

  public log(
    level: 'info' | 'warn' | 'error' | 'success',
    stage: string,
    message: string,
    details?: Record<string, any>
  ): AuthLogEntry {
    const entry: AuthLogEntry = {
      id: `log_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      timestamp: new Date().toISOString(),
      level,
      stage,
      message,
      details: {
        ...(details || {}),
        currentUrl: typeof window !== 'undefined' ? window.location.href : '',
        origin: typeof window !== 'undefined' ? window.location.origin : '',
        userAgent: typeof window !== 'undefined' ? navigator.userAgent : '',
      },
    };

    // Print to browser console with styling
    const consoleStyles = {
      info: 'color: #3b82f6; font-weight: bold;',
      warn: 'color: #f59e0b; font-weight: bold;',
      error: 'color: #ef4444; font-weight: bold;',
      success: 'color: #10b981; font-weight: bold;',
    };

    console.log(
      `%c[AuthLogger::${stage}] ${message}`,
      consoleStyles[level] || '',
      details || ''
    );

    this.logs.push(entry);
    this.saveToStorage();

    // Dispatch custom event so UI can reactively update
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('nova_auth_log_added', { detail: entry }));
    }

    return entry;
  }

  public info(stage: string, message: string, details?: Record<string, any>) {
    return this.log('info', stage, message, details);
  }

  public warn(stage: string, message: string, details?: Record<string, any>) {
    return this.log('warn', stage, message, details);
  }

  public error(stage: string, message: string, details?: Record<string, any>) {
    return this.log('error', stage, message, details);
  }

  public success(stage: string, message: string, details?: Record<string, any>) {
    return this.log('success', stage, message, details);
  }

  public getLogs(): AuthLogEntry[] {
    this.loadFromStorage();
    return [...this.logs];
  }

  public clearLogs() {
    this.logs = [];
    if (typeof window !== 'undefined') {
      localStorage.removeItem(STORAGE_KEY);
      window.dispatchEvent(new CustomEvent('nova_auth_logs_cleared'));
    }
  }

  public exportDiagnosticReport(): string {
    this.loadFromStorage();
    const envInfo = {
      generatedAt: new Date().toISOString(),
      location: typeof window !== 'undefined' ? window.location.href : 'unknown',
      origin: typeof window !== 'undefined' ? window.location.origin : 'unknown',
      userAgent: typeof window !== 'undefined' ? navigator.userAgent : 'unknown',
      screenWidth: typeof window !== 'undefined' ? window.innerWidth : 0,
      screenHeight: typeof window !== 'undefined' ? window.innerHeight : 0,
      totalLogEntries: this.logs.length,
      errorCount: this.logs.filter((l) => l.level === 'error').length,
    };

    const reportObj = {
      metadata: {
        appName: 'Nova Personal Life Orchestrator',
        version: '1.0.0',
        reportType: 'Authentication Handshake Diagnostic Report',
      },
      environment: envInfo,
      recentAuthLogs: this.logs,
    };

    return JSON.stringify(reportObj, null, 2);
  }

  public async copyReportToClipboard(): Promise<boolean> {
    try {
      const report = this.exportDiagnosticReport();
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(report);
        return true;
      }
      return false;
    } catch (e) {
      console.error('Failed to copy diagnostic report to clipboard:', e);
      return false;
    }
  }

  public downloadReport() {
    try {
      const report = this.exportDiagnosticReport();
      const blob = new Blob([report], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `nova-auth-diagnostics-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (e) {
      console.error('Failed to download diagnostic report:', e);
    }
  }
}

export const authLogger = new AuthLoggerService();
