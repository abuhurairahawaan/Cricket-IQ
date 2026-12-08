import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

const STORAGE_KEY = "cricket.session.v1";

const SessionContext = createContext(null);

function readStored() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && (parsed.mode === "guest" || parsed.mode === "analyst")) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

function writeStored(value) {
  try {
    if (value) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(value));
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
  } catch {
    /* storage unavailable; session stays in memory only */
  }
}

export function SessionProvider({ children }) {
  const [session, setSession] = useState(() => readStored());
  const [gateOpen, setGateOpen] = useState(false);

  useEffect(() => {
    writeStored(session);
  }, [session]);

  const enterAsGuest = useCallback(() => {
    setSession({ mode: "guest", name: "Guest", startedAt: Date.now() });
    setGateOpen(false);
  }, []);

  const loginAnalyst = useCallback((name, team = "") => {
    const cleanName = (name || "").trim() || "Analyst";
    setSession({
      mode: "analyst",
      name: cleanName,
      team: (team || "").trim(),
      startedAt: Date.now(),
    });
    setGateOpen(false);
  }, []);

  const logout = useCallback(() => {
    setSession(null);
  }, []);

  const openGate = useCallback(() => setGateOpen(true), []);
  const closeGate = useCallback(() => setGateOpen(false), []);

  const value = useMemo(
    () => ({
      session,
      isAuthenticated: Boolean(session),
      isAnalyst: session?.mode === "analyst",
      isGuest: session?.mode === "guest",
      gateOpen,
      enterAsGuest,
      loginAnalyst,
      logout,
      openGate,
      closeGate,
    }),
    [
      session,
      gateOpen,
      enterAsGuest,
      loginAnalyst,
      logout,
      openGate,
      closeGate,
    ],
  );

  return (
    <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
  );
}

export function useSession() {
  const ctx = useContext(SessionContext);
  if (!ctx) {
    throw new Error("useSession must be used inside <SessionProvider>");
  }
  return ctx;
}
