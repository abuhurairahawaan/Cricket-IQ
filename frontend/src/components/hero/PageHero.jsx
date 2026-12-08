import { motion, useReducedMotion } from "framer-motion";

const GRID_IMAGE =
  "linear-gradient(to right, rgba(203,207,213,0.9) 1px, transparent 1px), linear-gradient(to bottom, rgba(203,207,213,0.9) 1px, transparent 1px)";

const BEAMS = [
  { top: "12%", duration: 11, delay: 0, width: "34%", crimson: true },
  { top: "46%", duration: 15, delay: 3, width: "26%", crimson: false },
  { top: "78%", duration: 13, delay: 6, width: "30%", crimson: true },
];

export default function PageHero({
  eyebrow,
  title,
  highlight,
  subtitle,
  compact = false,
}) {
  const reduce = useReducedMotion();

  return (
    <section
      className={`carbon relative w-full overflow-hidden ${
        compact ? "pb-10 pt-32 sm:pb-12" : "pb-16 pt-36 sm:pb-20"
      }`}
    >
      {/* Faint telemetry grid */}
      <div
        aria-hidden="true"
        className="absolute inset-0 opacity-[0.07]"
        style={{ backgroundImage: GRID_IMAGE, backgroundSize: "56px 56px" }}
      />

      {/* Diagonal stadium stripes */}
      <div aria-hidden="true" className="absolute inset-0 overflow-hidden">
        <motion.div
          className="absolute -right-24 top-0 h-full w-[22%] -skew-x-[14deg] bg-crimson/80"
          animate={reduce ? undefined : { x: [0, 14, 0] }}
          transition={{ duration: 9, repeat: Infinity, ease: "easeInOut" }}
        />
        <motion.div
          className="absolute right-[17%] top-0 h-full w-[3.5%] -skew-x-[14deg] bg-chrome-300/25"
          animate={reduce ? undefined : { x: [0, -10, 0] }}
          transition={{ duration: 11, repeat: Infinity, ease: "easeInOut" }}
        />
        <motion.div
          className="absolute right-[24%] top-0 h-full w-[1.2%] -skew-x-[14deg] bg-crimson/50"
          animate={reduce ? undefined : { x: [0, -16, 0] }}
          transition={{ duration: 13, repeat: Infinity, ease: "easeInOut" }}
        />
        <div className="absolute right-[30%] top-0 h-full w-px -skew-x-[14deg] bg-chrome-200/20" />
      </div>

      {/* Drifting light beams */}
      {!reduce && (
        <div aria-hidden="true" className="absolute inset-0 overflow-hidden">
          {BEAMS.map((b, i) => (
            <motion.div
              key={i}
              className="absolute h-px"
              style={{
                top: b.top,
                width: b.width,
                background: b.crimson
                  ? "linear-gradient(90deg, transparent, rgba(255,45,74,0.9), transparent)"
                  : "linear-gradient(90deg, transparent, rgba(224,227,231,0.7), transparent)",
              }}
              initial={{ x: "-40vw" }}
              animate={{ x: "130vw" }}
              transition={{
                duration: b.duration,
                delay: b.delay,
                repeat: Infinity,
                ease: "linear",
              }}
            />
          ))}
        </div>
      )}

      {/* Edge shading */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-r from-obsidian/80 via-obsidian/20 to-transparent"
      />
      <div
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 h-1.5 bg-crimson"
      />

      {/* Content */}
      <div className="relative z-10 mx-auto w-full max-w-7xl px-6 sm:px-10">
        <motion.div
          initial={{ opacity: 0, y: 28 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          className="border-l-[6px] border-crimson pl-6 sm:pl-8"
        >
          {eyebrow && <p className="kicker">{eyebrow}</p>}

          <h1
            className={`mt-3 font-display font-black uppercase leading-[0.9] tracking-tight text-white drop-shadow-[0_4px_20px_rgba(0,0,0,0.7)] ${
              compact
                ? "text-[clamp(2.5rem,6vw,4.75rem)]"
                : "text-[clamp(3rem,8vw,6.5rem)]"
            }`}
          >
            {title}
            {highlight && (
              <>
                {" "}
                <span className="text-crimson">{highlight}</span>
              </>
            )}
          </h1>

          {subtitle && (
            <p
              className={`max-w-xl text-chrome-200 drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)] ${
                compact
                  ? "mt-4 text-sm sm:text-base"
                  : "mt-5 text-base sm:text-lg"
              }`}
            >
              {subtitle}
            </p>
          )}
        </motion.div>
      </div>
    </section>
  );
}
