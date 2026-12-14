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
  state: StartupErrorBoundaryState = {
    hasError: false,
  };

  static getDerivedStateFromError(): Partial<StartupErrorBoundaryState> {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    // Keep diagnostics in the developer console; never expose stack traces in the UI.
    console.error("Application startup/render failed:", error, info.componentStack);
  }

  render() {
    return this.state.hasError
      ? <StartupFailure />
      : this.props.children;
  }
}

function StartupFailure() {
  return (
    <main
      role="alert"
      className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[var(--app-bg)] px-5 py-8 text-center text-app"
    >
      <div className="w-full max-w-md space-y-3">
        <p className="text-xs font-semibold uppercase tracking-wider text-[var(--app-primary)]">
          HELM.SEATIME
        </p>
        <h1 className="text-xl font-semibold">We couldn't open your sea-time workspace.</h1>
        <p className="text-sm leading-6 text-muted-app">
          Something went wrong while loading the application. Your saved voyage
          records remain on this device. Reload the page to try again.
        </p>
      </div>
      <button
        type="button"
        onClick={() => window.location.reload()}
        className="min-h-11 rounded-lg bg-[var(--app-primary)] px-5 py-3 text-sm font-semibold text-[var(--app-primary-contrast)]"
      >
        Reload HELM.SEATIME
      </button>
      <a
        href="https://helmology.com/"
        className="inline-flex min-h-11 items-center px-4 text-sm font-medium text-[var(--app-link)] underline-offset-4 hover:underline"
      >
        Visit Helmology
      </a>
    </main>
  );
}

const rootElement = document.getElementById("root");
if (!rootElement) throw new Error("Application root element #root was not found.");
const root = createRoot(rootElement);

function showFatalError(error: unknown) {
  console.error("Uncaught application error:", error);
  root.render(<StartupFailure />);
}

// Capture uncaught runtime errors and rejected promises as well as React render
// failures, so users can recover without seeing internal diagnostics.
window.addEventListener("error", (event) => {
  if (event.error || event.message) {
    const error = event.error || new Error(event.message);
    showFatalError(error);
  }
});

window.addEventListener("unhandledrejection", (event) => {
  showFatalError(event.reason);
});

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
    showFatalError(error);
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
