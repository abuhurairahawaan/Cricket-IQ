import { useEffect, useState } from "react";
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "framer-motion";
import { fetchPlayerProfile, FALLBACK_PHOTO } from "../../api/sportsDb";
import AnimatedNumber from "../ui/AnimatedNumber";

function Stat({ label, value, decimals = 0 }) {
  return (
    <div className="px-2 py-3 text-center">
      <div className="font-display text-3xl font-extrabold leading-none text-white">
        {value === null || value === undefined || Number(value) === 0 ? (
          label === "SR" ? "\u2014" : <AnimatedNumber value={value} decimals={decimals} duration={1200} />
        ) : (
          <AnimatedNumber value={value} decimals={decimals} duration={1200} />
        )}
      </div>
      <div className="mt-1.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-chrome-400">
        {label}
      </div>
    </div>
  );
}

export default function PlayerCard({ player, trajectory, className = "" }) {
  const [profile, setProfile] = useState(null);
  const [imgFailed, setImgFailed] = useState(false);
  const reduceMotion = useReducedMotion();

  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const rotateX = useSpring(useTransform(my, [-0.5, 0.5], [4, -4]), {
    stiffness: 150,
    damping: 20,
  });
  const rotateY = useSpring(useTransform(mx, [-0.5, 0.5], [-4, 4]), {
    stiffness: 150,
    damping: 20,
  });

  const name = player?.player_name;

  useEffect(() => {
    if (!name) return undefined;

    const controller = new AbortController();
    setProfile(null);
    setImgFailed(false);

    fetchPlayerProfile(name, controller.signal)
      .then((p) => {
        if (!controller.signal.aborted) setProfile(p);
      })
      .catch(() => {});

    return () => controller.abort();
  }, [name]);

  if (!player) return null;

  const photo = !imgFailed && profile?.photo ? profile.photo : FALLBACK_PHOTO;
  const photoLoading = profile === null;

  const points = trajectory?.points || [];
  const last = points.length ? points[points.length - 1] : null;

  const handleMove = (e) => {
    if (reduceMotion) return;
    const rect = e.currentTarget.getBoundingClientRect();
    mx.set((e.clientX - rect.left) / rect.width - 0.5);
    my.set((e.clientY - rect.top) / rect.height - 0.5);
  };

  const handleLeave = () => {
    mx.set(0);
    my.set(0);
  };

  const subline = [profile?.team, profile?.position]
    .filter(Boolean)
    .join(" · ");

  return (
    <motion.div
      key={name}
      initial={{ opacity: 0, y: 32 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      style={
        reduceMotion
          ? undefined
          : { rotateX, rotateY, transformPerspective: 1100 }
      }
      className={`mx-auto w-full max-w-sm ${className}`}
    >
      <div className="overflow-hidden border border-[#2a2a31] border-t-[6px] border-t-crimson bg-obsidian shadow-[0_24px_60px_rgba(11,11,14,0.35)]">
        <div className="carbon relative aspect-[4/5] overflow-hidden">
          <div
            aria-hidden="true"
            className="absolute -left-[20%] top-[34%] h-[34%] w-[150%] -rotate-[14deg] bg-crimson"
          />

          <img
            src={photo}
            alt={`${name} portrait`}
            onError={() => setImgFailed(true)}
            draggable="false"
            className={`absolute inset-0 h-full w-full object-cover object-top transition-opacity duration-500 ${
              photoLoading ? "opacity-0" : "opacity-100"
            }`}
          />

          {photoLoading && (
            <div
              aria-hidden="true"
              className="absolute inset-0 animate-pulse bg-white/5"
            />
          )}

          <div
            aria-hidden="true"
            className="absolute inset-x-0 bottom-0 h-3/5 bg-gradient-to-t from-obsidian via-obsidian/75 to-transparent"
          />

          <span className="absolute left-4 top-4 bg-white px-2.5 py-1 text-xs font-bold uppercase tracking-widest text-obsidian">
            {player.country || profile?.nationality || "—"}
          </span>

          <div className="absolute right-4 top-4 bg-crimson px-3 py-1.5 text-center text-white">
            <div className="font-display text-2xl font-black leading-none">
              {player.years_played}
            </div>
            <div className="text-[9px] font-bold uppercase tracking-widest">
              Years
            </div>
          </div>

          <div className="absolute inset-x-0 bottom-0 p-5">
            <h3 className="font-display text-5xl font-black uppercase leading-[0.9] text-white">
              {name}
            </h3>
            {subline && (
              <p className="mt-2 truncate text-sm text-chrome-300">{subline}</p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-4 divide-x divide-[#2a2a31] border-t border-[#2a2a31]">
          <Stat label="Matches" value={player.matches} />
          <Stat label="Runs" value={player.runs} />
          <Stat label="Avg" value={player.average} decimals={2} />
          <Stat label="SR" value={player.strike_rate} decimals={2} />
        </div>

        {last && (
          <div className="bg-crimson px-4 py-3 text-white">
            <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-white/80">
              Forecast · Year {last.year}
            </p>
            <div className="mt-1.5 grid grid-cols-3 text-center">
              <div>
                <div className="font-display text-2xl font-extrabold leading-none">
                  +<AnimatedNumber value={last.runs} />
                </div>
                <div className="mt-1 text-[10px] uppercase tracking-widest text-white/75">
                  Runs
                </div>
              </div>
              <div>
                <div className="font-display text-2xl font-extrabold leading-none">
                  <AnimatedNumber value={last.average} decimals={2} />
                </div>
                <div className="mt-1 text-[10px] uppercase tracking-widest text-white/75">
                  Avg
                </div>
              </div>
              <div>
                <div className="font-display text-2xl font-extrabold leading-none">
                  {last.strikeRate == null ? (
                    "\u2014"
                  ) : (
                    <AnimatedNumber value={last.strikeRate} decimals={2} />
                  )}
                </div>
                <div className="mt-1 text-[10px] uppercase tracking-widest text-white/75">
                  SR
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </motion.div>
  );
}
