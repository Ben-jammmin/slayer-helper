"use strict";

window.SLAYER_LOGGER = (() => {
  const STORAGE_KEY = "osrs-slayer-helper-logs-v1";
  const MAX_ENTRIES = 120;
  const LOG_LEVELS = ["info", "warn", "error"];

  function createLogger(options = {}) {
    const storage = options.storage || getStorage();
    const now = options.now || (() => new Date().toISOString());
    const maxEntries = options.maxEntries || MAX_ENTRIES;
    const listeners = new Set();
    const originals = {};
    let entries = loadEntries(storage);
    let windowInstalled = false;
    let consolePatched = false;

    function install(installOptions = {}) {
      const windowRef = installOptions.windowRef || options.windowRef || window;
      if (!windowInstalled && windowRef && typeof windowRef.addEventListener === "function") {
        windowRef.addEventListener("error", handleErrorEvent, true);
        windowRef.addEventListener("unhandledrejection", handleRejectionEvent);
        windowInstalled = true;
      }

      if (installOptions.captureConsole) {
        patchConsole(installOptions.consoleRef || options.consoleRef);
      }
    }

    function patchConsole(consoleRef) {
      if (!consoleRef || consolePatched) return;
      ["warn", "error"].forEach((method) => {
        if (typeof consoleRef[method] !== "function") return;
        originals[method] = consoleRef[method].bind(consoleRef);
        consoleRef[method] = (...args) => {
          originals[method](...args);
          write(method === "error" ? "error" : "warn", args.map(formatValue).join(" "), {
            args: args.slice(0, 4).map(formatValue)
          }, "console");
        };
      });
      consolePatched = true;
    }

    function write(level, message, detail = {}, source = "app") {
      const entry = {
        id: makeId(),
        time: now(),
        level: LOG_LEVELS.includes(level) ? level : "info",
        source: String(source || "app").slice(0, 40),
        message: formatValue(message || "Log entry").slice(0, 280),
        detail: normalizeDetail(detail)
      };
      entries = [entry, ...entries].slice(0, maxEntries);
      saveEntries(storage, entries);
      notify();
      return entry;
    }

    function trackError(error, message = "Runtime error", source = "runtime", detail = {}) {
      return write("error", message, {
        ...detail,
        error: normalizeError(error)
      }, source);
    }

    function subscribe(listener) {
      listeners.add(listener);
      listener(getEntries());
      return () => listeners.delete(listener);
    }

    function getEntries() {
      return entries.map((entry) => ({
        ...entry,
        detail: { ...entry.detail }
      }));
    }

    function clear() {
      entries = [];
      saveEntries(storage, entries);
      notify();
    }

    function exportJson() {
      return `${JSON.stringify({
        app: "OSRS Slayer Helper",
        exportedAt: now(),
        entries: getEntries()
      }, null, 2)}\n`;
    }

    function handleErrorEvent(event) {
      if (event.target && event.target.tagName === "SCRIPT") {
        write("error", "Script failed to load", {
          file: event.target.getAttribute?.("src") || event.target.src || "unknown"
        }, "asset");
        return;
      }

      trackError(event.error || event.message || "Unhandled error", event.message || "Unhandled error", "runtime", {
        file: event.filename || "",
        line: event.lineno || 0,
        column: event.colno || 0
      });
    }

    function handleRejectionEvent(event) {
      trackError(event.reason || "Unhandled promise rejection", "Unhandled promise rejection", "runtime");
    }

    function notify() {
      const snapshot = getEntries();
      listeners.forEach((listener) => listener(snapshot));
    }

    return {
      clear,
      error: (message, detail, source) => write("error", message, detail, source),
      exportJson,
      getEntries,
      info: (message, detail, source) => write("info", message, detail, source),
      install,
      subscribe,
      trackError,
      warn: (message, detail, source) => write("warn", message, detail, source)
    };
  }

  function loadEntries(storage) {
    try {
      const parsed = JSON.parse(storage?.getItem(STORAGE_KEY) || "[]");
      return Array.isArray(parsed) ? parsed.filter(isLogEntry).slice(0, MAX_ENTRIES) : [];
    } catch (error) {
      return [];
    }
  }

  function saveEntries(storage, entries) {
    try {
      storage?.setItem(STORAGE_KEY, JSON.stringify(entries));
    } catch (error) {
      // Logging should never break the app.
    }
  }

  function isLogEntry(entry) {
    return entry
      && typeof entry === "object"
      && LOG_LEVELS.includes(entry.level)
      && typeof entry.message === "string";
  }

  function normalizeDetail(detail) {
    if (!detail || typeof detail !== "object" || Array.isArray(detail)) {
      return detail ? { value: formatValue(detail) } : {};
    }
    return Object.fromEntries(
      Object.entries(detail)
        .slice(0, 12)
        .map(([key, value]) => [String(key).slice(0, 40), formatValue(value)])
    );
  }

  function normalizeError(error) {
    if (isErrorLike(error)) {
      return {
        name: error.name || "Error",
        message: error.message,
        stack: String(error.stack || "").split("\n").slice(0, 6).join("\n")
      };
    }
    return formatValue(error);
  }

  function formatValue(value) {
    if (isErrorLike(value)) return `${value.name || "Error"}: ${value.message}`;
    if (typeof value === "string") return value;
    if (value === null || value === undefined) return String(value);
    if (typeof value === "number" || typeof value === "boolean") return String(value);
    try {
      const seen = new WeakSet();
      return JSON.stringify(value, (key, item) => {
        if (typeof item === "object" && item !== null) {
          if (seen.has(item)) return "[Circular]";
          seen.add(item);
        }
        return item;
      }).slice(0, 600);
    } catch (error) {
      return Object.prototype.toString.call(value);
    }
  }

  function makeId() {
    return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  }

  function isErrorLike(value) {
    return value
      && typeof value === "object"
      && typeof value.message === "string"
      && (typeof value.name === "string" || typeof value.stack === "string");
  }

  function getStorage() {
    try {
      return localStorage;
    } catch (error) {
      return null;
    }
  }

  const activeLogger = createLogger({ storage: getStorage() });
  activeLogger.install({ windowRef: window });

  return {
    ...activeLogger,
    createLogger,
    LOG_LEVELS,
    STORAGE_KEY
  };
})();
