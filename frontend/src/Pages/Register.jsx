import { useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { motion } from "framer-motion";
import { useSession } from "../context/SessionContext";
import PageHero from "../components/hero/PageHero";

const PROFILE_KEY = "cricket.profile.v1";

const FOCUS_OPTIONS = ["All formats", "T20", "ODI", "Test"];

function saveProfile(profile) {
  try {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
  } catch {
    /* storage unavailable; the session still works */
  }
}

export default function Register() {
  const { isAuthenticated, loginAnalyst } = useSession();
  const [name, setName] = useState("");
  const [team, setTeam] = useState("");
  const [focus, setFocus] = useState(FOCUS_OPTIONS[0]);
  const [error, setError] = useState("");

  if (isAuthenticated) {
    return <Navigate to="/account" replace />;
  }

  const handleSubmit = (e) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      setError("Enter a name with at least 2 characters.");
      return;
    }
    setError("");
    saveProfile({
      focus,
      team: team.trim(),
      createdAt: Date.now(),
    });
    loginAnalyst(name, team);
  };

  return (
    <main>
      <PageHero
        compact
        eyebrow="Account"
        title="Set up your"
        highlight="profile"
        subtitle="Choose a name and your preferred format. Saved on this device."
      />

      <div className="brushed flex min-h-[60vh] items-start justify-center px-6 pb-20 pt-14">
        <motion.div
          initial={{ opacity: 0, y: 32 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="panel w-full max-w-md border-t-[6px] border-t-crimson p-8 sm:p-10"
        >
          <h2 className="font-display text-6xl font-black uppercase leading-none">
            Create profile
          </h2>
          <p className="mt-3 text-sm text-chrome-600">
            Tell us a little about how you follow the game.
          </p>

          <form onSubmit={handleSubmit} noValidate className="mt-7 space-y-4">
            <div>
              <label htmlFor="reg-name" className="label mb-1.5 block">
                Name
              </label>
              <input
                id="reg-name"
                type="text"
                autoComplete="nickname"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name"
                className="field"
              />
            </div>

            <div>
              <label htmlFor="reg-team" className="label mb-1.5 block">
                Team{" "}
                <span className="normal-case tracking-normal">(optional)</span>
              </label>
              <input
                id="reg-team"
                type="text"
                value={team}
                onChange={(e) => setTeam(e.target.value)}
                placeholder="Team or club"
                className="field"
              />
            </div>

            <div>
              <label htmlFor="reg-focus" className="label mb-1.5 block">
                Format
              </label>
              <select
                id="reg-focus"
                value={focus}
                onChange={(e) => setFocus(e.target.value)}
                className="field"
              >
                {FOCUS_OPTIONS.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </select>
            </div>

            {error && (
              <p role="alert" className="text-sm font-medium text-crimson-deep">
                {error}
              </p>
            )}

            <button type="submit" className="btn btn-crimson w-full">
              Create profile
            </button>
          </form>

          <p className="mt-6 text-sm text-chrome-600">
            Already set up?{" "}
            <Link
              to="/login"
              className="font-semibold text-crimson underline-offset-4 hover:underline"
            >
              Sign in
            </Link>
          </p>

          <p className="mt-4 text-[11px] leading-relaxed text-chrome-500">
            No password. Your profile is stored in this browser only.
          </p>
        </motion.div>
      </div>
    </main>
  );
}
