import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { AppErrorBoundary as ErrorBoundary } from './components/ErrorBoundary';
import { AuthProvider } from './hooks/useAuth';

console.log("Nova Engine: index.tsx execution started.");

// Global error listener to catch early crashes
window.addEventListener('error', (event) => {
  console.error("Nova Engine: Global error caught:", event.error);
});

window.addEventListener('unhandledrejection', (event) => {
  console.error("Nova Engine: Unhandled promise rejection:", event.reason);
});

const rootElement = document.getElementById('root');
if (rootElement) {
  try {
    console.log("Nova Engine: Root element found. Rendering React...");
    const root = createRoot(rootElement);
    root.render(
      <ErrorBoundary>
        <AuthProvider>
          <App />
        </AuthProvider>
      </ErrorBoundary>
    );
  } catch (err) {
    console.error("Nova Engine: Critical failure during root.render:", err);
    rootElement.innerHTML = `
      <div style="background: #020617; color: white; height: 100vh; display: flex; flex-direction: column; align-items: center; justify-content: center; font-family: sans-serif; padding: 20px; text-align: center;">
        <h1 style="color: #ef4444;">System Startup Failure</h1>
        <p style="color: #94a3b8;">Nova failed to initialize the user interface.</p>
        <pre style="background: #0f172a; padding: 15px; border-radius: 8px; font-size: 12px; color: #f87171; max-width: 100%; overflow: auto;">${err instanceof Error ? err.message : String(err)}</pre>
        <button onclick="localStorage.clear(); window.location.reload();" style="margin-top: 20px; padding: 10px 20px; background: #3b82f6; border: none; border-radius: 6px; color: white; cursor: pointer; font-weight: bold;">Reset & Retry</button>
      </div>
    `;
  }
} else {
  console.error("Nova Engine: Root element NOT found!");
}
