import { useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { motion } from "framer-motion";
import { useSession } from "../context/SessionContext";
import PageHero from "../components/hero/PageHero";

export default function Login() {
  const { isAuthenticated, enterAsGuest, loginAnalyst } = useSession();
  const [name, setName] = useState("");
  const [team, setTeam] = useState("");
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
    loginAnalyst(name, team);
  };

  return (
    <main>
      <PageHero
        compact
        eyebrow="Account"
        title="Welcome"
        highlight="back"
        subtitle="Start a named session, or continue as a guest."
      />

      <div className="brushed flex min-h-[60vh] items-start justify-center px-6 pb-20 pt-14">
        <motion.div
          initial={{ opacity: 0, y: 32 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="panel w-full max-w-md border-t-[6px] border-t-crimson p-8 sm:p-10"
        >
          <h2 className="font-display text-6xl font-black uppercase leading-none">
            Sign in
          </h2>
          <p className="mt-3 text-sm text-chrome-600">
            Enter your details to begin.
          </p>

          <form onSubmit={handleSubmit} noValidate className="mt-7 space-y-4">
            <div>
              <label htmlFor="login-name" className="label mb-1.5 block">
                Name
              </label>
              <input
                id="login-name"
                type="text"
                autoComplete="nickname"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name"
                className="field"
              />
            </div>

            <div>
              <label htmlFor="login-team" className="label mb-1.5 block">
                Team{" "}
                <span className="normal-case tracking-normal">(optional)</span>
              </label>
              <input
                id="login-team"
                type="text"
                value={team}
                onChange={(e) => setTeam(e.target.value)}
                placeholder="Team or club"
                className="field"
              />
            </div>

            {error && (
              <p role="alert" className="text-sm font-medium text-crimson-deep">
                {error}
              </p>
            )}

            <button type="submit" className="btn btn-dark w-full">
              Start session
            </button>
          </form>

          <div className="my-6 flex items-center gap-3">
            <span className="h-px flex-1 bg-chrome-300" />
            <span className="label">or</span>
            <span className="h-px flex-1 bg-chrome-300" />
          </div>

          <button
            type="button"
            onClick={enterAsGuest}
            className="btn btn-outline-dark w-full"
          >
            Continue as guest
          </button>

          <p className="mt-6 text-sm text-chrome-600">
            New here?{" "}
            <Link
              to="/register"
              className="font-semibold text-crimson underline-offset-4 hover:underline"
            >
              Set up a profile
            </Link>
          </p>

          <p className="mt-4 text-[11px] leading-relaxed text-chrome-500">
            No password. Your session is stored in this browser only.
          </p>
        </motion.div>
      </div>
    </main>
  );
}
