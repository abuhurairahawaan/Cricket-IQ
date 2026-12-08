import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { LogOut, Menu, X } from "lucide-react";
import { useSession } from "../context/SessionContext";
import { useDataSource } from "../context/DataSourceContext";
import EntryGateModal from "./hero/EntryGateModal";

const LINKS = [
  { to: "/", label: "Home", end: true },
  { to: "/predict", label: "Forecast" },
  { to: "/compare", label: "Compare" },
  { to: "/account", label: "Account" },
];

function SourceSwitch({ className = "" }) {
  const { source, setSource, available } = useDataSource();
  return (
    <label
      className={`flex items-center gap-2 text-[11px] font-semibold uppercase tracking-widest text-chrome-300 ${className}`}
    >
      Data
      <select
        value={source}
        onChange={(e) => setSource(e.target.value)}
        aria-label="Data source"
        className="border border-white/25 bg-obsidian px-2 py-1.5 text-xs font-semibold uppercase tracking-widest text-white"
      >
        <option value="csv">Original dataset</option>
        {available.includes("scraped") && (
          <option value="scraped">Scraped (Wikipedia)</option>
        )}
      </select>
    </label>
  );
}

function Mark() {
  return (
    <span
      aria-hidden="true"
      className="block h-7 w-7 bg-crimson"
      style={{
        clipPath: "polygon(0 0, 100% 0, 100% 68%, 68% 100%, 0 100%)",
      }}
    />
  );
}

export default function Navbar() {
  const { session, isAuthenticated, logout, openGate } = useSession();
  const { pathname } = useLocation();
  const [scrolled, setScrolled] = useState(
    () => typeof window !== "undefined" && window.scrollY > 40,
  );
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  const solid = scrolled || pathname !== "/" || menuOpen;

  const linkClass = ({ isActive }) =>
    `border-b-2 py-1 font-display text-lg font-bold uppercase tracking-[0.16em] transition ${
      isActive
        ? "border-crimson text-white"
        : "border-transparent text-chrome-300 hover:text-white"
    }`;

  const mobileLinkClass = ({ isActive }) =>
    `block border-l-4 px-4 py-3 font-display text-xl font-bold uppercase tracking-widest transition ${
      isActive
        ? "border-crimson bg-white/5 text-white"
        : "border-transparent text-chrome-300 hover:text-white"
    }`;

  return (
    <>
      <motion.header
        initial={{ y: -80, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className={`fixed inset-x-0 top-0 z-50 border-b-[3px] transition-colors duration-300 ${
          solid
            ? "border-crimson bg-obsidian py-3"
            : "border-transparent bg-transparent py-5"
        }`}
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 sm:px-10">
          <Link to="/" className="flex items-center gap-3">
            <Mark />
            <span className="font-display text-3xl font-black uppercase leading-none tracking-wider text-white">
              Cricket
            </span>
          </Link>

          <nav className="hidden items-center gap-9 md:flex" aria-label="Main">
            {LINKS.map((l) => (
              <NavLink key={l.to} to={l.to} end={l.end} className={linkClass}>
                {l.label}
              </NavLink>
            ))}
          </nav>

          <div className="hidden items-center gap-3 md:flex">
            <SourceSwitch />
            {isAuthenticated ? (
              <>
                <span className="flex items-center gap-2 border border-white/25 px-4 py-2 text-sm font-semibold uppercase tracking-widest text-white">
                  <span className="h-2 w-2 bg-crimson" />
                  <span className="max-w-[140px] truncate">{session.name}</span>
                </span>
                <button
                  type="button"
                  onClick={logout}
                  aria-label="Sign out"
                  className="p-2 text-chrome-400 transition hover:text-white"
                >
                  <LogOut size={18} />
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={openGate}
                className="btn btn-crimson btn-sm"
              >
                Sign in
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            className="p-2 text-white md:hidden"
          >
            {menuOpen ? <X size={26} /> : <Menu size={26} />}
          </button>
        </div>

        <AnimatePresence>
          {menuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden bg-obsidian md:hidden"
            >
              <nav className="flex flex-col py-3" aria-label="Mobile">
                {LINKS.map((l) => (
                  <NavLink
                    key={l.to}
                    to={l.to}
                    end={l.end}
                    className={mobileLinkClass}
                  >
                    {l.label}
                  </NavLink>
                ))}
              </nav>

              <div className="border-t border-white/10 px-6 py-4">
                <SourceSwitch className="mb-4" />
                {isAuthenticated ? (
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-2 text-sm font-semibold uppercase tracking-widest text-white">
                      <span className="h-2 w-2 bg-crimson" />
                      {session.name}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        logout();
                        setMenuOpen(false);
                      }}
                      className="flex items-center gap-1.5 text-sm text-chrome-400 transition hover:text-white"
                    >
                      <LogOut size={15} />
                      Sign out
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      openGate();
                    }}
                    className="btn btn-crimson w-full"
                  >
                    Sign in
                  </button>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.header>

      <EntryGateModal />
    </>
  );
}
