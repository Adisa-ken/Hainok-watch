const EXTENSION_URL_PREFIXES = [
  'chrome-extension://',
  'moz-extension://',
  'safari-extension://',
  'safari-web-extension://',
];

export interface ErrorSignal {
  filename?: string;
  stack?: string;
}

type GuardedWindow = Window & {
  __tichoraExtGuardInstalled?: boolean;
  __tichoraConsoleErrorFn?: (...args: unknown[]) => void;
};

export function extractErrorSignal(input: unknown, fallbackFilename?: string): ErrorSignal {
  if (typeof input === 'object' && input !== null) {
    const record = input as { stack?: unknown; filename?: unknown };
    return {
      filename: typeof record.filename === 'string' ? record.filename : fallbackFilename,
      stack: typeof record.stack === 'string' ? record.stack : undefined,
    };
  }
  return { filename: fallbackFilename };
}

export function isBrowserExtensionError(signal: ErrorSignal): boolean {
  const sources = [signal.filename, signal.stack].filter(
    (part): part is string => typeof part === 'string' && part.length > 0,
  );
  if (sources.length === 0) {
    return false;
  }

  return sources.some((source) =>
    EXTENSION_URL_PREFIXES.some((prefix) => source.includes(prefix)),
  );
}

export function hasBrowserExtensionTrace(args: unknown[]): boolean {
  return args.some((arg) => {
    if (typeof arg === 'string') {
      return EXTENSION_URL_PREFIXES.some((prefix) => arg.includes(prefix));
    }
    return isBrowserExtensionError(extractErrorSignal(arg));
  });
}

function wrapConsoleError(guardedWindow: GuardedWindow): () => void {
  if (console.error === guardedWindow.__tichoraConsoleErrorFn) {
    return () => {};
  }
  const previousConsoleError = console.error.bind(console);
  const filteredConsoleError = (...args: unknown[]) => {
    if (hasBrowserExtensionTrace(args)) {
      return;
    }
    previousConsoleError(...args);
  };
  guardedWindow.__tichoraConsoleErrorFn = filteredConsoleError;
  console.error = filteredConsoleError;

  return () => {
    if (console.error === filteredConsoleError) {
      console.error = previousConsoleError;
      guardedWindow.__tichoraConsoleErrorFn = undefined;
    }
  };
}

export function installExtensionErrorGuard(): () => void {
  if (typeof window === 'undefined') {
    return () => {};
  }

  const guardedWindow = window as GuardedWindow;
  const unwrapConsole = wrapConsoleError(guardedWindow);

  if (guardedWindow.__tichoraExtGuardInstalled) {
    return unwrapConsole;
  }
  guardedWindow.__tichoraExtGuardInstalled = true;

  const handleError = (event: ErrorEvent) => {
    const signal = extractErrorSignal(event.error, event.filename);
    if (isBrowserExtensionError(signal)) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  };

  const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
    const signal = extractErrorSignal(event.reason);
    if (isBrowserExtensionError(signal)) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  };

  window.addEventListener('error', handleError, true);
  window.addEventListener('unhandledrejection', handleUnhandledRejection, true);

  return () => {
    window.removeEventListener('error', handleError, true);
    window.removeEventListener('unhandledrejection', handleUnhandledRejection, true);
    unwrapConsole();
    guardedWindow.__tichoraExtGuardInstalled = false;
  };
}
