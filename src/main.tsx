import React, { Component, StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";

interface StartupErrorBoundaryProps {
  children: React.ReactNode;
}

interface StartupErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
  componentStack: string;
}

class StartupErrorBoundary extends Component<
  StartupErrorBoundaryProps,
  StartupErrorBoundaryState
> {
  state: StartupErrorBoundaryState = {
    hasError: false,
    error: null,
    componentStack: "",
  };

  static getDerivedStateFromError(): Partial<StartupErrorBoundaryState> {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error("Application startup/render failed:", error, info.componentStack);
    this.setState({ error, componentStack: info.componentStack || "" });
  }

  render() {
    return this.state.hasError
      ? <StartupFailure error={this.state.error} componentStack={this.state.componentStack} />
      : this.props.children;
  }
}

function formatError(error: unknown): string {
  if (error instanceof Error) {
    const details = [`${error.name}: ${error.message}`];
    if (error.stack) details.push(`Stack trace:\n${error.stack}`);
    if (error.cause !== undefined) {
      details.push(`Cause: ${error.cause instanceof Error ? error.cause.stack || error.cause.message : String(error.cause)}`);
    }
    return details.join("\n\n");
  }

  if (typeof error === "string") return error;
  try {
    return JSON.stringify(error, null, 2) || String(error);
  } catch {
    return String(error);
  }
}

function StartupFailure({
  error,
  componentStack = "",
}: {
  error: unknown;
  componentStack?: string;
}) {
  const errorDetails = [
    formatError(error),
    componentStack ? `React component stack:\n${componentStack}` : "",
    `Browser: ${navigator.userAgent}`,
    `Page: ${window.location.origin}${window.location.pathname}`,
    `Time: ${new Date().toISOString()}`,
  ].filter(Boolean).join("\n\n");

  const copyDiagnostics = async () => {
    const textArea = document.getElementById("startup-error-details") as HTMLTextAreaElement | null;
    try {
      if (!navigator.clipboard?.writeText) throw new Error("Clipboard API unavailable");
      await navigator.clipboard.writeText(errorDetails);
    } catch {
      textArea?.focus();
      textArea?.select();
    }
  };

  return (
    <main role="alert" className="flex min-h-screen flex-col items-center justify-center gap-3 bg-[var(--app-bg)] px-5 py-8 text-center text-app">
      <h1 className="text-lg font-semibold">HELM.SEAFARER could not start</h1>
      <p className="max-w-md text-sm text-muted-app">
        The application encountered an error while loading. Your device-stored
        voyage data has not been cleared. The technical details are shown below.
      </p>
      <section className="w-full max-w-2xl text-left">
        <h2 className="mb-2 text-sm font-semibold">Error details</h2>
        <textarea
          id="startup-error-details"
          aria-label="Technical error details"
          readOnly
          value={errorDetails}
          rows={12}
          className="w-full rounded-lg border border border-app bg-surface p-3 font-mono text-xs leading-5 text-app"
        />
        <button
          type="button"
          onClick={copyDiagnostics}
          className="mt-2 min-h-11 w-full rounded-xl bg-[var(--app-primary)] px-4 py-3 text-sm font-semibold text-[var(--app-primary-contrast)]"
        >
          Copy error details
        </button>
        <p className="mt-2 text-xs text-muted-app">
          If copying does not work, long-press the error text above and select it.
        </p>
      </section>
      <button
        type="button"
        onClick={() => window.location.reload()}
        className="min-h-11 rounded-xl border border border-app px-4 py-3 text-sm font-semibold text-app"
      >
        Reload application
      </button>
    </main>
  );
}

const rootElement = document.getElementById("root");
if (!rootElement) throw new Error("Application root element #root was not found.");
const root = createRoot(rootElement);

function showFatalError(error: unknown) {
  console.error("Uncaught application error:", error);
  root.render(<StartupFailure error={error} />);
}

// Capture uncaught runtime errors and rejected promises as well as React render
// failures, so mobile users can read and share diagnostics without DevTools.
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
