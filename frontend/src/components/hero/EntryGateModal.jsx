import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { useSession } from "../../context/SessionContext";

const TABS = [
  { id: "guest", label: "Guest" },
  { id: "analyst", label: "Named session" },
];

export default function EntryGateModal() {
  const { gateOpen, closeGate, enterAsGuest, loginAnalyst } = useSession();
  const [tab, setTab] = useState("guest");
  const [name, setName] = useState("");
  const [team, setTeam] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!gateOpen) return undefined;

    const onKey = (e) => {
      if (e.key === "Escape") closeGate();
    };
    window.addEventListener("keydown", onKey);

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [gateOpen, closeGate]);

  const handleNamedSubmit = (e) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      setError("Enter a name with at least 2 characters.");
      return;
    }
    setError("");
    loginAnalyst(name, team);
    setName("");
    setTeam("");
  };

  return (
    <AnimatePresence>
      {gateOpen && (
        <motion.div
          key="entry-gate"
          className="fixed inset-0 z-[100] flex items-center justify-center p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
        >
          <div
            className="absolute inset-0 bg-obsidian/85"
            onClick={closeGate}
            aria-hidden="true"
          />

          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="entry-gate-title"
            initial={{ opacity: 0, y: 28 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="relative w-full max-w-md border-t-[6px] border-crimson bg-white p-7 text-obsidian sm:p-9"
          >
            <button
              type="button"
              onClick={closeGate}
              aria-label="Close"
              className="absolute right-3 top-3 p-2 text-chrome-500 transition hover:text-obsidian"
            >
              <X size={20} />
            </button>

            <h2
              id="entry-gate-title"
              className="font-display text-5xl font-black uppercase leading-none"
            >
              Sign in
            </h2>
            <p className="mt-3 text-sm text-chrome-600">
              Continue as a guest, or give your session a name.
            </p>

            <div className="mt-6 grid grid-cols-2 border border-obsidian">
              {TABS.map((t) => {
                const active = tab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setTab(t.id);
                      setError("");
                    }}
                    className={`py-2.5 font-display text-lg font-bold uppercase tracking-wider transition ${
                      active
                        ? "bg-obsidian text-white"
                        : "bg-white text-obsidian hover:bg-chrome-100"
                    }`}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>

            <div className="mt-6">
              {tab === "guest" ? (
                <div className="space-y-5">
                  <p className="text-sm leading-relaxed text-chrome-600">
                    No details needed. You get full access to player search,
                    forecasts and comparison.
                  </p>
                  <button
                    type="button"
                    onClick={enterAsGuest}
                    className="btn btn-crimson w-full"
                  >
                    Continue as guest
                  </button>
                </div>
              ) : (
                <form
                  onSubmit={handleNamedSubmit}
                  noValidate
                  className="space-y-4"
                >
                  <div>
                    <label htmlFor="gate-name" className="label mb-1.5 block">
                      Name
                    </label>
                    <input
                      id="gate-name"
                      type="text"
                      autoFocus
                      autoComplete="nickname"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Your name"
                      className="field"
                    />
                  </div>

                  <div>
                    <label htmlFor="gate-team" className="label mb-1.5 block">
                      Team{" "}
                      <span className="normal-case tracking-normal">
                        (optional)
                      </span>
                    </label>
                    <input
                      id="gate-team"
                      type="text"
                      value={team}
                      onChange={(e) => setTeam(e.target.value)}
                      placeholder="Team or club"
                      className="field"
                    />
                  </div>

                  {error && (
                    <p
                      role="alert"
                      className="text-sm font-medium text-crimson-deep"
                    >
                      {error}
                    </p>
                  )}

                  <button type="submit" className="btn btn-dark w-full">
                    Start session
                  </button>
                </form>
              )}
            </div>

            <p className="mt-5 text-[11px] leading-relaxed text-chrome-500">
              No password. Your session is stored in this browser only.
            </p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
