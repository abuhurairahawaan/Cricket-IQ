import { useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { useSession } from "../context/SessionContext";
import PageHero from "../components/hero/PageHero";
import GlassCard from "../components/ui/GlassCard";
import Reveal from "../components/ui/Reveal";

const PROFILE_KEY = "cricket.profile.v1";

function readProfile() {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function clearProfile() {
  try {
    localStorage.removeItem(PROFILE_KEY);
  } catch {
    /* nothing to clear */
  }
}

function Field({ label, value }) {
  return (
    <div className="border-l-4 border-obsidian bg-chrome-100 px-4 py-3">
      <p className="label">{label}</p>
      <p className="mt-1 truncate font-display text-3xl font-extrabold leading-none text-obsidian">
        {value || "—"}
      </p>
    </div>
  );
}

export default function Account() {
  const { session, isAuthenticated, isAnalyst, logout, openGate } =
    useSession();
  const [profile, setProfile] = useState(() => readProfile());

  const started = session?.startedAt
    ? new Date(session.startedAt).toLocaleString("en-GB", {
        dateStyle: "medium",
        timeStyle: "short",
      })
    : "";

  const handleReset = () => {
    clearProfile();
    setProfile(null);
    logout();
  };

  if (!isAuthenticated) {
    return (
      <main>
        <PageHero
          compact
          eyebrow="Account"
          title="No active"
          highlight="session"
          subtitle="Sign in or continue as a guest to see your account details."
        />

        <div className="brushed flex min-h-[60vh] items-start justify-center px-6 pb-20 pt-14">
          <motion.div
            initial={{ opacity: 0, y: 32 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="panel w-full max-w-md border-t-[6px] border-t-crimson p-8 sm:p-10"
          >
            <h2 className="font-display text-5xl font-black uppercase leading-none">
              Get started
            </h2>
            <p className="mt-3 text-sm text-chrome-600">
              Pick how you want to continue.
            </p>

            <div className="mt-7 flex flex-col gap-3">
              <button
                type="button"
                onClick={openGate}
                className="btn btn-crimson"
              >
                Sign in
              </button>
              <Link to="/register" className="btn btn-outline-dark">
                Create profile
              </Link>
            </div>
          </motion.div>
        </div>
      </main>
    );
  }

  return (
    <main>
      <PageHero
        compact
        eyebrow="Account"
        title="Your"
        highlight="session"
        subtitle="Your details, saved on this device."
      />

      <div className="brushed min-h-[60vh] px-6 pb-28 pt-14 sm:px-10">
        <div className="mx-auto max-w-4xl space-y-12">
          <Reveal>
            <GlassCard tone="dark" accent className="p-6 sm:p-8">
              <p className="kicker">
                {isAnalyst ? "Named session" : "Guest session"}
              </p>
              <h2 className="mt-3 truncate font-display text-7xl font-black uppercase leading-[0.9] text-white">
                {session.name}
              </h2>

              <div className="mt-7 grid gap-3 sm:grid-cols-2">
                <Field label="Mode" value={isAnalyst ? "Named" : "Guest"} />
                <Field label="Started" value={started} />
                <Field label="Team" value={session.team || profile?.team} />
                <Field label="Format" value={profile?.focus} />
              </div>
            </GlassCard>
          </Reveal>

          <Reveal delay={0.05}>
            <div className="grid gap-4 sm:grid-cols-2">
              <Link to="/predict" className="group block">
                <GlassCard
                  hover
                  className="flex items-center justify-between p-5"
                >
                  <span>
                    <span className="block font-display text-3xl font-extrabold uppercase leading-none">
                      Forecast
                    </span>
                    <span className="mt-1 block text-sm text-chrome-600">
                      Project the next five years.
                    </span>
                  </span>
                  <ArrowRight
                    size={22}
                    className="text-crimson transition group-hover:translate-x-1"
                    strokeWidth={3}
                  />
                </GlassCard>
              </Link>

              <Link to="/compare" className="group block">
                <GlassCard
                  hover
                  className="flex items-center justify-between p-5"
                >
                  <span>
                    <span className="block font-display text-3xl font-extrabold uppercase leading-none">
                      Compare
                    </span>
                    <span className="mt-1 block text-sm text-chrome-600">
                      Find the closest past player.
                    </span>
                  </span>
                  <ArrowRight
                    size={22}
                    className="text-crimson transition group-hover:translate-x-1"
                    strokeWidth={3}
                  />
                </GlassCard>
              </Link>
            </div>
          </Reveal>

          <Reveal delay={0.1}>
            <div className="flex flex-wrap gap-3">
              <button type="button" onClick={logout} className="btn btn-dark">
                Sign out
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="btn btn-outline-dark"
              >
                Clear saved data
              </button>
            </div>
          </Reveal>
        </div>
      </div>
    </main>
  );
}
