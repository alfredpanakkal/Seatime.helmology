import React, { Component, StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";

interface StartupErrorBoundaryProps {
  children: React.ReactNode;
}

interface StartupErrorBoundaryState {
  hasError: boolean;
}

class StartupErrorBoundary extends Component<
  StartupErrorBoundaryProps,
  StartupErrorBoundaryState
> {
  state: StartupErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): StartupErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error) {
    console.error("Application startup/render failed:", error);
  }

  render() {
    return this.state.hasError ? <StartupFailure /> : this.props.children;
  }
}

function StartupFailure() {
  return (
    <main role="alert" className="flex min-h-screen flex-col items-center justify-center gap-3 bg-slate-100 px-6 text-center text-slate-900">
      <h1 className="text-lg font-semibold">HELM.SEAFARER could not start</h1>
      <p className="max-w-md text-sm text-slate-600">
        The application encountered an error while loading. Your device-stored
        voyage data has not been cleared. Check your connection and reload. If
        the problem continues, contact support and include the browser console error.
      </p>
      <button type="button" onClick={() => window.location.reload()} className="rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white">
        Reload application
      </button>
    </main>
  );
}

const rootElement = document.getElementById("root");
if (!rootElement) throw new Error("Application root element #root was not found.");
const root = createRoot(rootElement);

// A dynamic import lets module-evaluation failures render a useful message
// instead of leaving index.html's static loading shell visible indefinitely.
void import("./App.tsx")
  .then(({ default: App }) => {
    root.render(
      <StrictMode>
        <StartupErrorBoundary><App /></StartupErrorBoundary>
      </StrictMode>,
    );
  })
  .catch((error: unknown) => {
    console.error("Application module failed to load:", error);
    root.render(<StartupFailure />);
  });

// Register the service worker only for production builds.
if ("serviceWorker" in navigator) {
  if (import.meta.env.PROD) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("/sw.js")
        .then((reg) => console.log("Service Worker registered successfully:", reg.scope))
        .catch((err) => console.error("Service Worker registration failed:", err));
    });
  } else {
    navigator.serviceWorker.getRegistrations().then((registrations) => {
      for (const registration of registrations) registration.unregister();
    });
    if ("caches" in window) {
      caches.keys().then((keys) => keys.forEach((key) => caches.delete(key)));
    }
  }
}
